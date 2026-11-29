import { api, type AlbumView } from '../api';
import { postRowWithAuthorHTML } from '../components';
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
 * 广场与好友动态的共同实现：切页（动态 / 相册）、下拉加载。
 *
 * 两者只差 feed 参数与文案，所以抽一份。分页游标在两个 tab 各自独立，
 * 切换 tab 时重置——共用游标会在切换后接着上一 tab 的位置翻页，
 * 出现半页空白再突然出来内容。
 */
async function renderFeedPage(root: HTMLElement, ctx: ViewCtx, opt: FeedOpts): Promise<void> {
  const tab = ctx.params.tab === 'albums' ? 'albums' : 'posts';

  root.innerHTML = `<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">${opt.eyebrow}</p>
        <h1>${opt.title}</h1>
        <p class="page-sub">${opt.sub}</p>
      </div>
      ${opt.feed === 'plaza'
        ? `<a class="btn btn-ghost" href="#/friends">${icon('heart', 15)} 好友动态</a>`
        : `<a class="btn btn-ghost" href="#/plaza">${icon('grid', 15)} 去广场</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      ${TABS.map(
        (t) =>
          `<button class="feed-tab ${t.key === tab ? 'active' : ''}" data-tab="${t.key}" role="tab"
             aria-selected="${t.key === tab}">${icon(t.icon, 14)} ${t.label}</button>`
      ).join('')}
    </div>

    <div id="feed-body">${skeleton(3)}</div>
    <button class="btn btn-ghost btn-block" id="feed-more" hidden>加载更多</button>
  </div>`;

  const body = root.querySelector<HTMLElement>('#feed-body')!;
  const more = root.querySelector<HTMLButtonElement>('#feed-more')!;

  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tab!;
      if (key === tab) return;
      location.hash = `#/${opt.feed === 'plaza' ? 'plaza' : 'friends'}?tab=${key}`;
    });
  });

  let cursor: string | undefined;
  let loading = false;

  

  async function loadMore(): Promise<void> {
    if (loading) return;
    loading = true;
    more.disabled = true;
    more.textContent = '正在加载…';
    try {
      if (tab === 'posts') {
        const r = await api.posts({ feed: opt.feed, before: cursor, limit: 10 });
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
        const r = await api.albums(undefined, opt.feed);
        body.innerHTML = r.albums.length
          ? `<div class="album-grid">${r.albums.map((a) => albumCardHTML(a)).join('')}</div>`
          : `<div class="card empty"><p class="empty-title">这里还没有公开相册。</p></div>`;
        // 相册接口暂不分页，一次性给全
        more.hidden = true;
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
