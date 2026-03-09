/**
 * HTML to Image API 测试
 * 
 * 测试场景：
 * 1. 基础 HTML 渲染
 * 2. 自定义尺寸
 * 3. JPEG 格式输出
 */

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from '../src/index.js';
import { saveTestOutput, validateImage } from './utils.js';
import { setupTestEnvironment } from './test-helper.js';

// 初始化测试环境
setupTestEnvironment();

describe('POST /api/html-to-image', () => {
  it('应该将基础 HTML 渲染为 PNG 图片', async () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { 
              margin: 0; 
              padding: 40px; 
              font-family: system-ui, sans-serif;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
            }
            h1 { margin: 0; font-size: 48px; }
            p { font-size: 24px; opacity: 0.9; }
          </style>
        </head>
        <body>
          <h1>Hello T2I API</h1>
          <p>基础渲染测试</p>
        </body>
      </html>
    `;

    const response = await request(app)
      .post('/api/html-to-image')
      .send({ html })
      .expect(200)
      .expect('Content-Type', 'image/png');

    // 验证返回的是有效的 PNG 图片
    expect(response.body).toBeInstanceOf(Buffer);
    expect(validateImage(response.body, 'png')).toBe(true);

    // 保存图片供人工检查
    await saveTestOutput('html-to-image/basic.png', response.body);
  });

  it('应该支持自定义尺寸和 JPEG 格式', async () => {
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { 
              margin: 0; 
              padding: 20px; 
              background: #f0f0f0;
              display: flex;
              align-items: center;
              justify-content: center;
              height: 100vh;
            }
            .card { 
              background: white; 
              padding: 40px; 
              border-radius: 16px;
              box-shadow: 0 4px 20px rgba(0,0,0,0.1);
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="card">
            <h2>自定义尺寸测试</h2>
            <p>800x600 JPEG</p>
          </div>
        </body>
      </html>
    `;

    const response = await request(app)
      .post('/api/html-to-image')
      .send({
        html,
        width: 800,
        height: 600,
        type: 'jpeg',
        quality: 90,
      })
      .expect(200)
      .expect('Content-Type', 'image/jpeg');

    expect(response.body).toBeInstanceOf(Buffer);
    expect(validateImage(response.body, 'jpeg')).toBe(true);

    await saveTestOutput('html-to-image/custom-size.jpg', response.body);
  });

  it('应该返回 400 当缺少 html 字段', async () => {
    const response = await request(app)
      .post('/api/html-to-image')
      .send({ width: 800 })
      .expect(400);

    expect(response.body).toMatchObject({
      success: false,
      error: expect.stringContaining('html'),
    });
  });
});
