# Letzi

Letzi 是使用 Astro 预渲染的静态知识网站。英文界面支持中英文 Markdown、MDX、PDF 和附件。设计以 [v2.7 规范](Letzi_DESIGN.md) 与 [HTML 原型](Letzi_Prototype.html) 为依据。

日常维护从 [内容维护指南](CONTENT_GUIDE.md) 开始。发布内容放在 `src/content/public/`，对应的目录、检索和页面随文件更新。

```powershell
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev stop
npm run build
```

本地构建产物放在 `dist/`。
