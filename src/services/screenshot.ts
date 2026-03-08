import { chromium, type Browser } from 'playwright';
import { PagePool } from './page-pool.js';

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

export interface ScreenshotResult {
  buffer: Buffer;
  type: 'png' | 'jpeg';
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

    // 设置总超时时间（默认30秒）
    const timeout = options.timeout || 30000;
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Screenshot timeout after ${timeout}ms`)), timeout);
    });

    const screenshotTask = async (): Promise<ScreenshotResult> => {
      // 设置视口（包含 deviceScaleFactor）
      await page.setViewportSize({
        width: options.width || 1920,
        height: options.height || 1080,
      });

      // 如果需要设置 deviceScaleFactor，使用 evaluate 来修改 window.devicePixelRatio
      if (options.deviceScaleFactor && options.deviceScaleFactor !== 1) {
        await page.evaluate((scale) => {
          // 通过修改 viewport meta 标签来影响 devicePixelRatio
          const viewportMeta = document.querySelector('meta[name="viewport"]');
          if (viewportMeta) {
            viewportMeta.setAttribute('content', `width=device-width, initial-scale=${scale}`);
          }
        }, options.deviceScaleFactor);
      }

      // 加载内容：URL 优先，否则使用 HTML
      if (options.url) {
        // 通过 URL 加载页面（用于 React 模板渲染）
        await page.goto(options.url, {
          waitUntil: 'networkidle',
          timeout: timeout,
        });
      } else if (options.html) {
        // 直接设置 HTML 内容
        await page.setContent(options.html, {
          waitUntil: 'networkidle',
        });
      } else {
        throw new Error('Either html or url must be provided');
      }

      // 等待字体加载完成
      await page.evaluateHandle('document.fonts.ready');

      // 如果指定了选择器，等待该元素出现
      if (options.waitForSelector) {
        await page.waitForSelector(options.waitForSelector, { timeout });
      }

      // 截图配置
      const screenshotOptions = {
        type: options.type || 'png',
        fullPage: options.fullPage ?? false,
        timeout: timeout,
        ...(options.type === 'jpeg' && options.quality !== undefined
          ? { quality: options.quality }
          : {}),
      } as const;

      const buffer = await page.screenshot(screenshotOptions);

      return {
        buffer,
        type: options.type || 'png',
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
