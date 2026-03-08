import { Router, type Request, type Response } from 'express';
import { screenshotService } from '../services/screenshot.js';
import { templateEngine } from '../services/template-engine.js';
import { renderMarkdown } from '../services/markdown.js';

const router: Router = Router();

interface MarkdownToImageRequest {
  markdown: string;
  botname?: string;
  width?: number;
  height?: number;
  type?: 'png' | 'jpeg';
  quality?: number;
  fullPage?: boolean;
  deviceScaleFactor?: number;
  timeout?: number;
}

/**
 * POST /api/markdown-to-image
 * 将 Markdown 内容转换为图片
 * 
 * 内部使用 markdown 模板渲染
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const body = req.body as MarkdownToImageRequest;

    // 验证必填字段
    if (!body.markdown) {
      res.status(400).json({
        success: false,
        error: 'Missing required field: markdown',
      });
      return;
    }

    // 将 Markdown 渲染为 HTML
    const renderedMarkdown = renderMarkdown(body.markdown);

    // 使用 markdown 模板渲染完整页面
    const html = templateEngine.render('markdown', {
      markdown: renderedMarkdown,
      botname: body.botname || 'T2I API',
      time: new Date().toLocaleString('zh-CN'),
    });

    const result = await screenshotService.htmlToImage(html, {
      width: body.width || 1200,
      height: body.height || 630,
      type: body.type || 'png',
      quality: body.quality,
      fullPage: body.fullPage ?? true, // Markdown 默认截取完整页面
      deviceScaleFactor: body.deviceScaleFactor,
      timeout: body.timeout,
    });

    // 设置响应头
    const contentType = result.type === 'jpeg' ? 'image/jpeg' : 'image/png';
    res.setHeader('Content-Type', contentType);
    res.send(result.buffer);
  } catch (error) {
    console.error('Markdown to image error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
