import { chromium, type Browser } from 'playwright';
import { PagePool } from './page-pool.js';

/**
 * 截图选项类型定义
 * 所有截图相关的 API 都使用此类型
 */
export interface ScreenshotOptions {
  html?: string;
  url?: string;
  width?: number;
  height?: number;
  type?: 'png' | 'jpeg';
  quality?: number;
  fullPage?: boolean;
  waitForSelector?: string;
  deviceScaleFactor?: number;
  timeout?: number;
}

/**
 * 截图结果类型定义
 */
export interface ScreenshotResult {
  buffer: Buffer;
  type: 'png' | 'jpeg';
}

/**
 * 截图默认配置
 * 所有默认值集中定义于此，便于维护
 */
export const DEFAULT_SCREENSHOT_OPTIONS = {
  width: 600,
  height: 10,
  type: 'png' as const,
  quality: 80,
  fullPage: true,
  deviceScaleFactor: 1,
  timeout: 30000,
} as const;

/**
 * 合并用户选项与默认值
 * @param options 用户传入的选项
 * @param overrides 针对特定场景的默认值覆盖
 * @returns 合并后的完整选项
 */
export function mergeScreenshotOptions(
  options: Partial<ScreenshotOptions>,
  overrides: Partial<typeof DEFAULT_SCREENSHOT_OPTIONS> = {}
): Required<Pick<ScreenshotOptions, 'width' | 'height' | 'type' | 'quality' | 'fullPage' | 'deviceScaleFactor' | 'timeout'>> &
   Pick<ScreenshotOptions, 'html' | 'url' | 'waitForSelector'> {
  return {
    html: options.html,
    url: options.url,
    waitForSelector: options.waitForSelector,
    width: options.width ?? overrides.width ?? DEFAULT_SCREENSHOT_OPTIONS.width,
    height: options.height ?? overrides.height ?? DEFAULT_SCREENSHOT_OPTIONS.height,
    type: options.type ?? overrides.type ?? DEFAULT_SCREENSHOT_OPTIONS.type,
    quality: options.quality ?? overrides.quality ?? DEFAULT_SCREENSHOT_OPTIONS.quality,
    fullPage: options.fullPage ?? overrides.fullPage ?? DEFAULT_SCREENSHOT_OPTIONS.fullPage,
    deviceScaleFactor: options.deviceScaleFactor ?? overrides.deviceScaleFactor ?? DEFAULT_SCREENSHOT_OPTIONS.deviceScaleFactor,
    timeout: options.timeout ?? overrides.timeout ?? DEFAULT_SCREENSHOT_OPTIONS.timeout,
  };
}

class ScreenshotService {
  private browser: Browser | null = null;
  private pagePool: PagePool;

  constructor() {
    this.pagePool = new PagePool();
  }

  async init(): Promise<void> {
    if (this.browser) {
      return;
    }
    
    this.browser = await chromium.launch({
      headless: true,
      args: ['--renderer-process-limit=1'],
    });
    await this.pagePool.init(this.browser);
    console.log('Screenshot service initialized');
  }

  async close(): Promise<void> {
    await this.pagePool.close();
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
      console.log('Browser instance closed');
    }
  }

  // 统一截图方法，支持 HTML 内容和 URL 两种方式
  async screenshot(options: ScreenshotOptions): Promise<ScreenshotResult> {
    if (!this.browser) {
      throw new Error('Browser not initialized. Call init() first.');
    }

    const page = await this.pagePool.acquire();
    let isBroken = false;

    // 合并默认值
    const mergedOptions = mergeScreenshotOptions(options);
    const timeout = mergedOptions.timeout;

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Screenshot timeout after ${timeout}ms`)), timeout);
    });

    const screenshotTask = async (): Promise<ScreenshotResult> => {
      // 设置视口
      await page.setViewportSize({
        width: mergedOptions.width,
        height: mergedOptions.height,
      });

      // 如果需要设置 deviceScaleFactor，使用 evaluate 来修改 window.devicePixelRatio
      if (mergedOptions.deviceScaleFactor !== 1) {
        await page.evaluate((scale) => {
          // 通过修改 viewport meta 标签来影响 devicePixelRatio
          const viewportMeta = document.querySelector('meta[name="viewport"]');
          if (viewportMeta) {
            viewportMeta.setAttribute('content', `width=device-width, initial-scale=${scale}`);
          }
        }, mergedOptions.deviceScaleFactor);
      }

      // 加载内容：URL 优先，否则使用 HTML
      if (mergedOptions.url) {
        // 通过 URL 加载页面（用于 React 模板渲染）
        await page.goto(mergedOptions.url, {
          waitUntil: 'networkidle',
          timeout: timeout,
        });
      } else if (mergedOptions.html) {
        // 直接设置 HTML 内容
        await page.setContent(mergedOptions.html, {
          waitUntil: 'networkidle',
        });
      } else {
        throw new Error('Either html or url must be provided');
      }

      // 等待字体加载完成
      await page.evaluateHandle('document.fonts.ready');

      // 如果指定了选择器，等待该元素出现
      if (mergedOptions.waitForSelector) {
        await page.waitForSelector(mergedOptions.waitForSelector, { timeout });
      }

      // 截图配置
      const screenshotOptions = {
        type: mergedOptions.type,
        fullPage: mergedOptions.fullPage,
        timeout: timeout,
        ...(mergedOptions.type === 'jpeg'
          ? { quality: mergedOptions.quality }
          : {}),
      } as const;

      const buffer = await page.screenshot(screenshotOptions);

      return {
        buffer,
        type: mergedOptions.type,
      };
    };

    try {
      return await Promise.race([screenshotTask(), timeoutPromise]);
    } catch (error) {
      isBroken = true;
      throw error;
    } finally {
      await this.pagePool.release(page, isBroken);
    }
  }

  // 便捷方法：HTML 转图片
  async htmlToImage(
    html: string,
    options: Omit<ScreenshotOptions, 'html' | 'url'>
  ): Promise<ScreenshotResult> {
    return this.screenshot({
      ...options,
      html,
    });
  }

  // 便捷方法：URL 转图片（用于模板渲染）
  async urlToImage(
    url: string,
    options: Omit<ScreenshotOptions, 'html' | 'url'>
  ): Promise<ScreenshotResult> {
    return this.screenshot({
      ...options,
      url,
    });
  }

  getPoolStats() {
    return this.pagePool.getStats();
  }
}

export const screenshotService = new ScreenshotService();
