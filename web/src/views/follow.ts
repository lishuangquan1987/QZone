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
  const myUin = mine?.uin ?? '';
  const isSelf = !whose || whose === myUin;
  const who = whose || myUin;

  // 标题要说清「这个页面是哪两件事」——用户找「我关注了谁 / 谁关注了我」
  // 时最常卡在「不知道入口在哪」，标题含糊会加剧这一点。
  const title = isSelf
    ? tab === 'follers'
      ? '关注我的人'
      : '我关注的人'
    : tab === 'follers'
      ? `关注 ${esc(whose)} 的人`
      : `${esc(whose)} 关注的人`;

  root.innerHTML = `<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">PEOPLE</p>
        <h1>${title}</h1>
        <p class="page-sub" id="follow-sub">正在整理…</p>
      </div>
      ${isSelf ? '' : `<a class="btn btn-ghost" href="#/u/${esc(whose)}">${icon('grid', 15)} 回主页</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      <button class="feed-tab ${tab === 'following' ? 'active' : ''}" data-tab="following"
        role="tab" aria-selected="${tab === 'following'}">${icon('heart', 14)} ${
          isSelf ? '我关注的人' : '他关注的人'
        }</button>
      <button class="feed-tab ${tab === 'follers' ? 'active' : ''}" data-tab="follers"
        role="tab" aria-selected="${tab === 'follers'}">${icon('users', 14)} ${
          isSelf ? '关注我的人' : '关注他的人'
        }</button>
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
  const myUin = self?.uin ?? '';
  // 游客或看别人的列表时，不显示操作按钮（没有「我」可言）
  if (myUin && u.uin === myUin) return '';
  // 按钮文案要说清「点了会发生什么」，不能只描述状态：
  // 「已关注」/「互相关注」都只说明现状，用户不知道点了会不会取关。
  const label = tab === 'following' ? '取关' : x.mutual ? '互关·取关' : '回关';
  const on = tab === 'following' || x.mutual;
  return `<div class="person-row" data-uin="${esc(u.uin)}">
    <a class="person-main" href="#/u/${esc(u.uin)}">
      ${avatarHTML(u.avatar, u.nickname, 40)}
      <span class="person-text">
        <b>${esc(u.nickname)}</b>
        <i>@${esc(u.uin)}${x.mutual ? ' · 互相关注' : ''}</i>
      </span>
    </a>
    ${isSelf && myUin
      ? `<button class="btn btn-sm ${on ? 'btn-ghost' : 'btn-primary'}" data-follow="${esc(u.uin)}"
           data-on="${on ? '1' : '0'}"
           title="${on ? '点击取消关注' : '点击关注'}">${label}</button>`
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
        // 与 personHTML 的初次渲染同一套文案：说「点了会发生什么」，
        // 而不是只描述现状（「已关注」不会告诉用户点了是取关）。
        btn.textContent = st.following ? (st.mutual ? '互关·取关' : '取关') : '回关';
        btn.title = st.following ? '点击取消关注' : '点击关注';
        btn.className = `btn btn-sm ${st.following ? 'btn-ghost' : 'btn-primary'}`;
        toast(st.following ? (st.mutual ? '已互相关注' : '已关注') : '已取消关注');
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
