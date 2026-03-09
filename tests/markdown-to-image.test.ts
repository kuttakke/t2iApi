/**
 * Markdown to Image API 测试
 * 
 * 测试场景：
 * 1. 基础 Markdown 渲染
 * 2. 包含代码块的高亮
 * 3. 表格和列表
 */

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/index.js';
import { saveTestOutput } from './utils.js';
import { setupTestEnvironment } from './test-helper.js';

// 初始化测试环境
setupTestEnvironment();

describe('POST /api/markdown-to-image', () => {
  it('应该将基础 Markdown 渲染为图片', async () => {
    const markdown = `
# Markdown 测试

这是一个 **粗体** 和 *斜体* 文本测试。

## 功能列表

- ✅ 支持 Markdown 语法
- ✅ 自动渲染为图片
- ✅ 美观的默认样式

> 引用块：这是一段重要的引用内容。

---

由 T2I API 生成
    `.trim();

    const response = await request(app)
      .post('/api/markdown-to-image')
      .send({ markdown })
      .expect(200)
      .expect('Content-Type', 'image/png');

    expect(response.body).toBeInstanceOf(Buffer);
    expect(response.body.length).toBeGreaterThan(1000);

    await saveTestOutput('markdown-to-image/basic.png', response.body);
  });

  it('应该正确渲染代码块', async () => {
    const markdown = `
# 代码高亮测试

\`\`\`typescript
// 示例代码
function greet(name: string): string {
  return \`Hello, \${name}!\`;
}

console.log(greet("World"));
\`\`\`

\`\`\`json
{
  "name": "T2I-API",
  "version": "1.0.0",
  "features": ["HTML", "Markdown", "Template"]
}
\`\`\`
    `.trim();

    const response = await request(app)
      .post('/api/markdown-to-image')
      .send({ markdown })
      .expect(200);

    expect(response.body).toBeInstanceOf(Buffer);
    await saveTestOutput('markdown-to-image/code-blocks.png', response.body);
  });

  it('应该支持自定义 botname', async () => {
    const markdown = '# 自定义 Bot 名称测试\n\n这个测试验证 botname 参数是否生效。';

    const response = await request(app)
      .post('/api/markdown-to-image')
      .send({
        markdown,
        botname: 'My Bot',
        width: 800,
      })
      .expect(200);

    expect(response.body).toBeInstanceOf(Buffer);
    await saveTestOutput('markdown-to-image/custom-botname.png', response.body);
  });

  it('应该返回 400 当缺少 markdown 字段', async () => {
    const response = await request(app)
      .post('/api/markdown-to-image')
      .send({ botname: 'Test' })
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      error: expect.stringContaining('markdown'),
    });
  });
});
