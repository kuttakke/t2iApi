# T2I-API 项目指南

## 项目概述

T2I-API 是一个基于 **Playwright** 和 **Express** 的 HTML 转图片服务。支持以下功能：

1. **HTML/Markdown → Image**: 直接传入 HTML 或 Markdown 内容，返回生成的图片
2. **Template → Image**: 使用 [Eta](https://eta.js.org/) 模板引擎渲染模板 + JSON 数据，生成图片

**核心价值**：为需要服务端生成图片的应用（如动态卡片、分享图、报表截图等）提供高性能、可复用的截图服务。

## 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Node.js (ES Modules) |
| 语言 | TypeScript 5.9+ |
| Web 框架 | Express 5.x |
| 浏览器自动化 | Playwright 1.58+ |
| 模板引擎 | Eta 4.5+ |
| 包管理器 | pnpm 10.30.3 |

## 项目结构

```
t2i-api/
├── src/                      # 源代码目录
│   ├── index.ts              # 应用入口
│   ├── routes/
│   │   ├── html-to-image.ts  # /api/html-to-image
│   │   ├── markdown-to-image.ts  # /api/markdown-to-image
│   │   ├── template-render.ts    # /api/template/*
│   │   └── screenshot.ts     # /api/screenshot (旧版)
│   └── services/
│       ├── screenshot.ts     # Playwright 截图服务
│       ├── page-pool.ts      # 页面池管理
│       ├── markdown.ts       # Markdown 转 HTML
│       └── template-engine.ts    # Eta 模板引擎服务
├── templates/                # 模板文件目录
│   ├── user-card.eta        # 用户名片模板示例
│   └── quote-card.eta       # 名言卡片模板示例
├── dist/                     # TypeScript 编译输出
├── package.json
├── tsconfig.json
└── README.md
```

## 构建与运行命令

```bash
# 安装依赖
pnpm install

# 开发模式（热重载）
pnpm dev

# 编译 TypeScript
pnpm build

# 生产模式运行
pnpm start

# 直接运行（不编译）
pnpm start:ts
```

## API 接口

### POST /api/html-to-image

将 HTML 内容转换为图片。

**请求参数**：

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| html | string | 是 | - | 要截图的 HTML 内容 |
| width | number | 否 | 1200 | 视口宽度 |
| height | number | 否 | 630 | 视口高度 |
| type | 'png' \| 'jpeg' | 否 | 'png' | 图片格式 |
| quality | number | 否 | 80 | JPEG 质量 (1-100) |
| fullPage | boolean | 否 | false | 是否截取完整页面（HTML/Markdown 默认 false，Template 默认 true） |
| deviceScaleFactor | number | 否 | 1 | 设备像素比（Template 默认 2） |
| timeout | number | 否 | 30000 | 截图超时时间（毫秒） |

### POST /api/markdown-to-image

将 Markdown 内容转换为图片。

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| markdown | string | 是 | - | Markdown 内容 |
| width | number | 否 | 1200 | 视口宽度 |
| height | number | 否 | 630 | 视口高度 |
| type | 'png' \| 'jpeg' | 否 | 'png' | 图片格式 |
| fullPage | boolean | 否 | true | 是否截取完整页面（Markdown 默认 true） |

### POST /api/template/:name

使用指定模板和数据渲染图片。

**请求参数**：

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| data | object | 否 | {} | 模板数据 |
| width | number | 否 | 1200 | 视口宽度 |
| height | number | 否 | 630 | 视口高度 |
| type | 'png' \| 'jpeg' | 否 | 'png' | 图片格式 |
| fullPage | boolean | 否 | true | 是否截取完整页面（模板默认 true） |
| deviceScaleFactor | number | 否 | 2 | 设备像素比（模板默认 2x） |
| timeout | number | 否 | 30000 | 截图超时时间 |

**示例请求**：
```bash
curl -X POST http://localhost:3001/api/template/user-card \
  -H "Content-Type: application/json" \
  -d '{
    "data": {
      "username": "Alice",
      "avatar": "https://example.com/avatar.jpg",
      "title": "Pro Member",
      "bio": "Full-stack developer",
      "followers": 1234
    },
    "width": 800,
    "height": 600
  }'
```

### GET /api/template

获取所有可用模板列表。

### GET /api/template/:name/preview

预览渲染后的 HTML（调试用）。

**Query 参数**：
- `data`: JSON 字符串格式的模板数据

**示例**：
```
GET /api/template/user-card/preview?data={"username":"Test"}
```

## 模板系统

### 模板引擎

使用 [Eta](https://eta.js.org/) 作为模板引擎，语法类似 EJS，但体积更小、性能更好。

### 模板文件位置

默认放置在项目根目录的 `templates/` 文件夹，可通过环境变量 `TEMPLATES_DIR` 自定义。

### 支持的文件扩展名

- `.eta` (推荐)
- `.ejs`
- `.html`

### 模板语法

```html
<!-- 输出变量 -->
<p>Hello, <%= it.username %>!</p>

<!-- 条件语句 -->
<% if (it.isVip) { %>
  <span class="vip">VIP</span>
<% } %>

<!-- 循环 -->
<% it.items.forEach(function(item) { %>
  <li><%= item.name %>: <%= item.value %></li>
<% }) %>

<!-- 使用默认值 -->
<p><%= it.title || 'Default Title' %></p>
```

### 模板示例

**user-card.eta**:
```html
<!DOCTYPE html>
<html>
<head>
  <style>
    /* 内联 CSS 样式 */
    .card { background: #fff; padding: 20px; }
  </style>
</head>
<body>
  <div class="card">
    <h1><%= it.username || 'Anonymous' %></h1>
    <p><%= it.bio || '' %></p>
  </div>
</body>
</html>
```

### 添加新模板

1. 在 `templates/` 目录创建 `.eta` 文件
2. 文件名将作为模板名称（如 `my-template.eta` → `POST /api/template/my-template`）
3. 重启服务或等待自动扫描（生产环境缓存，开发环境可热重载）

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | HTTP 服务端口 | 3001 |
| `PAGE_POOL_SIZE` | Playwright 页面池大小 | 4 |
| `TEMPLATES_DIR` | 模板文件目录 | `./templates` |

## 架构设计

### 页面池（Page Pool）

为提高性能和资源复用，服务实现了页面池模式：

1. **预创建**：服务启动时预先创建指定数量的页面实例
2. **复用机制**：请求处理完成后，页面会重置为 `about:blank` 状态等待下次使用
3. **损坏处理**：当页面异常时，会自动关闭并创建新页面替换

### 请求处理流程

```
Template API:
请求 → Express路由 → TemplateEngine.render() → Eta渲染HTML
                                                    ↓
返回图片 ← 截图 ← ScreenshotService.htmlToImage() ← 完整HTML
```

### 超时机制

- 默认截图超时时间为 **30 秒**
- 可通过请求参数 `timeout` 自定义
- 使用 `Promise.race` 实现超时控制

## 代码规范

### TypeScript 配置

- 使用严格的类型检查 (`strict: true`)
- 模块系统：`nodenext`（原生 ES Modules）
- 目标版本：`esnext`
- 文件导入必须包含 `.js` 扩展名

### 命名规范

- 类名：PascalCase（如 `TemplateEngine`, `ScreenshotService`）
- 函数/变量：camelCase
- 文件命名：kebab-case（如 `template-engine.ts`）

## 部署注意事项

### Playwright 依赖

部署前需要确保 Playwright 浏览器已安装：

```bash
npx playwright install chromium
npx playwright install-deps chromium  # Ubuntu/Debian 系统依赖
```

### 字体加载

模板中使用的 Web 字体（如 Google Fonts）需要在截图前等待加载完成：

```typescript
// screenshot.ts 中已自动处理
await page.evaluateHandle('document.fonts.ready');
```

### 资源限制

- 每个页面实例占用约 50-100MB 内存
- 根据并发需求调整 `PAGE_POOL_SIZE`
- 监控内存使用情况，必要时重启服务
