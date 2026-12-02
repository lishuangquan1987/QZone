const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/home-BKq76y2p.js","assets/components-v3kDlYI5.js","assets/posts-DqZNzsmM.js","assets/feed-CYnKsX7z.js","assets/post-CUYV7ieZ.js","assets/md-8t1r8Kw7.js","assets/editor-mRfp9yAG.js","assets/image-BpcH7nHr.js","assets/albums-C7qPg_hG.js","assets/about-CMhqQT12.js","assets/space-kUn0lWsc.js","assets/search-D44ILu8u.js"])))=>i.map(i=>d[i]);
var ce=Object.defineProperty;var de=(e,t,a)=>t in e?ce(e,t,{enumerable:!0,configurable:!0,writable:!0,value:a}):e[t]=a;var _=(e,t,a)=>de(e,typeof t!="symbol"?t+"":t,a);(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const s of document.querySelectorAll('link[rel="modulepreload"]'))n(s);new MutationObserver(s=>{for(const o of s)if(o.type==="childList")for(const r of o.addedNodes)r.tagName==="LINK"&&r.rel==="modulepreload"&&n(r)}).observe(document,{childList:!0,subtree:!0});function a(s){const o={};return s.integrity&&(o.integrity=s.integrity),s.referrerPolicy&&(o.referrerPolicy=s.referrerPolicy),s.crossOrigin==="use-credentials"?o.credentials="include":s.crossOrigin==="anonymous"?o.credentials="omit":o.credentials="same-origin",o}function n(s){if(s.ep)return;s.ep=!0;const o=a(s);fetch(s.href,o)}})();const ue="modulepreload",he=function(e){return"/"+e},ee={},v=function(t,a,n){let s=Promise.resolve();if(a&&a.length>0){document.getElementsByTagName("link");const r=document.querySelector("meta[property=csp-nonce]"),l=(r==null?void 0:r.nonce)||(r==null?void 0:r.getAttribute("nonce"));s=Promise.allSettled(a.map(c=>{if(c=he(c),c in ee)return;ee[c]=!0;const p=c.endsWith(".css"),h=p?'[rel="stylesheet"]':"";if(document.querySelector(`link[href="${c}"]${h}`))return;const m=document.createElement("link");if(m.rel=p?"stylesheet":ue,p||(m.as="script"),m.crossOrigin="",m.href=c,l&&m.setAttribute("nonce",l),document.head.appendChild(m),p)return new Promise((i,g)=>{m.addEventListener("load",i),m.addEventListener("error",()=>g(new Error(`Unable to preload CSS for ${c}`)))})}))}function o(r){const l=new Event("vite:preloadError",{cancelable:!0});if(l.payload=r,window.dispatchEvent(l),!l.defaultPrevented)throw r}return s.then(r=>{for(const l of r||[])l.status==="rejected"&&o(l.reason);return t().catch(o)})},$={boot:null,guest:!1};function pe(){if(!$.boot)throw new Error("尚未初始化");return $.boot.me}function me(e){$.boot=e}function Oe(e){$.boot&&($.boot.me=e)}function te(){var e,t;return(t=(e=$.boot)==null?void 0:e.themes)!=null?t:[]}function ae(){var e,t;return(t=(e=$.boot)==null?void 0:e.unread)!=null?t:0}function Ve(e){$.boot&&($.boot.unread=e),document.querySelectorAll("[data-unread]").forEach(t=>{t.textContent=e>99?"99+":String(e),t.hidden=e===0})}function fe(e){var a,n;const t=(a=te().find(s=>s.id===e))!=null?a:te()[0];document.documentElement.dataset.theme=(n=t==null?void 0:t.id)!=null?n:"aurora",t&&document.documentElement.style.setProperty("--theme-accent",t.accent)}let G=new AbortController;function He(){return G.signal}function ge(){G.abort(),G=new AbortController}class D extends Error{constructor(a,n){super(n);_(this,"status");this.status=a}}const U=new Map,be=15e3,ve=e=>/^\/api\/(posts|albums|guestbook|users|search|music\/library)/.test(e);function ye(){U.clear()}async function q(e,t={}){const a=!t.method||t.method==="GET",n=a&&ve(e);if(n){const p=U.get(e);if(p&&Date.now()-p.at<be)return p.data}const s=p=>{if(!a){U.clear();return}n&&U.set(e,{at:Date.now(),data:p})},o=new Headers(t.headers);t.body&&!(t.body instanceof FormData)&&o.set("Content-Type","application/json");let r;try{r=await fetch(e,{credentials:"include",...t,headers:o})}catch{throw new D(0,"网络连接失败，请检查服务是否已启动")}if(r.status===401)throw $.guest||window.dispatchEvent(new CustomEvent("qz:expired")),new D(401,"登录状态已失效");const l=await r.text();let c={};if(l)try{c=JSON.parse(l)}catch{throw new D(r.status||502,r.ok?"服务器响应格式异常":`服务暂时不可用（${r.status}）`)}if(!r.ok)throw new D(r.status,c.error||"请求失败");return s(c),c}const y=e=>q(e),w=(e,t)=>q(e,{method:"POST",body:t===void 0?void 0:JSON.stringify(t)}),T=e=>q(e,{method:"DELETE"}),j=(e,t)=>q(e,{method:"PATCH",body:JSON.stringify(t)}),N={register:(e,t,a)=>w("/api/auth/register",{uin:e,nickname:t,password:a}),login:(e,t)=>w("/api/auth/login",{uin:e,password:t}),logout:()=>(ye(),w("/api/auth/logout")),session:()=>y("/api/auth/session"),bootstrap:()=>y("/api/bootstrap"),user:e=>y(`/api/users/${encodeURIComponent(e)}`),updateProfile:e=>j("/api/users/me",e),signIn:()=>w("/api/users/me/signin"),visitors:(e,t="in",a)=>y(`/api/users/${encodeURIComponent(e)}/visitors?mode=${t}${a?`&before=${encodeURIComponent(a)}`:""}`),visit:(e,t)=>w(`/api/users/${encodeURIComponent(e)}/visit`,{module:t}),posts:e=>{const t=new URLSearchParams;return Object.entries(e).forEach(([a,n])=>{n!==void 0&&n!==""&&t.set(a,String(n))}),y(`/api/posts?${t}`)},createPost:e=>w("/api/posts",e),post:e=>y(`/api/posts/${e}`),updatePost:(e,t)=>j(`/api/posts/${e}`,t),deletePost:e=>T(`/api/posts/${e}`),likePost:e=>w(`/api/posts/${e}/like`),commentPost:(e,t,a)=>w(`/api/posts/${e}/comments`,{content:t,replyTo:a}),deleteComment:(e,t)=>T(`/api/posts/${e}/comments/${t}`),followState:e=>y(`/api/users/${encodeURIComponent(e)}/follow/state`),follow:e=>w(`/api/users/${encodeURIComponent(e)}/follow`),unfollow:e=>T(`/api/users/${encodeURIComponent(e)}/follow`),following:e=>y(`/api/following${e?`?whose=${encodeURIComponent(e)}`:""}`),follers:e=>y(`/api/follers${e?`?whose=${encodeURIComponent(e)}`:""}`),albums:(e,t,a)=>{const n=new URLSearchParams;e&&n.set("uin",e),t&&n.set("feed",t),a&&n.set("before",a);const s=String(n);return y(`/api/albums${s?`?${s}`:""}`)},categories:()=>y("/api/categories"),album:e=>y(`/api/albums/${e}`),updateAlbum:(e,t)=>j(`/api/albums/${e}`,t),createAlbum:e=>w("/api/albums",e),deleteAlbum:e=>T(`/api/albums/${e}`),addPhotos:(e,t,a)=>w(`/api/albums/${e}/photos`,{urls:t,caption:"",...a}),deletePhoto:(e,t)=>T(`/api/albums/${e}/photos/${t}`),likePhoto:e=>w(`/api/photos/${e}/like`),guestbook:(e,t)=>y(`/api/guestbook${e?`?uin=${encodeURIComponent(e)}`:""}${t?`${e?"&":"?"}before=${encodeURIComponent(t)}`:""}`),createGuestbook:(e,t)=>w("/api/guestbook",{owner:e,content:t}),deleteGuestbook:e=>T(`/api/guestbook/${e}`),replyGuestbook:(e,t)=>w(`/api/guestbook/${e}/reply`,{reply:t}),notifications:e=>y(`/api/notifications${e?`?before=${encodeURIComponent(e)}`:""}`),readNotifications:(e=[])=>w("/api/notifications/read",{ids:e}),musicLibrary:()=>y("/api/music/library"),search:e=>y(`/api/search?q=${encodeURIComponent(e)}`),upload:async e=>{const t=new FormData;return t.append("file",e),q("/api/upload",{method:"POST",body:t})},uploadAudio:async e=>{const t=new FormData;return t.append("file",e),q("/api/upload/audio",{method:"POST",body:t})}};function Ue(e,t=480){return!e||!e.startsWith("/media/")||e.includes("?w=")?e:`${e}${e.includes("?")?"&":"?"}w=${t}`}function f(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}const S=e=>String(e).padStart(2,"0");function Ne(e){const t=new Date(e).getTime(),a=Date.now()-t,n=6e4;if(a<n)return"刚刚";if(a<60*n)return`${Math.floor(a/n)} 分钟前`;const s=new Date(t),o=new Date;if(s.toDateString()===o.toDateString())return`今天 ${S(s.getHours())}:${S(s.getMinutes())}`;const r=new Date(Date.now()-864e5);return s.toDateString()===r.toDateString()?`昨天 ${S(s.getHours())}:${S(s.getMinutes())}`:s.getFullYear()===o.getFullYear()?`${s.getMonth()+1} 月 ${s.getDate()} 日`:`${s.getFullYear()} 年 ${s.getMonth()+1} 月 ${s.getDate()} 日`}function Be(e){const t=new Date(e);return`${t.getFullYear()}-${S(t.getMonth()+1)}-${S(t.getDate())} ${S(t.getHours())}:${S(t.getMinutes())}`}const $e={pen:'<path d="M4 20h4L20 8l-4-4L4 16z"/><path d="M14 6l4 4"/>',heart:'<path d="M12 20s-7.5-4.6-7.5-9.4A4.1 4.1 0 0 1 12 7.8a4.1 4.1 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',message:'<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.4 9 9 0 0 1-3.8-.8L3 21l1.9-5.3A8.3 8.3 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/>',eye:'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M4 4l16 16"/><path d="M9.6 5.9A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3.3 3.9"/><path d="M6.7 7.6A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9.8 9.8 0 0 0 3.7-.7"/><path d="M9.9 10a3 3 0 0 0 4.2 4.2"/>',globe:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.2 2.3 3.4 5.3 3.4 8.5S14.2 18.2 12 20.5c-2.2-2.3-3.4-5.3-3.4-8.5S9.8 5.8 12 3.5z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3.2 2"/>',image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.6"/><path d="M4 17l4.5-4.5L13 17l3-3 4 4"/>',music:'<circle cx="7" cy="17" r="2.6"/><circle cx="18" cy="15" r="2.6"/><path d="M9.6 17V7l8.4-2v10"/>',play:'<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>',pause:'<rect x="7" y="5.5" width="3.6" height="13" rx="1" fill="currentColor" stroke="none"/><rect x="13.4" y="5.5" width="3.6" height="13" rx="1" fill="currentColor" stroke="none"/>',book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21V5.5z"/><path d="M20 18.5V21H6.5"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',bell:'<path d="M18 15V10a6 6 0 0 0-12 0v5l-2 3h16z"/><path d="M9.5 18.5a2.6 2.6 0 0 0 5 0"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',settings:'<circle cx="12" cy="12" r="3"/><path d="M12 3v2.2M12 18.8V21M4.2 7.5l1.9 1.1M17.9 15.4l1.9 1.1M4.2 16.5l1.9-1.1M17.9 8.6l1.9-1.1"/>',plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',chevron:'<path d="M9 6l6 6-6 6"/>',trash:'<path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/>',star:'<path d="M12 3.6l2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6L3.4 9.9l6-.8z"/>',logout:'<path d="M15 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H15"/><path d="M17 8l4 4-4 4M21 12h-9"/>',tag:'<path d="M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4h7l7 7-8 8-7.5-6.5z"/><circle cx="8.5" cy="8.5" r="1.3"/>',pin:'<path d="M12 21s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/>',upload:'<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V16"/>',lock:'<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',moon:'<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.5 8.5 0 1 0 10.2 10.2z"/>',monitor:'<rect x="3" y="4.5" width="18" height="12.5" rx="2"/><path d="M9 20.5h6M12 17v3.5"/>',grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.4"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.4"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.4"/>',check:'<path d="M5 12.5l4.5 4.5L19 7"/>',users:'<circle cx="9" cy="8" r="3.2"/><path d="M3.2 19.5a6 6 0 0 1 11.6 0"/><path d="M16 5.2a3.2 3.2 0 0 1 0 5.6"/><path d="M17.5 14.4a6 6 0 0 1 3.3 5.1"/>',link:'<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',listUl:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.6" cy="6" r="1.2"/><circle cx="4.6" cy="12" r="1.2"/><circle cx="4.6" cy="18" r="1.2"/>',listOl:'<path d="M10 6h10M10 12h10M10 18h10"/><path d="M4 4.6h1v4"/><path d="M3.5 15c0-.7.6-1.2 1.3-1.2s1.2.4 1.2 1c0 1-2.5 1.4-2.5 3.2h2.7"/>',table:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 10h17M3.5 14.5h17M9 5v14"/>',codeInline:'<path d="M9 7.5L4.5 12 9 16.5"/><path d="M15 7.5L19.5 12 15 16.5"/>',codeBlock:'<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M9.5 10.5L7.5 12l2 1.5M14.5 10.5l2 1.5-2 1.5"/>',task:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12.2l2.6 2.6L16 9"/>',expand:'<path d="M9 4.5H4.5V9M15 4.5h4.5V9M15 19.5h4.5V15M9 19.5H4.5V15"/>',compress:'<path d="M4.5 9H9V4.5M19.5 9H15V4.5M19.5 15H15v4.5M4.5 15H9v4.5"/>',outline:'<path d="M4 6h16M4 12h10.5M4 18h7"/>',undo:'<path d="M8 7.5L4 11.5l4 4"/><path d="M4 11.5h9.5a5 5 0 0 1 0 10H9"/>',redo:'<path d="M16 7.5l4 4-4 4"/><path d="M20 11.5h-9.5a5 5 0 0 0 0 10H15"/>'};function d(e,t=16){var n;const a=(n=$e[e])!=null?n:"";return`<svg class="ico" width="${t}" height="${t}" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${a}</svg>`}function we(e,t,a=40,n="",s=0){const o=e?`<img src="${f(e)}" alt="${f(t)}" loading="lazy" decoding="async">`:`<span class="avatar-fallback">${f(t.slice(0,1))}</span>`,r=a>0?` style="width:${a}px;height:${a}px"`:"",l=`${o}${s?`<i class="avatar-level">${s}</i>`:""}`;return n?`<a class="avatar" href="#/u/${f(n)}"${r}>${l}</a>`:`<span class="avatar"${r}>${l}</span>`}function A(e,t="info"){let a=document.getElementById("toasts");a||(a=document.createElement("div"),a.id="toasts",document.body.appendChild(a));const n=document.createElement("div");n.className=`toast toast-${t}`,n.textContent=e,n.setAttribute("role","status"),a.setAttribute("aria-live","polite"),a.appendChild(n),requestAnimationFrame(()=>n.classList.add("in")),setTimeout(()=>{n.classList.remove("in"),setTimeout(()=>n.remove(),280)},2600)}function Ee(e){return new Promise(t=>{var c,p,h,m;const a=document.createElement("div");a.className="modal-mask",a.innerHTML=`
      <div class="modal ${e.wide?"modal-wide":""}" role="dialog" aria-modal="true">
        <header class="modal-head">
          <h3>${f(e.title)}</h3>
          <button class="icon-btn modal-x" aria-label="关闭">${d("close",18)}</button>
        </header>
        <div class="modal-body">${e.body}</div>
        <footer class="modal-foot">
          <button class="btn btn-ghost modal-cancel">${f((c=e.cancelText)!=null?c:"取消")}</button>
          <button class="btn btn-primary modal-ok">${f((p=e.confirmText)!=null?p:"确定")}</button>
        </footer>
      </div>`,document.body.appendChild(a),document.body.classList.add("no-scroll");let n=i=>{a.remove(),document.body.classList.remove("no-scroll"),t(i)};a.querySelector(".modal-x").addEventListener("click",()=>n(!1)),a.querySelector(".modal-cancel").addEventListener("click",()=>n(!1)),a.addEventListener("mousedown",i=>{i.target===a&&n(!1)});const s=a.querySelector(".modal-ok");s.addEventListener("click",async()=>{if(!e.onConfirm)return n(!0);s.disabled=!0;try{await e.onConfirm(a)!==!1&&n(!0)}catch(i){A(i.message,"err")}finally{s.disabled=!1}}),(h=e.onMount)==null||h.call(e,a);const o=document.activeElement;(m=a.querySelector("input, textarea"))==null||m.focus();const r=i=>{if(i.key==="Escape"){i.preventDefault(),n(!1);return}if(i.key!=="Tab")return;const g=Array.from(a.querySelectorAll('button, a[href], input, textarea, select, [tabindex]:not([tabindex="-1"])')).filter(k=>!k.hasAttribute("disabled")&&k.offsetParent!==null);if(!g.length)return;const L=g[0],E=g[g.length-1];i.shiftKey&&document.activeElement===L?(i.preventDefault(),E.focus()):!i.shiftKey&&document.activeElement===E&&(i.preventDefault(),L.focus())};a.addEventListener("keydown",r);const l=n;n=i=>{a.removeEventListener("keydown",r),o==null||o.focus(),l(i)}})}async function Fe(e,t,a="删除"){return Ee({title:e,body:`<p class="confirm-text">${f(t)}</p>`,confirmText:a})}const ne=new WeakSet;function je(e){ne.has(e)||(ne.add(e),e.addEventListener("click",t=>{const a=t.target;if(a.closest("button, a.album-card, .photo-tools"))return;const n=a.closest("[data-zoom]");if(!n)return;const s=Array.from(e.querySelectorAll("[data-zoom]")),o=s.map(l=>{var c,p,h;return{src:l.dataset.zoom||l.src,caption:l.getAttribute("alt")||((h=(p=(c=l.closest("figure"))==null?void 0:c.querySelector("figcaption"))==null?void 0:p.textContent)==null?void 0:h.trim())||""}}),r=Math.max(0,s.indexOf(n));Me(o,r,n)}))}function Me(e,t=0,a){var Z;if(!e.length)return;(Z=document.querySelector(".lx"))==null||Z.remove();let n=Math.min(Math.max(t,0),e.length-1);const s=document.createElement("div");s.className="lx",s.innerHTML=`
    <div class="lx-top">
      <span class="lx-count"></span>
      <button class="lx-btn lx-close" aria-label="关闭">${d("close",22)}</button>
    </div>
    <button class="lx-nav lx-prev" aria-label="上一张">${d("chevron",26)}</button>
    <figure class="lx-stage">
      <img class="lx-img" alt="">
      <span class="lx-spin" aria-hidden="true"></span>
      <figcaption class="lx-cap"></figcaption>
    </figure>
    <button class="lx-nav lx-next" aria-label="下一张">${d("chevron",26)}</button>
    <div class="lx-strip"></div>`;const o=s.querySelector(".lx-img"),r=s.querySelector(".lx-stage"),l=s.querySelector(".lx-cap"),c=s.querySelector(".lx-count"),p=s.querySelector(".lx-strip"),h=s.querySelector(".lx-prev"),m=s.querySelector(".lx-next");e.length>1?p.innerHTML=e.map((u,b)=>`<button class="lx-thumb" data-i="${b}" aria-label="第 ${b+1} 张"><img src="${f(u.src)}" alt="" loading="lazy" decoding="async"></button>`).join(""):(p.remove(),h.remove(),m.remove());const i=()=>{const u=e[n];o.classList.remove("ready"),o.alt=u.caption||`图片 ${n+1}`,o.src=u.src,c.textContent=`${n+1} / ${e.length}`,l.textContent=u.caption||"",l.hidden=!u.caption,p.querySelectorAll(".lx-thumb").forEach((b,M)=>{b.classList.toggle("on",M===n),M===n&&b.scrollIntoView({block:"nearest",inline:"center"})}),[n-1,n+1].forEach(b=>{const M=(b+e.length)%e.length;M!==n&&(new Image().src=e[M].src)})},g=u=>{e.length<2||(n=(n+u+e.length)%e.length,i())};let L=!1;const E=()=>{L||(L=!0,s.classList.add("out"),window.removeEventListener("keydown",k),window.setTimeout(()=>{s.remove(),document.querySelector(".lx")||document.body.classList.remove("no-scroll")},160),a&&document.contains(a)&&a.focus({preventScroll:!0}))},k=u=>{u.key==="Escape"?(u.preventDefault(),E()):u.key==="ArrowLeft"?(u.preventDefault(),g(-1)):u.key==="ArrowRight"?(u.preventDefault(),g(1)):u.key==="Home"?(n=0,i()):u.key==="End"&&(n=e.length-1,i())};o.addEventListener("load",()=>o.classList.add("ready")),o.addEventListener("error",()=>o.classList.add("ready")),s.querySelector(".lx-close").addEventListener("click",E),h.addEventListener("click",u=>{u.stopPropagation(),g(-1)}),m.addEventListener("click",u=>{u.stopPropagation(),g(1)}),s.addEventListener("click",u=>{const b=u.target;(b===s||b===r)&&E()}),p.addEventListener("click",u=>{const b=u.target.closest(".lx-thumb");b&&(u.stopPropagation(),n=Number(b.dataset.i),i())});let C=0,H=0;s.addEventListener("touchstart",u=>{C=u.touches[0].clientX,H=u.touches[0].clientY},{passive:!0}),s.addEventListener("touchend",u=>{const b=u.changedTouches[0].clientX-C,M=u.changedTouches[0].clientY-H;Math.abs(b)>55&&Math.abs(b)>Math.abs(M)?g(b<0?1:-1):M>90&&Math.abs(M)>Math.abs(b)*1.4&&E()},{passive:!0}),document.body.appendChild(s),document.body.classList.add("no-scroll"),i(),window.addEventListener("keydown",k),s.querySelector(".lx-close").focus({preventScroll:!0})}function Ye(e,t="",a=""){return`<div class="empty">
    <div class="empty-mark">${d("book",22)}</div>
    <p class="empty-title">${f(e)}</p>
    ${t?`<p class="empty-desc">${f(t)}</p>`:""}
    ${a}
  </div>`}function Ge(e=3){return Array.from({length:e}).map(()=>`<div class="card skel-card">
        <div class="skel skel-line w30"></div>
        <div class="skel skel-line w80"></div>
        <div class="skel skel-line w60"></div>
      </div>`).join("")}class Le{constructor(){_(this,"audio",null);_(this,"pill",null);_(this,"title","");_(this,"url","");_(this,"armed",!1)}get want(){return localStorage.getItem("qz.bgm")!=="off"}get volume(){const t=Number(localStorage.getItem("qz.bgm.vol"));return Number.isFinite(t)&&t>0?Math.min(t,1):.55}setTrack(t,a){const n=t!==this.url;this.url=t,this.title=a||"未命名音轨",n&&(this.ensureAudio(),this.audio&&(this.audio.src=t,this.audio.volume=this.volume,this.audio.load())),this.render(),n&&t&&this.want&&this.arm()}ensureAudio(){if(this.audio)return;const t=new Audio;t.loop=!0,t.preload="metadata",t.volume=this.volume,t.addEventListener("play",()=>this.render()),t.addEventListener("pause",()=>this.render()),t.addEventListener("error",()=>{this.render(),this.url&&A("背景音乐加载失败，可能是格式不支持","err")}),this.audio=t}arm(){if(this.armed)return;this.armed=!0;const t=a=>{const n=a.target;n&&n.closest(".bgm")||(document.removeEventListener("pointerdown",t),document.removeEventListener("keydown",t),this.want&&this.audio&&this.audio.paused&&this.play())};document.addEventListener("pointerdown",t),document.addEventListener("keydown",t)}async play(){if(this.ensureAudio(),!(!this.audio||!this.url))try{await this.audio.play(),localStorage.setItem("qz.bgm","on")}catch{this.render()}}pause(){var t;(t=this.audio)==null||t.pause(),localStorage.setItem("qz.bgm","off"),this.render()}isPlaying(){return!!this.audio&&!this.audio.paused}toggle(){var t;if(!this.url){A("还没有设置背景音乐，可以在「设置」里上传","err");return}((t=this.audio)==null?void 0:t.paused)!==!1?this.play():this.pause()}setVolume(t){localStorage.setItem("qz.bgm.vol",String(t)),this.audio&&(this.audio.volume=t)}mount(){if(this.pill){this.render();return}const t=document.createElement("div");t.className="bgm",document.body.appendChild(t),this.pill=t,t.addEventListener("click",a=>{const n=a.target;if(n.closest("[data-bgm-toggle]")){this.toggle();return}n.closest(".bgm-meta")&&(location.hash="#/settings?tab=music")}),t.addEventListener("input",a=>{const n=a.target;n.matches(".bgm-vol")&&this.setVolume(Number(n.value))}),this.render(),this.url&&this.want&&this.arm()}unmount(){var t,a;(t=this.pill)==null||t.remove(),this.pill=null,(a=this.audio)==null||a.pause(),document.body.classList.remove("has-bgm")}render(){if(document.body.classList.toggle("has-bgm",!!this.url),!this.pill)return;const t=this.audio?!this.audio.paused:!1,a=Math.round(this.volume*100);window.dispatchEvent(new CustomEvent("qz:bgm",{detail:{playing:t}})),this.pill.innerHTML=`
      <div class="bgm-disc ${t?"spin":""}" data-bgm-toggle title="${t?"暂停":"播放"}">${d("music",16)}</div>
      <div class="bgm-meta">
        <span class="bgm-kicker">背景音乐</span>
        <span class="bgm-title">${f(this.url?this.title:"未设置音轨")}</span>
      </div>
      <button class="bgm-toggle" data-bgm-toggle aria-label="${t?"暂停":"播放"}">
        ${d(t?"pause":"play",14)}
      </button>
      <input class="bgm-vol" type="range" min="0" max="100" value="${a}" aria-label="音量">
      <div class="bgm-wave ${t?"on":""}"><i></i><i></i><i></i><i></i></div>`}}const R=new Le;window.bgm=R;const se="qz.mode",oe=window.matchMedia("(prefers-color-scheme: dark)"),W=new Set;function ke(){try{const e=localStorage.getItem(se);return e==="dark"||e==="light"?e:"auto"}catch{return"auto"}}let I=ke();function We(){return I}function O(){return I==="dark"||I==="auto"&&oe.matches}function K(){var a;const e=O(),t=document.documentElement;t.dataset.appearance=e?"dark":"light",t.style.colorScheme=e?"dark":"light",(a=document.querySelector('meta[name="theme-color"]'))==null||a.setAttribute("content",e?"#131412":"#f7f4ee"),W.forEach(n=>n())}function xe(e){I=e;try{localStorage.setItem(se,e)}catch{}K()}function Se(){return xe(O()?"light":"dark"),I}function _e(e){return W.add(e),()=>W.delete(e)}oe.addEventListener("change",()=>{I==="auto"&&K()});K();function J(e="theme-toggle",t=17,a="icon-btn"){return`<button class="${a} theme-toggle" id="${e}" title="${re()}" aria-label="切换深色 / 浅色">${d(O()?"sun":"moon",t)}</button>`}function re(){return O()?"切换到浅色":"切换到深色"}function Q(e,t="theme-toggle"){const a=e.querySelector(`#${t}`);if(!a)return()=>{};const n=()=>{a.isConnected&&(a.innerHTML=d(O()?"sun":"moon",17),a.title=re())};return a.addEventListener("click",()=>{Se(),n()}),_e(n)}function Ae(e,t,a){var p;e.innerHTML=`
  <div class="auth">
    ${J("auth-theme",17)}
    <section class="auth-brand">
      <div class="auth-brand-inner">
        <div class="auth-logo">${d("pen",20)}</div>
        <h1>个人空间</h1>
        <p class="auth-lead">写下长一点的东西。照片、文章、留言，都放在自己的域名里。</p>
        <ul class="auth-points">
          <li>${d("book",15)} Markdown 写作，支持插图与代码</li>
          <li>${d("image",15)} 相册真实上传，存放在你自己的服务器</li>
          <li>${d("music",15)} 背景音乐真实播放</li>
          <li>${d("lock",15)} 每篇文章独立设置可见范围</li>
        </ul>
      </div>
      <div class="auth-foot">Go · ent · SQLite · TypeScript</div>
    </section>

    <section class="auth-panel">
      <div class="auth-card">
        <div class="auth-tabs">
          <button class="auth-tab active" data-tab="login" aria-pressed="true">登录</button>
          <button class="auth-tab" data-tab="register" aria-pressed="false">注册</button>
        </div>

        <form id="auth-form" class="auth-form">
          <label class="field">
            <span>空间号</span>
            <input class="input" name="uin" autocomplete="username" placeholder="字母、数字或下划线" required>
          </label>
          <label class="field" data-only="register" hidden>
            <span>昵称</span>
            <input class="input" name="nickname" maxlength="20" placeholder="别人看到的名字">
          </label>
          <label class="field">
            <span>密码</span>
            <input class="input" name="password" type="password" autocomplete="current-password" placeholder="至少 6 位" required>
          </label>
          <button class="btn btn-primary btn-lg btn-block" type="submit" id="auth-submit">登录</button>
        </form>

        <p class="auth-hint" id="auth-hint">还没有账号？点上面的「注册」，30 秒就能开通。</p>

        ${a?`<button type="button" class="btn btn-ghost btn-block" id="auth-browse">${d("globe",15)} 先逛逛广场</button>`:""}

        <div class="auth-demo">
          <span>演示账号</span>
          <button type="button" class="demo-chip" data-uin="294388344" data-pw="qzone123">294388344</button>
          <button type="button" class="demo-chip" data-uin="linwan" data-pw="qzone123">linwan</button>
        </div>
      </div>
    </section>
  </div>`,Q(e,"auth-theme");const n=e.querySelector("#auth-form"),s=e.querySelector("#auth-submit"),o=e.querySelector("#auth-hint"),r=Array.from(e.querySelectorAll(".auth-tab"));let l="login";const c=h=>{l=h,r.forEach(i=>{const g=i.dataset.tab===h;i.classList.toggle("active",g),i.setAttribute("aria-pressed",String(g))}),e.querySelectorAll('[data-only="register"]').forEach(i=>{i.hidden=h!=="register"});const m=n.elements.namedItem("nickname");m.required=h==="register",s.textContent=h==="login"?"登录":"创建空间",o.textContent=h==="login"?"还没有账号？点上面的「注册」，30 秒就能开通。":"空间号将作为你的主页地址，注册后不可修改。"};r.forEach(h=>h.addEventListener("click",()=>c(h.dataset.tab))),(p=e.querySelector("#auth-browse"))==null||p.addEventListener("click",()=>a==null?void 0:a()),e.querySelectorAll(".demo-chip").forEach(h=>{h.addEventListener("click",()=>{var m,i;c("login"),n.elements.namedItem("uin").value=(m=h.dataset.uin)!=null?m:"",n.elements.namedItem("password").value=(i=h.dataset.pw)!=null?i:"",s.focus()})}),n.addEventListener("submit",async h=>{var E,k,C;h.preventDefault();const m=new FormData(n),i=String((E=m.get("uin"))!=null?E:"").trim(),g=String((k=m.get("password"))!=null?k:""),L=String((C=m.get("nickname"))!=null?C:"").trim();if(l==="register"&&!L){A("请填写昵称","err");return}s.disabled=!0,s.textContent=l==="login"?"登录中…":"创建中…";try{l==="login"?await N.login(i,g):await N.register(i,L,g),A(l==="login"?"欢迎回来":"空间已开通","ok"),await t()}catch(H){A(f(H.message),"err"),s.disabled=!1,s.textContent=l==="login"?"登录":"创建空间"}})}const X=document.getElementById("app"),Te=[{pattern:/^\/home$/,nav:"home",load:()=>v(()=>import("./home-BKq76y2p.js"),__vite__mapDeps([0,1])).then(e=>({default:e.renderHome}))},{pattern:/^\/posts$/,nav:"posts",load:()=>v(()=>import("./posts-DqZNzsmM.js"),__vite__mapDeps([2,1])).then(e=>({default:e.renderPosts}))},{pattern:/^\/plaza$/,nav:"plaza",load:()=>v(()=>import("./feed-CYnKsX7z.js"),__vite__mapDeps([3,1])).then(e=>({default:e.renderPlaza}))},{pattern:/^\/friends$/,nav:"friends",load:()=>v(()=>import("./feed-CYnKsX7z.js"),__vite__mapDeps([3,1])).then(e=>({default:e.renderFriends}))},{pattern:/^\/follow$/,nav:"",load:()=>v(()=>import("./follow-CWQvX9ox.js"),[]).then(e=>({default:e.renderFollow}))},{pattern:/^\/post\/(\d+)$/,nav:"posts",load:()=>v(()=>import("./post-CUYV7ieZ.js"),__vite__mapDeps([4,1,5])).then(e=>({default:e.renderPost}))},{pattern:/^\/write$/,nav:"",load:()=>v(()=>import("./editor-mRfp9yAG.js"),__vite__mapDeps([6,7,5])).then(e=>({default:e.renderEditor}))},{pattern:/^\/edit\/(\d+)$/,nav:"",load:()=>v(()=>import("./editor-mRfp9yAG.js"),__vite__mapDeps([6,7,5])).then(e=>({default:e.renderEditor}))},{pattern:/^\/albums$/,nav:"albums",load:()=>v(()=>import("./albums-C7qPg_hG.js"),__vite__mapDeps([8,7,1])).then(e=>({default:e.renderAlbums}))},{pattern:/^\/album\/(\d+)$/,nav:"albums",load:()=>v(()=>import("./albums-C7qPg_hG.js"),__vite__mapDeps([8,7,1])).then(e=>({default:e.renderAlbum}))},{pattern:/^\/guestbook$/,nav:"guestbook",load:()=>v(()=>import("./guestbook-FrC75f-A.js"),[]).then(e=>({default:e.renderGuestbook}))},{pattern:/^\/about$/,nav:"about",load:()=>v(()=>import("./about-CMhqQT12.js"),__vite__mapDeps([9,5])).then(e=>({default:e.renderAbout}))},{pattern:/^\/u\/([^/]+)$/,nav:"",load:()=>v(()=>import("./space-kUn0lWsc.js"),__vite__mapDeps([10,1])).then(e=>({default:e.renderSpace}))},{pattern:/^\/messages$/,nav:"",load:()=>v(()=>import("./messages-DDshs6bk.js"),[]).then(e=>({default:e.renderMessages}))},{pattern:/^\/visitors$/,nav:"",load:()=>v(()=>import("./visitors-DVIMKxwx.js"),[]).then(e=>({default:e.renderVisitors}))},{pattern:/^\/settings$/,nav:"",load:()=>v(()=>import("./settings-kYFU9Q7h.js"),[]).then(e=>({default:e.renderSettings}))},{pattern:/^\/search$/,nav:"",load:()=>v(()=>import("./search-D44ILu8u.js"),__vite__mapDeps([11,1])).then(e=>({default:e.renderSearch}))}],qe=[/^\/plaza$/,/^\/post\/\d+$/,/^\/album\/\d+$/];let F=!1,P=!1,B=0;function Ie(){let e=document.getElementById("route-bar");return e||(e=document.createElement("i"),e.id="route-bar",document.body.appendChild(e)),e.className="",window.clearTimeout(B),B=window.setTimeout(()=>{e&&e.className===""&&(e.className="on")},150),e}function Ce(e){if(window.clearTimeout(B),e.className!=="on"){e.className="";return}e.className="done",B=window.setTimeout(()=>{e.className==="done"&&(e.className="")},320)}function Pe(){const e=location.hash.replace(/^#/,"")||"/home",[t,a=""]=e.split("?");return{path:t.startsWith("/")?t:`/${t}`,query:new URLSearchParams(a)}}function De(e){var t;for(const a of Te){const n=e.match(a.pattern);if(n)return{def:a,id:(t=n[1])!=null?t:""}}return null}async function ie(){var e,t;try{const a=await N.session();return!a.authenticated||!a.user?!1:(me({me:a.user,themes:(e=a.themes)!=null?e:[],unread:(t=a.unread)!=null?t:0}),fe(a.user.theme),!0)}catch{return!1}}function V(){F=!1,$.boot=null,$.guest=!1,document.body.classList.remove("signed-in","guest-mode"),R.unmount(),Ae(X,async()=>{await ie()&&le()},()=>{$.guest=!0,Re()})}function x(e,t,a){return`<a class="nav-link" data-nav="${t}" href="${e}">${a}</a>`}function le(){const e=pe();document.body.classList.add("signed-in"),$.guest=!1,X.innerHTML=`
  <header class="site-head">
    <div class="head-inner">
      <a class="brand" href="#/home">
        <span class="brand-mark">${d("pen",15)}</span>
        <span class="brand-text">${f(e.nickname)}<i>的空间</i></span>
      </a>

      <nav class="head-nav">
        ${x("#/home","home","首页")}
        ${x("#/plaza","plaza","广场")}
        ${x("#/friends","friends","好友")}
        ${x("#/posts","posts","文章")}
        ${x("#/albums","albums","相册")}
        ${x("#/guestbook","guestbook","留言板")}
        ${x("#/about","about","关于")}
      </nav>

      <form class="head-search" id="head-search">
        <span class="hs-icon">${d("search",15)}</span>
        <input name="q" placeholder="搜索文章、好友" autocomplete="off">
      </form>

      <div class="head-actions">
        <a class="btn btn-primary btn-sm write-btn" href="#/write">${d("pen",14)}<span>写文章</span></a>
        ${J("theme-toggle",17)}
        <a class="icon-btn badge-host" href="#/messages" title="消息">
          ${d("bell",18)}<i class="badge" data-unread ${ae()?"":"hidden"}>${ae()}</i>
        </a>
        <div class="user-chip" id="user-chip">
          ${we(e.avatar,e.nickname,32)}
          <div class="user-menu" id="user-menu" hidden>
            <div class="menu-head">
              <b>${f(e.nickname)}</b>
              <span>@${f(e.uin)}</span>
            </div>
            <a href="#/u/${f(e.uin)}">${d("grid",14)} 我的主页</a>
            <a href="#/follow">${d("users",14)} 我的关注</a>
            <a href="#/friends">${d("heart",14)} 好友动态</a>
            <a href="#/visitors">${d("eye",14)} 访客记录</a>
            <a href="#/settings">${d("settings",14)} 空间设置</a>
            <button id="logout-btn">${d("logout",14)} 退出登录</button>
          </div>
        </div>
      </div>
    </div>
  </header>

  <main id="view" class="view"></main>

  <nav class="mobile-tabs" aria-label="主导航">
    <a class="mtab" data-nav="home" href="#/home">${d("pen",19)}<span>首页</span></a>
    <a class="mtab" data-nav="plaza" href="#/plaza">${d("globe",19)}<span>广场</span></a>
    <a class="mtab" data-nav="friends" href="#/friends">${d("heart",19)}<span>好友</span></a>
    <a class="mtab" data-nav="posts" href="#/posts">${d("book",19)}<span>文章</span></a>
    <a class="mtab" data-nav="albums" href="#/albums">${d("image",19)}<span>相册</span></a>
    <a class="mtab" data-nav="guestbook" href="#/guestbook">${d("mail",19)}<span>留言</span></a>
  </nav>

  <footer class="site-foot">
    <span>${f(e.nickname)} · 个人空间</span>
    <span class="foot-sep">·</span>
    <span>Go + ent + SQLite · TypeScript</span>
  </footer>`;const t=document.getElementById("head-search");t.addEventListener("submit",n=>{var o;n.preventDefault();const s=String((o=new FormData(t).get("q"))!=null?o:"").trim();s&&(location.hash=`#/search?q=${encodeURIComponent(s)}`)}),Q(document,"theme-toggle");const a=document.getElementById("user-chip");a.addEventListener("click",n=>{n.target.closest("a,button")||(P=!P,document.getElementById("user-menu").hidden=!P)}),document.addEventListener("click",n=>{!a.contains(n.target)&&P&&(P=!1,document.getElementById("user-menu").hidden=!0)}),document.getElementById("logout-btn").addEventListener("click",async()=>{await N.logout(),A("已退出登录"),V()}),F=!0,R.setTrack(e.bgmUrl,e.bgmTitle),R.mount(),z()}function Re(){document.body.classList.add("guest-mode"),X.innerHTML=`
  <header class="site-head">
    <div class="head-inner">
      <a class="brand" href="#/plaza">
        <span class="brand-mark">${d("pen",15)}</span>
        <span class="brand-text">个人空间<i>·广场</i></span>
      </a>

      <nav class="head-nav">
        ${x("#/plaza","plaza","广场")}
      </nav>

      <div class="head-actions">
        ${J("theme-toggle",17)}
        <button class="btn btn-primary btn-sm" id="guest-login">${d("lock",14)}<span>登录</span></button>
      </div>
    </div>
  </header>

  <main id="view" class="view"></main>

  <nav class="mobile-tabs" aria-label="主导航">
    <a class="mtab" data-nav="plaza" href="#/plaza">${d("globe",19)}<span>广场</span></a>
  </nav>

  <footer class="site-foot">
    <span>游客模式 · 只能浏览公开内容</span>
    <span class="foot-sep">·</span>
    <span>Go + ent + SQLite · TypeScript</span>
  </footer>`,Q(document,"theme-toggle"),document.getElementById("guest-login").addEventListener("click",()=>V()),F=!0,(!location.hash||location.hash==="#/"||location.hash==="#")&&(location.hash="#/plaza"),z()}let Y=0;async function z(){var r,l;if(!F)return;const e=document.getElementById("view");if(!e)return;const t=++Y,{path:a,query:n}=Pe(),s=De(a);!a.startsWith("/write")&&!a.startsWith("/edit/")&&document.body.classList.remove("writer-mode"),document.querySelectorAll("[data-nav]").forEach(c=>{c.classList.toggle("active",c.dataset.nav===(s==null?void 0:s.def.nav))}),ge();const o=Ie();try{if(!s){e.innerHTML=`<div class="page narrow"><div class="card empty">
        <h2 class="empty-title">页面不存在</h2>
        <p class="empty-desc">这条链接可能已经失效。</p>
        <a class="btn btn-primary" href="#/home">回到首页</a>
      </div></div>`;return}if($.guest&&!qe.some(m=>m.test(a))){e.innerHTML=`<div class="page narrow"><div class="card empty">
        <h2 class="empty-title">登录后可见</h2>
        <p class="empty-desc">这个页面属于个人空间，登录后就能查看。</p>
        <button class="btn btn-primary" id="guest-go-login">去登录</button>
        <a class="btn btn-ghost" href="#/plaza" style="margin-left:8px">先逛逛广场</a>
      </div></div>`,(r=e.querySelector("#guest-go-login"))==null||r.addEventListener("click",()=>V());return}const c={...Object.fromEntries(n)};s.id&&(c.id=s.id,s.def.pattern.source.includes("[^/]")&&(c.uin=s.id)),window.scrollTo({top:0});const p={params:c,reload:z},h=await s.def.load();if(t!==Y||(await h.default(e,p),t!==Y))return}catch(c){if(c instanceof D&&c.status===401)return;e.innerHTML=`<div class="page narrow"><div class="card empty">
      <h2 class="empty-title">加载失败</h2>
      <p class="empty-desc">${f(c.message)}</p>
      <button class="btn btn-primary" id="retry">重试</button>
    </div></div>`,(l=e.querySelector("#retry"))==null||l.addEventListener("click",()=>void z())}finally{Ce(o)}}window.addEventListener("hashchange",()=>void z());window.addEventListener("qz:expired",()=>{$.guest||V()});(async function(){await ie()?le():V()})();window.addEventListener("qz:profile",e=>{const t=e.detail;t&&R.setTrack(t.bgmUrl,t.bgmTitle)});export{v as _,we as a,je as b,N as c,R as d,f as e,$ as f,Be as g,V as h,d as i,Fe as j,J as k,Q as l,pe as m,Ee as n,Ne as o,Ue as p,Ve as q,Ye as r,Ge as s,A as t,We as u,He as v,te as w,Oe as x,xe as y,fe as z};
