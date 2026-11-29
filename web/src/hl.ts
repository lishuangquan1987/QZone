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

/** 会被「补色」后处理的语言：都是有点号成员访问与型名惯例的 C 系语言。 */
const DOTTED = new Set([
  'go',
  'typescript',
  'javascript',
  'java',
  'csharp',
  'cpp',
  'c',
  'rust',
  'kotlin',
  'swift',
  'python',
  'ruby',
  'php',
]);

function escapeHTML(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * 给 hljs 留下的裸文本补上「成员名」与「导出名」的色。
 *
 * 为什么需要这一层：hljs 是句语法高亮器，按「这个字在语法里是什么成分」
 * 上色。Go 的 `mux.HandleFunc(...)` 整行除字符串外它一律当普通文本，
 * 于是在深底上就是一片白——看着像没高亮。真实编辑器里 `HandleFunc`
 * 与 `Handler` 这类是会着色的（前者是成员，后者是导出名）。
 *
 * 只动 hljs 没碰的文本节点：已着色的部分都在它自己的 span 里，
 * 不会被这一层重写。规则也只有两条，都取「形态」而非猜语义：
 *   1. 点号后的成员名        x.Method  → 成员名着色
 *   2. 大写开头的标识符      Handler   → 导出名着色（Go 的惯例）
 */
function wrapIdentifiers(text: string): string {
  let out = '';
  let i = 0;
  const re = /(\.)?([A-Za-z_][\w]*)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    out += escapeHTML(text.slice(i, m.index));
    const dot = m[1] ?? '';
    const name = m[2];
    let cls: string | null = null;
    if (dot) {
      cls = 'hljs-member';
    } else if (/^[A-Z]/.test(name)) {
      cls = 'hljs-title';
    }
    out += cls ? `${dot}<span class="${cls}">${name}</span>` : dot + name;
    i = m.index + m[0].length;
  }
  out += escapeHTML(text.slice(i));
  return out;
}

/** 递归处理元素下的裸文本节点。已在 hljs span 内的文本不再处理。 */
function postColor(node: HTMLElement): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === 3) {
      const text = child.textContent ?? '';
      if (!text.trim()) continue;
      const wrapped = wrapIdentifiers(text);
      if (wrapped !== escapeHTML(text)) {
        const holder = document.createElement('span');
        holder.innerHTML = wrapped;
        // 拆开插回原位，保住周围已存在的 span
        child.replaceWith(...Array.from(holder.childNodes));
      }
      continue;
    }
    if (child.nodeType === 1) {
      const e = child as HTMLElement;
      // hljs 已给这段定型（关键字、字符串、类型…），不要再套一层。
      // 它自己产的 span 类名都带 hljs- 前缀，认这个前缀即可。
      if (String(e.className ?? '').includes('hljs-')) continue;
      postColor(e);
    }
  }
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
    // 句高亮之后补标识符的色，看着才像编辑器里的代码
    if (DOTTED.has(name)) postColor(el);
    el.dataset.hl = '1';
  } catch {
    el.dataset.hl = 'none';
  }
}
