/**
 * 测试工具函数
 */

import { writeFile } from 'fs/promises';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * 保存测试输出图片
 * @param filename 相对于 tests/output/ 的文件路径
 * @param buffer 图片数据
 */
export async function saveTestOutput(filename: string, buffer: Buffer): Promise<string> {
  const outputPath = join(__dirname, 'output', filename);
  
  // 确保目录存在
  const dir = dirname(outputPath);
  await import('fs/promises').then(fs => fs.mkdir(dir, { recursive: true }));
  
  await writeFile(outputPath, buffer);
  console.log(`  💾 Saved: tests/output/${filename}`);
  
  return outputPath;
}

/**
 * 验证图片基本有效性
 * @param buffer 图片数据
 * @param type 图片类型
 */
export function validateImage(buffer: Buffer, type: 'png' | 'jpeg'): boolean {
  if (buffer.length < 100) return false;
  
  if (type === 'png') {
    // PNG 魔数: 89 50 4E 47
    return buffer[0] === 0x89 && 
           buffer[1] === 0x50 && 
           buffer[2] === 0x4E && 
           buffer[3] === 0x47;
  } else {
    // JPEG 魔数: FF D8
    return buffer[0] === 0xFF && buffer[1] === 0xD8;
  }
}
