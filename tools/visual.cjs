// 视觉回归（修正版）：13 路由 × 明暗 × 3 视口，检查溢出 / 控制台错误 / 空白页。
const { chromium } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');

const BASE = process.env.APP_URL || 'http://127.0.0.1:8099';
const OUT = path.join(__dirname, '..', '.qa', 'r7v');
const ROUTES = [
  ['home', '#/home'], ['posts', '#/posts'], ['post', '#/post/2'],
  ['albums', '#/albums'], ['album', '#/album/1'], ['guestbook', '#/guestbook'],
  ['messages', '#/messages'], ['visitors', '#/visitors'], ['search', '#/search?q=西湖'],
  ['settings', '#/settings'], ['space', '#/u/linwan'], ['about', '#/about'], ['write', '#/write'],
  ['plaza', '#/plaza'], ['plaza-albums', '#/plaza?tab=albums'],
  ['friends', '#/friends'], ['follow-following', '#/follow'],
  ['follow-follers', '#/follow?tab=follers'],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const rows = [];

  for (const scheme of ['light', 'dark']) {
    for (const [vp, w, h] of [['desktop', 1440, 1000], ['laptop', 1024, 800], ['mobile', 390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme });
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
      page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));

      await page.goto(BASE + '/#/home', { waitUntil: 'networkidle' });
      await page.fill('input[name=uin]', '294388344');
      await page.fill('input[name=password]', 'qzone123');
      await page.click('#auth-submit');
      await page.waitForTimeout(1800);
      const loggedIn = (await page.locator('#auth-form').count()) === 0;
      if (!loggedIn) {
        console.log(`登录失败 ${scheme}/${vp}`);
        await ctx.close();
        continue;
      }

      for (const [name, hash] of ROUTES) {
        errs.length = 0;
        await page.goto(BASE + '/' + hash, { waitUntil: 'networkidle' });
        await page.waitForTimeout(650);
        const info = await page.evaluate(() => {
          const de = document.documentElement;
          const main = document.querySelector('#app');
          return {
            overflow: de.scrollWidth - de.clientWidth,
            textLen: (main?.innerText || '').trim().length,
            scrollH: de.scrollHeight,
          };
        });
        await page.screenshot({ path: path.join(OUT, `${name}-${scheme}-${vp}.png`), fullPage: false });
        rows.push({ name, scheme, vp, ...info, errs: [...new Set(errs)] });
      }
      await ctx.close();
    }
  }
  await browser.close();

  const bad = rows.filter((r) => r.overflow > 2 || r.errs.length || r.textLen < 30);
  console.log(`\n截图 ${rows.length} 张`);
  console.log(`异常 ${bad.length} 项`);
  bad.forEach((r) => console.log(`  ${r.name}/${r.scheme}/${r.vp} overflow=${r.overflow} textLen=${r.textLen} err=${r.errs.join('|')}`));
  fs.writeFileSync(path.join(OUT, 'rows.json'), JSON.stringify(rows, null, 2));
})();