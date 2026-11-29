import { Marked } from 'marked';

/**
 * 安全的 Markdown 渲染。
 *
 * 旧实现先把全文的 & 与 < 转义再交给 marked，副作用是代码块里的 `<`
 * 会被二次转义成字面量的 `&amp;lt;`——写 HTML、泛型或比较运算的代码全废。
 * 现在不做全文预处理，改为自定义 renderer 把「裸 HTML」token 降级成文本：
 * 同样堵住注入，代码块保持原样。
 *
 * 语法高亮不在这里做。渲染只给 code 元素盖上 data-lang，真正的高亮由
 * bindCodeHl 按需 import('./hl') 完成——不含代码的文章不必下载 70KB。
 */

const marked = new Marked({ gfm: true, breaks: true });

function escapeHTML(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

marked.use({
  renderer: {
    // 原文里的 <script> / <div onclick> 一律降级成文字，不参与 HTML 解析
    html(token) {
      return escapeHTML(token.text ?? '');
    },
    code({ text, lang }) {
      const label = (lang ?? '').trim().split(/[\s:{}]/)[0].toLowerCase() || 'text';
      return `<div class="cb">
  <div class="cb-head"><span class="cb-lang">${escapeHTML(label)}</span><button class="cb-copy" type="button" data-copy>复制</button></div>
  <pre><code data-lang="${escapeHTML(label)}">${escapeHTML(text)}</code></pre>
</div>`;
    },
  },
});

export function renderMarkdown(src: string): string {
  if (!src) return '';
  const html = marked.parse(src, { async: false }) as string;

  // 用 template 解析成 DOM 再逐个检查，比正则可靠（属性引号、大小写都能覆盖）
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  for (const a of Array.from(tpl.content.querySelectorAll('a'))) {
    const href = (a.getAttribute('href') || '').trim();
    if (/^https?:\/\//i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    } else if (!/^(mailto:|#|\/)/i.test(href)) {
      // javascript: / data: / vbscript: 等一律摘掉链接，只留文字
      a.removeAttribute('href');
    }
  }
  for (const img of Array.from(tpl.content.querySelectorAll('img'))) {
    const src2 = (img.getAttribute('src') || '').trim();
    if (!/^(https?:\/\/|\/|data:image\/)/i.test(src2)) img.removeAttribute('src');
  }
  return tpl.innerHTML;
}

const CB_BOUND = new WeakSet<HTMLElement>();

/** 高亮模块只在页面上出现代码块时才拉取，且整个会话只拉一次。 */
let hlMod: Promise<typeof import('./hl')> | null = null;
function loadHl() {
  if (!hlMod) hlMod = import('./hl');
  return hlMod;
}

/** 高亮容器内所有代码块。容器内容重建后要重新调用（复制监听不必重绑）。 */
export function highlightCodes(root: HTMLElement): void {
  const codes = Array.from(root.querySelectorAll<HTMLElement>('code[data-lang]'));
  // 都已经是高亮过的（innerHTML 没换过）就不用再拉模块
  if (!codes.length || codes.every((c) => c.dataset.hl === '1')) return;
  void loadHl().then((m) => {
    for (const c of codes) m.highlightElement(c);
  });
}

/**
 * 复制到剪贴板。navigator.clipboard 只在安全上下文（https 或 localhost）可用，
 * 用内网 IP 访问 http 页面时会被浏览器拒掉——那种情况退回 textarea + execCommand。
 */
function copyText(text: string): Promise<boolean> {
  /** 退路：临时 textarea + 原生 copy 命令。 */
  const fallback = (): boolean => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    // 推在视口外，避免滚动跳动；不设 opacity，否则部分浏览器选不中
    ta.style.cssText = 'position:fixed;top:0;left:-9999px;';
    document.body.appendChild(ta);
    const prev = document.activeElement as HTMLElement | null;
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    prev?.focus?.();
    return ok;
  };

  const clip = navigator.clipboard;
  if (clip?.writeText) return clip.writeText(text).then(() => true, fallback);
  return Promise.resolve(fallback());
}

/**
 * 给代码块挂「复制」按钮并触发首次高亮。容器只需调用一次：
 * 复制监听是事件委托，之后容器内容怎么重建都还能用。
 */
export function bindCodeHl(root: HTMLElement): void {
  if (CB_BOUND.has(root)) return;
  CB_BOUND.add(root);

  root.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLElement>('[data-copy]');
    if (!btn || !root.contains(btn)) return;
    const text = btn.closest('.cb')?.querySelector('code')?.textContent ?? '';
    btn.dataset.label = btn.dataset.label ?? '复制';
    const done = (ok: boolean) => {
      btn.textContent = ok ? '已复制' : '复制失败';
      btn.classList.toggle('ok', ok);
      window.setTimeout(() => {
        btn.textContent = btn.dataset.label ?? '复制';
        btn.classList.remove('ok');
      }, 1400);
    };
    void copyText(text).then(done);
  });

  highlightCodes(root);
}

/** 从 Markdown 生成纯文本摘要。 */
export function plainSummary(src: string, max = 120): string {
  const s = src
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~|-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return s.length > max ? s.slice(0, max) + '…' : s;
}

/** 拆出所有图片地址，用于「正文配图」区。 */
export function extractImages(src: string): string[] {
  const out: string[] = [];
  const re = /!\[[^\]]*\]\(([^)\s]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}
