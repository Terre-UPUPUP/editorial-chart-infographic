#!/usr/bin/env python3
"""Render editorial infographic HTML pages to LinkedIn-ready PNG (and optional PDF carousel).

Usage:
  python3 render.py page.html [more.html ...] --out out_dir [--scale 2] [--pdf carousel.pdf]

Each HTML page must contain a #canvas element (size set by its class: r1x1 / r4x5 / r9x16 / r191)
and set window.__ready = true when drawing is done (EC.ready() in charts.js does this).
The script also runs layout QA: text overflowing the canvas, elements overlapping the margin,
and PNG files over LinkedIn's 5 MB single-image limit.
"""
import argparse, asyncio, os, sys, pathlib
from playwright.async_api import async_playwright

QA_JS = r"""
() => {
  const c = document.querySelector('#canvas');
  const cb = c.getBoundingClientRect();
  const issues = [];
  if (window.__error) issues.push('JS error: ' + window.__error);
  if (c.scrollHeight > c.clientHeight + 1) issues.push(`content taller than canvas by ${c.scrollHeight - c.clientHeight}px`);
  const nodes = c.querySelectorAll('h1,h2,h3,p,span,b,div.unit,div.title,div.notes,div.brand,text');
  for (const n of nodes) {
    const r = n.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const out = r.left < cb.left + 8 - 0.5 || r.right > cb.right - 8 + 0.5 || r.top < cb.top + 8 - 0.5 || r.bottom > cb.bottom - 8 + 0.5;
    if (out) issues.push(`outside safe edge: <${n.tagName.toLowerCase()}> "${(n.textContent||'').trim().slice(0,40)}"`);
  }
  // SVG marks leaving the canvas
  for (const n of c.querySelectorAll('svg circle, svg rect, svg path, svg line')) {
    if (n.closest('.deco')) continue;  // decorative art may bleed off the canvas on purpose
    const r = n.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    if (r.left < cb.left - 0.5 || r.right > cb.right + 0.5 || r.bottom > cb.bottom + 0.5 || r.top < cb.top - 0.5)
      issues.push(`mark clipped by canvas edge: <${n.tagName}> ${Math.round(r.left-cb.left)},${Math.round(r.top-cb.top)} → ${Math.round(r.right-cb.left)},${Math.round(r.bottom-cb.top)}`);
  }
  // SVG text vs. bubbles (label sitting on top of another mark)
  const circles = [...c.querySelectorAll('svg circle')].filter(n => !n.closest('.size-key, #legend')).map(n => n.getBoundingClientRect());
  for (const t of c.querySelectorAll('svg text')) {
    if (t.querySelector('textPath')) continue;  // curved text: bbox is meaningless, check visually
    if (t.style.fill === 'rgb(255, 255, 255)' || t.style.fill === '#fff' || ['venn','num-b','ctr','circ'].some(c => t.classList.contains(c))) continue;  // labels meant to sit inside shapes
    const r = t.getBoundingClientRect();
    for (const k of circles) {
      const cx = (k.left + k.right) / 2, cy = (k.top + k.bottom) / 2, rad = k.width / 2;
      const nx = Math.max(r.left + 3, Math.min(cx, r.right - 3)), ny = Math.max(r.top + 5, Math.min(cy, r.bottom - 5));
      if (rad > 12 && Math.hypot(nx - cx, ny - cy) < rad - 2) { issues.push(`text over bubble: "${t.textContent.trim().slice(0,24)}"`); break; }
    }
  }
  // HTML layout blocks overlapping each other (boxes, legends, quadrants, chart areas)
  const blocks = [...c.querySelectorAll('.cbox, .key, .quad, .chart, .title, .unit, .notes, .brand')];
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    const A = blocks[i], B = blocks[j];
    if (A.contains(B) || B.contains(A)) continue;
    const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2) issues.push(`block overlap: .${A.className.split(' ')[0]} "${A.textContent.trim().slice(0,20)}" × .${B.className.split(' ')[0]} "${B.textContent.trim().slice(0,20)}"`);
  }
  // SVG text collisions
  const texts = [...c.querySelectorAll('svg text')].filter(t => !t.querySelector('textPath')).map(t => ({t, r: t.getBoundingClientRect()})).filter(o => o.r.width);
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i].r, b = texts[j].r;
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 4 && oy > 6) issues.push(`text overlap: "${texts[i].t.textContent.trim().slice(0,24)}" × "${texts[j].t.textContent.trim().slice(0,24)}"`);
  }
  return {w: cb.width, h: cb.height, issues};
}
"""


async def launch_browser(p):
    last_err = None
    for kwargs in ({}, {"channel": "chrome"}, {"channel": "msedge"}):
        try:
            return await p.chromium.launch(**kwargs)
        except Exception as e:
            last_err = e
    raise last_err


async def run(a):
    os.makedirs(a.out, exist_ok=True)
    pngs, failed = [], False
    async with async_playwright() as p:
        b = await launch_browser(p)
        ctx = await b.new_context(viewport={"width": 1400, "height": 2200}, device_scale_factor=a.scale)
        for page_path in a.pages:
            pg = await ctx.new_page()
            await pg.goto(pathlib.Path(page_path).resolve().as_uri())
            await pg.wait_for_function("window.__ready === true", timeout=20000)
            await pg.wait_for_timeout(150)
            qa = await pg.evaluate(QA_JS)
            out = os.path.join(a.out, pathlib.Path(page_path).stem + ".png")
            await pg.locator("#canvas").screenshot(path=out)
            size_mb = os.path.getsize(out) / 1e6
            print(f"{out}  {int(qa['w'])}x{int(qa['h'])} css px @{a.scale}x  {size_mb:.2f} MB")
            if size_mb > 5:
                qa["issues"].append("PNG exceeds LinkedIn 5 MB limit — use --scale 1.5 or export JPEG")
            for i in qa["issues"]:
                print("   ! " + i)
            failed |= bool(qa["issues"])
            pngs.append(out)
            await pg.close()
        await b.close()
    if a.pdf:
        from PIL import Image
        ims = [Image.open(x).convert("RGB") for x in pngs]
        ims[0].save(a.pdf, save_all=True, append_images=ims[1:], resolution=144)
        print(f"{a.pdf}  {len(ims)} pages  {os.path.getsize(a.pdf)/1e6:.2f} MB (LinkedIn limit 100 MB / 300 pages)")
    return 1 if failed else 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("pages", nargs="+")
    ap.add_argument("--out", default=".")
    ap.add_argument("--scale", type=float, default=2.0)
    ap.add_argument("--pdf", help="also combine all rendered pages into one PDF (document carousel)")
    a = ap.parse_args()
    sys.exit(asyncio.run(run(a)))


if __name__ == "__main__":
    main()
