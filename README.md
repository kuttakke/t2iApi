# T2I-API

HTML / Markdown / Template 转图片服务，基于 Playwright 和 Eta 模板引擎。

## 特性

- **HTML → Image**: 直接传入 HTML 内容，返回高质量图片
- **Markdown → Image**: 支持 Markdown 语法，自动转换为美观的图片
- **Template → Image**: 使用 Eta 模板引擎渲染数据生成图片
- **页面池管理**: 预创建页面实例，提高并发性能
- **代码高亮**: Markdown 中的代码块支持语法高亮

## 架构

```
project
├── src                      # Express API 服务器
│   ├── index.ts
│   ├── routes
│   │   ├── html-to-image.ts
│   │   ├── markdown-to-image.ts
│   │   ├── template-render.ts
│   │   └── screenshot.ts    # 旧版 API（兼容）
│   └── services
│       ├── screenshot.ts    # Playwright 截图服务
│       ├── page-pool.ts     # 页面池管理
│       ├── markdown.ts      # Markdown 转换服务
│       └── template-engine.ts  # Eta 模板引擎
│
├── templates/               # Eta 模板文件
│   ├── hon.eta
│   └── markdown.eta
│
├── tests/                   # 自动化测试
│   ├── html-to-image.test.ts
│   ├── markdown-to-image.test.ts
│   ├── template-render.test.ts
│   └── output/              # 测试生成的图片
│
└── vitest.config.ts         # 测试配置
```

## 快速开始

### 方式一：Docker（推荐用于生产）

```bash
# 构建镜像
docker build -t t2i-api .

# 运行容器
docker run -d \
  --name t2i-api \
  -p 3001:3001 \
  --restart unless-stopped \
  t2i-api

# 查看日志
docker logs -f t2i-api
```

### 方式二：本地开发

```bash
# 安装依赖
pnpm install

# 安装 Playwright 浏览器
npx playwright install chromium

# 开发模式（热重载）
pnpm dev
```

API 运行在 http://localhost:3001

### 运行测试

```bash
# 运行测试
pnpm test

# 监听模式
pnpm test:watch

# UI 界面
pnpm test:ui
```

测试生成的图片保存在 `tests/output/` 目录，方便人工检查。

## API 接口

### 1. HTML → Image

```bash
POST /api/html-to-image
```

请求体：
```json
{
  "html": "<html>...</html>",
  "width": 1200,
  "height": 630,
  "type": "png",
  "quality": 80,
  "fullPage": false,
  "deviceScaleFactor": 1,
  "timeout": 30000
}
```

### 2. Markdown → Image

```bash
POST /api/markdown-to-image
```

请求体：
```json
{
  "markdown": "# Hello World\n\nThis is **bold** text.",
  "botname": "My Bot",
  "width": 1200,
  "height": 630,
  "type": "png",
  "fullPage": true
}
```

### 3. Template → Image

```bash
POST /api/template/:name
```

例如：
```bash
POST /api/template/hon
```

请求体：
```json
{
  "data": {
    "title": "Hello",
    "content": "World"
  },
  "width": 800,
  "height": 400,
  "type": "png",
  "deviceScaleFactor": 2
}
```

### 获取可用模板列表

```bash
GET /api/template
```

### 预览模板（调试用）

```bash
GET /api/template/:name/preview?data={"title":"Test"}
```

## 配置

### 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | API 服务端口 | 3001 |
| `PAGE_POOL_SIZE` | Playwright 页面池大小 | 4 |
| `TEMPLATES_DIR` | 模板文件目录 | `./templates` |

### 截图默认配置

代码中集中定义的默认值（`src/services/screenshot.ts`）：

```typescript
export const DEFAULT_SCREENSHOT_OPTIONS = {
  width: 1200,
  height: 630,
  type: 'png',
  quality: 80,
  fullPage: false,
  deviceScaleFactor: 1,
  timeout: 30000,
}
```

不同 API 的默认差异：
- **Markdown**: `fullPage: true`
- **Template**: `fullPage: true`, `deviceScaleFactor: 2`

## 开发模板

1. 在 `templates/` 目录创建 `.eta` 文件
2. 使用 Eta 模板语法

示例模板：

```html
<!-- templates/my-card.eta -->
<!DOCTYPE html>
<html>
<head>
  <style>
    .card { 
      padding: 20px; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 16px;
    }
    h1 { margin: 0; }
  </style>
</head>
<body>
  <div class="card">
    <h1><%= it.title || 'Untitled' %></h1>
    <p><%= it.description || '' %></p>
    <% if (it.showBadge) { %>
      <span class="badge">PRO</span>
    <% } %>
  </div>
</body>
</html>
```

模板语法参考 [Eta 文档](https://eta.js.org/)。

## 脚本

```bash
# 开发
pnpm dev           # 开发模式（热重载）
pnpm dev:ts        # 直接运行 TypeScript

# 构建
pnpm build         # 编译 TypeScript

# 运行
pnpm start         # 运行编译后的代码

# 测试
pnpm test          # 运行测试
pnpm test:watch    # 监听模式
pnpm test:ui       # UI 界面
```

## Docker 部署

### 预装字体

Docker 镜像已包含以下字体：
- **中文字体**: `fonts-noto-cjk`（思源黑体，支持简繁日韩）
- **英文字体**: `fonts-liberation`（Arial/Times 的开源替代）、`fonts-dejavu`
- **Emoji**: `fonts-noto-color-emoji`

### 构建优化

- **多阶段构建**: 分离依赖安装和运行环境
- **字体裁剪**: 移除 Thin/Light/Black 等较少用的字重
- **缓存清理**: 构建完成后清理 apt 缓存和临时文件

### 资源需求

| 配置 | 建议值 |
|------|--------|
| CPU | 1 核+ |
| 内存 | 2GB+（每个页面池实例约 50-100MB）|
| 磁盘 | 2GB+（Chromium + 字体）|

### docker-compose 示例

```yaml
version: '3.8'
services:
  t2i-api:
    build: .
    ports:
      - "3001:3001"
    environment:
      - PORT=3001
      - PAGE_POOL_SIZE=4
      - TEMPLATES_DIR=./templates
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3001/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"]
      interval: 30s
      timeout: 10s
      retries: 3
```

## 部署注意事项

1. **Playwright 浏览器（非 Docker 部署）**
   ```bash
   npx playwright install chromium
   npx playwright install-deps chromium  # Linux 系统依赖
   ```

2. **字体支持（非 Docker 部署）**
   - 模板中使用的字体需要确保系统中已安装
   - 或使用 Web Fonts（会自动等待加载完成）
   - Linux 推荐安装：`fonts-noto-cjk fonts-liberation fonts-dejavu`

3. **资源限制**
   - 每个页面实例占用约 50-100MB 内存
   - 根据并发需求调整 `PAGE_POOL_SIZE`

## 测试

项目包含完整的自动化测试套件：

```bash
# 运行所有测试
pnpm test
```

测试特点：
- 使用 Vitest + supertest 进行 API 集成测试
- 生成的图片自动保存到 `tests/output/`
- 串行执行避免 Playwright 浏览器资源冲突
- 覆盖成功场景和错误处理

查看 [tests/README.md](tests/README.md) 了解测试详情。

## 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Node.js (ES Modules) |
| 语言 | TypeScript 5.9+ |
| Web 框架 | Express 5.x |
| 浏览器自动化 | Playwright 1.58+ |
| 模板引擎 | Eta 4.5+ |
| Markdown 解析 | markdown-it |
| 代码高亮 | highlight.js |
| 测试框架 | Vitest |
