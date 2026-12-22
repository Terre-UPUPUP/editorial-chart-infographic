# Editorial Chart & Infographic Toolkit

一套基于 **HTML + SVG + CSS** 的咨询社论风格（consulting-editorial style）信息图与数据可视化模板库，支持中英文渲染，并通过 Playwright 一键导出高清 PNG 或多页 PDF 轮播（Carousel）。

项目同时附带 `editorial-chart-infographic/SKILL.md`，可直接作为 Agent Skill 使用（内置自动选图规则与排版 QA 规范）。

---

## 核心特性

- **14 套即改即用模板**：覆盖数据图表、概念/框架图、封面与声明卡片三大类，所有示例数据均为示意数据。
- **开箱即用的绘图引擎 (`editorial-chart-infographic/assets/charts.js`)**：内置 12 个 SVG 图表/结构图绘制函数（`EC.*`），样式与色板集中管理在 `assets/base.css`。
- **多尺寸画布预设**：
  - `r4x5`（1080×1350）：社交媒体信息流竖图（默认推荐）
  - `r1x1`（1080×1080）：概念图、折线图、四象限框架图
  - `r9x16`（1080×1920）：长排行气泡表
  - `r191`（1200×628）：横版封面 / 链接预览图
- **自动渲染与版面 QA (`editorial-chart-infographic/scripts/render.py`)**：
  - 默认以 2× 倍率输出（2160 px 宽），支持 `--pdf` 合并多页导出 PDF 轮播。
  - 内置版面自动检查：画布溢出、安全边距、元素重叠、气泡与文字遮挡、JS 报错以及单图 5 MB 体积提醒。
- **中英文排版支持**：内置开源字体 **Source Serif 4**（标题）与 **Inter**（数据标签），中文回退至系统已安装的 **Noto Serif / Sans CJK SC**。
- **零品牌水印**：遵循纯社论排版规范，无第三方商标、角标或私有字体。

---

## 模板一览

### A. 定量数据图表

| 模板文件 | 图表类型 | 适用场景 | 默认比例 |
| :--- | :--- | :--- | :---: |
| `templates/mekko-stacked.html` | 不等宽堆叠柱状图（Marimekko） | 柱宽代表规模、柱高代表强度、堆叠展示驱动因素 | `4:5` |
| `templates/line-annotated.html` | 标注折线图 | ≤5 条时间序列，突出拐点、交叉或关键事件 | `1:1` |
| `templates/multi-panel.html` | 多面板组合图（Small Multiples） | 柱状图（含预测与增速括号）+ 100% 堆叠柱 + 圆环行 | `4:5` |
| `templates/bubble-lollipop-zh.html` | 分组气泡棒棒糖图（中文示例） | 展示正负变化、个体规模与均值参考线 | `4:5` |
| `templates/dark-bubble-table.html` | 深色排行气泡表 | 8–20 项排行、基期值与未来区间/CAGR 对比 | `9:16` |
| `templates/clock-compare.html` | 双表盘对比图 | 前后（Today / Tomorrow）结构占比变化 | `4:5` |

### B. 概念与结构框架图

| 模板文件 | 图表类型 | 适用场景 | 默认比例 |
| :--- | :--- | :--- | :---: |
| `templates/radial-principles.html` | 放射原则轮盘图 | 3–6 条核心原则/支柱汇聚于同一主题 | `1:1` |
| `templates/dot-flow-bottleneck.html` | 点阵瓶颈流程图 | 展示多阶段流程中的效率差异或人工瓶颈 | `1:1` |
| `templates/venn-drivers.html` | 四维韦恩驱动因素图 | 3–4 个交叉维度及其细分子项 | `1:1` |
| `templates/arc-system.html` | 同心弧形系统图 | 中心机制 → 运行带 → 多项产出与反馈闭环 | `1:1` |
| `templates/three-cards.html` | 三栏卡片图 | 3 类并行概念，内嵌时间线、步骤或术语表 | `4:5` |
| `templates/framework-quadrant.html` | 四象限框架海报 | 2×2 组合策略 / 4 类方案对比 | `1:1` |

### C. 声明卡片与封面

| 模板文件 | 图表类型 | 适用场景 | 默认比例 |
| :--- | :--- | :--- | :---: |
| `templates/dark-statement.html` | 深蓝声明卡 | 报告导读、核心观点大字报、轮播封面/封底 | `4:5` |
| `templates/hero-card.html` | 深蓝渐变主视觉卡 | 双色大标题 + CTA 按钮（支持自定义透明底图片） | `4:5` |

### 效果预览（部分示例）

| Marimekko 价值曲线 | 原则轮盘图 | 分组气泡棒棒糖图（中文） |
| :---: | :---: | :---: |
| ![Mekko Stacked](editorial-chart-infographic/examples/mekko-stacked.png) | ![Radial Principles](editorial-chart-infographic/examples/radial-principles.png) | ![Bubble Lollipop ZH](editorial-chart-infographic/examples/bubble-lollipop-zh.png) |

