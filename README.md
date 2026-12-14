# nn2k.top

个人作品集 · Astro + Cloudflare。

栈：Astro 7 · `@astrojs/cloudflare` adapter · pnpm 11 · 自动部署到 Cloudflare Workers（通过 `wrangler deploy`），自定义域 `nn2k.top`。

## 本地开发

```sh
pnpm install
pnpm dev            # http://localhost:4321
pnpm build          # 产物输出到 ./dist
pnpm preview        # 本地预览构建产物
```

需要 Node ≥ 22.23.4（astro 7.4 / mdx 8 起的要求）。

### pnpm 11 注意（本地）

pnpm 11 改了 build script 策略：`esbuild` / `workerd` 等包需要显式允许 install 时跑原生脚本。
仓库里已经 `pnpm approve-builds` 处理过，记录在 `pnpm-workspace.yaml` 的 `allowBuilds:` 下。

新装依赖后如果遇到：

```
Ignored build scripts: <pkg>
Run "pnpm approve-builds" to pick which dependencies should be allowed to run scripts.
```

执行 `pnpm approve-builds <pkg>` 即可（pnpm 11）。pnpm 10 走 `.npmrc#only-built-dependencies[]` 兜底。

### pnpm 10 注意（CI / Cloudflare Pages）

Cloudflare Pages 默认装 pnpm 10.x。pnpm 10 对 `pnpm-workspace.yaml` 的处理和 11 不同：

- pnpm 10 **要求** workspace 文件里有 `packages:` 字段，没有就报错 `packages field missing or empty`
- 本仓库用 `packages: []` 声明这是单 package、非 workspace

`.npmrc` 里同时维护了 `only-built-dependencies[]` 列表，作为 pnpm 10 的兜底（pnpm 11 忽略这行，靠 `allowBuilds:`）。

## 内容结构

每个项目是一个 markdown 文件，放在 `src/content/projects/` 下：

```
src/content/projects/
  my-project.md
  another-thing.mdx
```

frontmatter 字段（schema 见 `src/content.config.ts`）：

| 字段       | 必填 | 说明                                       |
| ---------- | ---- | ------------------------------------------ |
| `title`    | ✓    | 项目名                                     |
| `summary`  | ✓    | 列表卡片上的一句话描述                     |
| `year`     | ✓    | 年份                                       |
| `tags`     | ✗    | 标签数组                                   |
| `link`     | ✗    | 线上地址（可访问的 URL）                   |
| `repo`     | ✗    | 源码仓库 URL                               |
| `cover`    | ✗    | 封面图路径（`/covers/foo.jpg`）           |
| `featured` | ✗    | `true` 时出现在首页 hero                   |
| `draft`    | ✗    | `true` 时构建排除，便于写未完成的内容     |
| `order`    | ✗    | 排序权重，数字越大越靠前                   |

正文用标准 markdown，可加 `.mdx` 文件使用组件。

## 部署

