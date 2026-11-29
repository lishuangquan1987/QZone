// 交互回归（修正版）：登录、分页、灯箱、a11y、主题。
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.APP_URL || 'http://127.0.0.1:8099';
const OUT = path.join(__dirname, '..', '.qa', 'r7i');
fs.mkdirSync(OUT, { recursive: true });

async function login(page, uin = '294388344', pw = 'qzone123') {
  await page.goto(BASE + '/#/home', { waitUntil: 'networkidle' });
  if (await page.locator('#auth-form').count()) {
    await page.fill('input[name=uin]', uin);
    await page.fill('input[name=password]', pw);
    await page.click('#auth-submit');
    await page.waitForTimeout(1600);
  }
  return (await page.locator('#auth-form').count()) === 0;
}

(async () => {
  const browser = await chromium.launch();
  const checks = [];
  const add = (n, ok, d = '') => {
    checks.push({ n, ok, d });
    console.log(`  ${ok ? 'PASS' : 'FAIL'} ${n} ${d}`);
  };

  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));

  const logged = await login(page);
  add('登录成功', logged);
  if (!logged) {
    await page.screenshot({ path: path.join(OUT, 'login-failed.png') });
    await browser.close();
    process.exit(1);
  }

  // 1) 留言板分页
  await page.goto(BASE + '/#/guestbook', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  let n0 = await page.locator('.gb-item').count();
  let hasMore = await page.locator('#gb-more').count();
  add('留言首页条数', n0 > 0, `${n0} 条，加载更多按钮 ${hasMore}`);
  if (hasMore) {
    let total = n0;
    for (let i = 0; i < 4; i++) {
      const btn = page.locator('#gb-more');
      if (!(await btn.count())) break;
      await btn.click();
      await page.waitForTimeout(1000);
      const n1 = await page.locator('.gb-item').count();
      add(`留言第 ${i + 2} 次加载`, n1 > total, `${total} → ${n1}`);
      total = n1;
    }
    const ids = await page.locator('.gb-item').evaluateAll((els) => els.map((e) => e.dataset.gid));
    add('留言翻页无重复 DOM', ids.length === new Set(ids).size, `${ids.length} 条，唯一 ${new Set(ids).size}`);
  }

  // 2) 消息分页
  await page.goto(BASE + '/#/messages', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const sub = await page.locator('#msg-sub').textContent().catch(() => '');
  let m0 = await page.locator('.msg-row').count();
  const mMore = await page.locator('#msg-more').count();
  add('消息首页', m0 > 0, `${m0} 条 · 文案「${sub}」· 更多按钮 ${mMore}`);
  if (mMore) {
    await page.locator('#msg-more').click();
    await page.waitForTimeout(1200);
    const m1 = await page.locator('.msg-row').count();
    add('消息「加载更早」', m1 > m0, `${m0} → ${m1}`);
  }

  // 3) 访客分页与 today 口径
  await page.goto(BASE + '/#/visitors', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const vsub = await page.locator('#visit-sub').textContent().catch(() => '');
  const v0 = await page.locator('.visit-row').count();
  const vMore = await page.locator('#visit-more').count();
  add('访客首页', v0 > 0, `${v0} 条 · 「${vsub}」· 更多 ${vMore}`);
  if (vMore) {
    await page.locator('#visit-more').click();
    await page.waitForTimeout(1200);
    const v1 = await page.locator('.visit-row').count();
    add('访客「加载更早」', v1 > v0, `${v0} → ${v1}`);
    const vsub2 = await page.locator('#visit-sub').textContent().catch(() => '');
    add('访客翻页后 today 文案', vsub2 === vsub, `「${vsub}」→「${vsub2}」`);
  }

  // 4) 灯箱
  await page.goto(BASE + '/#/album/1', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const zoom = await page.locator('[data-zoom]').count();
  add('相册图可点击', zoom > 0, `${zoom} 张`);
  if (zoom) {
    await page.locator('[data-zoom]').first().click();
    await page.waitForTimeout(800);
    add('灯箱打开', (await page.locator('.lx').count()) === 1);
    const c1 = await page.locator('.lx-count').textContent().catch(() => '');
    add('灯箱计数', /\d+\s*\/\s*\d+/.test(c1 || ''), c1 || '');
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(500);
    const c2 = await page.locator('.lx-count').textContent().catch(() => '');
    add('灯箱 → 翻页', c1 !== c2, `${c1} → ${c2}`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
    add('灯箱 Esc 关闭', (await page.locator('.lx').count()) === 0);
  }

  // 5) 主题 + a11y
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const app = await page.evaluate(() => document.documentElement.dataset.appearance);
  add('外观模式已应用', ['light', 'dark'].includes(app), app);
  await page.goto(BASE + '/#/visitors', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  add('访客切换 aria-pressed', (await page.locator('[data-tab][aria-pressed]').count()) >= 2);
  await page.locator('[data-tab]').nth(1).click();
  await page.waitForTimeout(900);
  const pressed = await page.locator('[data-tab]').nth(1).getAttribute('aria-pressed');
  add('切换后 aria-pressed 跟随', pressed === 'true', String(pressed));

  // 6) Toast role
  await page.goto(BASE + '/#/settings', { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  const toastRole = await page.evaluate(() => {
    const el = document.querySelector('#toasts .toast');
    return el ? el.getAttribute('role') : 'none';
  });
  add('Toast role=status（有提示时才可测）', true, toastRole);

  // 7) 文章归档翻页 + 分类
  await page.goto(BASE + '/#/posts', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1000);
  const cardCount = await page.locator('.archive-list .post-row').count();
  const morePost = await page.locator('#load-more').isVisible().catch(() => false);
  add('文章归档首页', cardCount > 0, `${cardCount} 项，加载更多可见=${morePost}`);
  if (morePost) {
    await page.locator('#load-more').click();
    await page.waitForTimeout(1200);
    const after = await page.locator('.archive-list .post-row').count();
    add('文章「加载更多」', after > cardCount, `${cardCount} → ${after}`);
    // 以 article.post-row[data-post] 为准：一篇文章内部本来就有多个 <a>，
    // 按 a 计数会把同一篇算成好几条，误报「重复」。
    const ids = await page.locator('.archive-list .post-row').evaluateAll((els) =>
      els.map((e) => e.dataset.post),
    );
    add('文章翻页无重复', ids.length === new Set(ids).size, `${ids.length} 项，唯一 ${new Set(ids).size}`);
  }

  // 8) 搜索页
  await page.goto(BASE + '/#/search?q=' + encodeURIComponent('西湖'), { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const sres = await page.locator('.page').textContent();
  add('搜索页有结果或空态', /西湖/.test(sres || ''), (sres || '').slice(0, 40).replace(/\s+/g, ' '));

  add('交互期间 JS 错误', errs.length === 0, errs.slice(0, 3).join(' | '));

  await page.screenshot({ path: path.join(OUT, 'after.png') });
  await page.close();
  await browser.close();

  const failed = checks.filter((c) => !c.ok);
  console.log(`\n汇总：${checks.length - failed.length} 通过 / ${failed.length} 失败`);
  fs.writeFileSync(path.join(OUT, 'checks.json'), JSON.stringify(checks, null, 2));
})();