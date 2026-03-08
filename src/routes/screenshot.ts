import { Router, type Request, type Response } from 'express';
import { screenshotService, type ScreenshotOptions } from '../services/screenshot.js';

const router: Router = Router();

interface ScreenshotRequestBody {
  html: string;
  width?: number;
  height?: number;
  type?: 'png' | 'jpeg';
  quality?: number;
  fullPage?: boolean;
  waitForSelector?: string;
  deviceScaleFactor?: number;
  timeout?: number;
}

// 获取页面池状态
router.get('/status', (_req: Request, res: Response) => {
  const stats = screenshotService.getPoolStats();
  
  // 获取内存使用情况
  const memoryUsage = process.memoryUsage();
  
  // 获取CPU使用情况
  const cpuUsage = process.cpuUsage();
  
  res.json({
    success: true,
    data: {
      ...stats,
      memory: {
        rss: memoryUsage.rss,
        heapTotal: memoryUsage.heapTotal,
        heapUsed: memoryUsage.heapUsed,
        external: memoryUsage.external,
        arrayBuffers: memoryUsage.arrayBuffers,
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system,
      },
    },
  });
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body as ScreenshotRequestBody;

    // Validate required fields
    if (!body.html) {
      res.status(400).json({
        success: false,
        error: 'Missing required field: html',
      });
      return;
    }

    const options: ScreenshotOptions = {
      html: body.html,
      width: body.width,
      height: body.height,
      type: body.type,
      quality: body.quality,
      fullPage: body.fullPage,
      waitForSelector: body.waitForSelector,
      deviceScaleFactor: body.deviceScaleFactor,
      timeout: body.timeout,
    };

    const result = await screenshotService.screenshot(options);

    // Set content type based on image type
    const contentType = result.type === 'jpeg' ? 'image/jpeg' : 'image/png';
    res.setHeader('Content-Type', contentType);
    res.send(result.buffer);
  } catch (error) {
    console.error('Screenshot error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
