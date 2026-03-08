import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

// 创建 markdown-it 实例
// 配置为与 github-markdown-css 兼容的输出
const md: MarkdownIt = new MarkdownIt({
  highlight(str: string, lang: string, _attrs: string): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        // 使用 highlight.js 生成高亮代码，与 github-markdown-dark.css 兼容
        const highlighted = hljs.highlight(str, { language: lang, ignoreIllegals: true }).value;
        return `<pre><code class="hljs language-${lang}">${highlighted}</code></pre>`;
      } catch (__) {}
    }
    return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`;
  },
  html: true,
  linkify: true,
  typographer: true,
});

/**
 * 渲染 Markdown 内容为 HTML（与 github-markdown-css 兼容）
 */
export function renderMarkdown(markdown: string): string {
  return md.render(markdown);
}

/**
 * @deprecated 使用模板系统替代
 * 将 Markdown 转换为完整的 HTML 文档（带内联样式）
 */
export function markdownToHtml(markdown: string): string {
  return renderMarkdown(markdown);
}
