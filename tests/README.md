# 自动化测试

## 测试架构

| 组件 | 用途 |
|------|------|
| **Vitest** | 测试框架 |
| **supertest** | HTTP API 测试 |
| **tests/output/** | 测试生成的图片保存目录 |

## 目录结构

```
tests/
├── setup.ts              # 全局测试设置（初始化浏览器）
├── utils.ts              # 测试工具函数
├── html-to-image.test.ts # HTML 转图片测试
├── markdown-to-image.test.ts # Markdown 转图片测试
├── template-render.test.ts   # 模板渲染测试
├── output/               # 测试输出图片
└── README.md             # 本文件
```

## 运行测试

```bash
# 运行所有测试
pnpm test

# 监听模式（开发时）
pnpm test:watch

# 带 UI 界面
pnpm test:ui
```

## 测试设计原则

1. **每个测试独立**：不依赖其他测试的状态
2. **图片保存检查**：生成的图片保存在 `tests/output/` 目录，可人工查看验证
3. **验证图片有效性**：检查图片魔数（PNG/JPEG 文件头）
4. **错误场景覆盖**：包含 400/404 等错误情况

## 测试用例

| 文件 | 用例 | 说明 |
|------|------|------|
| html-to-image.test.ts | 基础 HTML 渲染 | 渐变背景、文字 |
| html-to-image.test.ts | 自定义尺寸和 JPEG | 800x600, quality=90 |
| html-to-image.test.ts | 缺少 html 字段 | 验证 400 错误 |
| markdown-to-image.test.ts | 基础 Markdown | 标题、列表、引用 |
| markdown-to-image.test.ts | 代码块高亮 | TypeScript + JSON |
| markdown-to-image.test.ts | 自定义 botname | 验证底部显示 |
| template-render.test.ts | hon 模板 | Torrent 列表渲染 |
| template-render.test.ts | markdown 模板 | Markdown 内容渲染 |
| template-render.test.ts | 模板不存在 | 验证 404 错误 |
| template-render.test.ts | 获取模板列表 | 验证 API |

## 图片输出位置

测试生成的图片保存在 `tests/output/` 目录：

```
tests/output/
├── html-to-image/
│   ├── basic.png
│   └── custom-size.jpg
├── markdown-to-image/
│   ├── basic.png
│   ├── code-blocks.png
│   └── custom-botname.png
└── template-render/
    ├── hon.png
    └── markdown.png
```

这些图片**已提交到 Git**，可用于查看测试效果。

## 测试输出预览

<details>
<summary>📁 点击展开查看测试输出图片</summary>

### HTML to Image

**基础 HTML 渲染**
<img src="./output/html-to-image/basic.png" width="600">

**自定义尺寸和 JPEG**
<img src="./output/html-to-image/custom-size.jpg" width="400">

### Markdown to Image

**基础 Markdown**
<img src="./output/markdown-to-image/basic.png" width="600">

**代码块高亮**
<img src="./output/markdown-to-image/code-blocks.png" width="600">

**自定义 botname**
<img src="./output/markdown-to-image/custom-botname.png" width="600">

### Template Render

**hon 模板**
<img src="./output/template-render/hon.png" width="600">

**markdown 模板**
<img src="./output/template-render/markdown.png" width="600">

</details>
