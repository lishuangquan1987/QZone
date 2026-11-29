import{i as o,s as v,c as u,e as c,a as y}from"./index-vUjlpYFp.js";import{a as h}from"./components-DwAgUutm.js";const $=[{key:"posts",label:"动态",icon:"pen"},{key:"albums",label:"相册",icon:"image"}];async function T(e,s){await f(e,s,{feed:"plaza",eyebrow:"PLAZA",title:"广场",sub:"看看别人都在写什么",emptyText:"广场还空着，等第一个公开分享的人。"})}async function k(e,s){await f(e,s,{feed:"friends",eyebrow:"FOLLOWING",title:"好友动态",sub:"你关注的人发的内容",emptyText:"还没有关注任何人。去广场逛逛，遇到喜欢的就关注。"})}async function f(e,s,t){const d=s.params.tab==="albums"?"albums":"posts";e.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">${t.eyebrow}</p>
        <h1>${t.title}</h1>
        <p class="page-sub">${t.sub}</p>
      </div>
      ${t.feed==="plaza"?`<a class="btn btn-ghost" href="#/friends">${o("heart",15)} 好友动态</a>`:`<a class="btn btn-ghost" href="#/plaza">${o("grid",15)} 去广场</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      ${$.map(a=>`<button class="feed-tab ${a.key===d?"active":""}" data-tab="${a.key}" role="tab"
             aria-selected="${a.key===d}">${o(a.icon,14)} ${a.label}</button>`).join("")}
    </div>

    <div id="feed-body">${v(3)}</div>
    <button class="btn btn-ghost btn-block" id="feed-more" hidden>加载更多</button>
  </div>`;const l=e.querySelector("#feed-body"),i=e.querySelector("#feed-more");e.querySelectorAll("[data-tab]").forEach(a=>{a.addEventListener("click",()=>{const n=a.dataset.tab;n!==d&&(location.hash=`#/${t.feed==="plaza"?"plaza":"friends"}?tab=${n}`)})});let b,p=!1;async function m(){if(!p){p=!0,i.disabled=!0,i.textContent="正在加载…";try{if(d==="posts"){const a=await u.posts({feed:t.feed,before:b,limit:10}),n=a.posts.map(r=>h(r)).join("");if(b){const r=l.querySelector(".post-list");r?r.insertAdjacentHTML("beforeend",n):l.insertAdjacentHTML("beforeend",`<div class="post-list">${n}</div>`)}else l.innerHTML=a.posts.length?`<div class="post-list">${n}</div>`:`<div class="card empty"><p class="empty-title">${t.emptyText}</p></div>`;b=a.nextBefore,i.hidden=!a.hasMore}else{const a=await u.albums(void 0,t.feed);l.innerHTML=a.albums.length?`<div class="album-grid">${a.albums.map(n=>g(n)).join("")}</div>`:'<div class="card empty"><p class="empty-title">这里还没有公开相册。</p></div>',i.hidden=!0}}catch(a){l.innerHTML=`<div class="card empty">
        <p class="empty-title">加载失败</p>
        <p class="empty-desc">${c(a.message)}</p>
      </div>`,i.hidden=!0}finally{p=!1,i.disabled=!1,i.textContent="加载更多"}}}i.addEventListener("click",()=>void m()),await m()}function g(e){const s=e.cover||(e.photos&&e.photos.length?e.photos[0].url:"");return`<a class="album-card" href="#/album/${e.id}">
    <div class="album-cover">${s?`<img src="${c(s)}" alt="" loading="lazy" decoding="async">`:`<span class="album-empty">${o("image",22)}</span>`}</div>
    <div class="album-meta">
      <b>${c(e.name)}</b>
      <span class="muted">${e.count} 张</span>
    </div>
    <div class="album-owner">
      ${y(e.owner.avatar,e.owner.nickname,18)}
      <span>${c(e.owner.nickname)}</span>
    </div>
  </a>`}export{k as renderFriends,T as renderPlaza};
