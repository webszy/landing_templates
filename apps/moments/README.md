# Moments

Moments 是用 Pingfusi Copy Anything 从公开模板捕获的摄影站点。首页、About 和 Contact 共用一个静态站点根目录。照片墙沿用原站的指针和触摸交互、相片详情、前后切换、点赞与收藏。55 张作品各有一张本地缩略图和一张大图。

在仓库根目录运行 `npm run dev -- moments`，终端会显示预览地址。`npm run check --workspace=@templates/moments` 检查本地引用和脚本，`npm run build --workspace=@templates/moments` 生成 `apps/moments/dist/`。

开发预览的 `/api/contact` 将有效留言保存到本应用的 `.local-inbox/`。可用 `MOMENTS_INBOX` 指定其他目录。部署 `dist/` 时，表单需要同源的 `POST /api/contact` 接口。成功响应为 `{"ok":true}`，失败响应可提供 `{"error":"…"}`。本地接收器不发送邮件。

运行时源码位于 `targets/moments/clone/`。三个 `targets/moments*` 目录分别保留各页的捕获和审核凭据。重新执行三个 target 的 `capture-build` 后，在应用目录运行 `node scripts/restore-runtime.mjs`，即可恢复原站运行脚本、作品资源和子页入口。每次发布新草稿后应在真实托管地址打开照片并验证页面跳转。

检查结果见 [QA.md](QA.md)。
