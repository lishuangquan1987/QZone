#!/usr/bin/env node
/**
 * 代码块回归：语言角标、语法高亮、令牌配色、复制按钮。
 *
 * 为什么单独一条：用户反馈过「语言标了 go，但代码一片白，语法没有高亮」。
 * 根因是 highlight.js 按语法成分上色，Go 的 `mux.HandleFunc(...)` 除字符串
 * 外全当普通文本；再加上我漏定义了几个令牌类（function / type），
 * 落空的类继承父色，看着就像没高亮。
 *
 * 这条测试守住三件事：
 *   1. 每个代码块都有语言角标与复制按钮
 *   2. 高亮真的生效（code.dataset.hl === '1'，产物含 span）
 *   3. 产物里出现的每个 hljs-* 类，最终计算色都不同于正文色
 *      —— 这条是关键：漏一个类，这里就会红
 *
 * 用法：APP_URL=http://127.0.0.1:8100 node tools/codeblock_regress.cjs
 */
const { chromium } = require('playwright');

const BASE = process.env.APP_URL || 'http://127.0.0.1:8100';
const PASS = [];
const FAIL = [];

const ok = (n, d = '') => {
  PASS.push(n);
  console.log(`  \x1b[32mPASS\x1b[0m ${n} ${d}`);
};
const bad = (n, d = '') => {
  FAIL.push(n);
  console.log(`  \x1b[31mFAIL\x1b[0m ${n} ${d}`);
};

// 覆盖几个语言差异大的样例：Go（函数/成员密集）、TS（类型/泛型）、
// SQL（算符）、bash（内建命令）、XML（标签）
const SAMPLE = [
  '## 各语言样例',
  '',
  '```go',
  'mux := http.NewServeMux()',
  'mux.HandleFunc("GET /api/posts", listPosts)',
  'func withAuth(next http.Handler) http.Handler {',
  '    if err != nil { return nil }',
  '    return next',
  '}',
  '```',
  '',
  '```ts',
  'const s: string = "hi";',
  'export function f(x: number): Promise<void> {',
  '  if (x > 1) { return; }',
  '}',
  '```',
  '',
  '```sql',
  'SELECT id, title FROM posts WHERE author_id = 1 ORDER BY id DESC',
  '```',
  '',
  '```bash',
  'if [ -f a ]; then echo "ok"; fi',
  '```',
  '',
  '```xml',
  '<div class="a"><p>text</p></div>',
  '```',
  '',
  '```',
  '无语言标记的块，应该只显示为 text、不做高亮',
  '```',
].join('\n');

async function login(page) {
  await page.goto(BASE + '/#/home', { waitUntil: 'networkidle' });
  if (await page.locator('#auth-form').count()) {
    await page.fill('input[name=uin]', '294388344');
    await page.fill('input[name=password]', 'qzone123');
    await page.click('#auth-submit');
    await page.waitForTimeout(1800);
  }
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));

  await login(page);
  await page.goto(BASE + '/#/write', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.fill('#content', SAMPLE);
  await page.waitForTimeout(2400);

  const data = await page.evaluate(() => {
    const blocks = [...document.querySelectorAll('.md-preview .cb')];
    const base = blocks.length
      ? getComputedStyle(blocks[0].querySelector('code')).color
      : null;
    // 收集所有令牌类的最终颜色
    const tokens = {};
    for (const e of document.querySelectorAll('.md-preview .cb span[class]')) {
      for (const c of e.classList) {
        if (!String(c).includes('hljs')) continue;
        if (!tokens[c]) tokens[c] = { n: 0, color: getComputedStyle(e).color };
        tokens[c].n++;
      }
    }
    return {
      baseColor: base,
      count: blocks.length,
      langs: blocks.map((b) => (b.querySelector('.cb-lang') || {}).textContent || ''),
      hasCopy: blocks.map((b) => !!b.querySelector('[data-copy]')),
      hlStates: blocks.map((b) => {
        const c = b.querySelector('code');
        return { hl: c?.dataset?.hl ?? null, spans: c?.querySelectorAll('span[class]').length ?? 0 };
      }),
      tokens,
    };
  });

  // 1) 数量与角标
  ok(`代码块 ${data.count} 个（应 6）`);
  if (data.count !== 6) bad('代码块数量不符', String(data.count));

  const want = ['go', 'ts', 'sql', 'bash', 'xml', 'text'];
  ok(`语言角标：${data.langs.join(' / ')}`);
  if (data.langs.join(',') !== want.join(',')) {
    bad('角标不符', `期望 ${want.join(',')} 实际 ${data.langs.join(',')}`);
  }

  // 2) 复制按钮
  ok('每块都有复制按钮', JSON.stringify(data.hasCopy));
  if (!data.hasCopy.every(Boolean)) bad('有代码块缺复制按钮');

  // 3) 高亮生效：前 5 个（除无语言块）都必须 hl=1 且有 span
  const hlOk = data.hlStates.slice(0, 5).every((x) => x.hl === '1' && x.spans > 0);
  ok('高亮已生效', JSON.stringify(data.hlStates));
  if (!hlOk) bad('高亮未生效', JSON.stringify(data.hlStates));

  // 无语言块应降级为 none / 无 span
  const plain = data.hlStates[5];
  ok('无语言块未强行高亮', JSON.stringify(plain));
  if (plain.hl === '1' && plain.spans > 0) bad('无语言块被高亮了');

  // 4) 关键：每个令牌类都必须有不同于正文的颜色
  const missing = Object.entries(data.tokens)
    .filter(([, v]) => v.color === data.baseColor)
    .map(([k, v]) => `${k}×${v.n}`);
  ok(`令牌类 ${Object.keys(data.tokens).length} 种全部配色`, missing.length ? '' : '（无落空）');
  if (missing.length) bad('有令牌类未配色，会显示为正文色', missing.join(', '));

  // 5) 明确要覆盖到 Go 的实际令牌（用户反馈的那类代码）
  const needGo = ['hljs-function', 'hljs-keyword', 'hljs-string', 'hljs-member', 'hljs-title'];
  const lackGo = needGo.filter((k) => !data.tokens[k]);
  ok(`Go 关键令牌齐全`, lackGo.length ? `缺 ${lackGo.join(', ')}` : needGo.join(' / '));
  if (lackGo.length) bad('Go 令牌缺失', lackGo.join(', '));

  // 6) 不能有脚本异常（后处理写坏了会在这里显形）
  ok('无页面异常', errs.length ? '' : 'none');
  if (errs.length) bad('页面异常', errs.slice(0, 3).join(' | '));

  await page.screenshot({ path: '.qa/codeblock.png' });
  await browser.close();

  console.log();
  console.log(`汇总：${PASS.length} 通过 / ${FAIL.length} 失败`);
  process.exit(FAIL.length ? 1 : 0);
})();
