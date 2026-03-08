import { defineConfig, Plugin } from 'vite'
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
 * 内联资源插件 - 将 CSS 和 JS 内联到 HTML 中
 */
function inlineAssetsPlugin(): Plugin {
  return {
    name: 'inline-assets',

    writeBundle(options, bundle) {
      const outDir = options.dir || path.resolve(__dirname, 'dist')

      // 收集所有 CSS 和 JS 文件内容
      const assets: Record<string, string> = {}
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (fileName.endsWith('.css') || fileName.endsWith('.js')) {
          if ('source' in chunk) {
            assets[fileName] = chunk.source as string
          } else if ('code' in chunk) {
            assets[fileName] = chunk.code as string
          }
        }
      }

      // 处理所有 HTML 文件
      for (const [fileName] of Object.entries(bundle)) {
        if (!fileName.endsWith('.html')) continue

        const htmlPath = path.join(outDir, fileName)
        if (!fs.existsSync(htmlPath)) continue

        let content = fs.readFileSync(htmlPath, 'utf-8')

        // 内联 <link rel="stylesheet" href="...
        content = content.replace(
          /<link[^>]*rel=["']stylesheet["'][^>]*href=["']\.?\/?([^"']+)["'][^>]*>/gi,
          (match, href) => {
            const cssContent = assets[path.basename(href)]
            if (cssContent) {
              return `<style>${cssContent}</style>`
            }
            return match
          }
        )

        // 内联 <script type="module" src="..."
        content = content.replace(
          /<script[^>]*type=["']module["'][^>]*src=["']\.?\/?([^"']+)["'][^>]*><\/script>/gi,
          (match, src) => {
            const jsContent = assets[path.basename(src)]
            if (jsContent) {
              return `<script type="module">${jsContent}</script>`
            }
            return match
          }
        )

        fs.writeFileSync(htmlPath, content)
      }

      // 删除已内联的资源文件
      for (const fileName of Object.keys(assets)) {
        const filePath = path.join(outDir, fileName)
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      }
    },
  }
}

/**
 * Eta 模板插件 - 处理 Eta 语法并生成 .eta 文件
 */
function etaTemplatePlugin(): Plugin {
  const ETA_START = 'ETA_EXPR_START'
  const ETA_END = 'ETA_EXPR_END'

  return {
    name: 'eta-template',

    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        // 匹配所有 Eta 标签: <%= %>, <%~ %>, <%# %>, <% %>
        return html.replace(/<%([=~#]?)(.*?)%>/gs, `<!--${ETA_START}$1$2${ETA_END}-->`)
      },
    },

    writeBundle(options, bundle) {
      const outDir = options.dir || path.resolve(__dirname, 'dist')

      for (const [fileName] of Object.entries(bundle)) {
        if (!fileName.endsWith('.html')) continue

        const htmlPath = path.join(outDir, fileName)
        if (!fs.existsSync(htmlPath)) continue

        let content = fs.readFileSync(htmlPath, 'utf-8')

        // 恢复 Eta 语法
        content = content.replace(
          new RegExp(`<!--${ETA_START}(.*?)${ETA_END}-->`, 'gs'),
          '<%$1%>'
        )

        // 重命名为 .eta
        const relativeDir = path.dirname(fileName)
        const newName = relativeDir !== '.'
          ? `${relativeDir.replace(/\\/g, '.')}.eta`
          : `${path.basename(fileName, '.html')}.eta`

        const newPath = path.join(outDir, newName)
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
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    rollupOptions: {
      input: getHtmlEntries(),
      output: {
        // 每个入口单独输出
        entryFileNames: '[name]/[name]-[hash].js',
        chunkFileNames: '[name]-[hash].js',
        assetFileNames: '[name]-[hash][extname]',
      },
    },
  },

  plugins: [inlineAssetsPlugin(), etaTemplatePlugin()],
})
