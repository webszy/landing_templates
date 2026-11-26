# Quayside — CopyAnything clone

原站：https://quayside-template.modulify.website/ （Modulify 模板，货运物流落地页）

在仓库根目录：

```sh
npm run dev -- quayside      # 或 npm run dev:quayside
npm run check --workspace=@templates/quayside
npm run build --workspace=@templates/quayside
```

实际端口见启动日志（3100–3200 随机，本次为 3125）。`dist/` 可独立作为站点根目录部署。

- 源码：`targets/quayside/clone/`（由 `capture-build` 从捕获的 DOM 生成，不要手改 `index.html`）
- 行为修复：`targets/quayside/clone/fixes.js`（手工维护，重建时通过 `--fixes` 接线）
- 原始捕获与校验：`targets/quayside/`（`live.json` / `clone.json` / `coverage.json` / `dom.html` / `motion-doc.json` / `workflow.jsonl`）
- 迭代记录与站点发现：`targets/quayside/NOTES.md`

## 副本包含什么

捕获式构建：保留原站 doctype、自托管 2 个样式表与 8 个 woff2 字体，剥离 `<script>`/CSP。原站图形全部是内联 SVG，
没有 `<img>`/`<video>`，因此 media 目录为空是事实而非遗漏。

`fixes.js` 复现了两处 JS 驱动的行为：

1. **故事标签进度条**：原站把它设为 `animation-play-state: paused`，静态副本会从 0 起算导致进度条宽度为 0。
   按 `live.json` 实测宽度（37.17px / 433.656px 轨道）反推暂停相位。
2. **头部 Platform 大菜单**：面板自身声明 `transition-[opacity,translate,visibility]`，展开态就是捕获的标记去掉
   `invisible` / `opacity-0` / `translate-y-1.5` 并去掉 `inert`；用真实指针验证过开合。

动效由捕获的 CSS 承载（69 条轨道，60 条 css-inherited），rAF 驱动的航线动画与跑马灯由 motion pass 采样回放。

## 检查范围

`config.checkRoutes: false`：单页副本保留了原站的站内链接（`/network`、`/industries` 等），这些路由不在交付范围内，
`check` 会跳过它们，但仍然校验全部资源引用（带扩展名的路径）。

## 校验状态

机器门禁（`pingfusi status quayside`）：target / assets / measure / build / visual / coverage / strict / behavior 全部通过。
`--visual` 0/7014、strict 0/23499（1728px）。1383 个位于 rAF 动效子树内的标记按凭据排除。
独立审核状态见 `targets/quayside/review-qa.json`；未获批准前不应称为已完成。
