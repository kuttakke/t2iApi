import { Router, type Request, type Response } from 'express';
import { screenshotService, type ScreenshotOptions } from '../services/screenshot.js';

const router: Router = Router();

/**
 * HTML 转图片请求参数
 * 复用 ScreenshotOptions 类型，提取相关字段
 */
interface HtmlToImageRequest extends Pick<ScreenshotOptions, 'html' | 'width' | 'height' | 'type' | 'quality' | 'fullPage' | 'deviceScaleFactor' | 'timeout'> {
  html: string;
}

/**
 * POST /api/html-to-image
 * 将 HTML 内容转换为图片
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body as HtmlToImageRequest;

    // 验证必填字段
    if (!body.html) {
      res.status(400).json({
        success: false,
        error: 'Missing required field: html',
      });
      return;
    }

    const result = await screenshotService.htmlToImage(body.html, body);

    // 设置响应头
    const contentType = result.type === 'jpeg' ? 'image/jpeg' : 'image/png';
    res.setHeader('Content-Type', contentType);
    res.send(result.buffer);
  } catch (error) {
    console.error('HTML to image error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
