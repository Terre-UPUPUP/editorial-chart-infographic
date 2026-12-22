---
name: editorial-chart-infographic
description: Make LinkedIn chart posts, single-insight infographics, variable-width Marimekko value curves, radial principles wheels, framework diagrams, statement cards and PDF carousels in a consulting-editorial style (the look of McKinsey / MGI posts — serif action titles, sans data labels, blue-family palette) as HTML rendered to PNG/PDF, in English or Chinese. Automatically diagnoses the user's content (data, concepts, principles, or claims) and picks the single best graphic without asking. Use for 麦肯锡风格 / 咨询风格资讯图, LinkedIn 图表帖, 信息图, Marimekko / 不等宽堆叠柱状图, 原则轮盘图, "chart of the week"-style images. Never uses any firm's name, logo or proprietary fonts.
---

# Editorial chart infographic

Workflow for every request:
1. **Diagnose the content** the user gives (numbers, a claim, a set of principles, a process, a list of factors…) and distill the one-sentence action takeaway.
2. **Automatically decide the graphic** using the 3-step Auto-Selection Engine below. **Default to deciding yourself — never ask the user "which chart do you want?"** unless the user explicitly asks for options or the request contains no content at all. Pick the single highest-impact form, render it, and explain your choice in one concise line when delivering.
3. **Copy the matching template** from `templates/`, replace text and data, keep the structure and visual rhythm.
4. **Render** with `scripts/render.py`, fix every `!` warning, then **open the PNG and inspect it visually** before delivering.

## Hard rules
1. **No third-party brand assets.** Never write "McKinsey", "MGI", "McKinsey Global Institute", their wordmark/lockup, Partnership Mark, wave logo, or series names ("The Week in Charts", "Chart of the Week/Day"). Never load Bower or McKinsey Sans. Do not recreate a specific McKinsey chart with its data and title.
2. **Never invent data.** Use the user's numbers or sourced numbers. If you must demo with made-up numbers, the Source line must say they are illustrative and not real. Check that totals, ranges and the headline figure agree with the data. Conceptual diagrams (radial-principles, dot-flow, arc system, cards) carry no numbers unless the user supplies them.
3. **One insight per image.** The headline states it; the graphic proves it.
4. **No brand footer.** No wordmark, logo, "Your Brand" placeholder or author line at the bottom (or top). The Note/Source block is the last element on the canvas. Add a logo only if the user explicitly asks and supplies it.
5. **No stock or scraped photos.** Image slots (hero card, statement card, framework poster) take only a picture the user supplies or owns; otherwise keep the built-in abstract art.

## Step 2 — Automatic Graphic Selection Engine

Follow these 3 steps silently before writing HTML. Take the **first** row that matches the content's true structure.

### 2.1 Classify the input
- **Branch A (Quantitative):** User provides metrics, tables, percentages, rankings, time series, market sizes, or forecasts.
- **Branch B (Conceptual / Structural):** User provides principles, pillars, stages, drivers, trade-offs, categories, or an operating model with no primary dataset.
- **Branch C (Editorial / Launch):** User wants a cover slide, provocative headline, stat card, or report teaser.

### 2.2 Match content shape → template

**A. The user has numbers**
| Content shape | Template | Why |
|---|---|---|
| Many items (or 5–50 industries/segments) where **bar height** = intensity/% impact, **bar width** = size/market value/GDP (summing to a total), **and each bar splits into 2–4 stacked drivers** | `mekko-stacked` | Variable-width stacked bar (Marimekko / value curve): proves concentration + composition + total scale in one visual |
| One or a few series (≤5 lines) over time; a crossover, peak or turning point is the story | `line-annotated` | Direct-labelled lines + one annotated event |
| A single metric over time, maybe with a forecast / projection and a growth rate | `multi-panel` (use the left panel alone, or delete the other panels) | Columns + projection segment + "+x% per annum" bracket |
| 2–3 *related* cuts of one topic (absolute level, share of total, split by segment) | `multi-panel` | Small multiples side by side: columns · 100% stacks · donut rows with pill totals |
| Change (%) — often with both positive and negative values — for 6–15 items **and** each item's size matters; items fall into groups | `bubble-lollipop-zh` | Stem = +/- change, bubble area = size, colour = group, average line, shaded negative zone |
| A ranked list (8–20 rows) with a base value and a future low–high range / CAGR | `dark-bubble-table` (tall 9:16) | Row-by-row bubbles, ring = high, core = low |
| A before/after (or today/tomorrow) split of one whole into 2–3 parts | `clock-compare` | Two dials; segment radius can show which part grows in importance |
| Share of a whole for ≤3 categories, shown once | `multi-panel` donut rows | Donuts beat pies; one ring per category |
| Something none of these fit (waterfall, scatter, dot plot, simple bars) | Plain SVG in a light canvas page using `EC.util` + the same CSS classes | Keep typography and palette identical |

