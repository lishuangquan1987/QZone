import { api, type FollowUser } from '../api';
import { me } from '../state';
import { avatarHTML, esc, icon, skeleton, toast } from '../ui';
import type { ViewCtx } from '../types';

/**
 * 关注 / 粉丝列表。tab=following 看我关注的人，tab=follers 看关注我的人。
 *
 * 带 whose 参数时看别人的这两份列表（主页点「关注数」进来）。
 * 与广场同理：不登录也能看别人的列表，只是不能点关注按钮。
 */
export async function renderFollow(root: HTMLElement, ctx: ViewCtx): Promise<void> {
  const tab = ctx.params.tab === 'follers' ? 'follers' : 'following';
  const whose = ctx.params.whose ?? '';
  const mine = me();
  const isSelf = !whose || whose === mine.uin;
  const who = whose || mine.uin;

  root.innerHTML = `<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">PEOPLE</p>
        <h1>${isSelf ? '我的关注' : `${esc(whose)} 的关注`}</h1>
        <p class="page-sub" id="follow-sub">正在整理…</p>
      </div>
      ${isSelf ? '' : `<a class="btn btn-ghost" href="#/u/${esc(whose)}">${icon('grid', 15)} 回主页</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      <button class="feed-tab ${tab === 'following' ? 'active' : ''}" data-tab="following"
        role="tab" aria-selected="${tab === 'following'}">${icon('heart', 14)} 关注</button>
      <button class="feed-tab ${tab === 'follers' ? 'active' : ''}" data-tab="follers"
        role="tab" aria-selected="${tab === 'follers'}">${icon('users', 14)} 粉丝</button>
    </div>

    <div id="follow-body">${skeleton(3)}</div>
  </div>`;

  root.querySelectorAll<HTMLElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.tab!;
      if (key === tab) return;
      const q = new URLSearchParams({ tab: key });
      if (!isSelf) q.set('whose', whose);
      location.hash = `#/follow?${q}`;
    });
  });

  const body = root.querySelector<HTMLElement>('#follow-body')!;

  try {
    const r = tab === 'following'
      ? await api.following(isSelf ? undefined : who)
      : await api.follers(isSelf ? undefined : who);

    root.querySelector('#follow-sub')!.textContent =
      tab === 'following' ? `共 ${r.users.length} 人` : `共 ${r.users.length} 人`;

    if (!r.users.length) {
      body.innerHTML = `<div class="card empty">
        <p class="empty-title">${tab === 'following' ? '还没关注任何人' : '还没有粉丝'}</p>
        <p class="empty-desc">${tab === 'following' ? '去广场逛逛，遇到喜欢的就关注。' : '多写些公开内容，会有人来的。'}</p>
        ${tab === 'following' ? `<a class="btn btn-primary" href="#/plaza">去广场</a>` : ''}
      </div>`;
      return;
    }
    body.innerHTML = `<div class="people-list">${r.users.map((x) => personHTML(x, isSelf, tab)).join('')}</div>`;
    bindFollowButtons(body, () => ctx.reload());
  } catch (err) {
    body.innerHTML = `<div class="card empty">
      <p class="empty-title">加载失败</p>
      <p class="empty-desc">${esc((err as Error).message)}</p>
    </div>`;
  }
}

/** 一行：头像 + 昵称 + 互关标 + 关注按钮。 */
export function personHTML(x: FollowUser, isSelf: boolean, tab: string): string {
  const u = x.user;
  const self = me();
  if (u.uin === self.uin) return '';
  // 「我关注的人」列表里显示的按钮是「已关注」，点一下取关；
  // 「粉丝」列表里的按钮取决于我是否已回关——回关后显示「互相关注」。
  // 按钮文案要说清「点了会发生什么」，不能只描述状态：
  // 「互相关注」只说明现状，用户不知道点了会不会取关。
  const label = tab === 'following' ? '已关注' : x.mutual ? '互关·取关' : '回关';
  const on = tab === 'following' || x.mutual;
  return `<div class="person-row" data-uin="${esc(u.uin)}">
    <a class="person-main" href="#/u/${esc(u.uin)}">
      ${avatarHTML(u.avatar, u.nickname, 40)}
      <span class="person-text">
        <b>${esc(u.nickname)}</b>
        <i>@${esc(u.uin)}${x.mutual ? ' · 互相关注' : ''}</i>
      </span>
    </a>
    ${isSelf
      ? `<button class="btn btn-sm ${on ? 'btn-ghost' : 'btn-primary'}" data-follow="${esc(u.uin)}"
           data-on="${on ? '1' : '0'}">${label}</button>`
      : ''}
  </div>`;
}

/** 绑定关注 / 取关按钮。 */
export function bindFollowButtons(root: HTMLElement, reload: () => void): void {
  root.querySelectorAll<HTMLButtonElement>('[data-follow]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      const uin = btn.dataset.follow!;
      const on = btn.dataset.on === '1';
      btn.disabled = true;
      try {
        const st = on ? await api.unfollow(uin) : await api.follow(uin);
        btn.dataset.on = st.following ? '1' : '0';
        // 标签要看**双向**关系，不能只按「我关不关注他」写死——
        // 粉丝列表里同一颗按钮的语义是「回关 / 互相关注」，
        // 硬写「已关注」会让那两处含义错位。
        btn.textContent = st.mutual ? '互相关注' : st.following ? '已关注' : '关注';
        btn.className = `btn btn-sm ${st.following ? 'btn-ghost' : 'btn-primary'}`;
        // 互关状态变了就要继续问对方是否回关，所以 toast 也按双向说
        toast(st.mutual ? '互相关注了' : st.following ? '已关注' : '已取关');
        // 列表条目会变（取关后本行该消失、粉丝列表的互关标该更新），
        // 交给调用方决定是否整体重载
        if (reload) window.setTimeout(reload, 260);
      } catch (err) {
        toast((err as Error).message || '操作失败');
      } finally {
        btn.disabled = false;
      }
    });
  });
}
