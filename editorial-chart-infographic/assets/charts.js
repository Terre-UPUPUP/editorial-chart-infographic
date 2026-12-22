/* Editorial chart infographic — tiny dependency-free SVG chart kit.
   Every chart reads the size of its container, so layout is controlled by CSS.
   Call charts inside EC.ready(() => { ... }); it waits for fonts and sets window.__ready for the renderer. */
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const EC = {};

  EC.ready = function (fn) {
    document.fonts.ready.then(() => {
      try { fn(); } catch (e) { console.error(e); window.__error = String(e && e.stack || e); }
      window.__ready = true;
    });
  };

  // ---------- helpers ----------
  function el(name, attrs, parent) {
    const n = document.createElementNS(NS, name);
    for (const k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgIn(host) {
    host.innerHTML = "";
    const w = host.clientWidth, h = host.clientHeight;
    const s = el("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h }, host);
    s.W = w; s.H = h;
    return s;
  }
  const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) / (d1 - d0) * (r1 - r0);
  const cssVar = v => (v && v.startsWith("--")) ? getComputedStyle(document.documentElement).getPropertyValue(v).trim() : v;
  function darken(hex, f) {
    hex = cssVar(hex);
    const m = hex.replace("#", "").match(/.{2}/g); if (!m) return hex;
    return "#" + m.map(x => Math.max(0, Math.round(parseInt(x, 16) * f)).toString(16).padStart(2, "0")).join("");
  }
  // Multi-line text. Lines separated by "\n"; **bold** segments supported.
  function text(parent, x, y, str, cls, anchor, lh) {
    const t = el("text", { x, y, class: cls, "text-anchor": anchor || "start" }, parent);
    String(str).split("\n").forEach((line, i) => {
      const parts = line.split(/(\*\*[^*]+\*\*)/).filter(Boolean);
      parts.forEach((p, j) => {
        const ts = el("tspan", j === 0 ? { x, dy: i === 0 ? 0 : (lh || 30) } : {}, t);
        if (p.startsWith("**")) { ts.textContent = p.slice(2, -2); ts.setAttribute("class", "b"); ts.setAttribute("font-weight", "700"); }
        else ts.textContent = p;
      });
    });
    return t;
  }
  const nLines = s => String(s).split("\n").length;
  // Resolve vertical collisions for a list of {y, h} (keeps order, min gap).
  function relax(items, top, bottom) {
    items.sort((a, b) => a.y - b.y);
    for (let it = 0; it < 60; it++) {
      let moved = false;
      for (let i = 1; i < items.length; i++) {
        const a = items[i - 1], b = items[i];
        const need = a.h / 2 + b.h / 2;
        if (b.y - a.y < need) { const d = (need - (b.y - a.y)) / 2; a.y -= d; b.y += d; moved = true; }
      }
      items.forEach(o => { o.y = Math.max(top + o.h / 2, Math.min(bottom - o.h / 2, o.y)); });
      if (!moved) break;
    }
    return items;
  }
  function yAxis(s, y, ticks, x0, fmt, opt) {
    opt = opt || {};
    ticks.forEach(v => {
      const yy = y(v);
      text(s, x0 - 26, yy + (opt.cls === 'ax-s' ? 7 : 8), fmt ? fmt(v) : String(v).replace("-", "−"), opt.cls || "ax", "end");
      el("line", { x1: x0 - 18, x2: x0 - 4, y1: yy, y2: yy, class: "tick" }, s);
      if (opt.grid) el("line", { x1: x0, x2: opt.grid, y1: yy, y2: yy, stroke: "var(--zone)", "stroke-width": 1 }, s);
    });
  }
  function arrowDefs(s) {
    if (s.querySelector("#ec-arrow")) return;
    const d = el("defs", {}, s);
    const m = el("marker", { id: "ec-arrow", viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 9, markerHeight: 9, orient: "auto-start-reverse" }, d);
    el("path", { d: "M1,1.5 L8,5 L1,8.5", fill: "none", stroke: "context-stroke", "stroke-width": 1.4 }, m);
  }
  // Curved leader from (x1,y1) to (x2,y2); bend > 0 bows clockwise.
  function curve(s, x1, y1, x2, y2, bend, arrow) {
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
    const cx = mx - dy * (bend || 0.25), cy = my + dx * (bend || 0.25);
    const p = el("path", { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, class: "leader" }, s);
    if (arrow) { arrowDefs(s); p.setAttribute("marker-end", "url(#ec-arrow)"); p.setAttribute("stroke", "var(--muted)"); }
    return p;
  }
  EC.util = { el, svgIn, lin, text, relax, curve, darken, cssVar };

  // ---------- 1. Annotated multi-line chart ----------
  // cfg: { x:{domain,ticks,format}, y:{domain,ticks,format}, series:[{name,color,width,values:[[x,y],...]}],
  //        labelWidth, annotations:[{x,y,text,dx,dy,drop}] }
  EC.lineChart = function (host, cfg) {
    const s = svgIn(host);
    const L = 62, R = cfg.labelWidth || 170, T = 14, B = 60;
    const x = lin(cfg.x.domain[0], cfg.x.domain[1], L, s.W - R);
    const y = lin(cfg.y.domain[0], cfg.y.domain[1], s.H - B, T);
    yAxis(s, y, cfg.y.ticks, L, cfg.y.format);
    // x axis
    el("line", { x1: L, x2: s.W - R, y1: y(cfg.y.domain[0]), y2: y(cfg.y.domain[0]), class: "tick" }, s);
    cfg.x.ticks.forEach(v => {
      const xx = x(v), yy = y(cfg.y.domain[0]);
      el("line", { x1: xx, x2: xx, y1: yy, y2: yy + 9, class: "tick" }, s);
      text(s, xx, yy + 42, cfg.x.format ? cfg.x.format(v) : v, "ax", "middle");
    });
    // series
    const ends = [];
    cfg.series.forEach(se => {
      const d = se.values.map((p, i) => (i ? "L" : "M") + x(p[0]).toFixed(1) + "," + y(p[1]).toFixed(1)).join(" ");
      el("path", { d, fill: "none", stroke: cssVar(se.color), "stroke-width": se.width || 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, s);
      const last = se.values[se.values.length - 1];
      ends.push({ se, y: y(last[1]) + (se.labelDy || 0), h: nLines(se.name) * 30 + 10 });
    });
    relax(ends, T, s.H - B);
    ends.forEach(o => {
      const lx = s.W - R + 18, lines = nLines(o.se.name);
      const top = o.y - (lines - 1) * 15;
      el("line", { x1: lx, x2: lx + 18, y1: top, y2: top, stroke: cssVar(o.se.color), "stroke-width": 2.2 }, s);
      text(s, lx + 30, top + 8, o.se.name, "lbl", "start", 31);
    });
    // annotations
    (cfg.annotations || []).forEach(a => {
      const px = x(a.x), py = y(a.y);
      if (a.drop) el("line", { x1: px, x2: px, y1: py + 14, y2: y(cfg.y.domain[0]), stroke: "var(--muted)", "stroke-width": 1, "stroke-dasharray": "2 3" }, s);
      el("circle", { cx: px, cy: py, r: 13, fill: "none", stroke: "var(--ink)", "stroke-width": 1.6 }, s);
      const tx = px + (a.dx || -230), ty = py + (a.dy || -300);
      text(s, tx, ty, a.text, "ann-b", "start", 32);
      const tb = ty + (nLines(a.text) - 1) * 32 + 16;
      curve(s, tx + (a.leaderX || 120), tb, px - 4, py - 13, a.bend || -0.2, false);
    });
    return s;
  };

  // ---------- 2. Bubble lollipop (stem = change, bubble area = size) ----------
  // cfg: { y:{domain,ticks}, maxR, items:[{label,value,size,group,x,lp:'above'|'below'|'right'|'left',ldx,ldy}],
  //        groups:{key:{name,color}}, average:{value,label}, negZone, annotations:[{text,x,y,to:index,bend,side}] }
  EC.bubbleLollipop = function (host, cfg) {
    const s = svgIn(host);
    const L = 76, R = 12, T = 30, B = 10;
    const y = lin(cfg.y.domain[0], cfg.y.domain[1], s.H - B, T);
    const n = cfg.items.length, maxSize = Math.max(...cfg.items.map(d => d.size));
    const pad = Math.max(40, (cfg.maxR || 80) * 0.9);
    const x = i => L + pad + (s.W - L - R - 2 * pad) * (cfg.items[i].x !== undefined ? cfg.items[i].x : i / (n - 1));
    if (cfg.negZone !== false) el("rect", { x: L, y: y(0), width: s.W - L - R + 12, height: s.H - B - y(0), fill: "var(--zone)" }, s);
    yAxis(s, y, cfg.y.ticks, L);
    el("line", { x1: L, x2: s.W - R + 12, y1: y(0), y2: y(0), class: "tick" }, s);
    if (cfg.average) {
      const ay = y(cfg.average.value);
      el("line", { x1: 0, x2: s.W - R + 12, y1: ay, y2: ay, stroke: "var(--c-electric)", "stroke-width": 1.2, "stroke-opacity": .55 }, s);
      text(s, 2, ay - 12, cfg.average.label || "Average", "ann", "start");
    }
    const pts = cfg.items.map((d, i) => {
      const r = Math.sqrt(d.size / maxSize) * (cfg.maxR || 80);
      return { d, i, cx: x(i), cy: y(d.value), r, color: cssVar(cfg.groups[d.group].color) };
    });
    // largest first so small bubbles stay visible
    [...pts].sort((a, b) => b.r - a.r).forEach(p => {
      el("circle", { cx: p.cx, cy: p.cy, r: p.r, fill: p.color, "fill-opacity": .96 }, s);
    });
    pts.forEach(p => {
      el("line", { x1: p.cx, x2: p.cx, y1: y(0), y2: p.cy, stroke: p.color, "stroke-width": 2.6 }, s);
      el("line", { x1: p.cx, x2: p.cx, y1: p.cy, y2: p.cy + (p.d.value >= 0 ? 1 : -1) * Math.min(p.r * .45, 22), stroke: darken(p.color, .7), "stroke-width": 2.6 }, s);
    });
    pts.forEach(p => {
      const lp = p.d.lp || (p.d.value >= 0 ? "above" : "below"), lines = nLines(p.d.label);
      let tx = p.cx, ty, anc = "middle";
      if (lp === "above") ty = p.cy - p.r - 14 - (lines - 1) * 31;
      else if (lp === "below") ty = p.cy + p.r + 32;
      else if (lp === "right") { tx = p.cx + p.r + 14; ty = p.cy + 8 - (lines - 1) * 15; anc = "start"; }
      else { tx = p.cx - p.r - 14; ty = p.cy + 8 - (lines - 1) * 15; anc = "end"; }
      const inside = p.d.inside;
      const t = text(s, tx + (p.d.ldx || 0), (inside ? p.cy + 8 - (lines - 1) * 15 : ty) + (p.d.ldy || 0), p.d.label, "lbl", inside ? "middle" : anc, 31);
      if (inside) { t.setAttribute("x", p.cx); t.querySelectorAll("tspan").forEach(ts => ts.getAttribute("x") && ts.setAttribute("x", p.cx)); t.style.fill = "#fff"; }
    });
    (cfg.annotations || []).forEach(a => {
      text(s, a.x, a.y, a.text, "ann", a.anchor || "start", 31);
      const p = pts[a.to];
      const lines = nLines(a.text);
      const sx = a.sx !== undefined ? a.sx : a.x + 60, sy = a.sy !== undefined ? a.sy : a.y + (lines - 1) * 31 + 14;
      const ang = Math.atan2(sy - p.cy, sx - p.cx);
      curve(s, sx, sy, p.cx + Math.cos(ang) * (p.r + 8), p.cy + Math.sin(ang) * (p.r + 8), a.bend || 0.2, true);
    });
    return s;
  };

  // HTML legend of "pins" (circle on a stem) — used above the bubble lollipop.
  EC.pinLegend = function (host, groups, cols) {
    host.style.display = "grid";
    host.style.gridTemplateColumns = `repeat(${cols || 2}, max-content)`;
    host.style.columnGap = "34px"; host.style.rowGap = "10px";
    Object.values(groups).forEach(g => {
      const c = cssVar(g.color);
      host.insertAdjacentHTML("beforeend",
        `<div style="display:flex;align-items:center;gap:12px;font:400 24px var(--sans);color:var(--text)">
           <svg width="20" height="34" viewBox="0 0 20 34"><line x1="10" x2="10" y1="10" y2="32" stroke="${c}" stroke-width="2.4"/><circle cx="10" cy="10" r="9" fill="${c}"/></svg>${g.name}</div>`);
    });
  };

  // ---------- 3. Range bubble table (dark) ----------
  // cfg: { rows:[{label, base, lo, hi, cagr, total}], headers:{base,main,right}, fmt }
  EC.bubbleTable = function (host, cfg) {
    const s = svgIn(host);
    const fmt = cfg.fmt || (v => v === null || v === undefined ? "n/a" : v.toLocaleString("en-US"));
    const HDR = 96, colBase = s.W * 0.47, colMain = s.W * 0.66, txt = s.W * 0.66;
    const body = cfg.rows.filter(r => !r.total), total = cfg.rows.find(r => r.total);
    const maxV = Math.max(...body.map(r => Math.max(r.hi, r.base || 0)));
    const avail = s.H - HDR - (total ? 46 : 0);
    const rowH = k => body.map(r => Math.max(cfg.minRow || 40, 2 * k * Math.sqrt(r.hi / maxV) + 14));
    let lo = 1, hi = 400;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; rowH(m).reduce((a, b) => a + b, 0) > avail ? hi = m : lo = m; }
    const k = Math.min(lo, cfg.maxR || 200), hs = rowH(k);
    const R = v => k * Math.sqrt(v / maxV);
    const hdr = cfg.headers || {};
    if (hdr.base) text(s, colBase, 30, hdr.base, "hdr", "middle", 28);
    if (hdr.main) text(s, colMain, 30, hdr.main, "hdr", "middle", 28);
    if (hdr.right) text(s, s.W * 0.80, 30, hdr.right, "num", "start", 28);
    let yy = HDR;
    body.forEach((r, i) => {
      const h = hs[i], cy = yy + h / 2;
      if (i > 0) el("line", { x1: 0, x2: s.W, y1: yy, y2: yy, stroke: "var(--dark-rule)", "stroke-width": 1.2 }, s);
      text(s, 0, cy + 8, r.label, "lbl-b", "start");
      if (r.base) {
        const rb = R(r.base);
        el("circle", { cx: colBase, cy, r: Math.max(rb, 3), fill: "var(--c-electric)" }, s);
        if (rb > 34) text(s, colBase, cy + 8, fmt(r.base), "num", "middle").style.fill = "#fff";
        else text(s, colBase + Math.max(rb, 3) + 12, cy + 8, fmt(r.base), "num", "start");
      } else text(s, colBase + 12, cy + 8, "n/a", "num", "start");
      const rh = R(r.hi), rl = R(r.lo);
      el("circle", { cx: colMain, cy, r: rh, fill: "var(--dark-ring)" }, s);
      el("circle", { cx: colMain, cy, r: rl, fill: "var(--c-electric)" }, s);
      const range = `${fmt(r.lo)}–${fmt(r.hi)}`, cagr = r.cagr ? ` (${r.cagr})` : "";
      const twoLine = h >= 70;
      text(s, colMain + rh + 18, cy + (twoLine ? -6 : 8), twoLine ? range + "\n" + cagr.trim() : range + cagr, "num", "start", 30);
      yy += h;
    });
    if (total) {
      el("line", { x1: 0, x2: s.W, y1: yy, y2: yy, stroke: "var(--dark-rule)", "stroke-width": 1.2 }, s);
      text(s, 0, yy + 34, total.label, "lbl-b", "start");
      text(s, colBase, yy + 34, fmt(total.base), "lbl-b", "middle");
      text(s, colMain - 20, yy + 34, `${fmt(total.lo)}–${fmt(total.hi)}${total.cagr ? ` (${total.cagr})` : ""}`, "lbl-b", "start");
    }
    return s;
  };

  // ---------- 4. Dot-flow / bottleneck process ----------
  // Stages drawn as dot clusters inside a pale "bottle" that narrows where work slows down.
  // cfg: { types:{a:{name,color}, b:{name,color}},
  //        stages:[{label, n, b (count of type-b dots, placed on the right), clip (0–1, cut the disc's right side), w (relative width)}],
  //        neckAfter: index of the last wide stage, neckH (fraction of body height),
  //        arrows:[ 'right'|'both'|null per gap ], arrowColor:[color per gap],
  //        groups:[{text, from, to}] (caps labels under the bottle), legend:true }
  EC.dotFlow = function (host, cfg) {
    const s = svgIn(host);
    const types = cfg.types, st = cfg.stages, gaps = st.length - 1;
    const TOP = cfg.legend === false ? 20 : 70, LBL = 92, BOT = 80;
    const tot = st.reduce((a, d) => a + (d.w || 1), 0), gapW = cfg.gapW || 46;
    const tailW = cfg.tailArrow ? gapW : 0;
    const unit = (s.W - gapW * gaps - tailW) / tot;
    let acc = 0;
    const xs = st.map(d => { const w = (d.w || 1) * unit, c = acc + w / 2; acc += w + gapW; return { c, l: c - w / 2, r: c + w / 2, w }; });
    const bodyT = TOP + LBL, maxBodyH = s.H - BOT - bodyT;
    const Rfit = Math.min(maxBodyH * 0.45, Math.max(...st.map((d, i) => xs[i].w)) * 0.48);
    const bodyH = Math.min(maxBodyH, Rfit * 2 / 0.84), bodyB = bodyT + bodyH, cy = bodyT + bodyH / 2;
    const neckH = bodyH * (cfg.neckH || 0.28);
    // bottle
    const nk = cfg.neckAfter !== undefined ? cfg.neckAfter : 1;
    const xN = xs[nk].r + gapW * 0.35, xN2 = xs[nk + 1] ? xs[nk + 1].l + gapW * 0.1 : xN + 40;
    const rad = Math.min(36, bodyH * 0.12), nT = cy - neckH / 2, nB = cy + neckH / 2;
    const d = `M0,${bodyT} L${xN - rad},${bodyT} Q${xN},${bodyT} ${xN},${bodyT + rad}
      L${xN},${nT - rad} Q${xN},${nT} ${Math.min(xN2, xN + rad * 1.4)},${nT} L${s.W},${nT} L${s.W},${nB}
      L${Math.min(xN2, xN + rad * 1.4)},${nB} Q${xN},${nB} ${xN},${nB + rad} L${xN},${bodyB - rad} Q${xN},${bodyB} ${xN - rad},${bodyB} L0,${bodyB} Z`;
    el("path", { d, fill: "var(--zone)" }, s);
    // dot size: largest cluster fills ~88% of body height
    const maxN = Math.max(...st.map(d => d.n));
    const Rmax = Rfit, dotR = cfg.dotR || Math.max(2.6, Rmax / Math.sqrt(maxN) * 0.36);
    const GA = Math.PI * (3 - Math.sqrt(5));
    st.forEach((stg, i) => {
      const R = Rmax * Math.sqrt(stg.n / maxN), k = R / Math.sqrt(stg.n);
      let pts = [];
      for (let j = 0; j < stg.n; j++) { const r = k * Math.sqrt(j + 0.5), a = j * GA; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      if (stg.clip) pts = pts.filter(p => p[0] <= R * (1 - 2 * stg.clip));
      pts.sort((p, q) => p[0] - q[0]);
      const nb = Math.min(stg.b || 0, pts.length);
      // centre clipped clusters in their column
      const minX = Math.min(...pts.map(p => p[0])), maxX = Math.max(...pts.map(p => p[0])), off = -(minX + maxX) / 2;
      pts.forEach((p, j) => {
        const isB = j >= pts.length - nb;
        el("circle", { cx: (xs[i].c + p[0] + off).toFixed(1), cy: (cy + p[1]).toFixed(1), r: dotR, fill: cssVar(isB ? types.b.color : types.a.color) }, s);
      });
      text(s, xs[i].c, TOP + LBL - 30 - (nLines(stg.label) - 1) * 31, stg.label, "lbl", "middle", 31);
    });
    // arrows between stages
    arrowDefs(s);
    (cfg.arrows || []).forEach((kind, i) => {
      if (!kind || i >= gaps) return;
      const x1 = xs[i].r + 6, x2 = xs[i + 1].l - 6, col = cssVar((cfg.arrowColor || [])[i] || "var(--ink)");
      const ln = el("line", { x1, x2, y1: cy, y2: cy, stroke: col, "stroke-width": 1.3, "marker-end": "url(#ec-arrow)" }, s);
      if (kind === "both") ln.setAttribute("marker-start", "url(#ec-arrow)");
    });
    if (cfg.tailArrow) {
      const x1 = xs[gaps].r + 6;
      el("line", { x1, x2: s.W - 4, y1: cy, y2: cy, stroke: "var(--ink)", "stroke-width": 1.3, "marker-end": "url(#ec-arrow)" }, s);
    }
    (cfg.groups || []).forEach(g => {
      const x = (xs[g.from].l + xs[g.to].r) / 2;
      text(s, x, bodyB + 62, g.text, "caps", "middle");
    });
    if (cfg.legend !== false) {
      let lx = s.W;
      [types.b, types.a].forEach(t => {
        const tt = text(s, lx, 30, t.name, "leg", "end"); const w = tt.getComputedTextLength();
        el("circle", { cx: lx - w - 14, cy: 22, r: 7, fill: cssVar(t.color) }, s);
        lx -= w + 50;
      });
    }
    return s;
  };

  // ---------- 5. Four-set Venn (2×2 overlapping circles) ----------
  // cfg: { sets:[{label, color, textColor}] ×4 in order TL, TR, BL, BR; center:{label}; r (fraction of min side), spread (0–1) }
  EC.venn4 = function (host, cfg) {
    const s = svgIn(host);
    const S = Math.min(s.W, s.H), r = S * (cfg.r || 0.31), dd = r * (cfg.spread || 0.62);
    const cx = s.W / 2, cy = s.H / 2;
    const pos = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
    const g = el("g", { style: "isolation:isolate" }, s);
    cfg.sets.forEach((st, i) => {
      el("circle", { cx: cx + pos[i][0] * dd, cy: cy + pos[i][1] * dd, r, fill: cssVar(st.color), "fill-opacity": st.opacity || 0.92, style: "mix-blend-mode:multiply" }, g);
    });
    cfg.sets.forEach((st, i) => {
      el("circle", { cx: cx + pos[i][0] * dd, cy: cy + pos[i][1] * dd, r, fill: "none", stroke: "#fff", "stroke-width": 1.6, "stroke-opacity": .9 }, s);
    });
    cfg.sets.forEach((st, i) => {
      const t = text(s, cx + pos[i][0] * (dd + r * (cfg.labelOut || 0.42)), cy + pos[i][1] * (dd + r * (cfg.labelUp || 0.26)) + 8, st.label, "venn", "middle");
      t.style.fill = st.textColor || "#fff";
    });
    if (cfg.center) {
      const cr = cfg.center.r || r * 0.3;
      el("circle", { cx, cy, r: cr, fill: cssVar(cfg.center.color || "#0B1A6E"), stroke: "#fff", "stroke-width": 1.6 }, s);
      text(s, cx, cy + 9, cfg.center.label, "venn", "middle").style.fill = "#fff";
    }
    // keep labels inside the drawing area
    s.querySelectorAll('text.venn').forEach(t => { const b = t.getBBox(); if (b.x < 2) t.setAttribute('x', +t.getAttribute('x') + (2 - b.x)); if (b.x + b.width > s.W - 2) t.setAttribute('x', +t.getAttribute('x') - (b.x + b.width - s.W + 2)); });
    return s;
  };

  // ---------- 6. Column chart (with optional projection segment + growth bracket) ----------
  // cfg: { y:{domain,ticks}, bars:[{value, ext?, color?}], xLabels:[…same length, '' to hide],
  //        color, extColor, extLabel, bracket:{from,to,text}, barW (0–1) }
  EC.barChart = function (host, cfg) {
    const s = svgIn(host);
    const L = 44, R = 6, T = cfg.bracket ? 74 : 14, B = 46;
    const y = lin(cfg.y.domain[0], cfg.y.domain[1], s.H - B, T);
    yAxis(s, y, cfg.y.ticks, L, null, { cls: "ax-s" });
    const n = cfg.bars.length, band = (s.W - L - R) / n, bw = band * (cfg.barW || 0.7);
    const bx = i => L + band * i + (band - bw) / 2, base = y(cfg.y.domain[0]);
    cfg.bars.forEach((b, i) => {
      el("rect", { x: bx(i), y: y(b.value), width: bw, height: base - y(b.value), fill: cssVar(b.color || cfg.color || "--c-indigo") }, s);
      if (b.ext) el("rect", { x: bx(i), y: y(b.value + b.ext), width: bw, height: y(b.value) - y(b.value + b.ext), fill: cssVar(cfg.extColor || "--c-electric") }, s);
    });
    el("line", { x1: L, x2: s.W - R, y1: base, y2: base, class: "tick" }, s);
    (cfg.xLabels || []).forEach((t, i) => { if (t) text(s, bx(i) + bw / 2, base + 34, t, "ax-s", "middle"); });
    const last = cfg.bars.length - 1;
    if (cfg.extLabel && cfg.bars[last].ext) {
      const b = cfg.bars[last];
      text(s, bx(last) - 12, y(b.value + b.ext / 2) - 4, cfg.extLabel, "lbl-s", "end");
    }
    if (cfg.bracket) {
      const br = cfg.bracket, top = i => y(cfg.bars[i].value + (cfg.bars[i].ext || 0));
      const yb = 22, x1 = bx(br.from) + bw / 2, x2 = bx(br.to) + bw / 2;
      arrowDefs(s);
      el("path", { d: `M${x1},${top(br.from) - 2} L${x1},${yb} L${x2},${yb} L${x2},${top(br.to) - 6}`, fill: "none", stroke: "var(--muted)", "stroke-width": 1.2, "marker-end": "url(#ec-arrow)" }, s);
      text(s, (x1 + x2) / 2, yb + 30, br.text, "ann", "middle");
    }
    return s;
  };

  // ---------- 7. 100% stacked columns ----------
  // cfg: { bars:[value % …], xLabels, color, rest }
  EC.stacked100 = function (host, cfg) {
    const s = svgIn(host);
    const L = 56, R = 6, T = cfg.top || 74, B = 46;
    const y = lin(0, 100, s.H - B, T);
    yAxis(s, y, cfg.ticks || [0, 20, 40, 60, 80, 100], L, null, { cls: "ax-s" });
    const n = cfg.bars.length, band = (s.W - L - R) / n, bw = band * (cfg.barW || 0.7);
    const bx = i => L + band * i + (band - bw) / 2;
    cfg.bars.forEach((v, i) => {
      el("rect", { x: bx(i), y: y(100), width: bw, height: y(0) - y(100), fill: cssVar(cfg.rest || "--c-grey2") }, s);
      el("rect", { x: bx(i), y: y(v), width: bw, height: y(0) - y(v), fill: cssVar(cfg.color || "--c-indigo") }, s);
    });
    el("line", { x1: L, x2: s.W - R, y1: y(0), y2: y(0), class: "tick" }, s);
    (cfg.xLabels || []).forEach((t, i) => { if (t) text(s, bx(i) + bw / 2, y(0) + 34, t, "ax-s", "middle"); });
    return s;
  };

  // ---------- 8. Donut rows (one ring per category, value in the middle, optional pill column) ----------
  // cfg: { rows:[{label, value (0–100), pill}], pillHeader:"**2025 total**\n**sales,** $ billion", color, track }
  EC.donutRows = function (host, cfg) {
    const s = svgIn(host);
    const H0 = cfg.pillHeader ? 74 : 0, rows = cfg.rows, rowH = (s.H - H0 - 30) / rows.length;
    const R = Math.min(rowH * 0.42, s.W * 0.18), th = R * 0.27;
    const cxD = s.W * (cfg.donutX || 0.5), cxP = s.W - 40;
    if (cfg.pillHeader) text(s, s.W, 24, cfg.pillHeader, "hdr-m", "end", 28);
    rows.forEach((r, i) => {
      const cy = H0 + rowH * i + rowH / 2, rr = R - th / 2, C = 2 * Math.PI * rr;
      el("circle", { cx: cxD, cy, r: rr, fill: "none", stroke: cssVar(cfg.track || "--c-grey2"), "stroke-width": th }, s);
      el("circle", { cx: cxD, cy, r: rr, fill: "none", stroke: cssVar(cfg.color || "--c-indigo"), "stroke-width": th,
        "stroke-dasharray": `${C * r.value / 100} ${C}`, transform: `rotate(-90 ${cxD} ${cy})` }, s);
      text(s, cxD, cy + 8, String(r.value), "num-b", "middle");
      const lines = nLines(r.label);
      text(s, 0, cy + 8 - (lines - 1) * 14.5, r.label, "lbl-s", "start", 29);
      if (r.pill !== undefined) {
        const w = 76, h = 38;
        el("rect", { x: cxP - w / 2, y: cy - h / 2, width: w, height: h, rx: h / 2, fill: "#fff", stroke: "var(--rule)", "stroke-width": 1.4 }, s);
        text(s, cxP, cy + 8, String(r.pill), "num-m", "middle");
      }
    });
    return s;
  };

  // ---------- 9. Clock pie (time split shown as a dial; segment radius can encode emphasis) ----------
  // cfg: { segments:[{from, to (0–1 clockwise from 12 o'clock), color, r (0–1, default 1)}], ticks: 32,
  //        labels:[{text, seg, at:'tr'|'bl', angle (0–1 position on the dial for the leader)}], gap, corner }
  EC.clockPie = function (host, cfg) {
    const s = svgIn(host);
    const LBL = cfg.labelBlock || 110;
    const Rmax = Math.min(s.W * 0.40, (s.H - 2 * LBL) / 2), cx = s.W * (cfg.cx || 0.47), cy = s.H / 2;
    const g = cfg.gap || 5, cr = cfg.corner || 6, TAU = Math.PI * 2;
    const pt = (a, r) => [cx + r * Math.sin(a * TAU), cy - r * Math.cos(a * TAU)];
    cfg.segments.forEach(sg => {
      const rs = Rmax * (sg.r || 1) - cr, span = (sg.to - sg.from) * TAU, half = span / 2;
      const inset = g + cr, apexD = inset / Math.sin(Math.min(half, Math.PI - 0.0001) > Math.PI / 2 ? Math.PI - half : half);
      const mid = (sg.from + sg.to) / 2, apex = pt(mid, Math.abs(apexD));
      const da = (inset / rs) / TAU, a0 = sg.from + da, a1 = sg.to - da;
      const p0 = pt(a0, rs), p1 = pt(a1, rs), large = (a1 - a0) > 0.5 ? 1 : 0;
      const col = cssVar(sg.color);
      el("path", { d: `M${apex[0]},${apex[1]} L${p0[0]},${p0[1]} A${rs},${rs} 0 ${large} 1 ${p1[0]},${p1[1]} Z`,
        fill: col, stroke: col, "stroke-width": cr * 2, "stroke-linejoin": "round" }, s);
      const N = cfg.ticks || 32;
      for (let k = 0; k < N; k++) {
        const a = k / N, m = 0.025, rel = ((a - sg.from) % 1 + 1) % 1;
        if (rel < m || rel > (sg.to - sg.from) - m) continue;
        const r0 = Rmax * (sg.r || 1) * 0.70, r1 = Rmax * (sg.r || 1) * 0.80, q0 = pt(a, r0), q1 = pt(a, r1);
        el("line", { x1: q0[0], y1: q0[1], x2: q1[0], y2: q1[1], stroke: "#fff", "stroke-opacity": .72, "stroke-width": 1.6, "stroke-linecap": "round" }, s);
      }
    });
    (cfg.labels || []).forEach(lb => {
      const sg = cfg.segments[lb.seg], rs = Rmax * (sg.r || 1) + 10, P = pt(lb.angle, rs);
      const lines = nLines(lb.text), lh = 44;
      if (lb.at === "tr") {
        const xV = s.W - 18, t = text(s, s.W, 34, lb.text, "lbl-l", "end", lh);
        const yTop = 34 + (lines - 1) * lh + 26, E = [xV, P[1] - (xV - P[0]) * 0.5];
        el("path", { d: `M${xV},${yTop} L${E[0]},${E[1]} L${P[0]},${P[1]}`, class: "leader" }, s);
      } else {
        const xV = 18, yBase = s.H - 10 - (lines - 1) * lh;
        text(s, 0, yBase, lb.text, "lbl-l", "start", lh);
        const E = [xV, P[1] + (P[0] - xV) * 0.5];
        el("path", { d: `M${P[0]},${P[1]} L${E[0]},${E[1]} L${xV},${yBase - 44}`, class: "leader" }, s);
      }
    });
    return s;
  };

  // ---------- 10. Arc system (centre → ring of drivers → band → outcome circles → outer arc with group labels) ----------
  // cfg: { center:{label}, ring:[labels…], band:{label}, outcomes:{label, items:[{label, color, textColor}]},
  //        outer:[{text, at (0–1 along the outer arc, left→bottom→right), bold}], feedback:"Feedback", span:[deg0, deg1] }
  EC.arcSystem = function (host, cfg) {
    const s = svgIn(host);
    // geometry in base units (≈px at scale 1), then scaled to fit the box
    const U = { c: 112, r0: 120, r1: 180, lab: 218, b0: 232, b1: 292 };
    const items = cfg.outcomes.items, n = items.length;
    const sp = cfg.span || [192, -12], d2r = Math.PI / 180;
    const dA = Math.abs(sp[0] - sp[1]) / (n - 1) * d2r, f = cfg.circleFill || 0.5;
    U.o = (U.b1 + 62) / (1 - 2 * Math.sin(dA / 2) * f);
    U.oc = 2 * U.o * Math.sin(dA / 2) * f;
    U.line = U.o + U.oc + 24; U.olab = U.line + 33;
    const topY = Math.max(U.o * Math.sin(Math.max(sp[0] - 180, -sp[1]) * d2r) + U.oc, U.c) + 70;
    const halfW = U.olab + 30, hTot = topY + U.olab + 10;
    const k = Math.min(s.W / (2 * halfW), s.H / hTot);
    const cx = s.W / 2, cy = topY * k + Math.max(0, (s.H - hTot * k) * 0.5);
    const P = (r, deg) => [cx + r * k * Math.cos(deg * d2r), cy + r * k * Math.sin(deg * d2r)];
    const arcD = (r, a0, a1, sweep) => { const p0 = P(r, a0), p1 = P(r, a1); return `M${p0[0]},${p0[1]} A${r * k},${r * k} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} ${sweep} ${p1[0]},${p1[1]}`; };
    const defs = el("defs", {}, s);
    let pid = 0;
    const onArc = (r, a0, a1, str, cls, offset, fill) => {
      const id = "ecarc" + (++pid);
      el("path", { id, d: arcD(r, a0, a1, a0 > a1 ? 0 : 1), fill: "none" }, defs);
      const t = el("text", { class: cls, "text-anchor": "middle" }, s);
      const tp = el("textPath", { href: "#" + id, startOffset: offset }, t);
      tp.textContent = str; if (fill) t.style.fill = fill;
      return t;
    };
    const ringCol = cssVar(cfg.ringColor || "--c-indigo"), bandCol = cssVar(cfg.band.color || "--c-electric");
    // outer arc + group labels + ticks
    const oa0 = sp[0] - 3, oa1 = sp[1] + 3;
    el("path", { d: arcD(U.line, oa0, oa1, 0), fill: "none", stroke: "var(--c-sky)", "stroke-width": 1.3 }, s);
    (cfg.outer || []).forEach(o => onArc(U.line + 33, oa0, oa1, o.text, o.bold ? "arc-b" : "arc", (o.at * 100) + "%"));
    (cfg.outerTicks || []).forEach(a => { const p = P(U.line - 5, a), q = P(U.line + 5, a); el("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: "var(--c-sky)", "stroke-width": 1.3 }, s); });
    // outcome circles
    items.forEach((it, i) => {
      const a = sp[0] + (sp[1] - sp[0]) * i / (n - 1), p = P(U.o, a);
      el("circle", { cx: p[0], cy: p[1], r: U.oc * k, fill: cssVar(it.color || "#4FA8EA"), stroke: "#fff", "stroke-width": 2.5 }, s);
      const t = text(s, p[0], p[1] + 7 - (nLines(it.label) - 1) * 13, it.label, "circ", "middle", 26);
      t.style.fill = it.textColor || "#0A1B2C";
    });
    if (cfg.outcomes.label) text(s, cx, cy + (U.b1 + 46) * k, cfg.outcomes.label, "caps-b", "middle");
    // band: half annulus with short upward stubs, notch arrow at the bottom
    const stub = 46, xb1L = P(U.b1, 180)[0], xb1R = P(U.b1, 0)[0], xb0L = P(U.b0, 180)[0], xb0R = P(U.b0, 0)[0];
    el("path", { d: `M${xb1L},${cy - stub * k} L${xb1L},${cy} A${U.b1 * k},${U.b1 * k} 0 0 0 ${xb1R},${cy} L${xb1R},${cy - stub * k}
      L${xb0R},${cy - stub * k} L${xb0R},${cy} A${U.b0 * k},${U.b0 * k} 0 0 1 ${xb0L},${cy} L${xb0L},${cy - stub * k} Z`, fill: bandCol }, s);
    const bt = P(U.b1 - 1, 90);
    el("path", { d: `M${bt[0] - 12 * k},${bt[1]} L${bt[0] + 12 * k},${bt[1]} L${bt[0]},${bt[1] + 12 * k} Z`, fill: bandCol }, s);
    onArc((U.b0 + U.b1) / 2 + 9, 180, 0, cfg.band.label, "band", "50%", "#fff");
    // ring segments (lower half annulus) with labels just outside
    const m = cfg.ring.length, segA = 180 / m;
    cfg.ring.forEach((lab, i) => {
      const a0 = 180 - i * segA, a1 = a0 - segA;
      const q0 = P(U.r1, a0), q1 = P(U.r1, a1), q2 = P(U.r0, a1), q3 = P(U.r0, a0);
      el("path", { d: `M${q0[0]},${q0[1]} A${U.r1 * k},${U.r1 * k} 0 0 0 ${q1[0]},${q1[1]} L${q2[0]},${q2[1]} A${U.r0 * k},${U.r0 * k} 0 0 1 ${q3[0]},${q3[1]} Z`,
        fill: ringCol, stroke: "#fff", "stroke-width": 1.4 }, s);
      onArc(U.lab, a0, a1, lab, "ring", "50%");
    });
    // direction markers at segment boundaries, pointing outward
    for (let i = 1; i < m; i++) {
      const a = 180 - i * segA, c = P(U.r1 + 11, a), ang = a * d2r, sz = 7 * k, ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux;
      el("path", { d: `M${c[0] + ux * sz},${c[1] + uy * sz} L${c[0] - ux * sz * .6 + vx * sz * .85},${c[1] - uy * sz * .6 + vy * sz * .85} L${c[0] - ux * sz * .6 - vx * sz * .85},${c[1] - uy * sz * .6 - vy * sz * .85} Z`, fill: ringCol }, s);
    }
    // centre
    el("circle", { cx, cy, r: U.c * k, fill: "var(--ink)", stroke: "#fff", "stroke-width": 4 }, s);
    text(s, cx, cy + 8 - (nLines(cfg.center.label) - 1) * 15.5, cfg.center.label, "ctr", "middle", 31).style.fill = "#fff";
    // scale type with the drawing so labels keep their proportion to the shapes
    const fs = Math.max(0.74, Math.min(1, k * 1.12));
    s.querySelectorAll("text").forEach(t => { t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * fs).toFixed(1) + "px"; });
    s.querySelectorAll("text.circ tspan, text.ctr tspan").forEach(ts => { const dy = ts.getAttribute("dy"); if (dy && +dy) ts.setAttribute("dy", (+dy * fs).toFixed(1)); });
    // feedback brackets (drawn last, above everything)
    if (cfg.feedback) {
      arrowDefs(s);
      const yF = cy - (topY - 34) * k;
      [[oa0, -1], [oa1, 1]].forEach(([a, side]) => {
        const p = P(U.line, a), xEnd = cx + side * (U.b0 - 18) * k, yEnd = cy - (stub + 10) * k;
        el("path", { d: `M${p[0]},${p[1]} L${p[0]},${yF} L${xEnd + side * 40 * k},${yF} L${xEnd},${yEnd}`,
          fill: "none", stroke: "var(--c-sky)", "stroke-width": 1.3, "marker-end": "url(#ec-arrow)" }, s);
        text(s, p[0] - side * 6, yF - 14, cfg.feedback, "fb", side < 0 ? "start" : "end");
      });
    }
    return s;
  };

  // ---------- 11. Radial converging-arcs principles diagram ----------
  // Numbered outer arcs with crisp inward radial arrows converging on a central hub (icon or label).
  // cfg: {
  //   sideTitle?: "Five principles\nfor designing...",
  //   center: { icon?: 'brain'|'network'|'layers'|'compass'|'globe'|'shield'|'growth'|'target'|'<svg...>', label?: string, color?: string },
  //   accent?: "--c-indigo",
  //   items: [{ title: "Bold\nheading", desc: "Short\nsupporting copy", dx?: 0, dy?: 0 }], // 3–6 items
  //   startAngle?: -90, gapDeg?: 18, radiusRatio?: 0.37, textRadius?: 0.57
  // }
  const RP_ICONS = {
    brain: `<g fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
      <path d="M48,16 C40,14 31,18 28,25 C20,26 15,34 17,42 C12,47 13,57 19,62 C18,71 25,79 34,79 C38,85 45,86 48,82 L48,16 Z"/>
      <path d="M52,16 C60,14 69,18 72,25 C80,26 85,34 83,42 C88,47 87,57 81,62 C82,71 75,79 66,79 C62,85 55,86 52,82 L52,16 Z"/>
      <path d="M48,26 L38,26 L33,31 M48,37 L34,37 L27,43 M48,49 L31,49 L25,55 M48,61 L35,61 L29,67 M48,72 L39,72"/>
      <path d="M36,20 L36,26 M26,33 L32,33 M22,47 L29,47 M39,55 L39,61 M35,67 L35,76"/>
      <path d="M52,26 L62,26 L67,31 M52,37 L66,37 L73,43 M52,49 L69,49 L75,55 M52,61 L65,61 L71,67 M52,72 L61,72"/>
      <path d="M64,20 L64,26 M74,33 L68,33 M78,47 L71,47 M61,55 L61,61 M65,67 L65,76"/>
      <circle cx="31.5" cy="32.5" r="2" fill="#fff"/><circle cx="25.5" cy="44.5" r="2" fill="#fff"/>
      <circle cx="23.5" cy="56.5" r="2" fill="#fff"/><circle cx="27.5" cy="68.5" r="2" fill="#fff"/><circle cx="37.5" cy="72" r="2" fill="#fff"/>
      <circle cx="68.5" cy="32.5" r="2" fill="#fff"/><circle cx="74.5" cy="44.5" r="2" fill="#fff"/>
      <circle cx="76.5" cy="56.5" r="2" fill="#fff"/><circle cx="72.5" cy="68.5" r="2" fill="#fff"/><circle cx="62.5" cy="72" r="2" fill="#fff"/>
    </g>`,
    network: `<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="10"/><circle cx="50" cy="50" r="29" stroke-dasharray="4 5" stroke-opacity="0.65"/>
      <line x1="50" y1="40" x2="50" y2="21"/><line x1="50" y1="60" x2="50" y2="79"/>
      <line x1="58.7" y1="45" x2="75" y2="35.5"/><line x1="41.3" y1="55" x2="25" y2="64.5"/>
      <line x1="58.7" y1="55" x2="75" y2="64.5"/><line x1="41.3" y1="45" x2="25" y2="35.5"/>
      <circle cx="50" cy="17" r="4.5" fill="#16217A"/><circle cx="50" cy="83" r="4.5" fill="#16217A"/>
      <circle cx="78.5" cy="33.5" r="4.5" fill="#16217A"/><circle cx="21.5" cy="66.5" r="4.5" fill="#16217A"/>
      <circle cx="78.5" cy="66.5" r="4.5" fill="#16217A"/><circle cx="21.5" cy="33.5" r="4.5" fill="#16217A"/>
      <circle cx="50" cy="50" r="3.2" fill="#fff"/>
    </g>`,
    layers: `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <polygon points="50,18 82,34 50,50 18,34"/>
      <polyline points="18,50 50,66 82,50"/>
      <polyline points="18,66 50,82 82,66"/>
    </g>`,
    compass: `<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="34"/>
      <line x1="50" y1="16" x2="50" y2="23"/><line x1="50" y1="77" x2="50" y2="84"/>
      <line x1="16" y1="50" x2="23" y2="50"/><line x1="77" y1="50" x2="84" y2="50"/>
      <polygon points="65,35 55,55 35,65 45,45"/>
      <circle cx="50" cy="50" r="3" fill="#fff"/>
    </g>`,
    globe: `<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="33"/>
      <ellipse cx="50" cy="50" rx="15" ry="33"/>
      <line x1="17" y1="50" x2="83" y2="50"/>
      <path d="M23,32 Q50,39 77,32"/><path d="M23,68 Q50,61 77,68"/>
    </g>`,
    shield: `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50,16 L78,26 L78,49 C78,67 65,78 50,85 C35,78 22,67 22,49 L22,26 Z"/>
      <polyline points="38,51 46,59 64,41"/>
    </g>`,
    growth: `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      <line x1="20" y1="76" x2="80" y2="76"/>
      <rect x="25" y="57" width="11" height="19" rx="1.5"/>
      <rect x="44.5" y="45" width="11" height="31" rx="1.5"/>
      <rect x="64" y="33" width="11" height="43" rx="1.5"/>
      <polyline points="24,42 48,30 74,20"/>
      <polyline points="64,18 74,20 71,30"/>
    </g>`,
    target: `<g fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="50" cy="50" r="33"/><circle cx="50" cy="50" r="21"/><circle cx="50" cy="50" r="9"/>
      <circle cx="50" cy="50" r="2.8" fill="#fff"/>
      <line x1="50" y1="11" x2="50" y2="20"/><line x1="50" y1="80" x2="50" y2="89"/>
      <line x1="11" y1="50" x2="20" y2="50"/><line x1="80" y1="50" x2="89" y2="50"/>
    </g>`
  };

  EC.radialPrinciples = function (host, cfg) {
    const s = svgIn(host);
    const items = cfg.items || [], n = items.length;
    const accent = cssVar(cfg.accent || "--c-indigo");
    const hubColor = cssVar((cfg.center && cfg.center.color) || cfg.accent || "--c-indigo");
    const hasSide = Boolean(cfg.sideTitle);

    // Optional left-side bold kicker block
    if (hasSide) {
      text(s, 4, cfg.sideY || 68, cfg.sideTitle, "rp-side", "start", 40);
    }

    // Wheel geometry: right-shifted when sideTitle is present, centered otherwise
    const cx = hasSide ? s.W * (cfg.cx || 0.61) : s.W * 0.5;
    const cy = s.H * (cfg.cy || 0.515);
    const pad = 38;
    const maxR = hasSide
      ? Math.min(s.W - cx - pad, cy - pad, s.H - cy - pad)
      : Math.min(cx - pad, s.W - cx - pad, cy - pad, s.H - cy - pad);
    const Rout = Math.min(maxR, cfg.maxR || 365);
    const Rin = Rout * (cfg.radiusRatio || 0.35);
    const rBadge = Math.max(25, Math.min(32, Rout * 0.092));
    const tipGap = Math.max(12, Rout * 0.042);
    const headLen = Math.max(18, Rout * 0.064);
    const headHalfW = headLen * 0.52;

    const d2r = Math.PI / 180;
    const P = (r, deg) => [cx + r * Math.cos(deg * d2r), cy + r * Math.sin(deg * d2r)];
    const step = 360 / n;
    const startAngle = cfg.startAngle !== undefined ? cfg.startAngle : -90;
    const gapDeg = cfg.gapDeg !== undefined ? cfg.gapDeg : Math.min(20, Math.max(13, step * 0.24));

    // Scale sector typography gently if N >= 6 or wheel is compact
    const scaleT = Math.min(1, Rout / 345) * (n >= 6 ? 0.88 : 1);
    const ttlFs = +(19.5 * scaleT).toFixed(1), ttlLh = +(24.5 * scaleT).toFixed(1);
    const dscFs = +(18 * scaleT).toFixed(1), dscLh = +(23 * scaleT).toFixed(1);

    // 1. Draw outer arcs + crisp inward radial arrows
    items.forEach((it, i) => {
      const mid = startAngle + i * step;
      const rayPrev = mid - step / 2;
      const rayEnd = mid + step / 2;
      const aBadge = rayPrev + gapDeg;

      const pStart = P(Rout, aBadge);
      const pCorner = P(Rout, rayEnd);
      const pShaftEnd = P(Rin + tipGap + headLen * 0.72, rayEnd);
      const large = (rayEnd - aBadge) > 180 ? 1 : 0;

      // Single continuous path for outer arc + sharp corner + radial shaft
      el("path", {
        d: `M${pStart[0].toFixed(2)},${pStart[1].toFixed(2)} A${Rout.toFixed(2)},${Rout.toFixed(2)} 0 ${large} 1 ${pCorner[0].toFixed(2)},${pCorner[1].toFixed(2)} L${pShaftEnd[0].toFixed(2)},${pShaftEnd[1].toFixed(2)}`,
        fill: "none", stroke: accent, "stroke-width": 2.3, "stroke-linejoin": "miter", "stroke-linecap": "butt"
      }, s);

      // Filled triangular arrowhead pointing radially inward toward (cx, cy)
      const rad = rayEnd * d2r;
      const ux = -Math.cos(rad), uy = -Math.sin(rad); // unit inward vector
      const vx = -uy, vy = ux;                       // perpendicular vector
      const tip = P(Rin + tipGap, rayEnd);
      const baseC = [tip[0] - ux * headLen, tip[1] - uy * headLen];
      const w1 = [baseC[0] + vx * headHalfW, baseC[1] + vy * headHalfW];
      const w2 = [baseC[0] - vx * headHalfW, baseC[1] - vy * headHalfW];
      el("path", {
        d: `M${tip[0].toFixed(2)},${tip[1].toFixed(2)} L${w1[0].toFixed(2)},${w1[1].toFixed(2)} L${w2[0].toFixed(2)},${w2[1].toFixed(2)} Z`,
        fill: accent
      }, s);
    });

    // 2. Draw numbered badges on top of arc start points
    items.forEach((it, i) => {
      const mid = startAngle + i * step;
      const aBadge = mid - step / 2 + gapDeg;
      const bp = P(Rout, aBadge);
      el("circle", { cx: bp[0].toFixed(2), cy: bp[1].toFixed(2), r: rBadge.toFixed(1), fill: accent, class: "rp-badge" }, s);
      const num = text(s, bp[0], bp[1] + rBadge * 0.34, String(it.num !== undefined ? it.num : i + 1), "rp-num", "middle");
      num.style.fill = "#fff";
      num.style.fontSize = (rBadge * 0.94).toFixed(1) + "px";
    });

    // 3. Draw central hub circle + crisp white line-art icon (or white centered label)
    el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: Rin.toFixed(2), fill: hubColor, class: "rp-hub" }, s);
    const ctr = cfg.center || {};
    if (ctr.icon) {
      const raw = ctr.icon.trim().startsWith("<") ? ctr.icon : (RP_ICONS[ctr.icon] || RP_ICONS.network);
      const iconSpan = Rin * (ctr.label ? 1.18 : 1.56);
      const gIcon = el("g", {
        transform: `translate(${(cx - iconSpan / 2).toFixed(2)},${(cy - iconSpan / 2 - (ctr.label ? Rin * 0.16 : 0)).toFixed(2)}) scale(${(iconSpan / 100).toFixed(4)})`
      }, s);
      gIcon.innerHTML = raw;
      if (ctr.label) {
        const lt = text(s, cx, cy + Rin * 0.52, ctr.label, "rp-ctr", "middle", 26);
        lt.style.fill = "#fff"; lt.style.fontSize = (20 * scaleT).toFixed(1) + "px";
      }
    } else if (ctr.label) {
      const lines = nLines(ctr.label), lh = 30 * scaleT;
      const lt = text(s, cx, cy + 8 - (lines - 1) * lh / 2, ctr.label, "rp-ctr", "middle", lh);
      lt.style.fill = "#fff"; lt.style.fontSize = (25 * scaleT).toFixed(1) + "px";
    }

    // 4. Draw sector copy (bold heading + description) centered cleanly inside each wedge
    const rTextBase = Rin + (Rout - Rin) * (cfg.textRadius || 0.545);
    const angleBias = cfg.textAngleBias !== undefined ? cfg.textAngleBias : 4;
    items.forEach((it, i) => {
      const mid = startAngle + i * step + angleBias;
      const rad = mid * d2r;
      // Lateral wedges have wider horizontal boxes; tuck slightly inward so corners stay well inside the outer arc
      const rUse = rTextBase - Math.abs(Math.cos(rad)) * (Rout * 0.045);
      const pt = P(rUse, mid);
      const tx = pt[0] + (it.dx || 0);
      const ty = pt[1] + (it.dy || 0);

      const tLines = it.title ? String(it.title).split("\n") : [];
      const dLines = it.desc ? String(it.desc).split("\n") : [];
      const gapBetween = (tLines.length && dLines.length) ? 6 * scaleT : 0;
      const totalH = tLines.length * ttlLh + gapBetween + dLines.length * dscLh;
      let curY = ty - totalH / 2 + ttlLh * 0.78;

      const grp = el("g", {}, s);
      if (tLines.length) {
        const tt = text(grp, tx, curY, it.title, "rp-ttl", "middle", ttlLh);
        tt.style.fontSize = ttlFs + "px";
        curY += (tLines.length - 1) * ttlLh + gapBetween + dscLh;
      }
      if (dLines.length) {
        const dt = text(grp, tx, curY, it.desc, "rp-dsc", "middle", dscLh);
        dt.style.fontSize = dscFs + "px";
      }

      // Two-sided clearance optimizer: keep text comfortably between inner hub (Rin + 14) and outer arc (Rout - 16)
      if (!it.dx && !it.dy) {
        const bb = grp.getBBox();
        const ux = Math.cos(rad), uy = Math.sin(rad);
        const evalShift = sh => {
          const x0 = bb.x + ux * sh, x1 = x0 + bb.width, y0 = bb.y + uy * sh, y1 = y0 + bb.height;
          const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
          const outClear = (Rout - 14) - Math.max(...corners.map(c => Math.hypot(c[0] - cx, c[1] - cy)));
          // Closest point of text rect to hub center (cx, cy)
          const nx = Math.max(x0, Math.min(cx, x1)), ny = Math.max(y0, Math.min(cy, y1));
          const inClear = Math.hypot(nx - cx, ny - cy) - (Rin + 14);
          return Math.min(outClear, inClear);
        };
        let bestSh = 0, bestScore = evalShift(0);
        for (let sh = -26; sh <= 26; sh += 2) {
          const sc = evalShift(sh);
          if (sc > bestScore) { bestScore = sc; bestSh = sh; }
        }
        if (Math.abs(bestSh) >= 2) {
          grp.setAttribute("transform", `translate(${(ux * bestSh).toFixed(1)},${(uy * bestSh).toFixed(1)})`);
        }
      }
    });

    return s;
  };

  // ---------- 12. Variable-width stacked bar / Value-curve Marimekko ----------
  // Bars sorted by height (default desc), width proportional to size/market value, stacked by driver,
  // with crisp white hairlines, vertical callout leaders, top-right dot legend, and X-axis dimension bracket.
  // cfg: {
  //   y: { domain:[0,120], ticks:[0,20,40,60,80,100], title:"Value at\nstake,\n%", format? },
  //   x: { ticks:[0,5,10,15,20], title:"**Total 2025 value added,** $ trillion", format? },
  //   series: [{ name, color }], // stacked bottom -> top
  //   bars: [{ label, width, values:[v0,v1,v2], callout?: true|string|{label?,dy?,dx?,align?} }],
  //   sort?: 'desc'|'asc'|'none', legend?: true, separatorWidth?: 1.1
  // }
  EC.mekkoStacked = function (host, cfg) {
    const s = svgIn(host);
    const hasYTitle = Boolean(cfg.y && cfg.y.title);
    const hasXTitle = Boolean(cfg.x && cfg.x.title);
    const L = cfg.left || (hasYTitle ? 148 : 74);
    const R = cfg.right || 16;
    const T = cfg.top || 78;
    const B = cfg.bottom || (hasXTitle ? 104 : 56);

    const series = cfg.series || [];
    const bars = (cfg.bars || []).map((b, idx) => ({
      ...b,
      _idx: idx,
      total: (b.values || []).reduce((a, v) => a + (+v || 0), 0)
    }));
    const sortMode = cfg.sort === undefined ? "desc" : cfg.sort;
    if (sortMode === "desc") bars.sort((a, b) => b.total - a.total);
    else if (sortMode === "asc") bars.sort((a, b) => a.total - b.total);

    let cum = 0;
    bars.forEach(b => { b.x0 = cum; cum += (+b.width || 0); b.x1 = cum; });
    const totalW = (cfg.x && cfg.x.domain && cfg.x.domain[1]) || cum || 1;
    const maxVal = Math.max(...bars.map(b => b.total), 1);
    const yDom = (cfg.y && cfg.y.domain) || [0, Math.ceil(maxVal / 10) * 10 + 10];

    const x = lin(0, totalW, L, s.W - R);
    const y = lin(yDom[0], yDom[1], s.H - B, T);
    const base = y(yDom[0]);
    const plotRight = x(cum);

    // 1. Y axis ticks + bold left title
    const yTicks = (cfg.y && cfg.y.ticks) || [0, 20, 40, 60, 80, 100];
    yAxis(s, y, yTicks, L, cfg.y && cfg.y.format, { cls: "mk-ax" });
    if (hasYTitle) {
      const yLines = nLines(cfg.y.title), yMid = (T + base) / 2;
      text(s, 46, yMid - (yLines - 1) * 14, cfg.y.title, "mk-ytitle", "middle", 28);
    }

    // 2. Stacked variable-width bars with adaptive crisp white hairlines
    const defaultPalette = ["--c-navy", "--c-azure", "--c-electric", "--c-ice", "--c-teal", "--c-plum"];
    const baseSep = cfg.separatorWidth !== undefined ? cfg.separatorWidth : 1.05;
    bars.forEach(b => {
      const bx0 = x(b.x0), bx1 = x(b.x1), bw = Math.max(0.5, bx1 - bx0);
      const sw = Math.min(baseSep, Math.max(0.45, bw * 0.16));
      let acc = 0;
      (b.values || []).forEach((v, k) => {
        const val = +v || 0;
        if (val <= 0) return;
        const yTop = y(acc + val), yBot = y(acc);
        const h = Math.max(0, yBot - yTop);
        const col = cssVar((series[k] && series[k].color) || defaultPalette[k % defaultPalette.length]);
        el("rect", {
          x: bx0.toFixed(2), y: yTop.toFixed(2), width: bw.toFixed(2), height: h.toFixed(2),
          fill: col, stroke: "#FFFFFF", "stroke-width": sw.toFixed(2)
        }, s);
        acc += val;
      });
    });

    // 3. X-axis baseline, ticks, and McKinsey-style dimension bracket
    el("line", { x1: L, x2: plotRight, y1: base, y2: base, stroke: "#B9BCC0", "stroke-width": 1.1 }, s);
    const xTicks = (cfg.x && cfg.x.ticks) || [];
    xTicks.forEach(v => {
      if (v > totalW * 1.001) return;
      const xx = x(v);
      el("line", { x1: xx, x2: xx, y1: base, y2: base + 8, class: "tick" }, s);
      text(s, xx, base + 34, cfg.x && cfg.x.format ? cfg.x.format(v) : String(v), "mk-ax", "middle");
    });
    if (hasXTitle) {
      const yb = base + 74;
      el("path", {
        d: `M${L.toFixed(1)},${yb - 13} L${L.toFixed(1)},${yb} L${plotRight.toFixed(1)},${yb} L${plotRight.toFixed(1)},${yb - 13}`,
        class: "mk-bracket"
      }, s);
      const midX = (L + plotRight) / 2;
      const xt = text(s, midX, yb + 7, cfg.x.title, "mk-xtitle", "middle");
      const bb = xt.getBBox();
      const mask = el("rect", {
        x: bb.x - 14, y: bb.y - 3, width: bb.width + 28, height: bb.height + 6, fill: "#FFFFFF"
      }, s);
      s.insertBefore(mask, xt);
    }

    // 4. Top-right inline dot legend
    const placedBoxes = [];
    if (cfg.legend !== false && series.length) {
      let lx = plotRight;
      const ly = cfg.legendY || 24;
      const legItems = [...series].reverse();
      legItems.forEach((se, revIdx) => {
        const k = series.length - 1 - revIdx;
        const col = cssVar(se.color || defaultPalette[k % defaultPalette.length]);
        const tt = text(s, lx, ly + 6, se.name, "mk-leg", "end");
        const tw = tt.getComputedTextLength();
        const cxDot = lx - tw - 14;
        el("circle", { cx: cxDot, cy: ly, r: 6, fill: col }, s);
        placedBoxes.push({ x0: cxDot - 10, x1: lx + 6, y0: ly - 14, y1: ly + 16 });
        lx = cxDot - 30;
      });
    }

    // 5. Direct callout labels with vertical hairline leaders + zero-crossing collision avoidance
    // Process right-to-left on descending curves (left-to-right on ascending) so higher bars step above lower ones
    // without any leader line ever crossing another callout label.
    const calloutBars = bars.filter(b => b.callout);
    const orderedCallouts = sortMode === "asc" ? [...calloutBars] : [...calloutBars].reverse();
    orderedCallouts.forEach(b => {
      const cOpt = (typeof b.callout === "object" && b.callout !== null) ? b.callout : {};
      const lblStr = typeof b.callout === "string" ? b.callout : (cOpt.label || b.label || "");
      if (!lblStr) return;

      const cxBar = (x(b.x0) + x(b.x1)) / 2;
      const topBarY = y(b.total);
      const lines = nLines(lblStr), lh = 25;

      // Temporary render to measure exact label width
      const t = text(s, cxBar, topBarY - 30, lblStr, "mk-lbl", "start", lh);
      const bb0 = t.getBBox();
      const tw = bb0.width, th = bb0.height || (lines * lh);

      // Horizontal anchor: align cleanly with the vertical leader (slightly right on descending slope)
      let align = cOpt.align;
      if (!align) align = cxBar > plotRight - 140 ? "middle" : "start";
      let lx;
      if (align === "middle") lx = cxBar - tw / 2;
      else if (align === "end") lx = cxBar - tw + 4;
      else lx = cxBar - 4;
      lx += (cOpt.dx || 0);
      lx = Math.max(L - 6, Math.min(s.W - R - tw - 4, lx));

      // Find highest bar under the label's horizontal footprint (with generous side margin for clean air)
      let minObstacleY = topBarY;
      bars.forEach(ob => {
        const ox0 = x(ob.x0), ox1 = x(ob.x1);
        const overlap = Math.min(ox1, lx + tw + 6) - Math.max(ox0, lx - 6);
        if (overlap > 1) {
          minObstacleY = Math.min(minObstacleY, y(ob.total));
        }
      });

      const defaultGap = cOpt.gap !== undefined ? cOpt.gap : 34;
      let yBottom = Math.min(topBarY - defaultGap, minObstacleY - 18) + (cOpt.dy || 0);
      let yTop = yBottom - th;

      // Resolve collisions against previously placed callouts and legend (step cleanly upward)
      for (let iter = 0; iter < 30; iter++) {
        let hit = null;
        for (const box of placedBoxes) {
          if (lx < box.x1 + 12 && lx + tw > box.x0 - 12 && yTop < box.y1 + 10 && yBottom > box.y0 - 10) {
            hit = box; break;
          }
        }
        if (!hit) break;
        const shift = (yBottom - hit.y0) + 12;
        yBottom -= shift;
        yTop -= shift;
      }
      if (yTop < 12) {
        const push = 12 - yTop;
        yTop += push; yBottom += push;
      }

      // Apply final text coordinates cleanly
      const firstLineY = yTop + 19;
      t.setAttribute("x", lx.toFixed(1));
      t.setAttribute("y", firstLineY.toFixed(1));
      t.setAttribute("text-anchor", "start");
      t.querySelectorAll("tspan").forEach(ts => {
        if (ts.hasAttribute("x")) ts.setAttribute("x", lx.toFixed(1));
      });
      const finalBB = t.getBBox();
      placedBoxes.push({ x0: finalBB.x, x1: finalBB.x + finalBB.width, y0: finalBB.y, y1: finalBB.y + finalBB.height });

      // Crisp straight vertical hairline leader from bar top up to label
      const leaderTop = finalBB.y + finalBB.height + 6;
      const leaderBot = topBarY - 4;
      if (leaderBot > leaderTop + 4) {
        el("line", {
          x1: cxBar.toFixed(2), x2: cxBar.toFixed(2),
          y1: leaderTop.toFixed(2), y2: leaderBot.toFixed(2),
          class: "mk-leader"
        }, s);
      }
    });

    return s;
  };

  window.EC = EC;
})();
