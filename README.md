# T2I-API

HTML / Markdown / JSON 转图片服务，支持 React 模板渲染。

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
│       └── markdown.ts      # Markdown 转换服务
│
├── web                      # Vite + React 前端（模板系统）
│   ├── index.html
│   ├── main.tsx
│   ├── router.tsx           # 模板路由
│   ├── App.tsx
│   ├── templates
│   │   ├── user-card.tsx    # 用户卡片模板
│   │   └── leaderboard.tsx  # 排行榜模板
│   └── styles
│
└── vite.config.ts           # Vite 配置
```

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 启动前端开发服务器（模板预览）

```bash
pnpm run dev:web
```

前端运行在 http://localhost:3000

### 3. 启动 API 服务器

```bash
# 设置前端渲染 URL 并启动
$env:FRONTEND_RENDER_URL="http://localhost:3000"
pnpm run dev:api
```

API 运行在 http://localhost:3001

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
  "type": "png"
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
  "width": 1200,
  "height": 630,
  "type": "png"
}
```

### 3. JSON + Template → Image

```bash
POST /api/render/:template
```

例如：
```bash
POST /api/render/user-card
```

请求体：
```json
{
  "data": {
    "username": "Alice",
    "avatar": "https://...",
    "score": 1500,
    "title": "Pro Member",
    "bio": "Full-stack developer"
  },
  "width": 800,
  "height": 400,
  "type": "png"
}
```

### 获取可用模板列表

```bash
GET /api/render/templates
```

## 开发模板

1. 在 `web/templates/` 创建新的 `.tsx` 文件
2. 在 `web/router.tsx` 中注册模板
3. 使用 `useTemplateData()` hook 获取传入的数据

示例：

```tsx
// web/templates/my-template.tsx
import { useTemplateData } from '../router.js';

interface MyData {
  title: string;
  content: string;
}

export default function MyTemplate() {
  const data = useTemplateData<MyData>();
  
  return (
    <div className="my-template">
      <h1>{data.title}</h1>
      <p>{data.content}</p>
    </div>
  );
}
```

```tsx
// web/router.tsx
const templates = {
  'user-card': lazy(() => import('./templates/user-card.js')),
  'leaderboard': lazy(() => import('./templates/leaderboard.js')),
  'my-template': lazy(() => import('./templates/my-template.js')), // 添加这里
};
```

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | API 服务端口 | 3001 |
| `PAGE_POOL_SIZE` | Playwright 页面池大小 | 4 |
| `FRONTEND_RENDER_URL` | 前端渲染服务 URL | http://localhost:3000 |

## 脚本

```bash
# 开发模式
pnpm dev:web      # 启动前端开发服务器
pnpm dev:api      # 启动 API 服务器

# 构建
pnpm build        # 编译 TypeScript
pnpm build:web    # 构建前端生产版本

# 运行
pnpm start        # 运行编译后的代码
```

## 部署注意事项

1. 确保 Playwright 浏览器已安装：
   ```bash
   npx playwright install chromium
   ```

2. 确保系统依赖已安装：
   ```bash
   npx playwright install-deps chromium
   ```

3. 生产环境建议设置 `FRONTEND_RENDER_URL` 为前端构建后的静态服务器地址。
