import{m,e as n,c as l,a as w,i as e,s as y,t as h,b as k}from"./index-CqKGPEoA.js";import{f as L,p as S}from"./components-a-5IKPRV.js";async function T(o,v){var p;const c=(p=v.params.uin)!=null?p:"",b=m();if(c===b.uin){location.hash="#/home";return}o.innerHTML=`<div class="page"><div class="card reading">正在打开 ${n(c)} 的空间…</div></div>`;const[{user:s},a]=await Promise.all([l.user(c),l.followState(c).catch(()=>null)]);l.visit(s.uin,"主页").catch(()=>{}),o.innerHTML=`<div class="page">
    <section class="hero compact">
      <div class="hero-cover" style="background-image:url('${n(s.cover)}')"></div>
      <div class="hero-inner">
        <div class="hero-avatar">${w(s.avatar,s.nickname,0)}</div>
        <div class="hero-text">
          <p class="hero-eyebrow">${e("pin",12)} ${n(s.city||"—")}</p>
          <h1>${n(s.nickname)}</h1>
          <p class="hero-sign">${n(s.signature||"这个人正在写文章。")}</p>
          <div class="hero-stats">
            <span><b>${s.posts}</b>文章</span>
            <span><b>${s.photos}</b>照片</span>
            <span><b>${s.visitCount.toLocaleString()}</b>访问</span>
            <a class="stat-link" href="#/follow?tab=following&whose=${n(s.uin)}">
              <b id="n-following">${a?a.targetFollowing:"—"}</b>关注</a>
            <a class="stat-link" href="#/follow?tab=follers&whose=${n(s.uin)}">
              <b id="n-follers">${a?a.targetFollers:"—"}</b>粉丝</a>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn ${a!=null&&a.following?"btn-ghost":"btn-primary"}" id="follow-btn"
            data-on="${a!=null&&a.following?"1":"0"}">
            ${a!=null&&a.following?`${e("check",15)} 已关注`:`${e("plus",15)} 关注`}
          </button>
          <a class="btn btn-primary" href="#/guestbook?uin=${n(s.uin)}">${e("mail",15)} 留言</a>
          <a class="btn btn-ghost" href="#/search?q=${encodeURIComponent(s.nickname)}">${e("search",15)} 搜索</a>
        </div>
      </div>
    </section>

    <div class="list-head">
      <h2>${n(s.nickname)} 的文章</h2>
      <span class="muted">${s.posts} 篇</span>
    </div>
    <div id="space-posts">${y(2)}</div>
  </div>`;const t=o.querySelector("#follow-btn");t&&a&&t.addEventListener("click",async()=>{const $=t.dataset.on==="1";t.disabled=!0;try{const i=$?await l.unfollow(s.uin):await l.follow(s.uin);t.dataset.on=i.following?"1":"0",t.className=`btn ${i.following?"btn-ghost":"btn-primary"}`,t.innerHTML=i.following?`${e("check",15)} 已关注`:`${e("plus",15)} 关注`;const f=o.querySelector("#n-following"),u=o.querySelector("#n-follers");f&&(f.textContent=String(i.targetFollowing)),u&&(u.textContent=String(i.targetFollers)),h(i.following?"已关注，他的新动态会出现在好友动态里":"已取消关注")}catch(i){h(i.message||"操作失败")}finally{t.disabled=!1}}),k(o);const d=o.querySelector("#space-posts"),r=await l.posts({uin:s.uin,limit:10});if(!r.posts.length){d.innerHTML='<div class="card empty"><p class="empty-title">还没有公开的文章</p></div>';return}const g=r.posts[0];d.innerHTML=L(g)+`<div class="post-list">${r.posts.slice(1).map(S).join("")}</div>`}export{T as renderSpace};
