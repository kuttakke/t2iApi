/**
 * 模板引擎服务
 * 使用 Eta 渲染模板，支持从文件系统加载模板
 */

import { Eta } from 'eta';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { resolve, extname, join } from 'path';

// 模板目录路径（相对于项目根目录）
const TEMPLATES_DIR = process.env.TEMPLATES_DIR || './templates/dist';

export interface TemplateInfo {
  name: string;
  description?: string;
  path: string;
}

export interface RenderOptions {
  width?: number;
  height?: number;
  type?: 'png' | 'jpeg';
  quality?: number;
  fullPage?: boolean;
  deviceScaleFactor?: number;
  timeout?: number;
}

class TemplateEngine {
  private eta: Eta;
  private templatesDir: string;
  private templateCache: Map<string, string> = new Map();

  constructor() {
    this.templatesDir = resolve(TEMPLATES_DIR);
    
    // 初始化 Eta 配置
    this.eta = new Eta({
      views: this.templatesDir,
      cache: true, // 生产环境启用缓存
      useWith: true, // 允许使用 with 语法
      autoEscape: false, // 不自动转义 HTML（因为我们要渲染的是 HTML）
    });

    // 预扫描模板文件
    this.scanTemplates();
  }

  /**
   * 扫描模板目录，建立名称到文件的映射
   */
  /**
   * 扫描模板目录，建立名称到文件的映射
   * 在 constructor 中自动调用，也可在模板变更后手动调用
   */
  scanTemplates(): void {
    if (!existsSync(this.templatesDir)) {
      console.warn(`Templates directory not found: ${this.templatesDir}`);
      return;
    }

    try {
      const files = readdirSync(this.templatesDir);
      
      for (const file of files) {
        const ext = extname(file);
        // 支持 .eta, .ejs, .html 扩展名
        if (ext === '.eta' || ext === '.ejs' || ext === '.html') {
          const name = file.replace(ext, '');
          const filePath = join(this.templatesDir, file);
          this.templateCache.set(name, filePath);
        }
      }

      console.log(`Loaded ${this.templateCache.size} templates: ${Array.from(this.templateCache.keys()).join(', ')}`);
    } catch (error) {
      console.error('Failed to scan templates:', error);
    }
  }

  /**
   * 获取所有可用模板列表
   */
  getTemplates(): TemplateInfo[] {
    const templates: TemplateInfo[] = [];
    
    for (const [name, path] of this.templateCache.entries()) {
      templates.push({
        name,
        path,
        description: this.extractDescription(path),
      });
    }

    return templates;
  }

  /**
   * 检查模板是否存在
   */
  hasTemplate(name: string): boolean {
    return this.templateCache.has(name);
  }

  /**
   * 渲染模板
   * @param name 模板名称
   * @param data 模板数据
   * @returns 渲染后的完整 HTML
   */
  render(name: string, data: Record<string, unknown>): string {
    if (!this.hasTemplate(name)) {
      throw new Error(`Template not found: ${name}`);
    }

    try {
      // 使用 Eta 渲染模板
      const html = this.eta.render(name, data);
      return html;
    } catch (error) {
      console.error(`Failed to render template ${name}:`, error);
      throw new Error(`Template rendering failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * 从模板文件中提取描述（从注释中获取）
   */
  private extractDescription(filePath: string): string | undefined {
    try {
      const content = readFileSync(filePath, 'utf-8');
      // 查找 <!-- @description: xxx --> 或 <% /* @description: xxx */ %>
      const match = content.match(/@description:\s*(.+?)(?:\s*-->|\s*\*\/|\s*\n)/);
      return match?.[1]?.trim();
    } catch {
      return undefined;
    }
  }

  /**
   * 重新加载模板（用于热更新）
   */
  reload(): void {
    this.templateCache.clear();
    this.scanTemplates();
  }
}

// 导出单例
export const templateEngine = new TemplateEngine();
