import{m as w,e as t,c as l,a as m,i as e,s as y,t as v,b as L}from"./index-3mm2EBp4.js";import{f as k,p as S}from"./components-DvKXSl2s.js";async function T(o,b){var p;const c=(p=b.params.uin)!=null?p:"",g=w();if(c===g.uin){location.hash="#/home";return}o.innerHTML=`<div class="page"><div class="card reading">正在打开 ${t(c)} 的空间…</div></div>`;const[{user:s},n]=await Promise.all([l.user(c),l.followState(c).catch(()=>null)]);l.visit(s.uin,"主页").catch(()=>{}),o.innerHTML=`<div class="page">
    <section class="hero compact">
      <div class="hero-cover" style="background-image:url('${t(s.cover)}')"></div>
      <div class="hero-inner">
        <div class="hero-avatar">${m(s.avatar,s.nickname,0)}</div>
        <div class="hero-text">
          <p class="hero-eyebrow">${e("pin",12)} ${t(s.city||"—")}</p>
          <h1>${t(s.nickname)}</h1>
          <p class="hero-sign">${t(s.signature||"这个人正在写文章。")}</p>
          <div class="hero-stats">
            <span><b>${s.posts}</b>文章</span>
            <span><b>${s.photos}</b>照片</span>
            <span><b>${s.visitCount.toLocaleString()}</b>访问</span>
            <a class="stat-link" href="#/follow?tab=following&whose=${t(s.uin)}">
              <b id="n-following">${n?n.targetFollowing:"—"}</b>关注</a>
            <a class="stat-link" href="#/follow?tab=follers&whose=${t(s.uin)}">
              <b id="n-follers">${n?n.targetFollers:"—"}</b>粉丝</a>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn ${n!=null&&n.following?"btn-ghost":"btn-primary"}" id="follow-btn"
            data-on="${n!=null&&n.following?"1":"0"}"
            title="${n!=null&&n.following?"点击取消关注":"关注他，他的新动态会出现在好友动态里"}">
            ${n!=null&&n.following?`${e("close",15)} 取关`:`${e("plus",15)} 关注`}
          </button>
          <a class="btn btn-primary" href="#/guestbook?uin=${t(s.uin)}">${e("mail",15)} 留言</a>
          <a class="btn btn-ghost" href="#/search?q=${encodeURIComponent(s.nickname)}">${e("search",15)} 搜索</a>
        </div>
      </div>
    </section>

    <div class="list-head">
      <h2>${t(s.nickname)} 的文章</h2>
      <span class="muted">${s.posts} 篇</span>
    </div>
    <div id="space-posts">${y(2)}</div>
  </div>`;const a=o.querySelector("#follow-btn");a&&n&&a.addEventListener("click",async()=>{const $=a.dataset.on==="1";a.disabled=!0;try{const i=$?await l.unfollow(s.uin):await l.follow(s.uin);a.dataset.on=i.following?"1":"0",a.className=`btn ${i.following?"btn-ghost":"btn-primary"}`,a.innerHTML=i.following?`${e("close",15)} 取关`:`${e("plus",15)} 关注`,a.title=i.following?"点击取消关注":"关注他，他的新动态会出现在好友动态里";const f=o.querySelector("#n-following"),u=o.querySelector("#n-follers");f&&(f.textContent=String(i.targetFollowing)),u&&(u.textContent=String(i.targetFollers)),v(i.following?"已关注，他的新动态会出现在好友动态里":"已取消关注")}catch(i){v(i.message||"操作失败")}finally{a.disabled=!1}}),L(o);const d=o.querySelector("#space-posts"),r=await l.posts({uin:s.uin,limit:10});if(!r.posts.length){d.innerHTML='<div class="card empty"><p class="empty-title">还没有公开的文章</p></div>';return}const h=r.posts[0];d.innerHTML=k(h)+`<div class="post-list">${r.posts.slice(1).map(S).join("")}</div>`}export{T as renderSpace};
