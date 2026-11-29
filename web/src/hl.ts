/**
 * 语法高亮（按需加载）。
 *
 * 只有页面上真的出现代码块时才 import 本模块——大部分文章不含代码，
 * 不该为它们付 70KB gzip 的代价。核心解析与安全过滤留在 md.ts。
 */
import hljs from 'highlight.js/lib/common';

/** 常见别名的归一化：写 `sh` / `yml` / `c#` 也能落到正确语法。 */
const ALIAS: Record<string, string> = {
  ts: 'typescript',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  tsx: 'typescript',
  sh: 'bash',
  zsh: 'bash',
  shell: 'bash',
  console: 'bash',
  yml: 'yaml',
  html: 'xml',
  vue: 'xml',
  htm: 'xml',
  md: 'markdown',
  py: 'python',
  rb: 'ruby',
  rs: 'rust',
  golang: 'go',
  kt: 'kotlin',
  cs: 'csharp',
  'c#': 'csharp',
  'c++': 'cpp',
  objc: 'objectivec',
  text: 'plaintext',
  txt: 'plaintext',
  plain: 'plaintext',
};

export function resolveLang(raw?: string): string | null {
  const key = (raw ?? '').trim().toLowerCase().split(/[\s:{}]/)[0];
  if (!key) return null;
  const name = ALIAS[key] ?? key;
  return hljs.getLanguage(name) ? name : null;
}

/** 就地高亮单个 code 元素；重复调用不会叠加。 */
export function highlightElement(el: HTMLElement): void {
  const state = el.dataset.hl;
  if (state === '1' || state === 'none') return;
  const name = resolveLang(el.dataset.lang);
  if (!name) {
    el.dataset.hl = 'none';
    return;
  }
  try {
    // highlight 的返回值已做 HTML 转义，只包含 span 与文本
    el.innerHTML = hljs.highlight(el.textContent ?? '', {
      language: name,
      ignoreIllegals: true,
    }).value;
    el.classList.add('hljs');
    el.dataset.hl = '1';
  } catch {
    el.dataset.hl = 'none';
  }
}
