import './styles.css';
import { DEMO } from './env';
import { api, ApiError } from './api';
import { state, setBoot, me, applyTheme, unread, resetViewAbort } from './state';
import { bgm } from './music';
import { bindThemeToggle, themeToggleHTML } from './theme';
import { avatarHTML, esc, icon, toast } from './ui';
import { renderAuth } from './views/auth';
import type { ViewRenderer } from './types';

const app = document.getElementById('app')!;

interface RouteDef {
  pattern: RegExp;
  nav: string;
  // 动态 import：每个视图独立分包，首屏只加载当前路由的代码。
  // vite 会把这里每个 () => import(...) 切成独立 chunk。
  load: () => Promise<{ default: ViewRenderer }>;
}

const ROUTES: RouteDef[] = [
  { pattern: /^\/home$/, nav: 'home', load: () => import('./views/home').then((m) => ({ default: m.renderHome })) },
  { pattern: /^\/posts$/, nav: 'posts', load: () => import('./views/posts').then((m) => ({ default: m.renderPosts })) },
  { pattern: /^\/plaza$/, nav: 'plaza', load: () => import('./views/feed').then((m) => ({ default: m.renderPlaza })) },
  { pattern: /^\/friends$/, nav: 'friends', load: () => import('./views/feed').then((m) => ({ default: m.renderFriends })) },
  { pattern: /^\/follow$/, nav: '', load: () => import('./views/follow').then((m) => ({ default: m.renderFollow })) },
  { pattern: /^\/post\/(\d+)$/, nav: 'posts', load: () => import('./views/post').then((m) => ({ default: m.renderPost })) },
  { pattern: /^\/write$/, nav: '', load: () => import('./views/editor').then((m) => ({ default: m.renderEditor })) },
  { pattern: /^\/edit\/(\d+)$/, nav: '', load: () => import('./views/editor').then((m) => ({ default: m.renderEditor })) },
  { pattern: /^\/albums$/, nav: 'albums', load: () => import('./views/albums').then((m) => ({ default: m.renderAlbums })) },
  { pattern: /^\/album\/(\d+)$/, nav: 'albums', load: () => import('./views/albums').then((m) => ({ default: m.renderAlbum })) },
  { pattern: /^\/guestbook$/, nav: 'guestbook', load: () => import('./views/guestbook').then((m) => ({ default: m.renderGuestbook })) },
  { pattern: /^\/about$/, nav: 'about', load: () => import('./views/about').then((m) => ({ default: m.renderAbout })) },
  { pattern: /^\/u\/([^/]+)$/, nav: '', load: () => import('./views/space').then((m) => ({ default: m.renderSpace })) },
  { pattern: /^\/messages$/, nav: '', load: () => import('./views/messages').then((m) => ({ default: m.renderMessages })) },
  { pattern: /^\/visitors$/, nav: '', load: () => import('./views/visitors').then((m) => ({ default: m.renderVisitors })) },
  { pattern: /^\/settings$/, nav: '', load: () => import('./views/settings').then((m) => ({ default: m.renderSettings })) },
  { pattern: /^\/search$/, nav: '', load: () => import('./views/search').then((m) => ({ default: m.renderSearch })) },
];

// 游客可达的路由：广场、公开文章详情、公开相册详情
const GUEST_ROUTES = [/^\/plaza$/, /^\/post\/\d+$/, /^\/album\/\d+$/];

let shellMounted = false;
let menuOpen = false;

// 路由切换的顶部进度条：只有真的慢了才显示，避免一闪而过
let barTimer = 0;
function beginRoute(): HTMLElement {
  let bar = document.getElementById('route-bar');
  if (!bar) {
    bar = document.createElement('i');
    bar.id = 'route-bar';
    document.body.appendChild(bar);
  }
  bar.className = '';
  window.clearTimeout(barTimer);
  barTimer = window.setTimeout(() => {
    if (bar && bar.className === '') bar.className = 'on';
  }, 150);
  return bar;
}
function endRoute(bar: HTMLElement): void {
  window.clearTimeout(barTimer);
  if (bar.className !== 'on') {
    bar.className = '';
    return;
  }
  bar.className = 'done';
  barTimer = window.setTimeout(() => {
    if (bar.className === 'done') bar.className = '';
  }, 320);
}

