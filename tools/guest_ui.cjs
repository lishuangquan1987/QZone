// 游客模式 UI 流程测试
const { chromium } = require('/workspace/QZone/web/node_modules/playwright');

const BASE = 'http://127.0.0.1:8090';
const EXE = '/root/.cache/ms-playwright/chromium-1208/chrome-linux64/chrome';

(async () => {
  const browser = await chromium.launch({ executablePath: EXE });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  const ok = (name, cond) => console.log((cond ? 'PASS' : 'FAIL') + ' ' + name);

  // 1. 未登录打开 → 登录页有「先逛逛」
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  const browse = page.locator('#auth-browse');
  ok('登录页有先逛逛入口', await browse.count() === 1 && await browse.isVisible());

  // 2. 点击 → 游客壳层 + 广场
  await browse.click();
  await page.waitForTimeout(800);
  ok('进入游客壳层(登录按钮可见)', await page.locator('#guest-login').isVisible());
  ok('广场文章列表有内容', await page.locator('.post-row, .post-list .post-item, [class*=post]').count() > 0);
  ok('游客态无好友动态入口', (await page.locator('a[href="#/friends"]').count()) === 0);
  ok('body 带 guest-mode 类', await page.evaluate(() => document.body.classList.contains('guest-mode')));

  // 3. 排序/分类筛选可用
  await page.locator('a.seg-btn[href*="sort=popular"]').first().click();
  await page.waitForTimeout(700);
  ok('热门排序加载出列表', await page.locator('.post-list').count() === 1);
  const chips = await page.locator('.chip').count();
  ok('分类 chips 显示(' + chips + '个)', chips > 1);

  // 4. 点进文章详情
  await page.locator('.post-row-title a').first().click();
  await page.waitForTimeout(900);
  ok('文章详情加载', await page.locator('.article-title').count() === 1);
  ok('游客见「登录后可点赞评论」引导', await page.locator('#guest-login-cta').count() === 1);
  ok('游客无评论表单', (await page.locator('#comment-form').count()) === 0);
  const backHref = await page.locator('.back-link').getAttribute('href');
  ok('返回链接指向广场(' + backHref + ')', backHref === '#/plaza');

  // 5. 游客点赞被拦提示
  await page.locator('#like-btn').click();
  await page.waitForTimeout(400);
  ok('点赞弹出登录提示', (await page.locator('#toasts .toast, .toast').count()) > 0);

  // 6. 相册 tab + 相册详情
  await page.goto(BASE + '/#/plaza?tab=albums', { waitUntil: 'networkidle' });
  await page.waitForTimeout(900);
  const albums = await page.locator('.album-card').count();
  ok('广场相册卡显示(' + albums + '张)', albums > 0);
  await page.locator('.album-card').first().click();
  await page.waitForTimeout(900);
  ok('相册详情加载', await page.locator('.photo').count() > 0);
  ok('相册详情无上传按钮', (await page.locator('#photo-file').count()) === 0);
  const aback = await page.locator('.back-link').getAttribute('href');
  ok('相册返回链接指向广场(' + aback + ')', aback === '#/plaza');

  // 7. 非白名单路由 → 登录引导卡
  await page.goto(BASE + '/#/guestbook', { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  ok('留言板对游客显示登录引导', await page.locator('#guest-go-login').count() === 1);

  // 8. 游客壳层登录按钮 → 回登录页
  await page.locator('#guest-login').click();
  await page.waitForTimeout(400);
  ok('点登录回到登录页', await page.locator('#auth-form').count() === 1);

  // 9. 登录成功 → 正常壳层
  await page.fill('input[name=uin]', 'linwan');
  await page.fill('input[name=password]', 'qzone123');
  await page.click('#auth-submit');
  await page.waitForTimeout(1200);
  ok('登录后进入正常壳层', await page.locator('.user-chip').count() === 1);
  ok('登录后 guest 标志清除', await page.evaluate(() => !window.__guestFlag));
  ok('登录后可以写文章', await page.locator('a[href="#/write"]').count() === 1);

  // 10. 退出登录 → 又见「先逛逛」
  await page.locator('#user-chip').click();
  await page.waitForTimeout(300);
  await page.locator('#logout-btn').click();
  await page.waitForTimeout(500);
  ok('退出后回到登录页(有先逛逛)', await page.locator('#auth-browse').count() === 1);

  const realErrors = errors.filter((e) => !e.includes('favicon'));
  ok('无 JS 错误(' + realErrors.length + '个)', realErrors.length === 0);
  if (realErrors.length) console.log(realErrors.slice(0, 5).join('\n'));

  await browser.close();
})();
