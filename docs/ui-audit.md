GATE: OPEN 28 (rounds used up)

# 工作台 UI 检查记录

本页为可操作的培训工作台，采用并列指标、部门表单和教练区。营销页检查器的全屏 hero、装饰动效、每屏单一内容区与统一全宽容器要求不适用于这一结构。以下保留原始未通过项，不宣称全部视觉检查通过。已修复实际文本对比度和深色导航焦点对比度；实际 Chrome 截图已核验 1440px 和 390px。无 waiver。另有 29 项非阻断提示。

## 未通过项

- hero-fill / main#workspace > section.metrics "累计投资回报率 0.0% 累计利润 ÷ 期初投入 可用现金 ¥120,000 采": the next section shows on the first screen: it starts at 267px on a 900px screen (the hero ends at 237px)
- flush / main#workspace > div.workspace-grid > aside.context-column > section.stock-panel "库存与在途 01 原料库存 6,000 升 02 成品库存 1,500 升 03": its last line sits 0px above the rule on top of the footer
- no-visual / main#workspace > div.workspace-grid > div.primary-column > section.panel.decision-panel "制定本轮经营计划": no picture, effect or mock in this section; a feature section needs a visual
- cta / main#workspace > div.page-head: the hero has no button (the nav's does not count)
- cta / main#workspace > div.workspace-grid > aside.context-column "决策教练": the last section before the footer ends with no button
- moment-none / (the page): a software page (--type) deals no moment: every kind carries one, two on a long page (moments.md)
- hero-screen / main#workspace > header.topbar "新员工培训 / 橙汁企业经营基础训练重新开局": the hero ends at 83px on a 900px screen, 817px above the fold: it ends at the fold, 1px either way (SR-1)
- hero-screen / main#workspace > div.page-head "从部门决策到经营结果橙汁供应链沙盘你将统筹采购、生产、供应链与销售，经营一家橙汁": 817px of the next section shows on the first screen (from 83px on a 900px screen): nothing below the hero shows at load (SR-1)
- section-height / ol#rounds "六轮训练进度": the section is 4px tall (0 screens), 896px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
- section-height / main#workspace > footer "原创供应链教学模型 · 首版 0.1 固定种子 42 · 可复现经营结果 · 数": the section is 61px tall (0.1 screens), 839px short of one screen (900px): every section after the hero is one screen or two, 2px either way (SR-2)
- section-air / ol#rounds "六轮训练进度": the section shows no content: its content fills 0% of its 4px (55% or more) (SR-3)
- one-section / main#workspace > div.page-head > div:nth-of-type(1) > h1 "橙汁供应链沙盘": the screen at scroll 0px (stride 0) shows 154px of section 2 and the heading of section 2 whole and the content of 4 sections, over 24px each beside section 5: a screen shows one section (another may peek 8px, 24px WARN) (SR-4)
- one-section / ol#rounds "六轮训练进度": a <ol> sits directly in <main>: every part of <main> is a <section> (and 2 more like it: "↗本轮市场情报开局：恢复橙汁业务基础市场需求约 ", "原创供应链教学模型 · 首版 0.1 固定种子 ") (SR-4)
- one-heading / h2#decision-heading "制定本轮经营计划": the section holds 5 h2 headings: one per section, first in its .wrap (SR-5)
- one-heading / h2#event-title "开局：恢复橙汁业务": headings of two sections show whole on one screen at 3 of 15 scroll positions (20%; at scroll 0, 50, 100px), here with "橙汁供应链沙盘": at most 3% on a desktop (SR-5)
- container-edges / main#workspace > header.topbar "新员工培训 / 橙汁企业经营基础训练重新开局": the content of section 1 runs 264px from the left and 40px from the right (read from its outermost blocks: no .wrap): 264 and 40px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (SR-6)
- container-edges / main#workspace > div.page-head "从部门决策到经营结果橙汁供应链沙盘你将统筹采购、生产、供应链与销售，经营一家橙汁": the content of section 2 runs 264px from the left and 40px from the right (read from its outermost blocks: no .wrap): 264 and 40px are not one margin; the margin is 64-120px at 1440px (one container, equal margins, 2px either way) (and 2 more like it: "累计投资回报率0.0%累计利润 ÷ 期初投入 可", "↗本轮市场情报开局：恢复橙汁业务基础市场需求约 ") (SR-6)
- container-edges / a.skip "跳至训练台": a <a> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (SR-6)
- container-edges / aside.sidebar "◒橙汁供应链经营训练沙盘 训练空间 ▦ 经营决策台 ↗ 经营复盘 ◎ 决策教练 ": a <aside> at the top of the page, outside header.nav, main, footer.closing and nav.actionbar (and 6 more like it: "新员工培训 / 橙汁企业经营基础训练重新开局", "从部门决策到经营结果橙汁供应链沙盘你将统筹采购、", "六轮训练进度") (SR-6)
- container-edges / section#coach > div.coach-head > div > h2 "决策教练": the h2 starts 894px right of the container's left: every h1 and h2 starts on it, 2px either way (SR-6)
- container-edges / main#workspace > footer > span "固定种子 42 · 可复现经营结果 · 数据保存在当前服务内存": 1 text block starts on a left line at x 1151, 887px from the container's left: text starts on the container's left, or on one split line (x 747, 844, 941) (and 8 more like it: "库存与在途", x 577, x 566) (SR-6)
- container-edges / div#history > div.empty-state > h3 "第一份经营报告，从一次决策开始。": "第一份经营报告，从一次决策开始。" is set centred across 714px, over half the 1136px container: text that wide is set left (and 1 more like it: "结算后查看利润趋势和每轮经营明细。") (SR-6)
- container-edges / main#workspace > div.workspace-grid > div.primary-column > section.market-brief "↗本轮市场情报开局：恢复橙汁业务基础市场需求约 10,000 升。先对齐销售预测": a box over half the container wide runs 264-1076px, not on the container's lines at 264-1400px (and 2 more like it: "制定本轮经营计划四个部门，共用一份损益表。每轮代", "经营结果复盘收入、成本、库存与现金，放在一起看。") (SR-6)
- row-lines / form#decisions > div.plan-strip "本轮采购支出¥44,100预计可生产6,000 升可用产能12,000 升": a row of 3 items: its first item starts at 289px, the container's left line at 264px; its last item ends at 1051px, the container's right line at 1400px (2px either way) (SR-7)
- flush / section#coach "✳ 决策教练 规则教练 · 建议附经营依据 采购视角 先看交期，再做采购 区域合": its first line sits 0px under the top edge of aside.context-column, where the ground changes
- no-visual / main#workspace > div.workspace-grid > aside.context-column "决策教练": no picture, effect or mock in this section; a feature section needs a visual
- heading-scale / strong#round-number "01 / 06": the figure "01 / 06" is set at 24px, larger than the section headings (h2 16px); 1 more like it
- container / page: no .wrap