function parseHash(): { path: string; query: URLSearchParams } {
  const raw = location.hash.replace(/^#/, '') || '/home';
  const [p, q = ''] = raw.split('?');
  return { path: p.startsWith('/') ? p : `/${p}`, query: new URLSearchParams(q) };
}

function matchRoute(path: string) {
  for (const r of ROUTES) {
    const m = path.match(r.pattern);
    if (m) return { def: r, id: m[1] ?? '' };
  }
  return null;
}

async function boot(): Promise<boolean> {
  try {
    // session 已经带回 user / unread / themes，不必再发一次 bootstrap
    const s = await api.session();
    if (!s.authenticated || !s.user) return false;
    setBoot({ me: s.user, themes: s.themes ?? [], unread: s.unread ?? 0 });
    applyTheme(s.user.theme);
    return true;
  } catch {
    return false;
  }
}

/** 回到登录页。游客视图里的「去登录」按钮也走这里。 */
export function showAuth(): void {
  shellMounted = false;
  (state as { boot: unknown }).boot = null;
  state.guest = false;
  document.body.classList.remove('signed-in', 'guest-mode');
  bgm.unmount();
  renderAuth(
    app,
    async () => {
      if (await boot()) mountShell();
    },
    () => {
      // 「先逛逛」：不登录也能看广场、公开文章与公开相册
      state.guest = true;
      mountGuestShell();
    },
  );
}

function navLink(href: string, key: string, label: string): string {
  return `<a class="nav-link" data-nav="${key}" href="${href}">${label}</a>`;
}

function mountShell(): void {
  const u = me();
  document.body.classList.add('signed-in');
  state.guest = false;

  app.innerHTML = `
  <header class="site-head">
    <div class="head-inner">
      <a class="brand" href="#/home">
        <span class="brand-mark">${icon('pen', 15)}</span>
        <span class="brand-text">${esc(u.nickname)}<i>的空间</i></span>
      </a>

      <nav class="head-nav">
        ${navLink('#/home', 'home', '首页')}
        ${navLink('#/plaza', 'plaza', '广场')}
        ${navLink('#/friends', 'friends', '好友')}
        ${navLink('#/posts', 'posts', '文章')}
        ${navLink('#/albums', 'albums', '相册')}
        ${navLink('#/guestbook', 'guestbook', '留言板')}
        ${navLink('#/about', 'about', '关于')}
      </nav>

      <form class="head-search" id="head-search">
        <span class="hs-icon">${icon('search', 15)}</span>
        <input name="q" placeholder="搜索文章、好友" autocomplete="off">
      </form>

      <div class="head-actions">
        <a class="btn btn-primary btn-sm write-btn" href="#/write">${icon('pen', 14)}<span>写文章</span></a>
        ${themeToggleHTML('theme-toggle', 17)}
        <a class="icon-btn badge-host" href="#/messages" title="消息">
          ${icon('bell', 18)}<i class="badge" data-unread ${unread() ? '' : 'hidden'}>${unread()}</i>
        </a>
        <div class="user-chip" id="user-chip">
          ${avatarHTML(u.avatar, u.nickname, 32)}
          <div class="user-menu" id="user-menu" hidden>
            <div class="menu-head">
              <b>${esc(u.nickname)}</b>
              <span>@${esc(u.uin)}</span>
            </div>
            <a href="#/u/${esc(u.uin)}">${icon('grid', 14)} 我的主页</a>
            <a href="#/follow">${icon('users', 14)} 我的关注</a>
            <a href="#/friends">${icon('heart', 14)} 好友动态</a>
            <a href="#/visitors">${icon('eye', 14)} 访客记录</a>
            <a href="#/settings">${icon('settings', 14)} 空间设置</a>
            <button id="logout-btn">${icon('logout', 14)} 退出登录</button>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main id="view" class="view"></main>

  <nav class="mobile-tabs" aria-label="主导航">
    <a class="mtab" data-nav="home" href="#/home">${icon('pen', 19)}<span>首页</span></a>
    <a class="mtab" data-nav="plaza" href="#/plaza">${icon('globe', 19)}<span>广场</span></a>
    <a class="mtab" data-nav="friends" href="#/friends">${icon('heart', 19)}<span>好友</span></a>
    <a class="mtab" data-nav="posts" href="#/posts">${icon('book', 19)}<span>文章</span></a>
    <a class="mtab" data-nav="albums" href="#/albums">${icon('image', 19)}<span>相册</span></a>
    <a class="mtab" data-nav="guestbook" href="#/guestbook">${icon('mail', 19)}<span>留言</span></a>
  </nav>

  <footer class="site-foot">
    <span>${esc(u.nickname)} · 个人空间</span>
    <span class="foot-sep">·</span>
    <span>Go + ent + SQLite · TypeScript</span>
  </footer>`;

  const search = document.getElementById('head-search') as HTMLFormElement;
  search.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = String(new FormData(search).get('q') ?? '').trim();
    if (q) location.hash = `#/search?q=${encodeURIComponent(q)}`;
  });

  bindThemeToggle(document, 'theme-toggle');

  const chip = document.getElementById('user-chip')!;
  chip.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('a,button')) return;
    menuOpen = !menuOpen;
    (document.getElementById('user-menu') as HTMLElement).hidden = !menuOpen;
  });
  document.addEventListener('click', (e) => {
    if (!chip.contains(e.target as Node) && menuOpen) {
      menuOpen = false;
      (document.getElementById('user-menu') as HTMLElement).hidden = true;
    }
  });

  document.getElementById('logout-btn')!.addEventListener('click', async () => {
    await api.logout();
    toast('已退出登录');
    showAuth();
  });

  shellMounted = true;
  bgm.setTrack(u.bgmUrl, u.bgmTitle);
  bgm.mount();
  void renderRoute();
}

