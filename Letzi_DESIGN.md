# Letzi — UI Design Specification

Version 2.7 · User-selected pixel-academic system · 2026-12-31

This revision supersedes Retro Paper v1.2 and consolidates choices 1–80. Choice 81 (list hover) was not answered. All `none` choices are deferred rather than treated as approval. The standalone prototype is for design review, not a deployed website.

## 1. Objective and scope

Letzi is a public, bilingual-content personal technical website with an English interface. It combines a personal portfolio, a structured digital library, independent notes, projects, paper reading, experiments, a blog, resources, and a CV. The visual language is Pixel Engineering: precise engineering layouts with a restrained, deliberate pixel-art identity. Pixel styling is strongest in the wordmark, small interface glyphs and library covers, while long-form reading, math and source code remain crisp and conventional. The site must remain easy to extend through Markdown/MDX and centralized configuration. Do not imitate a specific proprietary UI or falsely imply an academic affiliation.

Use the design guidance of Anthropic's Frontend Design, Vercel's Web Interface Guidelines, and Humanizer-zh as references; this file is the project-specific specification. The external skills are references, not installed dependencies. Do not let generic design advice override the agreed restrained visual direction.

## 2. Design tokens and typography

| Token | Light | Dark |
|---|---|---|
| Page/reader background | #F1F1EC | #202020 |
| Text | #29251F | #E9E9E9 |
| Accent | #A63D24 | #E38C73 |
| Decorative border | #A8A8A8 | #585858 |
| Muted text (implementation default) | #666666 | #B8B8B8 |
| Code/header surface (implementation default) | #E4E4DE | #2C2C2C |
| Link hover surface | #E9D4CA | #49332E |

Use a custom original 5×7 pixel LETZI wordmark, accessible label “Letzi,” no university symbols. Pixel icons (black/white) and book cover illustrations; project status is the explicit exception using linear functional icons and text. Pixel accents do not extend to body text, equations or plots.

- Heading: Georgia bold, CJK serif fallback; brick-red square before H1 and smaller square before H2, none for H3. Body: Georgia / Noto Serif SC / Source Han Serif SC / Songti SC / SimSun, 16px, line-height 2.2, warm black. Chinese prose first-line indent (2em), no extra paragraph gap; same paragraph style applied to English in prototype pending review. UI sans-serif; code monospace. H1 36px, H2 26px, H3 20px are implementation defaults, not new user choices.
- Reader maximum text width 960px. Full-width adaptive site shell, but ordinary content (Home, Library, Notes, Projects, Papers, Experiments, CV, Blog, Resources) uses a centered responsive container with an initial max-width of 1040px. Header and footer backgrounds/rules span the viewport; their contents align to the same centered axis. Reader shell is independently centered and has a responsive maximum equal to the sidebar width + 8px divider + 1040px article outer width. Mobile/tablet <=1000px switches to a single-column reader with collapsible navigation, 16px gutters; desktop gutters are at least 32px. This supersedes choice 79 only for content distribution, in response to whole-page review; the 1040px limit and breakpoint are review defaults. Reader outlined in a fine border, same background as surroundings, no shadow. Chapter sidebar resizable (initial 240px, bounds 180–400px proposed defaults), local browser preference.
- 1px neutral dividers, square corners, no card-based lists, marketing hero, gradients, decorative badges, faux terminal copy or unnecessary motion. Text links underlined accent, pale red hover; external links add original pixel diagonal arrow. Emphasized prose uses bold accent. Use focus rings; interactive boundaries/text must meet contrast, controls may use stronger borders than decorative lines. Dark selected fill uses dark text instead of white when contrast requires it.
- Date ISO YYYY-MM-DD. Tags are 1px brick-red outline rectangles, no fill. Metadata below title: tags, separate creation/update line, rule. Breadcrumbs use ›.

## 3. Navigation and pages

