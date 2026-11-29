import { api, type PostView } from '../api';
import { featuredHTML, postRowHTML } from '../components';
import { me } from '../state';
import { avatarHTML, bindLightbox, esc, icon, skeleton, toast } from '../ui';
import type { ViewCtx } from '../types';

/** 他人主页：档案 + 公开文章 + 关注。 */
export async function renderSpace(root: HTMLElement, ctx: ViewCtx): Promise<void> {
  const uin = ctx.params.uin ?? '';
  const mine = me();
  if (uin === mine.uin) {
    location.hash = '#/home';
    return;
  }

  root.innerHTML = `<div class="page"><div class="card reading">正在打开 ${esc(uin)} 的空间…</div></div>`;
  const [{ user: u }, st] = await Promise.all([
    api.user(uin),
    api.followState(uin).catch(() => null),
  ]);
  void api.visit(u.uin, '主页').catch(() => undefined);

  root.innerHTML = `<div class="page">
    <section class="hero compact">
      <div class="hero-cover" style="background-image:url('${esc(u.cover)}')"></div>
      <div class="hero-inner">
        <div class="hero-avatar">${avatarHTML(u.avatar, u.nickname, 0)}</div>
        <div class="hero-text">
          <p class="hero-eyebrow">${icon('pin', 12)} ${esc(u.city || '—')}</p>
          <h1>${esc(u.nickname)}</h1>
          <p class="hero-sign">${esc(u.signature || '这个人正在写文章。')}</p>
          <div class="hero-stats">
            <span><b>${u.posts}</b>文章</span>
            <span><b>${u.photos}</b>照片</span>
            <span><b>${u.visitCount.toLocaleString()}</b>访问</span>
            <a class="stat-link" href="#/follow?tab=following&whose=${esc(u.uin)}">
              <b id="n-following">${st ? st.targetFollowing : '—'}</b>关注</a>
            <a class="stat-link" href="#/follow?tab=follers&whose=${esc(u.uin)}">
              <b id="n-follers">${st ? st.targetFollers : '—'}</b>粉丝</a>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn ${st?.following ? 'btn-ghost' : 'btn-primary'}" id="follow-btn"
            data-on="${st?.following ? '1' : '0'}"
            title="${st?.following ? '点击取消关注' : '关注他，他的新动态会出现在好友动态里'}">
            ${st?.following ? `${icon('close', 15)} 取关` : `${icon('plus', 15)} 关注`}
          </button>
          <a class="btn btn-primary" href="#/guestbook?uin=${esc(u.uin)}">${icon('mail', 15)} 留言</a>
          <a class="btn btn-ghost" href="#/search?q=${encodeURIComponent(u.nickname)}">${icon('search', 15)} 搜索</a>
        </div>
      </div>
    </section>

    <div class="list-head">
      <h2>${esc(u.nickname)} 的文章</h2>
      <span class="muted">${u.posts} 篇</span>
    </div>
    <div id="space-posts">${skeleton(2)}</div>
  </div>`;

  // 关注按钮：切换后同步刷新两侧计数，不必整页重载
  const followBtn = root.querySelector<HTMLButtonElement>('#follow-btn');
  if (followBtn && st) {
    followBtn.addEventListener('click', async () => {
      const on = followBtn.dataset.on === '1';
      followBtn.disabled = true;
      try {
        const next = on ? await api.unfollow(u.uin) : await api.follow(u.uin);
        followBtn.dataset.on = next.following ? '1' : '0';
        followBtn.className = `btn ${next.following ? 'btn-ghost' : 'btn-primary'}`;
        // 与初次渲染同一套文案：按钮说的是「点了会发生什么」，
        // 不能只标状态——「已关注」这四个字不会告诉用户点了会取关。
        followBtn.innerHTML = next.following
          ? `${icon('close', 15)} 取关`
          : `${icon('plus', 15)} 关注`;
        followBtn.title = next.following ? '点击取消关注' : '关注他，他的新动态会出现在好友动态里';
        const nf = root.querySelector('#n-following');
        const nr = root.querySelector('#n-follers');
        if (nf) nf.textContent = String(next.targetFollowing);
        if (nr) nr.textContent = String(next.targetFollers);
        toast(next.following ? '已关注，他的新动态会出现在好友动态里' : '已取消关注');
      } catch (err) {
        toast((err as Error).message || '操作失败');
      } finally {
        followBtn.disabled = false;
      }
    });
  }

  bindLightbox(root);
  const box = root.querySelector<HTMLElement>('#space-posts')!;
  const r = await api.posts({ uin: u.uin, limit: 10 });
  if (!r.posts.length) {
    box.innerHTML = `<div class="card empty"><p class="empty-title">还没有公开的文章</p></div>`;
    return;
  }
  const featured: PostView = r.posts[0];
  box.innerHTML = featuredHTML(featured) + `<div class="post-list">${r.posts.slice(1).map(postRowHTML).join('')}</div>`;
  void toast;
}
