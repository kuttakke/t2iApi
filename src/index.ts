import express from 'express';
import { screenshotService } from './services/screenshot.js';
import { dataStore } from './services/data-store.js';

// 导入路由
import htmlToImageRouter from './routes/html-to-image.js';
import markdownToImageRouter from './routes/markdown-to-image.js';
import dataStoreRouter from './routes/data-store.js';

// 保持向后兼容的原有路由
import screenshotRouter from './routes/screenshot.js';

const app = express();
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

// 3. 数据存储（用于大数据传递）
app.use('/api/data', dataStoreRouter);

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
    description: 'HTML/Markdown to Image Service',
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
      'POST /api/data': {
        description: 'Store data for rendering (returns ID)',
        body: {
          data: 'object (required)',
        },
        response: {
          id: 'string - use this for rendering',
        },
      },
      'GET /api/data/:id': {
        description: 'Retrieve stored data by ID',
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
  dataStore.stop();
  await screenshotService.close();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\nShutting down gracefully...');
  dataStore.stop();
  await screenshotService.close();
  process.exit(0);
});

startServer();
