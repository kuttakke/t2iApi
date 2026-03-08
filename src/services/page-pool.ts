import type { Browser, Page } from 'playwright';

interface PooledPage {
  page: Page;
  inUse: boolean;
}

export class PagePool {
  private pool: PooledPage[] = [];
  private browser: Browser | null = null;
  private size: number;
  private isInitialized = false;

  constructor(size?: number) {
    this.size = size || parseInt(process.env.PAGE_POOL_SIZE || '4', 10);
    if (isNaN(this.size) || this.size < 1) {
      this.size = 4;
    }
  }

  async init(browser: Browser): Promise<void> {
    if (this.isInitialized) {
      return;
    }

    this.browser = browser;

    // 预创建指定数量的页面
    for (let i = 0; i < this.size; i++) {
      const page = await this.createPage();
      this.pool.push({
        page,
        inUse: false,
      });
    }

    this.isInitialized = true;
    console.log(`Page pool initialized with ${this.size} pages`);
  }

  private async createPage(): Promise<Page> {
    if (!this.browser) {
      throw new Error('Browser not set');
    }
    const page = await this.browser.newPage();
    return page;
  }

  async acquire(): Promise<Page> {
    if (!this.isInitialized) {
      throw new Error('Page pool not initialized');
    }

    // 查找空闲页面
    const pooledPage = this.pool.find((p) => !p.inUse);
    if (pooledPage) {
      pooledPage.inUse = true;
      return pooledPage.page;
    }

    // 如果池已满，等待一段时间后重试
    await new Promise((resolve) => setTimeout(resolve, 50));
    return this.acquire();
  }

  async release(page: Page, isBroken = false): Promise<void> {
    const index = this.pool.findIndex((p) => p.page === page);
    if (index === -1) {
      return;
    }

    const pooledPage = this.pool[index]!;

    if (isBroken) {
      // 页面损坏，关闭并创建新页面替换
      try {
        await page.close();
      } catch {
        // 忽略关闭错误
      }
      pooledPage.page = await this.createPage();
    } else {
      // 清理页面状态，准备复用
      try {
        await page.goto('about:blank');
      } catch {
        // 如果清理失败，标记为损坏
        pooledPage.page = await this.createPage();
      }
    }

    pooledPage.inUse = false;
  }

  async close(): Promise<void> {
    for (const pooledPage of this.pool) {
      try {
        await pooledPage.page.close();
      } catch {
        // 忽略关闭错误
      }
    }
    this.pool = [];
    this.isInitialized = false;
    console.log('Page pool closed');
  }

  getStats(): { total: number; available: number; inUse: number } {
    return {
      total: this.pool.length,
      available: this.pool.filter((p) => !p.inUse).length,
      inUse: this.pool.filter((p) => p.inUse).length,
    };
  }
}