| 多面板组合图 | 点阵瓶颈流程图 | 三栏卡片图 |
| :---: | :---: | :---: |
| ![Multi Panel](editorial-chart-infographic/examples/multi-panel.png) | ![Dot Flow Bottleneck](editorial-chart-infographic/examples/dot-flow-bottleneck.png) | ![Three Cards](editorial-chart-infographic/examples/three-cards.png) |

> 完整 14 张示例预览图位于 [`editorial-chart-infographic/examples/`](editorial-chart-infographic/examples/) 目录。

---

## 目录结构

```text
.
├── README.md
└── editorial-chart-infographic/
    ├── SKILL.md             # Agent Skill 说明（自动选图引擎、排版规范、API 速查）
    ├── assets/
    │   ├── base.css         # 主题背景、色板变量、字体与排版基础样式
    │   ├── charts.js        # SVG 图表绘制函数（EC.*）与通用工具（EC.util）
    │   └── fonts/           # 内置开源字体（Source Serif 4、Inter）及 SIL OFL 许可
    ├── examples/            # 14 张模板对应的渲染示例 PNG
    ├── scripts/
    │   └── render.py        # Playwright 渲染脚本（导出 PNG / PDF + 版面 QA）
    └── templates/           # 14 个可复制修改的 HTML 模板
```

---

## 快速上手

### 1. 环境准备

- **Python 3**
- **Playwright**（脚本会自动尝试使用自带 Chromium，或本机 Chrome / Microsoft Edge）
- **Pillow**（仅在使用 `--pdf` 合并导出轮播 PDF 时需要）
- **中文字体**（可选）：渲染中文页面时，建议本机安装 `Noto Serif CJK SC` 与 `Noto Sans CJK SC`

```bash
pip install playwright pillow
playwright install chromium   # 若本机已有 Chrome 或 Edge，可跳过此步
```

### 2. 复制模板并修改数据

进入 `editorial-chart-infographic/` 目录，从 `templates/` 中复制一个最接近需求的 HTML 文件（保持放在 `templates/` 下以正确引用 `../assets/`），替换标题、副标题、数据与资料来源（`Source:`）。

### 3. 渲染导出

```bash
cd editorial-chart-infographic

# 导出单张高清 PNG（默认 2x，1080px 画布输出为 2160px 宽）
python scripts/render.py templates/mekko-stacked.html --out out/

# 批量渲染并合并为一个 PDF 轮播文件
python scripts/render.py templates/dark-statement.html templates/line-annotated.html --out out/ --pdf out/carousel.pdf

# 如单张 PNG 超过 5 MB，可调低缩放倍率
python scripts/render.py templates/hero-card.html --out out/ --scale 1.5
```

若终端输出 `!` 开头的提示（如文字越界、标签重叠、JS 报错或文件超过 5 MB），脚本会以非零状态退出。请按提示修正后再**人工打开 PNG 复核**最终排版效果（弧形文字等细节需目视确认）。

---

## `charts.js` 可用 API

所有绘制调用均放在 `EC.ready(() => { ... })` 中：

- `EC.mekkoStacked(el, options)` — 不等宽堆叠柱状图
- `EC.radialPrinciples(el, options)` — 放射原则轮盘图
- `EC.lineChart(el, options)` — 标注折线图
- `EC.barChart(el, options)` — 柱状图（支持预测段与增速括号）
- `EC.stacked100(el, options)` — 100% 堆叠柱状图
- `EC.donutRows(el, options)` — 圆环行对比图
- `EC.clockPie(el, options)` — 表盘占比图
- `EC.bubbleLollipop(el, options)` + `EC.pinLegend(el, groups, cols)` — 气泡棒棒糖图与图例
- `EC.bubbleTable(el, options)` — 深色排行气泡表
- `EC.dotFlow(el, options)` — 点阵瓶颈流程图
- `EC.venn4(el, options)` — 四维韦恩图
- `EC.arcSystem(el, options)` — 同心弧形系统图
- `EC.util` — 自定义图表辅助工具（`el`, `text`, `lin`, `curve`, `relax`, `cssVar`）

详细参数签名与选图规则见 [`editorial-chart-infographic/SKILL.md`](editorial-chart-infographic/SKILL.md)。

---

## 字体与示例数据说明

- **字体许可**：`editorial-chart-infographic/assets/fonts/` 内附带的 **Inter** 与 **Source Serif 4** 均遵循 **SIL Open Font License 1.1**，详见目录中的 `OFL-Inter.txt` 与 `OFL-SourceSerif4.txt`。
- **示例数据**：所有模板与 `examples/` 中的数字和文案均为用于模板测试的示意内容（illustrative），并非真实统计数据。正式发布前请替换为有可靠出处的数据。
