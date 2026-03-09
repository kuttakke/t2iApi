/**
 * Template Render API 测试
 *
 * 测试场景：
 * 1. 使用 hon 模板
 * 2. 使用 markdown 模板
 * 3. 模板不存在的情况
 */

import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { app } from '../src/index.js'
import { saveTestOutput } from './utils.js'
import { setupTestEnvironment } from './test-helper.js'

// 初始化测试环境
setupTestEnvironment()

describe('POST /api/template/:name', () => {
  it('应该使用 hon 模板渲染图片', async () => {
    const response = await request(app)
      .post('/api/template/hon')
      .send({
        data: {
          torrents: [
            {
              index: 1,
              title: 'Test Torrent File',
              pubdate: '2024-01-15',
              progress: 75,
              size: '2.5 GB',
              seeds: 128,
              peers: 45,
              downloads: 1024,
              add_date: '2024-01-10',
            },
            {
              index: 2,
              title: 'Another Test File',
              pubdate: '2024-01-14',
              progress: null,
              size: '1.2 GB',
              seeds: 256,
              peers: 89,
              downloads: null,
            },
          ],
        },
        width: 1200,
        height: 800,
      })
      .expect(200)
      .expect('Content-Type', 'image/png')

    expect(response.body).toBeInstanceOf(Buffer)
    expect(response.body.length).toBeGreaterThan(1000)

    await saveTestOutput('template-render/hon.png', response.body)
  })

  it('应该使用 markdown 模板渲染图片', async () => {
    const response = await request(app)
      .post('/api/template/markdown')
      .send({
        data: {
          markdown:
            '# Markdown Template Test\nTesting the **markdown** template rendering.\n\n由于走的模板API，没有处理Markdown语法，所以这里只显示纯文本内容。',
          botname: 'Test Bot',
          time: '2024-01-15 12:34:56',
        },
        width: 900,
        height: 500,
      })
      .expect(200)
      .expect('Content-Type', 'image/png')

    expect(response.body).toBeInstanceOf(Buffer)
    await saveTestOutput('template-render/markdown.png', response.body)
  })

  it('应该返回 404 当模板不存在', async () => {
    const response = await request(app)
      .post('/api/template/non-existent-template')
      .send({ data: { test: true } })
      .expect(404)

    expect(response.body).toMatchObject({
      success: false,
      error: expect.stringContaining('Template not found'),
    })
    expect(response.body.availableTemplates).toBeInstanceOf(Array)
  })
})

describe('GET /api/template', () => {
  it('应该返回可用模板列表', async () => {
    const response = await request(app).get('/api/template').expect(200)

    expect(response.body).toMatchObject({
      success: true,
      data: {
        templates: expect.any(Array),
        templatesDir: expect.any(String),
      },
    })

    // 验证模板列表中包含预期的模板
    const templateNames = response.body.data.templates.map(
      (t: { name: string }) => t.name
    )
    expect(templateNames).toContain('hon')
    expect(templateNames).toContain('markdown')
  })
})