代码仓库：[github.com/xiangwhy/nn2k.top](https://github.com/xiangwhy/nn2k.top)
线上地址：https://nn2k.top

部署走 **Cloudflare Workers Builds + GitHub 集成**：push 到 `main` 自动构建+部署。

载体是 **Cloudflare Workers**。`@astrojs/cloudflare` v15 起**不再支持 Pages 部署**（官方明确声明），配置也不再读 wrangler 文件 —— 统一走项目根的 `cloudflare.config.ts`，部署用 `cf` CLI 而不是 wrangler：

- 站点运行在 `*.workers.dev`（当前 `nn2k-top.nn2k.workers.dev`）
- 自定义域 `nn2k.top` 在 Workers → Triggers → Custom Domains 上绑定
- 构建产物在 `.cloudflare/output/v1/`：`workers/default/assets` 是静态资源，`workers/default` 是 worker 入口

### 首次部署（参考）

**1. GitHub repo**

```sh
gh repo create nn2k.top --public --source=. --remote=origin --push
```

**2. CF 创建 Worker 项目 + 接 GitHub**
- [dash.cloudflare.com](https://dash.cloudflare.com/) → Workers & Pages → Create application → Create Worker
- Worker 名字填 `nn2k-top`（要和 `cloudflare.config.ts` 里的 `worker.name` 一致，否则部署会建出另一个 Worker）
- 进 **Builds** tab → Connect to Git → 选 `xiangwhy/nn2k.top`

**3. Build 配置**

| 字段           | 值                        |
| -------------- | ------------------------- |
| Build command  | `pnpm build`              |
| Deploy command | `npx cf deploy --prebuilt` |
| Root directory | （留空）                  |

`--prebuilt` 让部署命令直接用上一步构建出的 `.cloudflare/output/v1/`，不重复构建一遍。

**4. 环境变量**

| Variable        | Value |
| --------------- | ----- |
| `NODE_VERSION`  | `22`  |
| `PNPM_ENABLE`   | `true` |

不设 `PNPM_ENABLE=true` 的话 CF Pages 会走默认 npm 构建，`pnpm-workspace.yaml` 路径会触发 pnpm 10 的兼容报错。

`NODE_VERSION=22` 解析成 CF 镜像里最新的 22.x，满足 astro 7.4+ 要求的 ≥ 22.23.4；若 CF 镜像滞后导致构建报 engine 错，把这里改成具体版本（如 `22.23.4`）。

**5. 绑定自定义域**
- Workers & Pages → `nn2k-top` worker → Settings → Triggers → Custom Domains → Add Custom Domain
- 域名 DNS 已在 Cloudflare 时自动加记录；否则去注册商加 CNAME 指向 `nn2k-top.nn2k.workers.dev`（根域可能用 ALIAS / ANAME）

### 日常部署

改完代码 `git push`，Workers Builds 自动重新构建+部署，约 1 分钟生效。

### 本地验证（不需要登录，不会真上传）

```sh
pnpm build                # 产物落在 .cloudflare/output/v1/
npx cf deploy --dry-run   # 跑一遍部署前检查：资源文件、绑定、配置
```

### 旧的 CF Pages 项目

v14 时代靠 CF Pages 检测 `dist/wrangler.json` 自动跑 `wrangler deploy`；v15 不再生成这个文件，那条路已经失效。

把 Pages 项目的 GitHub 集成断开（Pages 项目 → Settings → Builds & deployments → Disconnect），否则它会跟 Workers Builds 抢着构建。Pages 项目本身留着不用管，也可以删掉。

## 目录速览

```
src/
├── content.config.ts      # 内容集合 schema
├── content/projects/      # 项目 markdown
├── content/links/         # 文章流（linkblog）markdown
├── layouts/Base.astro     # 基础 HTML 壳
├── components/            # Header / Footer / ProjectCard / ProjectRow / Seal
├── pages/
│   ├── index.astro        # 首页：hero + 重点项目 + 其他列表
│   ├── about.astro        # 关于页
│   ├── 404.astro
│   ├── projects/
│   │   ├── index.astro    # 项目全列表
│   │   └── [...slug].astro# 项目详情（动态路由）
│   └── links/
│       ├── index.astro    # 文章流：按月分组
│       └── rss.xml.ts     # RSS 2.0 端点
└── styles/global.css      # 设计 token + 基础排版

根目录：
├── astro.config.mjs       # CF adapter + sitemap + mdx 集成
├── pnpm-workspace.yaml    # pnpm 11 allowBuilds（pnpm 10 兼容用 packages: []）
├── .npmrc                 # pnpm 10 兜底的 only-built-dependencies
└── public/                # favicon / og-image / robots 等静态资源
```

## 设计方向（备忘）

- 暖纸 `#F1EEE7` + 墨黑 `#1A1814` + 一处朱砂红 `#B5302A`
- 标题 IBM Plex Serif，正文中文字体走系统栈
- 签名元素：印章（`src/components/Seal.astro`），字符当前是「翔」，出现在 Header 品牌名旁 + 首页 hero 各一次
- 暗色模式跟随系统 `prefers-color-scheme`，自动切换调色板
- 设计有意避开 AI 默认三模板（奶油 + 衬线 / 纯黑 + 荧光 / 报纸分栏）

## 待办

- [x] 替换 `src/content/projects/placeholder-*.md` 为真实项目（`6af2144`）
- [x] 写 `src/pages/about.astro` 正文（`6af2144`）
- [x] `/links/` 文章流 + RSS（commit 待）
- [ ] 3 个项目 markdown 的项目背景段 TODO 填具体动机
- [ ] （可选）评论 / 分析：Giscus + Plausible / Umami 都免费，按需接入