Ten canonical routes: Home /, Library /library/, Notes /notes/, Projects /projects/, Papers /papers/, Experiments /experiments/, CV /cv/, Blog /blog/, Resources /resources/, Personal /personal/. English UI, mixed-language content. Desktop: wordmark top left, search box with Ctrl+K and sun/moon control, horizontal navigation on second line separated by a rule. Current section filled rectangular accent with contrasting text. Scroll: shrink to single-line navigation with menu access, search, theme and article title. Reserve the measured expanded header height in document flow, keep the visual header fixed, and only change the compact state at separate thresholds (collapse at 220px, expand at 80px). Recompute header dimensions on resize/navigation; schedule scroll updates once per animation frame. Adjust anchor and chapter-sidebar offsets to the measured visible header. Do not allow a header-height change to shift the document scroll position or cause repeated threshold toggling. Mobile: top expansion menu; chapter contents opened by labeled-accessible icon, no horizontal viewport overflow. Reading progress thin accent line at top. Footer pixel wordmark, GitHub/RSS where configured, copyright.

| Page | Structure |
|---|---|
| Home | 64×64 original monochrome pixel portrait (draft until approved), short factual intro next to avatar, icon+text public links. No duplicate section cards. Recent updates: date + [Section] first line, linked title second line, vertical gray line and red square nodes, generated from real update metadata. |
| Library | Subject → topic → book → chapter; compact original pixel cover + title separated by rules. In the catalog, subject headings are H2, topics H3 and book titles H4. |
| Chapter reader | Nested chapter sidebar with thin vertical hierarchy guides, current red square, 32px rows, no completion marks; article outline and toolbar, chapter previous/next with labels above titles and no individual boxes; optional desktop in-page TOC. |
| Notes / Blog | Notes use subject → topic → independent note. Blog is grouped by year and defaults to reverse chronological order. Compact separated rows, title/date/excerpt and tag filters. |
| Projects | Real title, purpose, status icon+text, repository links, technologies. |
| Papers | Bibliographic listing, external source, author's notes clearly separate. |
| Experiments | Objective, methods, environment, parameters, actual results, limitations and reproducibility. |
| CV | Verified facts only; print-friendly. |
| Resources | Grouped searchable curated links with source and access details. |
| Personal | Selected public reading notes and personal thoughts. Separate personal categories, not the academic subject taxonomy. No personal diary or sensitive private content is included in the public build. |

### 3.1 Unified taxonomy and content hierarchy

Navigation identifies the **type of content**; taxonomy identifies **what it is about**. The same stable subject/topic dictionary applies to Library, Notes, Projects, Papers, Experiments and Resources. Blog remains chronological, with optional taxonomy metadata for search and cross-links.

| Subject | Initial topic vocabulary (expand as real content arrives) |
|---|---|
| Mathematics | Analysis & Calculus; Linear Algebra; Probability & Statistics; Optimization; Discrete Mathematics; Numerical Methods |
| Computer Science | Data Structures & Algorithms; Computer Architecture; Operating Systems; Computer Networks; Databases; Theory of Computation |
| Artificial Intelligence | Machine Learning; Deep Learning; Reinforcement Learning; Search & Optimization; Language Models; AI Engineering |
| Software Engineering | Programming Languages; Software Design; Testing & Reliability; DevOps & Tooling; Web Development |
| Engineering | Systems Modeling; Control Systems; Robotics; Mechanics & Energy |

Each document has one primary subject and one primary topic that belongs to it. Tags cover finer-grained or cross-cutting concepts (e.g. Convexity, Convergence, Matrix Methods, MDP), not a second directory tree. Explicit relation IDs connect documents across collections and subjects; one canonical file per item, no duplicate copies. Choose the most relevant primary location: mathematical optimization theory belongs to Mathematics / Optimization; AI search methods belong to AI / Search & Optimization. Link the overlapping concepts instead of duplicating a book or note. For an interdisciplinary document, use tags and related IDs.

