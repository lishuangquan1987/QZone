import{c as f,t as b,m,e as i,a as $,i as u,s as g}from"./index-CqKGPEoA.js";async function L(t,n){var p;const a=n.params.tab==="follers"?"follers":"following",e=(p=n.params.whose)!=null?p:"",r=m(),l=!e||e===r.uin,s=e||r.uin;t.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">PEOPLE</p>
        <h1>${l?"我的关注":`${i(e)} 的关注`}</h1>
        <p class="page-sub" id="follow-sub">正在整理…</p>
      </div>
      ${l?"":`<a class="btn btn-ghost" href="#/u/${i(e)}">${u("grid",15)} 回主页</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      <button class="feed-tab ${a==="following"?"active":""}" data-tab="following"
        role="tab" aria-selected="${a==="following"}">${u("heart",14)} 关注</button>
      <button class="feed-tab ${a==="follers"?"active":""}" data-tab="follers"
        role="tab" aria-selected="${a==="follers"}">${u("users",14)} 粉丝</button>
    </div>

    <div id="follow-body">${g(3)}</div>
  </div>`,t.querySelectorAll("[data-tab]").forEach(o=>{o.addEventListener("click",()=>{const d=o.dataset.tab;if(d===a)return;const w=new URLSearchParams({tab:d});l||w.set("whose",e),location.hash=`#/follow?${w}`})});const c=t.querySelector("#follow-body");try{const o=a==="following"?await f.following(l?void 0:s):await f.follers(l?void 0:s);if(t.querySelector("#follow-sub").textContent=a==="following"?`共 ${o.users.length} 人`:`共 ${o.users.length} 人`,!o.users.length){c.innerHTML=`<div class="card empty">
        <p class="empty-title">${a==="following"?"还没关注任何人":"还没有粉丝"}</p>
        <p class="empty-desc">${a==="following"?"去广场逛逛，遇到喜欢的就关注。":"多写些公开内容，会有人来的。"}</p>
        ${a==="following"?'<a class="btn btn-primary" href="#/plaza">去广场</a>':""}
      </div>`;return}c.innerHTML=`<div class="people-list">${o.users.map(d=>h(d,l,a)).join("")}</div>`,v(c,()=>n.reload())}catch(o){c.innerHTML=`<div class="card empty">
      <p class="empty-title">加载失败</p>
      <p class="empty-desc">${i(o.message)}</p>
    </div>`}}function h(t,n,a){const e=t.user,r=m();if(e.uin===r.uin)return"";const l=a==="following"?"已关注":t.mutual?"互关·取关":"回关",s=a==="following"||t.mutual;return`<div class="person-row" data-uin="${i(e.uin)}">
    <a class="person-main" href="#/u/${i(e.uin)}">
      ${$(e.avatar,e.nickname,40)}
      <span class="person-text">
        <b>${i(e.nickname)}</b>
        <i>@${i(e.uin)}${t.mutual?" · 互相关注":""}</i>
      </span>
    </a>
    ${n?`<button class="btn btn-sm ${s?"btn-ghost":"btn-primary"}" data-follow="${i(e.uin)}"
           data-on="${s?"1":"0"}">${l}</button>`:""}
  </div>`}function v(t,n){t.querySelectorAll("[data-follow]").forEach(a=>{a.addEventListener("click",async e=>{e.preventDefault();const r=a.dataset.follow,l=a.dataset.on==="1";a.disabled=!0;try{const s=l?await f.unfollow(r):await f.follow(r);a.dataset.on=s.following?"1":"0",a.textContent=s.mutual?"互相关注":s.following?"已关注":"关注",a.className=`btn btn-sm ${s.following?"btn-ghost":"btn-primary"}`,b(s.mutual?"互相关注了":s.following?"已关注":"已取关"),n&&window.setTimeout(n,260)}catch(s){b(s.message||"操作失败")}finally{a.disabled=!1}})})}export{v as bindFollowButtons,h as personHTML,L as renderFollow};
