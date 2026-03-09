/**
 * Vitest Global Setup
 * 
 * 注意：Vitest 的 globalSetup 在单独进程运行，无法与测试文件共享内存状态
 * 因此改为使用 setupFiles 在每个测试文件中进行初始化
 */

export default async function setup() {
  // 全局设置（如果需要）
  return async () => {
    // 全局清理
  };
}
