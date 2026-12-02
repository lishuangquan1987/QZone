import { api, type AlbumView } from '../api';
import { postRowWithAuthorHTML } from '../components';
import { state } from '../state';
import { avatarHTML, esc, icon, skeleton } from '../ui';
import type { ViewCtx } from '../types';

const TABS = [
  { key: 'posts', label: '动态', icon: 'pen' },
  { key: 'albums', label: '相册', icon: 'image' },
];

/** 广场：所有人的公开内容。游客也能看，但只有登录后能进好友动态。 */
export async function renderPlaza(root: HTMLElement, ctx: ViewCtx): Promise<void> {
  await renderFeedPage(root, ctx, {
    feed: 'plaza',
    eyebrow: 'PLAZA',
    title: '广场',
    sub: '看看别人都在写什么',
    emptyText: '广场还空着，等第一个公开分享的人。',
  });
}

/** 好友动态：我关注的人 + 我自己。未登录会被后端拒绝并跳登录页。 */
export async function renderFriends(root: HTMLElement, ctx: ViewCtx): Promise<void> {
  await renderFeedPage(root, ctx, {
    feed: 'friends',
    eyebrow: 'FOLLOWING',
    title: '好友动态',
    sub: '你关注的人发的内容',
    emptyText: '还没有关注任何人。去广场逛逛，遇到喜欢的就关注。',
  });
}

interface FeedOpts {
  feed: 'plaza' | 'friends';
  eyebrow: string;
  title: string;
  sub: string;
  emptyText: string;
}

/**
 * 广场与好友动态的共同实现：切页（动态 / 相册）、排序与分类筛选、下拉加载。
 *
 * 两者只差 feed 参数与文案，所以抽一份。三个筛选状态（tab / sort / cat）
 * 全部放在 URL 查询串里：切换就是改 hash，路由重渲染——好处是
 * 「广场的热门技术文」是一个可以直接分享的链接，游标天然归零。
 * 分页游标在每种筛选组合下各自独立，切筛选必换 URL，不会串页。
 */
