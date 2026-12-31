# Letzi 内容维护指南

把准备公开的文件放进 `src/content/public/`。栏目取决于所在目录，书籍、分类、列表、搜索和下载地址随文件生成。日常维护无需修改页面、路由或样式。

## 快速开始

1. **写一篇笔记**。把 [Markdown 模板](templates/article.md) 复制到 `src/content/public/notes/mathematics/optimization/`，重命名并替换正文。需要新专题时直接创建子目录。
2. **公开 PDF 或代码**。把文件放进目标栏目，例如 `papers/数学笔记.pdf` 或 `experiments/示例.py`。需要自定义标题、标签或草稿状态时，把 [元数据模板](templates/file.meta.yaml) 复制到同目录，以对应的文件名保存。
3. **新建网页书**。把 [网页书模板](templates/web-book/) 复制到 `library/<学科>/<专题>/<书名>/`，替换简介和章节。增加编号章节即可更新目录和前后章链接。
4. **核对发布状态**。先在开发预览中打开目标栏目，确认分类、链接和附件，再执行 `npm run build`。`example: true` 仅显示示例标记，待发布内容使用 `draft: true`。

## 目录

```text
src/content/public/
  library/<学科>/<专题>/<书籍>/
    index.md                     # 书籍简介，可改用 index.mdx
    01-Introduction.md
    02-专题/
      index.md                   # 可选的分组简介，同时是可阅读章节
      01-推导.mdx
      02-课堂笔记.pdf
      02-课堂笔记.meta.yaml
      01-推导.assets/
        图示.png
        example.py
    _assets/                     # 书籍简介的附件
  notes/<学科>/<专题>/<笔记>.md
  projects/<文件>.md
  papers/<文件>.pdf
  experiments/<文件或目录>
  blog/<文章>.md
  resources/<文件>
  personal/reading/<文件>
  personal/thoughts/<文件>
  cv/index.md                    # /cv/ 的公开资料，也可使用 index.mdx 或 index.pdf
  cv/<其他公开资料>
```

五大学科目录使用以下固定 ID。专题可以直接新建，例如 `notes/mathematics/凸分析/`。栏目列表、专题页、折叠侧栏和计数会根据已公开内容生成。没有学科的普通条目显示在 **Uncategorized**，有学科但省略专题时使用 **General**。Blog 继续按年份分组，Personal 只使用 Reading 和 Thoughts。

| 目录 ID | 显示名称 |
| --- | --- |
| `mathematics` | Mathematics |
| `computer-science` | Computer Science |
| `artificial-intelligence` | Artificial Intelligence |
| `software-engineering` | Software Engineering |
| `engineering` | Engineering |

## 元数据

Markdown／MDX 的 YAML 写在文件开头两个 `---` 之间。独立 PDF 或其他二进制文件可以放同名 `.meta.yaml`，如 `课堂笔记.pdf` 与 `课堂笔记.meta.yaml`。同目录里不同扩展名文件重名时，可用 `课堂笔记.pdf.meta.yaml` 只给 PDF 设置元数据。所有字段都可省略。

| 字段 | 用途 |
| --- | --- |
| `title`、`description` | 标题与摘要。标题默认从文件名或书名目录提取。摘要缺省时省略。 |
| `subject`、`topic` | 显式覆盖路径推断。学科使用固定 ID。专题可写已有 ID，也可写新的专题名。书的章节继承书籍分类。 |
| `tags` | YAML 字符串列表，例如 `[凸性, Numerical Methods]`。新标签自动加入筛选。 |
| `created`、`updated` | ISO 日期字符串，例如 `'2026-12-01'`。日期缺失时不显示。首页只收录填写过日期的内容并优先取 `updated`，Blog 缺少 `created` 时归入 Undated。 |
| `type`、`order` | 书籍简介可选 `book`、`course-notes`、`study-guide`。普通条目自动成为 `article`，书内文档成为 `chapter`。可用非负整数 `order` 覆盖同级章节的文件编号。 |
| `draft`、`example` | `draft: true` 排除条目及其所属附件。演示资料写 `example: true`。 |
| `language` | `zh` 或 `en`。默认根据标题推断。 |
| `related` | 使用相对于当前文件的源文件路径，例如 `['../优化/梯度下降.md']`。关系会双向显示。 |
| `cover`、`caption` | 书籍封面可写相对图片路径，或用 `curve`、`matrix`、`tree`、`graph`。图片的图注写入其 sidecar 的 `caption`。 |
| `slug`、`category` | 可选 URL 短名，以及 Personal 的 `reading`／`thoughts`。Personal 文件放在对应目录即可推断。 |

有公开来源和事实时可填 `source`、`citation`、`access`、`repository`、`technologies`、`status`、`environment` 或 `artifacts`。其中 URL 使用 HTTP 或 HTTPS。

## 网页书与章节