**B. The user has no numbers — a concept, process or structure**
| Content shape | Template | Why |
|---|---|---|
| **3–6 numbered principles, pillars, levers, or imperatives** that all converge to build/support **one central goal, capability, or core theme** (e.g. "5 principles for X", "4 pillars of Y") | `radial-principles` | Numbered outer arcs with crisp radial arrows converging on a central icon/hub + optional left kicker |
| A sequence of stages where work piles up / slows at a step (two speeds, a bottleneck, human vs machine) | `dot-flow-bottleneck` | Narrowing dot-cluster bottle shows throughput drop visually |
| 3–4 overlapping dimensions that together make up one thing, each with sub-drivers | `venn-drivers` | Multiply-blended 4-set Venn flanked by structured driver boxes |
| A central system with 4–5 inner levers → an operating band → **many (9–13) categorized outcomes** that feed back | `arc-system` | Layered concentric system map with feedback brackets |
| 3 parallel types/archetypes/categories, each needing a definition **and** a rich concrete example list (timeline, numbered steps, glossary) | `three-cards` | Three tinted cards with white inner breakdown cards |
| 4 named options / segments / strategic moves contrasting along two axes or a portfolio (2×2) | `framework-quadrant` | Editorial 4-quadrant poster with pill tags and central focal art |
| 2 options compared side by side | `three-cards` with two cards (`grid-template-columns: repeat(2, 1fr)`) | Clean side-by-side comparison cards |

**C. The user wants a bold message, a teaser or a launch post, not a chart**
| Content shape | Template |
|---|---|
| One provocative sentence + a question + "from report X / out on date" | `dark-statement` (navy, serif display type, ribbon art; optional cover image) |
| One sentence + one headline number or claim + call to action | `hero-card` (deep blue gradient, second sentence in light blue, CTA pill; optional user photo) |

### 2.3 Disambiguation & Auto-Adaptation Rules
Use these boundaries whenever two forms look close:
- **`mekko-stacked` vs `bubble-lollipop-zh`**: Use `mekko-stacked` when items are non-negative, widths sum to a meaningful total (e.g., total GDP / market / spend), and each bar breaks into stacked components (or when there are 12–50 segments forming a descending value curve). Use `bubble-lollipop-zh` when values cross zero (+/- growth), items belong to discrete colour groups, and an average reference line matters.
- **`radial-principles` vs `arc-system` vs `framework-quadrant` vs `three-cards`**:
  - 3–6 concise principles/pillars converging on ONE core → `radial-principles` (keep each item to a 2–4 word bold title + 6–12 word description; pick the best built-in hub icon: `brain`, `network`, `layers`, `compass`, `globe`, `shield`, `growth`, `target`, or a short `center.label`).
  - Inputs + operational band + 9–13 outcomes + feedback loop → `arc-system`.
  - Exactly 4 strategic archetypes/quadrants with bullet lists → `framework-quadrant`.
  - 2–3 categories needing multi-step timelines, glossaries, or dense examples → `three-cards`.