/** 游客壳层：只有广场入口，登录 / 注册随时可回。 */
function mountGuestShell(): void {
  document.body.classList.add('guest-mode');
  app.innerHTML = `
  <header class="site-head">
    <div class="head-inner">
      <a class="brand" href="#/plaza">
        <span class="brand-mark">${icon('pen', 15)}</span>
        <span class="brand-text">个人空间<i>·广场</i></span>
      </a>

      <nav class="head-nav">
        ${navLink('#/plaza', 'plaza', '广场')}
      </nav>

      <div class="head-actions">
        ${themeToggleHTML('theme-toggle', 17)}
        <button class="btn btn-primary btn-sm" id="guest-login">${icon('lock', 14)}<span>登录</span></button>
      </div>
    </div>
  </header>

  <main id="view" class="view"></main>

  <nav class="mobile-tabs" aria-label="主导航">
    <a class="mtab" data-nav="plaza" href="#/plaza">${icon('globe', 19)}<span>广场</span></a>
  </nav>

  <footer class="site-foot">
    <span>游客模式 · 只能浏览公开内容</span>
    <span class="foot-sep">·</span>
    <span>Go + ent + SQLite · TypeScript</span>
  </footer>`;

  bindThemeToggle(document, 'theme-toggle');
  document.getElementById('guest-login')!.addEventListener('click', () => showAuth());

  shellMounted = true;
  // 落地页默认路由是 /home，游客进不去——把首屏指到广场
  if (!location.hash || location.hash === '#/' || location.hash === '#') location.hash = '#/plaza';
  void renderRoute();
}

// 快速连点导航时，先发起的渲染可能后完成。用序号丢弃过期结果，
// 否则旧页面会把新页面覆盖掉。
let routeSeq = 0;

async function renderRoute(): Promise<void> {
  if (!shellMounted) return;
  const view = document.getElementById('view');
  if (!view) return;
  const seq = ++routeSeq;
  const { path, query } = parseHash();
  const hit = matchRoute(path);
  // 写作页会给 body 加 writer-mode（锁滚动），换路由时先复位
  if (!path.startsWith('/write') && !path.startsWith('/edit/')) {
    document.body.classList.remove('writer-mode');
  }

  document.querySelectorAll<HTMLElement>('[data-nav]').forEach((el) => {
    el.classList.toggle('active', el.dataset.nav === hit?.def.nav);
  });

  resetViewAbort();
  const bar = beginRoute();
  try {
    if (!hit) {
      view.innerHTML = `<div class="page narrow"><div class="card empty">
        <h2 class="empty-title">页面不存在</h2>
        <p class="empty-desc">这条链接可能已经失效。</p>
        <a class="btn btn-primary" href="#/home">回到首页</a>
      </div></div>`;
      return;
    }

    // 游客只能逛白名单里的页面，其余路由给一张引导登录的卡片
    if (state.guest && !GUEST_ROUTES.some((re) => re.test(path))) {
      view.innerHTML = `<div class="page narrow"><div class="card empty">
        <h2 class="empty-title">登录后可见</h2>
        <p class="empty-desc">这个页面属于个人空间，登录后就能查看。</p>
        <button class="btn btn-primary" id="guest-go-login">去登录</button>
        <a class="btn btn-ghost" href="#/plaza" style="margin-left:8px">先逛逛广场</a>
      </div></div>`;
      view.querySelector('#guest-go-login')?.addEventListener('click', () => showAuth());
      return;
    }

    const params: Record<string, string> = { ...Object.fromEntries(query) };
    if (hit.id) {
      params.id = hit.id;
      if (hit.def.pattern.source.includes('[^/]')) params.uin = hit.id;
    }

    window.scrollTo({ top: 0 });
    const ctx = { params, reload: renderRoute };
    const mod = await hit.def.load();
    if (seq !== routeSeq) return;
    await mod.default(view, ctx);
    if (seq !== routeSeq) return;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return;
    view.innerHTML = `<div class="page narrow"><div class="card empty">
      <h2 class="empty-title">加载失败</h2>
      <p class="empty-desc">${esc((err as Error).message)}</p>
      <button class="btn btn-primary" id="retry">重试</button>
    </div></div>`;
    view.querySelector('#retry')?.addEventListener('click', () => void renderRoute());
  } finally {
    endRoute(bar);
  }
}

window.addEventListener('hashchange', () => void renderRoute());
window.addEventListener('qz:expired', () => {
  // 游客模式的 401 由视图自己处理，不整页跳登录
  if (!state.guest) showAuth();
});

(async function start() {
  if (DEMO) void import('./demo').then((m) => m.demoNotice());
  if (await boot()) mountShell();
  else showAuth();
})();

// 设置页更新个人档后同步背景音乐
window.addEventListener('qz:profile', (e) => {
  const detail = (e as CustomEvent<{ bgmUrl: string; bgmTitle: string }>).detail;
  if (detail) bgm.setTrack(detail.bgmUrl, detail.bgmTitle);
});
