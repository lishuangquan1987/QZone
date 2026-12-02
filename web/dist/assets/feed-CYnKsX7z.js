import{f as H,i as p,s as S,c as y,e as m,a as j}from"./index-DrJcysN_.js";import{a as A}from"./components-v3kDlYI5.js";const q=[{key:"posts",label:"动态",icon:"pen"},{key:"albums",label:"相册",icon:"image"}];async function B(a,i){await k(a,i,{feed:"plaza",eyebrow:"PLAZA",title:"广场",sub:"看看别人都在写什么",emptyText:"广场还空着，等第一个公开分享的人。"})}async function C(a,i){await k(a,i,{feed:"friends",eyebrow:"FOLLOWING",title:"好友动态",sub:"你关注的人发的内容",emptyText:"还没有关注任何人。去广场逛逛，遇到喜欢的就关注。"})}async function k(a,i,o){var w;const b=i.params.tab==="albums"?"albums":"posts",n=i.params.sort==="popular"?"popular":"latest",f=(w=i.params.cat)!=null?w:"",u=e=>{var v,L,T;const t=(v=e.tab)!=null?v:b,s=new URLSearchParams;if(t!=="posts"&&s.set("tab",t),t==="posts"){((L=e.sort)!=null?L:n)==="popular"&&s.set("sort","popular");const M=(T=e.cat)!=null?T:f;M&&s.set("cat",M)}const r=String(s);return`#/${o.feed}${r?`?${r}`:""}`};a.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">${o.eyebrow}</p>
        <h1>${o.title}</h1>
        <p class="page-sub">${o.sub}</p>
      </div>
      ${o.feed==="plaza"?H.guest?"":`<a class="btn btn-ghost" href="#/friends">${p("heart",15)} 好友动态</a>`:`<a class="btn btn-ghost" href="#/plaza">${p("grid",15)} 去广场</a>`}
    </header>

    <div class="feed-tabs" role="tablist">
      ${q.map(e=>`<a class="feed-tab ${e.key===b?"active":""}" data-tab="${e.key}" role="tab"
             aria-selected="${e.key===b}" href="${u({tab:e.key})}">${p(e.icon,14)} ${e.label}</a>`).join("")}
    </div>

    ${b==="posts"?`<div class="feed-filters">
            <div class="seg" role="group" aria-label="排序">
              <a class="seg-btn ${n==="latest"?"active":""}" aria-pressed="${n==="latest"}"
                 href="${u({sort:"latest"})}">${p("clock",12)} 最新</a>
              <a class="seg-btn ${n==="popular"?"active":""}" aria-pressed="${n==="popular"}"
                 href="${u({sort:"popular"})}">${p("star",12)} 热门</a>
            </div>
            <div class="chip-row" id="feed-cats" hidden></div>
          </div>`:""}

    <div id="feed-body">${S(3)}</div>
    <button class="btn btn-ghost btn-block" id="feed-more" hidden>加载更多</button>
  </div>`;const c=a.querySelector("#feed-body"),l=a.querySelector("#feed-more"),$=a.querySelector("#feed-cats");if($)try{const e=await y.categories();if(e.categories.length){const t=(r,v)=>`<a class="chip ${r===f?"active":""}"
              href="${u({cat:r===f?"":r})}">
             ${m(r)}<i>${v}</i></a>`,s=`<a class="chip ${f?"":"active"}" href="${u({cat:""})}">全部</a>`;$.innerHTML=s+e.categories.map(r=>t(r.name,r.count)).join(""),$.hidden=!1}}catch{}let d,h=!1;async function g(){if(!h){h=!0,l.disabled=!0,l.textContent="正在加载…";try{if(b==="posts"){const e=await y.posts({feed:o.feed,before:d,limit:10,sort:n==="popular"?"popular":void 0,category:f||void 0}),t=e.posts.map(s=>A(s)).join("");if(d){const s=c.querySelector(".post-list");s?s.insertAdjacentHTML("beforeend",t):c.insertAdjacentHTML("beforeend",`<div class="post-list">${t}</div>`)}else c.innerHTML=e.posts.length?`<div class="post-list">${t}</div>`:`<div class="card empty"><p class="empty-title">${o.emptyText}</p></div>`;d=e.nextBefore,l.hidden=!e.hasMore}else{const e=await y.albums(void 0,o.feed,d),t=e.albums.map(s=>x(s)).join("");if(d){const s=c.querySelector(".album-grid");s&&s.insertAdjacentHTML("beforeend",t)}else c.innerHTML=e.albums.length?`<div class="album-grid">${t}</div>`:'<div class="card empty"><p class="empty-title">这里还没有公开相册。</p></div>';d=e.nextBefore,l.hidden=!e.hasMore}}catch(e){c.innerHTML=`<div class="card empty">
        <p class="empty-title">加载失败</p>
        <p class="empty-desc">${m(e.message)}</p>
      </div>`,l.hidden=!0}finally{h=!1,l.disabled=!1,l.textContent="加载更多"}}}l.addEventListener("click",()=>void g()),await g()}function x(a){const i=a.cover||(a.photos&&a.photos.length?a.photos[0].url:"");return`<a class="album-card" href="#/album/${a.id}">
    <div class="album-cover">${i?`<img src="${m(i)}" alt="" loading="lazy" decoding="async">`:`<span class="album-empty">${p("image",22)}</span>`}</div>
    <div class="album-meta">
      <b>${m(a.name)}</b>
      <span class="muted">${a.count} 张</span>
    </div>
    <div class="album-owner">
      ${j(a.owner.avatar,a.owner.nickname,18)}
      <span>${m(a.owner.nickname)}</span>
    </div>
  </a>`}export{C as renderFriends,B as renderPlaza};