async function renderFeedPage(root: HTMLElement, ctx: ViewCtx, opt: FeedOpts): Promise<void> {
  const tab = ctx.params.tab === 'albums' ? 'albums' : 'posts';
  const sort = ctx.params.sort === 'popular' ? 'popular' : 'latest';
  const category = ctx.params.cat ?? '';

  // 筛选状态拼回 URL：只放非默认值，保持链接干净
  const pageUrl = (over: { tab?: string; sort?: string; cat?: string }): string => {
    const t = over.tab ?? tab;
    const p = new URLSearchParams();
    if (t !== 'posts') p.set('tab', t);
    if (t === 'posts') {
      if ((over.sort ?? sort) === 'popular') p.set('sort', 'popular');
      const c = over.cat ?? category;
      if (c) p.set('cat', c);
    }
    const q = String(p);
    return `#/${opt.feed}${q ? `?${q}` : ''}`;
  };

  root.innerHTML = `<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">${opt.eyebrow}</p>
        <h1>${opt.title}</h1>
        <p class="page-sub">${opt.sub}</p>
      </div>
      ${
        opt.feed === 'plaza'
          ? state.guest
            ? ''
            : `<a class="btn btn-ghost" href="#/friends">${icon('heart', 15)} 好友动态</a>`
          : `<a class="btn btn-ghost" href="#/plaza">${icon('grid', 15)} 去广场</a>`
      }
    </header>

    <div class="feed-tabs" role="tablist">
      ${TABS.map(
        (t) =>
          `<a class="feed-tab ${t.key === tab ? 'active' : ''}" data-tab="${t.key}" role="tab"
             aria-selected="${t.key === tab}" href="${pageUrl({ tab: t.key })}">${icon(t.icon, 14)} ${t.label}</a>`,
      ).join('')}
    </div>

    ${
      tab === 'posts'
        ? `<div class="feed-filters">
            <div class="seg" role="group" aria-label="排序">
              <a class="seg-btn ${sort === 'latest' ? 'active' : ''}" aria-pressed="${sort === 'latest'}"
                 href="${pageUrl({ sort: 'latest' })}">${icon('clock', 12)} 最新</a>
              <a class="seg-btn ${sort === 'popular' ? 'active' : ''}" aria-pressed="${sort === 'popular'}"
                 href="${pageUrl({ sort: 'popular' })}">${icon('star', 12)} 热门</a>
            </div>
            <div class="chip-row" id="feed-cats" hidden></div>
          </div>`
        : ''
    }

    <div id="feed-body">${skeleton(3)}</div>
    <button class="btn btn-ghost btn-block" id="feed-more" hidden>加载更多</button>
  </div>`;

  const body = root.querySelector<HTMLElement>('#feed-body')!;
  const more = root.querySelector<HTMLButtonElement>('#feed-more')!;

  // 分类 chips：后端聚合好才显示；旧后端没这个接口就静默隐藏，不影响主流程
  const catRow = root.querySelector<HTMLElement>('#feed-cats');
  if (catRow) {
    try {
      const r = await api.categories();
      if (r.categories.length) {
        const chip = (name: string, count: number): string =>
          `<a class="chip ${name === category ? 'active' : ''}"
              href="${pageUrl({ cat: name === category ? '' : name })}">
             ${esc(name)}<i>${count}</i></a>`;
        const all = `<a class="chip ${!category ? 'active' : ''}" href="${pageUrl({ cat: '' })}">全部</a>`;
        catRow.innerHTML = all + r.categories.map((c) => chip(c.name, c.count)).join('');
        catRow.hidden = false;
      }
    } catch {
      /* 分类接口不可用时 chips 保持隐藏 */
    }
  }

  let cursor: string | undefined;
  let loading = false;

  async function loadMore(): Promise<void> {
    if (loading) return;
    loading = true;
    more.disabled = true;
    more.textContent = '正在加载…';
    try {
      if (tab === 'posts') {
        const r = await api.posts({
          feed: opt.feed,
          before: cursor,
          limit: 10,
          sort: sort === 'popular' ? 'popular' : undefined,
          category: category || undefined,
        });
        const rows = r.posts.map((p) => postRowWithAuthorHTML(p)).join('');
        if (cursor) {
          // 追加到**已有列表内部**，不要每次都新建一个 .post-list 容器——
          // 那样每翻一页就多出一层，间距被叠加两次，越翻越松。
          const list = body.querySelector('.post-list');
          if (list) list.insertAdjacentHTML('beforeend', rows);
          else body.insertAdjacentHTML('beforeend', `<div class="post-list">${rows}</div>`);
        } else {
          body.innerHTML = r.posts.length
            ? `<div class="post-list">${rows}</div>`
            : `<div class="card empty"><p class="empty-title">${opt.emptyText}</p></div>`;
        }
        cursor = r.nextBefore;
        more.hidden = !r.hasMore;
      } else {
        const r = await api.albums(undefined, opt.feed, cursor);
        const rows = r.albums.map((a) => albumCardHTML(a)).join('');
        if (cursor) {
          const grid = body.querySelector('.album-grid');
          if (grid) grid.insertAdjacentHTML('beforeend', rows);
        } else {
          body.innerHTML = r.albums.length
            ? `<div class="album-grid">${rows}</div>`
            : `<div class="card empty"><p class="empty-title">这里还没有公开相册。</p></div>`;
        }
        cursor = r.nextBefore;
        more.hidden = !r.hasMore;
      }
    } catch (err) {
      body.innerHTML = `<div class="card empty">
        <p class="empty-title">加载失败</p>
        <p class="empty-desc">${esc((err as Error).message)}</p>
      </div>`;
      more.hidden = true;
    } finally {
      loading = false;
      more.disabled = false;
      more.textContent = '加载更多';
    }
  }

  more.addEventListener('click', () => void loadMore());
  await loadMore();
}

/** 相册卡：广场与好友动态里用，带主人信息。 */
function albumCardHTML(a: AlbumView): string {
  const cover = a.cover || (a.photos && a.photos.length ? a.photos[0].url : '');
  return `<a class="album-card" href="#/album/${a.id}">
    <div class="album-cover">${cover
      ? `<img src="${esc(cover)}" alt="" loading="lazy" decoding="async">`
      : `<span class="album-empty">${icon('image', 22)}</span>`}</div>
    <div class="album-meta">
      <b>${esc(a.name)}</b>
      <span class="muted">${a.count} 张</span>
    </div>
    <div class="album-owner">
      ${avatarHTML(a.owner.avatar, a.owner.nickname, 18)}
      <span>${esc(a.owner.nickname)}</span>
    </div>
  </a>`;
}
