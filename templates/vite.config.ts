import { defineConfig, Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import path from 'path'
import fs from 'fs'

function getHtmlEntries() {
  const dir = path.resolve(__dirname, 'src')
  const entries: Record<string, string> = {}

  const folders = fs.readdirSync(dir)

  for (const folder of folders) {
    const indexFile = path.join(dir, folder, 'index.html')
    if (fs.existsSync(indexFile)) {
      entries[folder] = indexFile
    }
  }

  return entries
}

/**
 * Vite 在构建时会解析 HTML，但 Eta 模板语法 `<%= %>` 不是合法的 HTML
 * 这个插件在 Vite 处理前将 Eta 语法隐藏为 HTML 注释，构建完成后再恢复
 */
function etaTemplatePlugin(): Plugin {
  // 用唯一的标记来包裹 Eta 语法，避免与其他内容冲突
  const ETA_START = 'ETA_EXPR_START'
  const ETA_END = 'ETA_EXPR_END'

  return {
    name: 'eta-template',

    // 在 Vite 处理 HTML 之前执行，将 <%= ... %> 转换为 <!--ETA_EXPR_START...ETA_EXPR_END-->
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        return html.replace(/<%=(.*?)%>/g, `<!--${ETA_START}$1${ETA_END}-->`)
      },
    },

    // 在写入文件后，恢复 Eta 语法并重命名为 .eta
    writeBundle(options, bundle) {
      const outDir = options.dir || path.resolve(__dirname, 'dist')

      // 处理所有 HTML 文件
      for (const [fileName] of Object.entries(bundle)) {
        if (!fileName.endsWith('.html')) continue

        const htmlPath = path.join(outDir, fileName)
        if (!fs.existsSync(htmlPath)) continue

        // 读取 HTML 内容
        let content = fs.readFileSync(htmlPath, 'utf-8')

        // 恢复 Eta 语法: <!--ETA_EXPR_START...ETA_EXPR_END--> -> <%=...%>
        content = content.replace(
          new RegExp(`<!--${ETA_START}(.*?)${ETA_END}-->`, 'g'),
          '<%=$1%>'
        )

        // 计算新的文件名 (markdown/index.html -> markdown.eta)
        const relativeDir = path.dirname(fileName)
        const baseName = path.basename(fileName, '.html')
        const newName = relativeDir !== '.'
          ? `${relativeDir.replace(/\\/g, '.')}.eta`
          : `${baseName}.eta`

        const newPath = path.join(outDir, newName)

        // 写入 .eta 文件并删除原 HTML 文件
        fs.writeFileSync(newPath, content)
        fs.unlinkSync(htmlPath)

        console.log(`Generated: ${newName}`)
      }

      // 清理空目录
      function removeEmptyDirs(currentDir: string) {
        if (!fs.existsSync(currentDir)) return
        for (const file of fs.readdirSync(currentDir)) {
          const fullPath = path.join(currentDir, file)
          const stat = fs.statSync(fullPath)
          if (stat.isDirectory()) {
            removeEmptyDirs(fullPath)
            if (fs.readdirSync(fullPath).length === 0) {
              fs.rmdirSync(fullPath)
            }
          }
        }
      }

      removeEmptyDirs(outDir)
    },
  }
}

export default defineConfig({
  root: 'src',

  build: {
    outDir: '../dist',
    emptyOutDir: true,
    // 禁用 CSS 代码分割，将所有 CSS 提取到单个文件
    cssCodeSplit: false,
    // 确保所有资源都被内联（包括大文件）
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: getHtmlEntries(),
      output: {
        // 禁用代码分割，确保所有内容都在一个文件中
        inlineDynamicImports: true,
      },
    },
  },

  plugins: [viteSingleFile({ useRecommendedBuildConfig: true }), etaTemplatePlugin()],
})
