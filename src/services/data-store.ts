/**
 * 临时数据存储服务
 * 用于存储模板渲染的大数据，避免 URL 过长
 * 
 * 注意：当前使用内存存储，生产环境建议使用 Redis
 */

interface StoredData {
  data: Record<string, unknown>;
  createdAt: number;
}

class DataStore {
  private store: Map<string, StoredData> = new Map();
  private readonly ttl: number; // 数据过期时间（毫秒）
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(ttlMinutes = 10) {
    this.ttl = ttlMinutes * 60 * 1000;
    this.startCleanup();
  }

  /**
   * 存储数据，返回唯一 ID
   */
  save(data: Record<string, unknown>): string {
    const id = this.generateId();
    this.store.set(id, {
      data,
      createdAt: Date.now(),
    });
    return id;
  }

  /**
   * 根据 ID 获取数据
   */
  get(id: string): Record<string, unknown> | null {
    const item = this.store.get(id);
    if (!item) {
      return null;
    }

    // 检查是否过期
    if (Date.now() - item.createdAt > this.ttl) {
      this.store.delete(id);
      return null;
    }

    return item.data;
  }

  /**
   * 删除数据
   */
  delete(id: string): boolean {
    return this.store.delete(id);
  }

  /**
   * 获取存储统计信息
   */
  getStats(): { total: number; maxAge: number; ttl: number } {
    const now = Date.now();
    let maxAge = 0;

    for (const item of this.store.values()) {
      const age = now - item.createdAt;
      if (age > maxAge) {
        maxAge = age;
      }
    }

    return {
      total: this.store.size,
      maxAge: Math.round(maxAge / 1000), // 秒
      ttl: this.ttl / 1000, // 秒
    };
  }

  /**
   * 生成唯一 ID
   */
  private generateId(): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    return `${timestamp}-${random}`;
  }

  /**
   * 启动定时清理过期数据
   */
  private startCleanup(): void {
    // 每 5 分钟清理一次过期数据
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  /**
   * 清理过期数据
   */
  private cleanup(): void {
    const now = Date.now();
    let deleted = 0;

    for (const [id, item] of this.store.entries()) {
      if (now - item.createdAt > this.ttl) {
        this.store.delete(id);
        deleted++;
      }
    }

    if (deleted > 0) {
      console.log(`DataStore: cleaned up ${deleted} expired items`);
    }
  }

  /**
   * 停止清理定时器
   */
  stop(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

// 导出单例实例
export const dataStore = new DataStore();
