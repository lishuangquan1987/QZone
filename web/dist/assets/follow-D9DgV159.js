import{c as w,t as g,m as h,e as n,a as v,i as p,s as y}from"./index-3mm2EBp4.js";async function E(l,i){var $,b;const a=i.params.tab==="follers"?"follers":"following",s=($=i.params.whose)!=null?$:"",e=h(),r=(b=e==null?void 0:e.uin)!=null?b:"",t=!s||s===r,c=s||r,d=t?a==="follers"?"关注我的人":"我关注的人":a==="follers"?`关注 ${n(s)} 的人`:`${n(s)} 关注的人`;l.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">PEOPLE</p>
        <h1>${d}</h1>
        <p class="page-sub" id="follow-sub">正在整理…</p>
      </div>
      ${t?"":`<a class="btn btn-ghost" href="#/u/${n(s)}">${p("grid",15)} 回主页</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      <button class="feed-tab ${a==="following"?"active":""}" data-tab="following"
        role="tab" aria-selected="${a==="following"}">${p("heart",14)} ${t?"我关注的人":"他关注的人"}</button>
      <button class="feed-tab ${a==="follers"?"active":""}" data-tab="follers"
        role="tab" aria-selected="${a==="follers"}">${p("users",14)} ${t?"关注我的人":"关注他的人"}</button>
    </div>

    <div id="follow-body">${y(3)}</div>
  </div>`,l.querySelectorAll("[data-tab]").forEach(o=>{o.addEventListener("click",()=>{const u=o.dataset.tab;if(u===a)return;const m=new URLSearchParams({tab:u});t||m.set("whose",s),location.hash=`#/follow?${m}`})});const f=l.querySelector("#follow-body");try{const o=a==="following"?await w.following(t?void 0:c):await w.follers(t?void 0:c);if(l.querySelector("#follow-sub").textContent=a==="following"?`共 ${o.users.length} 人`:`共 ${o.users.length} 人`,!o.users.length){f.innerHTML=`<div class="card empty">
        <p class="empty-title">${a==="following"?"还没关注任何人":"还没有粉丝"}</p>
        <p class="empty-desc">${a==="following"?"去广场逛逛，遇到喜欢的就关注。":"多写些公开内容，会有人来的。"}</p>
        ${a==="following"?'<a class="btn btn-primary" href="#/plaza">去广场</a>':""}
      </div>`;return}f.innerHTML=`<div class="people-list">${o.users.map(u=>L(u,t,a)).join("")}</div>`,T(f,()=>i.reload())}catch(o){f.innerHTML=`<div class="card empty">
      <p class="empty-title">加载失败</p>
      <p class="empty-desc">${n(o.message)}</p>
    </div>`}}function L(l,i,a){var d;const s=l.user,e=h(),r=(d=e==null?void 0:e.uin)!=null?d:"";if(r&&s.uin===r)return"";const t=a==="following"?"取关":l.mutual?"互关·取关":"回关",c=a==="following"||l.mutual;return`<div class="person-row" data-uin="${n(s.uin)}">
    <a class="person-main" href="#/u/${n(s.uin)}">
      ${v(s.avatar,s.nickname,40)}
      <span class="person-text">
        <b>${n(s.nickname)}</b>
        <i>@${n(s.uin)}${l.mutual?" · 互相关注":""}</i>
      </span>
    </a>
    ${i&&r?`<button class="btn btn-sm ${c?"btn-ghost":"btn-primary"}" data-follow="${n(s.uin)}"
           data-on="${c?"1":"0"}"
           title="${c?"点击取消关注":"点击关注"}">${t}</button>`:""}
  </div>`}function T(l,i){l.querySelectorAll("[data-follow]").forEach(a=>{a.addEventListener("click",async s=>{s.preventDefault();const e=a.dataset.follow,r=a.dataset.on==="1";a.disabled=!0;try{const t=r?await w.unfollow(e):await w.follow(e);a.dataset.on=t.following?"1":"0",a.textContent=t.following?t.mutual?"互关·取关":"取关":"回关",a.title=t.following?"点击取消关注":"点击关注",a.className=`btn btn-sm ${t.following?"btn-ghost":"btn-primary"}`,g(t.following?t.mutual?"已互相关注":"已关注":"已取消关注"),i&&window.setTimeout(i,260)}catch(t){g(t.message||"操作失败")}finally{a.disabled=!1}})})}export{T as bindFollowButtons,L as personHTML,E as renderFollow};
