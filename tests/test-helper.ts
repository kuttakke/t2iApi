/**
 * 测试辅助模块
 * 
 * 提供统一的测试初始化和清理功能
 */

import { beforeAll, afterAll } from 'vitest';
import { screenshotService } from '../src/services/screenshot.js';
import { templateEngine } from '../src/services/template-engine.js';

let initialized = false;

/**
 * 初始化测试环境（所有测试共享）
 */
export function setupTestEnvironment() {
  beforeAll(async () => {
    if (initialized) return;
    
    console.log('\n🚀 Initializing test environment...');
    
    // 初始化截图服务（Playwright）
    await screenshotService.init();
    
    // 扫描模板
    templateEngine.scanTemplates();
    
    initialized = true;
    
    console.log('✓ Screenshot service ready');
    console.log(`✓ Templates loaded: ${templateEngine.getTemplates().length}`);
    console.log(`  - ${templateEngine.getTemplates().map(t => t.name).join(', ')}`);
  }, 60000);

  afterAll(async () => {
    // 测试全部完成后关闭服务
    // 注意：Vitest 的 afterAll 在每个文件结束后都会调用
    // 我们通过进程退出事件来做最终清理
  }, 30000);
}

// 进程退出时清理
process.on('exit', async () => {
  if (initialized) {
    await screenshotService.close();
  }
});
