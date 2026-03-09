import { Router, type Request, type Response } from 'express';
import { screenshotService, type ScreenshotOptions, DEFAULT_SCREENSHOT_OPTIONS } from '../services/screenshot.js';
import { templateEngine } from '../services/template-engine.js';

const router: Router = Router({ mergeParams: true });

/**
 * 模板渲染请求参数
 * 复用 ScreenshotOptions 类型，添加模板特有字段
 */
interface TemplateRenderRequest extends Pick<ScreenshotOptions, 'width' | 'height' | 'type' | 'quality' | 'fullPage' | 'deviceScaleFactor' | 'timeout'> {
  data?: Record<string, unknown>;
}

/**
 * 模板渲染默认覆盖配置
 * 模板默认使用更高清输出（deviceScaleFactor=2）和完整页面截图
 */
const TEMPLATE_DEFAULT_OVERRIDES = {
  fullPage: true,
  deviceScaleFactor: 2,
} as const;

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

    // 截图：使用模板默认覆盖配置（高清输出、完整页面）
    const result = await screenshotService.htmlToImage(html, {
      width: body.width ?? DEFAULT_SCREENSHOT_OPTIONS.width,
      height: body.height ?? DEFAULT_SCREENSHOT_OPTIONS.height,
      type: body.type ?? DEFAULT_SCREENSHOT_OPTIONS.type,
      quality: body.quality ?? DEFAULT_SCREENSHOT_OPTIONS.quality,
      fullPage: body.fullPage ?? TEMPLATE_DEFAULT_OVERRIDES.fullPage,
      deviceScaleFactor: body.deviceScaleFactor ?? TEMPLATE_DEFAULT_OVERRIDES.deviceScaleFactor,
      timeout: body.timeout ?? DEFAULT_SCREENSHOT_OPTIONS.timeout,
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
