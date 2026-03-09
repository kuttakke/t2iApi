import express from 'express';
import { screenshotService } from './services/screenshot.js';
import { templateEngine } from './services/template-engine.js';

// 导入路由
import htmlToImageRouter from './routes/html-to-image.js';
import markdownToImageRouter from './routes/markdown-to-image.js';
import templateRenderRouter from './routes/template-render.js';

// 保持向后兼容的原有路由
import screenshotRouter from './routes/screenshot.js';

import type { Express } from 'express';

export const app: Express = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 健康检查端点
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 't2i-api',
    version: '2.0.0',
  });
});

// =====================
// API 路由
// =====================

// 1. HTML → Image
app.use('/api/html-to-image', htmlToImageRouter);

// 2. Markdown → Image
app.use('/api/markdown-to-image', markdownToImageRouter);

// 3. Template → Image (Eta 模板渲染)
app.use('/api/template', templateRenderRouter);

// =====================
// 向后兼容的旧 API
// =====================
app.use('/api/screenshot', screenshotRouter);

// =====================
// API 文档端点
// =====================
app.get('/api', (_req, res) => {
  res.json({
    name: 'T2I API',
    version: '2.0.0',
    description: 'HTML/Markdown/Template to Image Service',
    endpoints: {
      'POST /api/html-to-image': {
        description: 'Convert HTML to image',
        body: {
          html: 'string (required)',
          width: 'number (default: 1200)',
          height: 'number (default: 630)',
          type: 'png | jpeg (default: png)',
          quality: 'number (1-100, for jpeg)',
          fullPage: 'boolean (default: false)',
          deviceScaleFactor: 'number (default: 1)',
          timeout: 'number (default: 30000)',
        },
      },
      'POST /api/markdown-to-image': {
        description: 'Convert Markdown to image',
        body: {
          markdown: 'string (required)',
          width: 'number (default: 1200)',
          height: 'number (default: 630)',
          type: 'png | jpeg (default: png)',
          quality: 'number (1-100, for jpeg)',
          fullPage: 'boolean (default: true)',
          deviceScaleFactor: 'number (default: 1)',
          timeout: 'number (default: 30000)',
        },
      },
      'POST /api/template/:name': {
        description: 'Render template with data to image',
        params: {
          name: 'string (required) - template name',
        },
        body: {
          data: 'object (default: {}) - template data',
          width: 'number (default: 1200)',
          height: 'number (default: 630)',
          type: 'png | jpeg (default: png)',
          quality: 'number (1-100, for jpeg)',
          fullPage: 'boolean (default: false)',
          deviceScaleFactor: 'number (default: 2)',
          timeout: 'number (default: 30000)',
        },
      },
      'GET /api/template': {
        description: 'Get available template list',
      },
      'GET /api/template/:name/preview': {
        description: 'Preview rendered HTML (debug)',
        query: {
          data: 'JSON string - template data',
        },
      },
      'POST /api/screenshot': {
        description: '[Legacy] Original screenshot API',
      },
      'GET /api/screenshot/status': {
        description: 'Get page pool status',
      },
      'GET /health': {
        description: 'Health check',
      },
    },
  });
});

// 错误处理中间件
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
  });
});

// 初始化浏览器并启动服务器
async function startServer() {
  try {
    // 预启动 Playwright 浏览器
    await screenshotService.init();
    
    // 扫描模板
    templateEngine.scanTemplates();

    app.listen(PORT, () => {
      console.log(`========================================`);
      console.log(`T2I API Server is running!`);
      console.log(`========================================`);
      console.log(`API URL: http://localhost:${PORT}`);
      console.log(`Health Check: GET http://localhost:${PORT}/health`);
      console.log(`API Docs: GET http://localhost:${PORT}/api`);
      console.log(`----------------------------------------`);
      console.log(`Endpoints:`);
      console.log(`  POST http://localhost:${PORT}/api/html-to-image`);
      console.log(`  POST http://localhost:${PORT}/api/markdown-to-image`);
      console.log(`  POST http://localhost:${PORT}/api/template/:name`);
      console.log(`  GET  http://localhost:${PORT}/api/template (list templates)`);
      console.log(`========================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', async () => {
  console.log('\nShutting down gracefully...');
  await screenshotService.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  await screenshotService.close();
  process.exit(0);
});

// 仅在直接运行此文件时启动服务器（非测试环境）
if (process.env.NODE_ENV !== 'test' && import.meta.url === `file://${process.argv[1]}`) {
  startServer();
}