- **Callout density on `mekko-stacked`**: For 15–50 bars, set `callout: true` on **6–9 key representative bars** spaced along the descending curve (always include the tallest leftmost bar and 1–2 large right-side bars); never label every sliver. For ≤8 wide bars, you may label all bars.
- **Tie-breakers**:
  - Data *and* a strong single headline number → chart first; offer `dark-statement` or `hero-card` as a companion cover.
  - >12 bars/lollipops (without a value-curve Mekko) or >5 lines → split into a carousel or `multi-panel`.
  - Carousel requests → cover (`dark-statement` / `hero-card`) → one template per insight → summary (`three-cards` or `radial-principles`) → closing (`dark-statement` with CTA).
  - Chinese content → every template works natively; follow the Chinese type rules below.
  - Canvas ratio defaults → `mekko-stacked`, `multi-panel`, `bubble-lollipop-zh`, `clock-compare`, `three-cards`, `dark-statement`, `hero-card` default to 4:5 (`r4x5`); `radial-principles`, `line-annotated`, `dot-flow-bottleneck`, `venn-drivers`, `arc-system`, `framework-quadrant` default to 1:1 (`r1x1`); `dark-bubble-table` defaults to 9:16 (`r9x16`).

## Anatomy (top → bottom)
| Block | Spec |
|---|---|
| Headline `.title` | Serif, 600–700 weight, sentence case, 44–56 px on 1080 px width (posters up to 72 px; statement cards 92–112 px). Full-sentence takeaway with a verb, ≤3 lines, usually ends with a period. A few words can be highlighted in electric blue (`<span class="hl">most value.</span>`) — only on gradient / statement cards, never on data charts. Chinese: 44–46 px, line-height 1.3, one line (≤21 chars) or two balanced lines; never leave 1–2 orphan characters. |
| Unit line `.unit` | Sans 27 px. **Bold metric description,** + regular period + unit: `<b>Share of global output,</b> 1750–2024, %`. Concept diagrams: whole line bold, describing the cut (`Drivers of X, by dimension¹`). Card layouts: regular weight, ending "(illustrative)" if it is an example. |
| Panel headers (`.panel h5`) | Same bold + regular pattern at 23 px, one per small multiple. Dashed divider between related panels, solid divider before a panel that changes measure. |
| Legend | Only if needed: pins for groups, size key top-right, dot key for dot-flow, dashed/filled squares for Venn boxes. Prefer direct labels. |
| Notes `.notes` | 14–15 px sans, grey. Order: `Note:` → superscript footnotes → `Source: A; B; [org] analysis`. This is the bottom of the image. |

Margins 48 px (64 px posters, 80 px statement cards). Backgrounds: `.light` white → grey fade (data charts) · `.plain` white (concept diagrams, may leave empty space below) · `.soft` radial grey (framework poster) · `.mist` lavender → pale-sky gradient (clock compare) · `.dark` / `.navy` flat navy (ranked table, statement card) · `.deep` navy → electric gradient (hero card).

## Canvas presets (`#canvas` class)
| Class | Size | Use |
|---|---|---|
| `r4x5` | 1080×1350 | Default feed image (max height LinkedIn shows in feed) |
| `r1x1` | 1080×1080 | Concept diagrams, line charts, framework posters |
| `r9x16` | 1080×1920 | Long ranked tables; feed crops to 4:5 — keep headline + first rows in the top 1350 px |
| `r191` | 1200×628 | Link preview / landscape |
Carousel: same size every page, export with `--pdf` (LinkedIn document limit 100 MB / 300 pages; single images ≤5 MB).

## Colour
Data palette (CSS vars, estimated from observed posts — approximations, not official):
`--c-electric #2251FF` · `--c-indigo #16217A` (primary bars, donut fills, ring segments, radial principles wheel) · `--c-navy #0B1F5C` (Mekko bottom tier) · `--c-blue #1F6FD0` · `--c-sky #3C9BEF` · `--c-azure #00A9F4` (Mekko mid tier) · `--c-cyan #3FB5E6` · `--c-ice #A9E2F6` · `--c-aqua #6FE0D3` · `--c-teal #3BA597` · `--c-steel #3478C6` / `--c-steel2 #2D68B0` (darker outcome circles) · `--c-plum #8C1C6E` · `--c-orchid #D48AD6` · `--c-grey #B9BCC0` · `--c-grey2 #CDCED1` (100% stack remainder, donut track).
Neutrals: ink #051C2C (headline), text #1E1E1E, muted #6B6E72, rules #B9BCC0, zone #ECEDEE. Card panels #EEF0F8 with white inner cards; category boxes #DFE5EE.
- Columns/stacks/donuts: indigo for the measure, grey2 for the remainder, electric only for projections or the highlighted part.
- Categorical charts: blue/teal family; reserve **plum** for the one contrasting group the story is about.
- Concept diagrams: Venn fills indigo #45498F, aqua #7FDDD1, sky #62A6EA, electric #3A57EE (multiply blend); dot-flow AI dots sky, human dots ink; clock dials light #4AA6EC vs strong #3653F5.
- Never rainbow palettes, gradients on data marks, 3D, drop shadows on charts.