1. 在 `library/<学科>/<专题>/` 下创建书籍目录。复制 [书籍简介](templates/web-book/index.md)，按实际内容填写 `type`。省略简介时，只要目录中出现公开章节，站点也会生成默认书籍主页。
2. 将 Markdown、MDX 或 PDF 放入书籍目录。建议用 `01-`、`02-` 开头，也可以填同级唯一的 `order`。用子目录建立多级目录。子目录的 `index.md` 或 `index.mdx` 会成为该分组的简介页。
3. 使用 Markdown 标题生成页内目录。数学公式支持 `$…$`、`$$…$$`，代码块写语言名可高亮。MDX 可使用 `<Disclosure label="Show details">`、`<Callout label="Definition">` 和 `<Equation tex="x^2" number="1.1" />`。这些组件由站点提供。MDX 的导入、导出、JS 表达式和任意 HTML 不开放给内容文件。

## 文件、插图和附件

| 文件 | 网站处理 |
| --- | --- |
| Markdown、MDX | 阅读页、正文检索、页内目录和相对链接。 |
| PDF | 独立阅读页、嵌入预览、分页、全屏、原件和下载。搜索使用已有文本层。扫描件显示搜索限制。加密或无法提取文本的 PDF 保留元数据搜索。 |
| PNG、JPEG、WebP、GIF、AVIF | 响应式预览、图注和原图链接。 |
| Python、C／C++、Rust、JavaScript、TypeScript、Java、Go、Shell、SQL、R | 代码预览、语法高亮、复制和下载。 |
| CSV | UTF-8 表格预览。首行为列标题，预览最多 50 行数据和 20 列，单元格以文本显示。 |
| Jupyter Notebook | 静态单元格源文本与已有纯文本输出，最多 60 个单元格。 |
| ZIP、7z、TAR、GZ、TXT、JSON、LOG、XLSX、DOCX、PPTX、ODT、ODS、Parquet、BIN、DAT | 下载入口。不会解压或执行。 |

直接把独立文件放入栏目或专题目录，它就会拥有阅读入口。源码、CSV 和 Notebook 超过 2 MiB 时只保留下载。未列出的类型可以打包为 ZIP。

将归属于某篇文章或某个章节的文件放在它旁边的 `<文件名>.assets/`。例如 `01-推导.mdx` 对应 `01-推导.assets/`。`index.md` 或 `index.mdx` 也可使用同目录的 `_assets/`。这些附件出现在所属页面的 Attachments 中。需要插入正文时使用相对路径：

```markdown
![示意图](<01-推导.assets/示意 图.png>)
[下载示例源码](<01-推导.assets/示例 程序.py>)
[查看另一篇笔记](<../另一专题/笔记.md#小节>)
```

中文和空格可直接用于文件名。Markdown 路径含空格时用尖括号或 URL 编码，路径分隔符使用 `/`。网站会给页面 URL 生成短名，并对中文 URL 和下载地址做编码。

## 编辑、移动、删除与草稿

- 修改正文或 sidecar 并保存，开发服务器会更新已打开页面。公开内容有实质更新时，由作者更新 `updated`。
- 移动正文时一并移动 sidecar 和所属附件目录。移动栏目、主分类或修改短名会改变 URL。对于需要保留的相对引用，随文件更新引用路径。
- 删除文件会移除对应页面、分类计数、搜索结果、双向关系和章节导航。指向已删除源文件的链接会保留文字。若文件仍在但章节标题已变化，请更新指向旧锚点的链接，否则构建会报错。
- 公开仓库里暂不发布的内容使用 `draft: true`。整本书或某个分组暂不发布时，在其 `index.md` 或 `index.mdx` 中标记草稿。所属章节和附件会一同排除。与草稿并排的普通文件仍是独立条目，需要各自标记草稿，或放进草稿所属的 `.assets/` 目录。
- 私密笔记、凭证和临时资料应放在 Git 仓库之外，也不要通过符号链接或目录联接引入。草稿标记只控制构建输出。放进 `src/content/public/` 的受支持普通文件默认为公开资料。
- 仓库根部的 `public/` 专供站点图标。构建会拒绝该目录里的其他文件或子目录。正文、图片及附件应通过 `src/content/public/` 管理。

## 预览与构建

```powershell
npm ci
npm run dev -- --background
npm run astro -- dev status
npm run astro -- dev logs
npm run astro -- dev stop
npm run build
```

静态产物位于 `dist/`。构建后可用 `npm run preview` 检查生产页面。公开站点只需要构建产物，检索和 PDF 预览均可在静态站点运行。

| 遇到的问题 | 通过文件修复 |
| --- | --- |
| 新文件没出现 | 检查栏目目录、文件扩展名、YAML 和草稿状态。若是附件，检查同名正文或所属 `index` 文件是否存在并公开。可用 `npm run astro -- dev logs` 查看解析错误。 |
| 出现重复路由或章节顺序 | 将同一分类下会生成相同 URL 的文件重命名，或者设置不同的 `slug`。同一章节目录内为显式的 `order` 使用不同整数。 |
| 图片或链接失效 | 相对链接以当前源文件所在目录为起点。移动文件后同步修改相对路径和标题锚点。运行构建核对生成的链接、锚点和引用资源。 |
