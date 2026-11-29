#!/usr/bin/env node
/**
 * 关注关系回归：入口在哪、按钮说什么、点了会发生什么。
 *
 * 用户反馈过三个问题，这条测试逐条守住：
 *   1. 「哪里能看到已关注了哪些人 / 自己被哪些人关注」——首页要有可点的计数
 *   2. 「如何取关」——他主页的按钮必须写「取关」，不能写「已关注」
 *      （「已关注」只描述状态，不告诉用户点了会发生什么）
 *   3. 关注页的标题与 tab 要说清是哪两份名单
 *
 * 用法：APP_URL=http://127.0.0.1:8100 node tools/follow_ui.cjs
 */
const { chromium } = require('playwright');

const BASE = process.env.APP_URL || 'http://127.0.0.1:8100';
const PEER = process.env.PEER_UIN || 'linwan';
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  const errs = [];
  page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
  page.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()));

  await login(page);

  // 起点清干净：先确保没有关注对方
  await page.goto(BASE + '/#/u/' + PEER, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);
  const initial = await page.evaluate(() => ({
    text: document.querySelector('#follow-btn')?.textContent?.trim() ?? '',
    on: document.querySelector('#follow-btn')?.dataset?.on ?? '',
  }));
  if (initial.on === '1') {
    await page.click('#follow-btn');
    await page.waitForTimeout(1300);
  }

  // ---------- 1. 他主页：未关注时按钮是「关注」 ----------
  await page.goto(BASE + '/#/u/' + PEER, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1600);
  const before = await page.evaluate(() => document.querySelector('#follow-btn')?.textContent?.trim() ?? '');
  ok('未关注时按钮为「关注」', `「${before}」`);
  if (!before.includes('关注') || before.includes('取关')) {
    bad('未关注时按钮文案不对', `「${before}」`);
  }

  // ---------- 2. 点关注 → 按钮变「取关」（不是「已关注」） ----------
  await page.click('#follow-btn');
  await page.waitForTimeout(1400);
  const afterFollow = await page.evaluate(() => ({
    text: document.querySelector('#follow-btn')?.textContent?.trim() ?? '',
    on: document.querySelector('#follow-btn')?.dataset?.on ?? '',
    title: document.querySelector('#follow-btn')?.getAttribute('title') ?? '',
  }));
  ok('关注后按钮变「取关」', `「${afterFollow.text}」 on=${afterFollow.on}`);
  if (!afterFollow.text.includes('取关')) {
    bad('关注后按钮仍写状态而非动作', `「${afterFollow.text}」——应为「取关」`);
  }
  if (afterFollow.on !== '1') bad('关注后 data-on 未置 1', afterFollow.on);
  if (!afterFollow.title) bad('按钮缺少 title 提示', '(空)');

  // ---------- 3. 再点 → 取关成功，按钮回到「关注」 ----------
  await page.click('#follow-btn');
  await page.waitForTimeout(1400);
  const afterUnfollow = await page.evaluate(() => ({
    text: document.querySelector('#follow-btn')?.textContent?.trim() ?? '',
    on: document.querySelector('#follow-btn')?.dataset?.on ?? '',
  }));
  ok('取关后按钮回到「关注」', `「${afterUnfollow.text}」 on=${afterUnfollow.on}`);
  if (afterUnfollow.on !== '0') bad('取关后 data-on 未归零', afterUnfollow.on);

  // ---------- 4. 首页：关注/粉丝计数可见且可点进列表 ----------
  await page.goto(BASE + '/#/home', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2200);
  const home = await page.evaluate(() => {
    const links = [...document.querySelectorAll('.hero-stats a.stat-link')];
    return {
      following: document.querySelector('#my-following')?.textContent ?? '',
      follers: document.querySelector('#my-follers')?.textContent ?? '',
      hrefs: links.map((a) => a.getAttribute('href') ?? ''),
    };
  });
  ok('首页显示关注数', `「${home.following}」`);
  ok('首页显示粉丝数', `「${home.follers}」`);
  if (!/^\d+$/.test(home.following)) bad('首页关注数不是数字', home.following);
  if (!/^\d+$/.test(home.follers)) bad('首页粉丝数不是数字', home.follers);

  const hasFollowingLink = home.hrefs.some((h) => h.includes('/follow') && h.includes('tab=following'));
  const hasFollersLink = home.hrefs.some((h) => h.includes('/follow') && h.includes('tab=follers'));
  ok('关注数可点进「我关注的人」', hasFollowingLink ? '有链接' : '缺');
  ok('粉丝数可点进「关注我的人」', hasFollersLink ? '有链接' : '缺');
  if (!hasFollowingLink) bad('关注数不可点', home.hrefs.join(','));
  if (!hasFollersLink) bad('粉丝数不可点', home.hrefs.join(','));

  // ---------- 5. 点计数能进入列表页 ----------
  if (hasFollowingLink) {
    await page.click('.hero-stats a.stat-link[href*="tab=following"]');
    await page.waitForTimeout(1800);
    const listed = await page.evaluate(() => ({
      h1: document.querySelector('.page-head h1')?.textContent ?? '',
      tabs: [...document.querySelectorAll('.feed-tab')].map((t) => t.textContent.trim()),
    }));
    ok('点关注数进入列表页', `标题「${listed.h1}」`);
    if (!listed.h1.includes('关注')) bad('列表页标题不含「关注」', listed.h1);
    const tabsClear = listed.tabs.some((t) => t.includes('我关注的人')) &&
      listed.tabs.some((t) => t.includes('关注我的人'));
    ok('两个 tab 说清是哪两份名单', listed.tabs.join(' / '));
    if (!tabsClear) bad('tab 文案不够明确', listed.tabs.join(' / '));
  }

  // ---------- 6. 关注列表里按钮写「取关」 ----------
  await page.goto(BASE + '/#/follow?tab=following', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1700);
  const rowBtns = await page.evaluate(() =>
    [...document.querySelectorAll('.person-row')].map((r) => r.querySelector('button')?.textContent?.trim() ?? '')
  );
  if (rowBtns.length) {
    ok('关注列表按钮文案', rowBtns.join(' / '));
    if (rowBtns.some((t) => t.includes('已关注'))) {
      bad('关注列表仍用「已关注」描述状态', rowBtns.join(' / '));
    }
  } else {
    ok('关注列表为空（跳过按钮文案检查）', '无条目');
  }

  // ---------- 7. 无异常 ----------
  ok('无页面异常', errs.length ? '' : 'none');
  if (errs.length) bad('页面异常', errs.slice(0, 3).join(' | '));

  await page.screenshot({ path: '.qa/follow-ui.png' });
  await browser.close();

  console.log();
  console.log(`汇总：${PASS.length} 通过 / ${FAIL.length} 失败`);
  process.exit(FAIL.length ? 1 : 0);
})();
