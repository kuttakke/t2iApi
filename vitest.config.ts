import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 使用 Node 环境（需要启动 HTTP 服务）
    environment: 'node',
    // 测试超时：60秒（截图需要较长时间）
    testTimeout: 60000,
    // 输出测试结果
    reporters: ['verbose'],
    // 串行执行测试（避免 Playwright 浏览器资源冲突）
    fileParallelism: false,
    // 文件匹配模式
    include: ['tests/**/*.test.ts'],
    // 排除目录
    exclude: ['node_modules', 'dist', 'tests/output'],
  },
  resolve: {
    // 支持 .js 扩展名的 TypeScript 导入
    extensionAlias: {
      '.js': '.ts',
    },
  },
});