- Library = systematically ordered collections (Course Notes, Study Guides, Books) and chapters, Notes = independent concepts/proofs/tricks, Projects = software/engineering artifacts, Papers = paper citations and reading notes, Experiments = reproducible methods/results, Resources = curated external materials. Blog = public technical essays and learning reflections; Personal = curated nontechnical personal writing; CV = verified personal profile.
- Catalog pages use a centered 1040px two-column layout: a compact ~204px subject navigation within that container, separated by a thin rule; adjacent content lists use subject H2 (28px bold Georgia, red square and horizontal rule), topic H3 (13px medium-weight sans-serif; solid brick-red rectangular label with contrasting white text in light mode and dark text on the lighter accent in dark mode; trailing neutral horizontal rule; inset under the subject and grouped by a thin vertical rule), item H4 (19px bold Georgia, visually nested under the topic, with title/date/short optional description/tags). Separate subject groups with more vertical space than topics; retain thin separators between entries in the same topic. Hide displayed row tags that exactly duplicate the primary subject/topic label (retain metadata and filterability). On narrow screens use 23px/13px/17px respectively. Use the same hierarchy in Library and Notes, and reuse it in other taxonomy catalog pages for consistency. This review change applies to catalog content only, not the approved category sidebar or article typography. The subject navigation displays populated categories and counts only; selecting a subject expands its populated topics; clicking subject/topic headings opens that category. Responsive narrow screens collapse category navigation to a disclosure. No giant card groups or empty category placeholders.
- Category routes encode subject and topic (e.g. /notes/mathematics/optimization/); filters are additive tag constraints within the selected category, each chip removable; sort applies within taxonomy groups. Prototype uses hash routes to illustrate this structure without a server. Blog uses year grouping instead.
- Breadcrumbs and search show collection › subject › topic › content (and book › chapter for book chapters). Every ancestor points to the appropriate directory. Related articles across collections use semantic IDs, not folder duplication. Use actual content counts, not fabricated statistics.
- Personal has only two initial categories: Reading (reading notes, book reviews and reactions) and Thoughts (reflections, insights, essays and personal interests). Add categories only when actual content warrants them, not in anticipation. Personal category routes e.g. /personal/reading/; technical learning notes still go in Library or Notes, research paper notes in Papers. Personal uses the same centered catalog layout/filters and reading template but no academic subject tree. It is a public publishing category, not an authenticated area: only reviewed public material may be copied into the public repository. Private journals/reading notes must stay in a separate private local store; never rely on unlisted URLs or a draft flag for security.
- Keep taxonomy IDs stable (e.g. mathematics, computer-science, optimization, reinforcement-learning). Labels may be renamed without changing IDs; each topic is validated against its primary subject. Add new topics in the shared taxonomy configuration only. The initial topic vocabulary is a proposed expandable classification, not a requirement to create content for empty areas.

## 4. Shared component decisions

| Component | Accepted specification |
|---|---|
| Search | Full rectangular entry with Ctrl+K, centered modal (Esc close); result title + complete taxonomy breadcrumb + contextual excerpt |
| Filter/sort | Compact single row: current-section search, optional dropdown of real tag checkboxes, recent/title sorting. A second compact line shows live result count and removable selected-tag chips (only when selected), with clear-all. Keyword and checked tags constrain current side-navigation category; AND across checked tags. Keep controls mounted while updating only results/count/chips to preserve keyboard focus. No duplicate subject/topic filters; existing left category tree is canonical. Narrow screens wrap search above controls. |
| Code block | Square thin border, light filename header, line numbers, copy; Python/C++ tabs, active solid accent; immediate text/icon feedback in original Copy button |
| Inline code | Unresolved: neutral unboxed monospace is provisional |
| Math | Centered, no fill or border, right-side accent chapter number (2.1); actual TeX/KaTeX in production |
| Definition/theorem | Accent header, contrasting text, light/same-surface body, square border |
| Figure | Descriptive caption with red square, figure number and text |
| Chart | Subtle dashed coordinate grid, accent first curve; square slider thumb and thin track |
| Table | Accent header + contrasting text, gray horizontal separators |
| Quote | Accent left rule, italic text, no fill |
| Footnotes / references | Accent superscript numbers; IEEE numbered bibliography |
| Anchor | Pixel link glyph next to heading, visible on hover and focus (touch-accessible) |
| Disclosure | Accent pixel square with +/- and clear label |
| Knowledge graph | Square nodes, active red; article local neighborhood graph, meaningful explicit relations, global graph has search/zoom/list alternative |
| Revision log | Vertical timeline with red square nodes and real dates/change descriptions |
| Comments | Expanded on opted-in public pages, actual Giscus after setup; no fake form or misleading success |
| Reading toolbar | Thin square-bordered text+pixel-icon controls, feedback in place |
| PDF | Browser print to PDF, white background, left-aligned category/title/date and red square heading marker; hide chrome and comments |
| Project status | Line icons + text, not colored badge |
| Theme | Sun/moon icon, persisted locally, OS fallback |
| Reading state | Scroll progress only, no chapter completion marks |
| List hover | Choice 81 unanswered; default subtle link underline/color feedback, subject to review |

