# T2I-API 项目指南

## 项目概述

T2I-API 是一个基于 **Playwright** 和 **Express** 的 HTML 转图片服务。通过 HTTP API 传入 HTML 内容，服务使用无头浏览器（Chromium）截图并返回生成的图片（PNG/JPEG）。

**核心价值**：为需要服务端生成图片的应用（如动态卡片、分享图、报表截图等）提供高性能、可复用的截图服务。

## 技术栈

| 类别 | 技术 |
|------|------|
| 运行时 | Node.js (ES Modules) |
| 语言 | TypeScript 5.9+ |
| Web 框架 | Express 5.x |
| 浏览器自动化 | Playwright 1.58+ |
| 包管理器 | pnpm 10.30.3 |

## 项目结构

```
t2i-api/
├── src/                      # 源代码目录
│   ├── index.ts              # 应用入口：Express 服务启动、路由注册、优雅关闭
│   ├── routes/
│   │   └── screenshot.ts     # /api/screenshot 路由：处理截图 API 请求
│   └── services/
│       ├── screenshot.ts     # Playwright 截图服务：浏览器管理、截图逻辑
│       └── page-pool.ts      # 页面池管理：复用页面实例，提升性能
├── dist/                     # TypeScript 编译输出（.gitignore 排除）
├── package.json              # 项目配置与依赖
├── tsconfig.json             # TypeScript 编译配置
├── pnpm-lock.yaml            # pnpm 锁定文件
└── README.md                 # 用户文档（中文）
```

## 构建与运行命令

所有命令使用 **pnpm** 执行：

```bash
# 安装依赖
pnpm install

# 开发模式（热重载）
pnpm dev
# 等效于: tsx watch src/index.ts

# 编译 TypeScript
pnpm build
# 等效于: tsc

# 生产模式运行
pnpm start
# 等效于: node dist/index.js

# 直接运行（不编译）
pnpm start:ts
# 等效于: tsx src/index.ts
```

## API 接口

### POST /api/screenshot

将 HTML 内容转换为图片。

**请求参数**：

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| html | string | 是 | - | 要截图的 HTML 内容 |
| width | number | 否 | 1920 | 视口宽度 |
| height | number | 否 | 1080 | 视口高度 |
| type | 'png' \| 'jpeg' | 否 | 'png' | 图片格式 |
| quality | number | 否 | 80 | JPEG 质量 (1-100) |
| fullPage | boolean | 否 | true | 是否截取完整页面 |
| waitForSelector | string | 否 | - | 等待 CSS 选择器出现后再截图 |
| deviceScaleFactor | number | 否 | 1 | 设备像素比 |
| timeout | number | 否 | 30000 | 截图超时时间（毫秒） |

**成功响应**：直接返回图片二进制数据，`Content-Type` 为 `image/png` 或 `image/jpeg`。

**错误响应**：
```json
{
  "success": false,
  "error": "错误信息"
}
```

### GET /api/screenshot/status

获取页面池状态和系统资源使用情况。

### GET /health

健康检查端点，返回服务状态和时间戳。

## 环境变量

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| `PORT` | HTTP 服务端口 | 3000 |
| `PAGE_POOL_SIZE` | Playwright 页面池大小 | 4 |

## 架构设计

### 页面池（Page Pool）

为提高性能和资源复用，服务实现了页面池模式：

1. **预创建**：服务启动时预先创建指定数量的页面实例
2. **复用机制**：请求处理完成后，页面会重置为 `about:blank` 状态等待下次使用
3. **损坏处理**：当页面异常时，会自动关闭并创建新页面替换
4. **资源控制**：通过 `PAGE_POOL_SIZE` 控制并发处理能力和内存占用

### 请求处理流程

```
请求 → Express 路由 → ScreenshotService → PagePool.acquire() 
                                                    ↓
返回图片 ← 设置响应头 ← 截图 ← Playwright 页面 ← 设置 HTML 内容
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
- 启用 `noUncheckedIndexedAccess` 以确保数组/对象索引安全
- 生成 Source Map 便于调试

### 文件导入规范

项目使用 ES Modules，导入时必须包含 `.js` 扩展名：

```typescript
// ✅ 正确
import screenshotRouter from './routes/screenshot.js';
import { PagePool } from './page-pool.js';

// ❌ 错误（缺少 .js 扩展名）
import screenshotRouter from './routes/screenshot';
```

### 命名规范

- 类名：PascalCase（如 `PagePool`, `ScreenshotService`）
- 函数/变量：camelCase
- 接口名：PascalCase，以 `Options`、`Result` 等后缀区分用途
- 文件命名：kebab-case（如 `page-pool.ts`）

### 注释规范

关键逻辑使用中文注释说明，如：
- `// 预启动，不等待第一次请求`
- `// 预创建指定数量的页面`

## 测试

当前项目 **未配置测试框架**。`package.json` 中的 `test` 脚本为占位符：

```json
"test": "echo \"Error: no test specified\" && exit 1"
```

建议添加测试框架（如 Vitest 或 Jest）来测试核心服务逻辑。

## 部署注意事项

### Playwright 依赖

部署前需要确保 Playwright 浏览器已安装：

```bash
# 安装浏览器（通常在 postinstall 钩子中自动执行）
npx playwright install chromium
```

### 系统依赖

运行 Playwright 需要以下系统依赖（以 Ubuntu 为例）：

```bash
npx playwright install-deps chromium
```

### Docker 建议

如需在容器中运行，建议使用 Playwright 官方提供的 Docker 镜像作为基础镜像，或确保安装所有必要的系统依赖。

### 资源限制

- 每个页面实例占用约 50-100MB 内存
- 根据并发需求调整 `PAGE_POOL_SIZE`
- 监控内存使用情况，必要时重启服务

## 开发工作流程

1. **本地开发**：使用 `pnpm dev` 启动热重载开发服务器
2. **代码检查**：TypeScript 编译器负责类型检查（`pnpm build`）
3. **生产构建**：`pnpm build` 生成 `dist/` 目录
4. **部署运行**：`pnpm start` 运行编译后的代码

## 常见问题

### 截图超时

- 检查 HTML 内容是否包含大量外部资源
- 考虑使用 `waitForSelector` 等待特定元素而非 `networkidle`
- 增加 `timeout` 参数值

### 内存泄漏

- 页面池会自动管理页面生命周期
- 如出现内存持续增长，考虑降低 `PAGE_POOL_SIZE` 或定期重启服务

### 浏览器启动失败

- 确保系统已安装 Playwright 所需的依赖库
- 检查是否有足够的系统资源（内存/CPU）