## Chart conventions
- **Y axis**: number, then a short tick dash (`50 —`); no axis line, no gridlines. True minus (−25).
- **X axis**: thin baseline; label only first and last year on small multiples (`2021 … 2026²`), or abbreviate (`2000 05 10 … 25`).
- **Direct labels** at line ends; multi-line names allowed.
- **Annotations**: bold year + plain text with a thin curved leader to an open circle; or grey *italic* notes with a curved arrow; growth brackets (`+6% per annum`) in italic. 1–3 per chart.
- **Reference lines**: thin electric-blue average line with italic label; shade negative region light grey.
- **Bubbles / donuts**: area ∝ value; donut value bold in the centre; totals in outlined grey pills.
- **Leaders on dials**: elbow lines (vertical + short diagonal) from the label to the segment edge.
- Numbers: `1,500–4,600`, `(17–25)` for CAGR ranges, `$29–$48 trillion`, `n/a`, en dash for ranges.

## Templates (copy one, then edit content + data)
| File | Pattern |
|---|---|
| `mekko-stacked.html` | Variable-width stacked bar / value-curve Marimekko: width ∝ size, height = stacked drivers (navy/azure/electric), white hairlines, vertical callout leaders, X-axis dimension bracket |
| `radial-principles.html` | Numbered converging-arcs principles wheel (3–6 items) around a deep indigo hub with white line-art icon (or label) + optional left kicker |
| `line-annotated.html` | Multi-line time series, direct labels, event annotation |
| `multi-panel.html` | 3 small multiples: columns with projection + growth bracket · 100% stacked columns · donut rows with pill totals |
| `bubble-lollipop-zh.html` | Change (stem) × size (bubble) by group, average line, negative zone, italic arrow notes (Chinese example) |
| `dark-bubble-table.html` | Dark 9:16 ranked table: base bubble vs future range ring, CAGR, total row |
| `clock-compare.html` | Today → Tomorrow dials on a mist gradient, highlighted headline words, takeaway sentence with highlighted clause |
| `dot-flow-bottleneck.html` | Stages as dot clusters in a narrowing "bottle"; two dot types; caps group labels |
| `venn-drivers.html` | Four-set Venn flanked by category boxes; dashed vs filled boxes with a key |
| `arc-system.html` | Centre circle → ring of levers → curved band → arc of outcome circles → outer arc with curved group labels and feedback brackets |
| `three-cards.html` | Three tinted cards: heading, italic quote, description, white inner card with a timeline / numbered steps / glossary |
| `framework-quadrant.html` | Title: subtitle poster, 4 quadrants (serif heading + pill tag + list), central hero object |
| `dark-statement.html` | Navy statement card: display serif, dek, light-blue "From *Title* / date" line, satin ribbon art, optional cover image |
| `hero-card.html` | Deep-blue gradient card: two-tone headline, CTA pill, user photo slot with abstract fallback |

Templates reference `../assets/`, so create new pages inside `templates/` (or copy `assets/` next to them). Card / framework layouts are plain HTML + CSS classes (`.tcard .inner .tl .steps .defs .cbox .key .phase .takeaway .statement .dek .meta .cta`) — change text, add or remove items; the layout reflows.

