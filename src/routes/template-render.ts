import { Router, type Request, type Response } from 'express';
import { screenshotService } from '../services/screenshot.js';
import { templateEngine } from '../services/template-engine.js';

const router: Router = Router({ mergeParams: true });

interface TemplateRenderRequest {
  data?: Record<string, unknown>;
  width?: number;
  height?: number;
  type?: 'png' | 'jpeg';
  quality?: number;
  fullPage?: boolean;
  deviceScaleFactor?: number;
  timeout?: number;
}

/**
 * POST /api/template/:name
 * 
 * 使用指定模板和数据渲染图片
 * 
 * Request body:
 * {
 *   "data": { "title": "Hello", "content": "World" },
 *   "width": 1200,
 *   "height": 630,
 *   "type": "png"
 * }
 */
router.post('/:name', async (req: Request, res: Response) => {
  try {
    const name = req.params.name as string;
    const body = req.body as TemplateRenderRequest;

    // 验证模板是否存在
    if (!templateEngine.hasTemplate(name)) {
      res.status(404).json({
        success: false,
        error: `Template not found: ${name}`,
        availableTemplates: templateEngine.getTemplates().map(t => t.name),
      });
      return;
    }

    // 渲染模板
    const html = templateEngine.render(name, body.data || {});

    // 截图
    const result = await screenshotService.htmlToImage(html, {
      width: body.width || 1200,
      height: body.height || 630,
      type: body.type || 'png',
      quality: body.quality,
      fullPage: body.fullPage ?? false,
      deviceScaleFactor: body.deviceScaleFactor || 2,
      timeout: body.timeout || 30000,
    });

    // 设置响应头
    const contentType = result.type === 'jpeg' ? 'image/jpeg' : 'image/png';
    res.setHeader('Content-Type', contentType);
    res.send(result.buffer);
  } catch (error) {
    console.error('Template render error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/template/:name/preview
 * 
 * 预览渲染后的 HTML（调试用，不截图）
 */
router.get('/:name/preview', (req: Request, res: Response) => {
  try {
    const name = req.params.name as string;
    
    // 从 query 参数获取数据
    let data: Record<string, unknown> = {};
    try {
      if (req.query.data) {
        data = JSON.parse(req.query.data as string);
      }
    } catch {
      res.status(400).json({
        success: false,
        error: 'Invalid JSON data in query parameter',
      });
      return;
    }

    // 验证模板是否存在
    if (!templateEngine.hasTemplate(name)) {
      res.status(404).json({
        success: false,
        error: `Template not found: ${name}`,
        availableTemplates: templateEngine.getTemplates().map(t => t.name),
      });
      return;
    }

    // 渲染模板
    const html = templateEngine.render(name, data);
    
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (error) {
    console.error('Template preview error:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/template
 * 
 * 获取所有可用模板列表
 */
router.get('/', (_req: Request, res: Response) => {
  const templates = templateEngine.getTemplates();
  
  res.json({
    success: true,
    data: {
      templates,
      templatesDir: process.env.TEMPLATES_DIR || './templates',
    },
  });
});

export default router;
