import{c as d,i,e as r,a as T,g as k,b as C,h as H,t as s,j as w,f as E}from"./index-DrJcysN_.js";import{c as M,b as L}from"./components-v3kDlYI5.js";import{r as P,b as N}from"./md-8t1r8Kw7.js";async function A(a,x){var v,b,y,g;const q=Number(x.params.id),o=E.guest;a.innerHTML='<div class="page narrow"><div class="card reading">正在载入…</div></div>';const t=await d.post(q);a.innerHTML=`<div class="page narrow">
    <a class="back-link" href="${o?"#/plaza":"#/posts"}">${i("back",14)} ${o?"返回广场":"返回文章列表"}</a>
    <article class="article">
      <header class="article-head">
        <div class="post-kicker">
          ${t.pinned?`<span class="pill pill-pin">${i("pin",11)}置顶</span>`:""}
          <a class="pill cat" style="--cat:${M(t.category)}" href="#/posts?category=${encodeURIComponent(t.category)}">${r(t.category)}</a>
          ${t.visibility!=="public"?`<span class="pill pill-lock">${i("lock",11)}${t.visibility==="private"?"仅自己可见":"不公开列出"}</span>`:""}
        </div>
        <h1 class="article-title">${r(t.title||"无标题")}</h1>
        <div class="article-meta">
          ${T(t.author.avatar,t.author.nickname,34,t.author.uin)}
          <div class="article-meta-text">
            <b>${r(t.author.nickname)}</b>
            <span>${k(t.at)} · ${t.readingTime} 分钟阅读 · ${t.views} 次浏览</span>
          </div>
          ${t.canEdit?`<div class="article-admin">
                  <a class="btn btn-ghost btn-sm" href="#/edit/${t.id}">${i("pen",13)} 编辑</a>
                  <button class="btn btn-ghost btn-sm danger" id="del-post" title="删除文章">${i("trash",13)}</button>
                </div>`:""}
        </div>
      </header>

      ${t.cover&&!((v=t.content)!=null?v:"").includes(t.cover)?`<figure class="article-cover"><img src="${r(t.cover)}" alt="" decoding="async" data-zoom="${r(t.cover)}"></figure>`:""}

      <div class="article-body markdown">${P((b=t.content)!=null?b:"")}</div>

      <footer class="article-foot">
        <button class="like-btn ${t.liked?"active":""}" id="like-btn">
          ${i("heart",16)}<span>${t.likeCount||"赞"}</span>
        </button>
        <div class="article-foot-note">
          ${t.likes.length?`${t.likes.slice(0,8).map(e=>r(e.nickname)).join("、")} 觉得不错`:`写于 ${k(t.at)}`}
        </div>
      </footer>
    </article>

    ${o?`<div class="card empty guest-cta">
            <p class="empty-title">登录后可以点赞和评论</p>
            <p class="empty-desc">注册 30 秒开通，还能关注喜欢的作者。</p>
            <button class="btn btn-primary" id="guest-login-cta">去登录</button>
          </div>`:`<section class="comments card">
      <h2 class="comments-title">评论 <span>${t.commentNum}</span></h2>
      <div id="comment-area">${L(t.comments)}</div>
      <form class="comment-form" id="comment-form">
        <textarea name="content" rows="3" maxlength="1000" placeholder="说点什么…" required></textarea>
        <div class="comment-form-foot">
          <span class="muted" id="reply-hint"></span>
          <button class="btn btn-primary btn-sm" type="submit">发表评论</button>
        </div>
      </form>
    </section>`}
  </div>`,C(a),N(a),(y=a.querySelector("#guest-login-cta"))==null||y.addEventListener("click",()=>H());const p=a.querySelector("#like-btn");if(p.addEventListener("click",async()=>{if(o){s("登录后才能点赞","err");return}try{const e=await d.likePost(t.id);p.classList.toggle("active",e.liked),p.querySelector("span").textContent=String(e.count||"赞")}catch(e){s(e.message,"err")}}),(g=a.querySelector("#del-post"))==null||g.addEventListener("click",async()=>{if(await w("删除文章",`《${t.title}》删除后无法恢复，确定吗？`))try{await d.deletePost(t.id),s("已删除","ok"),location.hash="#/posts"}catch(e){s(e.message,"err")}}),!o){let e="";const $=a.querySelector("#reply-hint"),f=a.querySelector("#comment-area");f.addEventListener("click",async m=>{var n,h;const u=m.target,l=u.closest("[data-reply]");if(l){e=(n=l.dataset.reply)!=null?n:"",$.textContent=`回复 ${e}`,a.querySelector("#comment-form textarea").focus();return}const c=u.closest("[data-del-comment]");if(c){if(!await w("删除评论","确定删除这条评论吗？"))return;try{await d.deleteComment(t.id,Number(c.dataset.delComment)),(h=c.closest(".comment"))==null||h.remove(),s("已删除","ok")}catch(S){s(S.message,"err")}}}),a.querySelector("#comment-form").addEventListener("submit",async m=>{m.preventDefault();const l=m.currentTarget.querySelector("textarea"),c=l.value.trim();if(c)try{const n=await d.commentPost(t.id,c,e);t.comments.push(n),f.innerHTML=L(t.comments),l.value="",e="",$.textContent="",s("评论已发布","ok")}catch(n){s(n.message,"err")}})}}export{A as renderPost};