## charts.js API (all inside `EC.ready(() => { … })`)
- `EC.lineChart(el, {x:{domain,ticks,format}, y:{domain,ticks}, labelWidth, series:[{name,color,values:[[x,y]]}], annotations:[{x,y,text,dx,dy,leaderX,bend,drop}]})`
- `EC.barChart(el, {y:{domain,ticks}, bars:[{value, ext?, color?}], xLabels, extLabel, bracket:{from,to,text}, color, extColor})` — `ext` stacks a projection segment on top.
- `EC.stacked100(el, {bars:[% …], xLabels, color, rest})`
- `EC.donutRows(el, {rows:[{label, value, pill}], pillHeader:"**2025 total**\n**sales,** $ billion"})`
- `EC.clockPie(el, {segments:[{from, to, color, r?}], labels:[{text, seg, at:'tr'|'bl', angle}], ticks})` — positions are 0–1 clockwise from 12 o'clock (`to` may exceed 1 to wrap); `r` < 1 shrinks a segment to show it matters less.
- `EC.bubbleLollipop(el, {y, maxR, groups, average, items:[{label,value,size,group,x?,lp?,ldx?,ldy?,inside?}], annotations})` + `EC.pinLegend(el, groups, cols)`
- `EC.bubbleTable(el, {headers:{base,main,right}, rows:[{label,base,lo,hi,cagr}|{label,total:true,…}]})`
- `EC.dotFlow(el, {types:{a,b}, stages:[{label,n,b,clip,w}], neckAfter, neckH, gapW, arrows, arrowColor, tailArrow, groups})`
- `EC.venn4(el, {sets:[{label,color,textColor?}]×4, center:{label}, r, spread})`
- `EC.arcSystem(el, {center:{label}, ring:[…4–5 labels], band:{label}, outcomes:{label, items:[{label, color?, textColor?}]}, outer:[{text, at, bold?}], outerTicks:[deg…], feedback:"Feedback"})` — 9–13 outcome items; keep labels to one word or two short lines.
- `EC.radialPrinciples(el, {sideTitle?, center:{icon?:'brain'|'network'|'layers'|'compass'|'globe'|'shield'|'growth'|'target'|'<svg...>', label?, color?}, accent?, items:[{title, desc, num?, dx?, dy?}], startAngle?, gapDeg?, radiusRatio?})` — 3–6 principles; keep line widths concise (~14–18 Latin chars or ~8–10 Chinese chars per line) so each wedge stays airy; built-in 2-sided clearance optimizer centers text between hub and outer arc.
- `EC.mekkoStacked(el, {y:{domain, ticks, title?, format?}, x:{ticks, title?, format?}, series:[{name, color}], bars:[{label, width, values:[…], callout?:true|string|{label?,dy?,dx?,align?,gap?}}], sort?:'desc'|'asc'|'none', legend?, separatorWidth?})` — variable-width stacked bar / Marimekko value curve; sorts descending by default, renders adaptive crisp white hairlines, X-axis dimension bracket, top-right inline dot legend, and right-to-left zero-crossing vertical callout leaders.
- Colours accept CSS var names (`"--c-plum"`) or hex. `\n` breaks lines; `**bold**` works in labels.
- Helpers for custom charts: `EC.util` (`el`, `text`, `lin`, `curve`, `relax`, `cssVar`) with the CSS classes `.ax .ax-s .lbl .lbl-s .lbl-b .ann .ann-b .hdr .num .tick .leader`.

## Render and QA
```bash
python3 scripts/render.py templates/my-page.html --out out/            # PNG at 2x (2160 px wide)
python3 scripts/render.py p1.html p2.html p3.html --out out/ --pdf out/carousel.pdf
```
The script exits non-zero and prints `!` lines for: text outside the 8 px safe edge, marks clipped by the canvas (decorative `.deco` art is exempt), text over a bubble, overlapping labels, overlapping HTML blocks, JS errors, files >5 MB. Curved text (arc labels) is not machine-checked. Fix every warning, then **open the PNG and look at it**: orphan words, crowding, arrow paths, curved labels and text leaving its shape are not all detectable. Fonts: Latin uses bundled Source Serif 4 + Inter (SIL OFL); Chinese falls back to Noto Serif/Sans CJK SC, which must be installed on the rendering machine.

## Carousel pacing
Cover (`dark-statement` or `hero-card`) → 1 insight per page (one template each) → summary (≤3 takeaways, `three-cards` works) → closing page (`dark-statement` with "Read the full report — link in post"). Put links in the post text, not only in the PDF.

## Delivering
Send the PNG(s), plus one line: which graphic you chose and why (e.g. "Used small multiples because you gave three cuts of the same metric"). If the data was illustrative, say so.

## Post caption (if asked)
Line 1: the data-led takeaway. Line 2: why it matters. Line 3: link. 0–3 hashtags. Always give alt text: "[chart type] showing [takeaway]".