Generic button appearance, article-list information hierarchy, inline code and homepage section entrance were rejected/deferred. Do not reintroduce generic entry cards. No custom promotional copy. The preview makes only necessary provisional styling choices; review whole pages before refining.

## 5. Content and implementation architecture

Use Astro + Starlight for the actual static GitHub Pages build. Keep Markdown/MDX local and tracked with Git. One root configuration for navigation, subjects, tags and content schemas. A public repo is never a private notebook.

```text
letzi.github.io/
  src/
    content/
      library/<subject>/<topic>/<book>/<chapter>.mdx
      notes/<subject>/<topic>/<slug>.md
      projects/<slug>.md
      papers/<slug>.md
      experiments/<slug>.mdx
      blog/<slug>.md
      personal/<kind>/<slug>.md
      resources/<slug>.md
    components/
    layouts/
    pages/
    styles/
    config/taxonomy.ts
    content.config.ts
  public/
  .github/workflows/deploy.yml
  astro.config.mjs
  package.json
```

Canonical metadata: title, description, one validated primary subject ID, one validated primary topic ID, tags, language, created, updated, visibility/draft, explicit relations; book/chapter order, paper citation, project status and experiment artifacts only where applicable. Stable content IDs and slugs. Validate subject/topic membership and unique IDs, metadata, links, chapter order, public visibility at build time. Use metadata to generate category views; directory placement is for local maintenance, not a second source of truth. Update history derived from meaningful versioned changes, not build dates. Never commit private drafts/secrets or expose them through search indexes, build artifacts or Git history. Separate private local store/repository; draft flag alone is not privacy.

Production: static pages, full-text Chinese/English search (evaluate tokenizer/indexing), actual KaTeX and syntax highlighting, reusable plot component, graph from public explicit relations, print CSS, RSS, optional Giscus per article and automatic GitHub Actions deployment. No central server initially. Review GitHub account/repo ownership and correct Pages URL before publication. Use locked dependencies; consult current official docs at implementation.

## 6. Acceptance and rollout

1. Review the standalone ten-section HTML prototype, especially Home, Library and reader in light/dark and desktop/mobile. Sample content is clearly identified and not published. Do not treat the prototype as the production content engine.
2. Create shared styling/components and Astro content collections, then implement representative pages. Validate public content before release.
3. Implement and test actual search, taxonomy, math, code, responsive navigation, theme and chapter ordering.
4. Add graph and interactive math, printing, revision history and real comments. Configure external services explicitly.
5. CI build, content/links/schema checks; visual test at wide desktop 1440×900, tablet 1024×768, mobile 390×844 and both themes. Check long English/CJK titles, code/formulas/tables, keyboard focus, contrast, search, filtering, print and missing-content states. Deploy only approved public content.

## 7. Reference resources

- https://github.com/anthropics/skills/tree/main/skills/frontend-design
- https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines
- https://github.com/op7418/Humanizer-zh
- https://starlight.astro.build/guides/sidebar/
- https://docs.astro.build/en/guides/content-collections/

Status: consolidated design and local review prototype; production build and public deployment are not yet completed. No actual biographical claims, results or publication history should be inferred from demo data.
