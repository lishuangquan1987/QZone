import{e as h,s as m,t as u,c as f,i as g}from"./index-vUjlpYFp.js";import{p as w}from"./components-DwAgUutm.js";const $=[{key:"latest",label:"最新"},{key:"popular",label:"最热"}];async function k(s,n){const o=n.params.sort==="popular"?"popular":"latest",c=n.params.category||"全部",l=n.params.q||"";s.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">ARCHIVE</p>
        <h1>全部文章</h1>
        <p class="page-sub" id="archive-sub">正在整理…</p>
      </div>
    </header>
    <div class="archive-bar">
      <div class="chip-row" id="cat-row"></div>
      <div class="sort-row">
        ${$.map(a=>`<button class="sort-btn ${a.key===o?"active":""}" data-sort="${a.key}">${a.label}</button>`).join("")}
      </div>
    </div>
    ${l?`<p class="search-note">搜索「${h(l)}」的结果</p>`:""}
    <div id="archive-list" class="archive-list">${m(3)}</div>
    <button class="btn btn-ghost btn-block" id="load-more" hidden>加载更多</button>
  </div>`;const r=s.querySelector("#archive-list"),i=s.querySelector("#load-more"),v=s.querySelector("#cat-row");let d,p=[];const b=()=>{const a=new Set(["全部"]);p.forEach(t=>t.category&&a.add(t.category)),v.innerHTML=Array.from(a).map(t=>`<button class="chip ${t===c?"active":""}" data-cat="${h(t)}">${h(t)}</button>`).join("")},y=async a=>{a&&(d=void 0,r.innerHTML=m(2));const t=await f.posts({category:c,sort:o,q:l,limit:8,before:d});p=a?t.posts:p.concat(t.posts);const e=t.posts.map(w).join("");a?r.innerHTML=e:r.insertAdjacentHTML("beforeend",e),d=t.hasMore?t.nextBefore:void 0,i.hidden=!t.hasMore,s.querySelector("#archive-sub").textContent=`共 ${t.total} 篇 · 按${o==="popular"?"阅读量":"时间"}排序`,b(),a&&!t.posts.length&&(r.innerHTML=`<div class="card empty">
        <div class="empty-mark">${g("book",22)}</div>
        <p class="empty-title">这个分类下还没有文章</p>
        <p class="empty-desc">换个分类，或者写一篇新的。</p>
        <a class="btn btn-primary" href="#/write">写文章</a>
      </div>`)};i.addEventListener("click",async()=>{i.disabled=!0;try{await y(!1)}catch(a){u(a.message,"err")}finally{i.disabled=!1}}),v.addEventListener("click",a=>{const t=a.target.closest("[data-cat]");if(!t)return;const e=new URLSearchParams;t.dataset.cat&&t.dataset.cat!=="全部"&&e.set("category",t.dataset.cat),o==="popular"&&e.set("sort","popular"),location.hash=`#/posts${e.toString()?"?"+e.toString():""}`}),s.querySelectorAll("[data-sort]").forEach(a=>{a.addEventListener("click",()=>{const t=new URLSearchParams;c!=="全部"&&t.set("category",c),a.dataset.sort==="popular"&&t.set("sort","popular"),location.hash=`#/posts${t.toString()?"?"+t.toString():""}`})});try{await y(!0)}catch(a){u(a.message,"err"),r.innerHTML='<div class="card empty"><p class="empty-title">加载失败</p></div>'}}export{k as renderPosts};
