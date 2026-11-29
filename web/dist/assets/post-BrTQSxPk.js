import{c as l,i,e as r,a as q,f as h,b as S,t as s,g}from"./index-BD3FIHOw.js";import{c as T,a as k}from"./components-C51Eo5YY.js";import{r as C,b as H}from"./md-BFzGz7IA.js";async function N(a,w){var b,y,f;const x=Number(w.params.id);a.innerHTML='<div class="page narrow"><div class="card reading">正在载入…</div></div>';const e=await l.post(x);a.innerHTML=`<div class="page narrow">
    <a class="back-link" href="#/posts">${i("back",14)} 返回文章列表</a>
    <article class="article">
      <header class="article-head">
        <div class="post-kicker">
          ${e.pinned?`<span class="pill pill-pin">${i("pin",11)}置顶</span>`:""}
          <a class="pill cat" style="--cat:${T(e.category)}" href="#/posts?category=${encodeURIComponent(e.category)}">${r(e.category)}</a>
          ${e.visibility!=="public"?`<span class="pill pill-lock">${i("lock",11)}${e.visibility==="private"?"仅自己可见":"不公开列出"}</span>`:""}
        </div>
        <h1 class="article-title">${r(e.title||"无标题")}</h1>
        <div class="article-meta">
          ${q(e.author.avatar,e.author.nickname,34,e.author.uin)}
          <div class="article-meta-text">
            <b>${r(e.author.nickname)}</b>
            <span>${h(e.at)} · ${e.readingTime} 分钟阅读 · ${e.views} 次浏览</span>
          </div>
          ${e.canEdit?`<div class="article-admin">
                  <a class="btn btn-ghost btn-sm" href="#/edit/${e.id}">${i("pen",13)} 编辑</a>
                  <button class="btn btn-ghost btn-sm danger" id="del-post" title="删除文章">${i("trash",13)}</button>
                </div>`:""}
        </div>
      </header>

      ${e.cover&&!((b=e.content)!=null?b:"").includes(e.cover)?`<figure class="article-cover"><img src="${r(e.cover)}" alt="" decoding="async" data-zoom="${r(e.cover)}"></figure>`:""}

      <div class="article-body markdown">${C((y=e.content)!=null?y:"")}</div>

      <footer class="article-foot">
        <button class="like-btn ${e.liked?"active":""}" id="like-btn">
          ${i("heart",16)}<span>${e.likeCount||"赞"}</span>
        </button>
        <div class="article-foot-note">
          ${e.likes.length?`${e.likes.slice(0,8).map(t=>r(t.nickname)).join("、")} 觉得不错`:`写于 ${h(e.at)}`}
        </div>
      </footer>
    </article>

    <section class="comments card">
      <h2 class="comments-title">评论 <span>${e.commentNum}</span></h2>
      <div id="comment-area">${k(e.comments)}</div>
      <form class="comment-form" id="comment-form">
        <textarea name="content" rows="3" maxlength="1000" placeholder="说点什么…" required></textarea>
        <div class="comment-form-foot">
          <span class="muted" id="reply-hint"></span>
          <button class="btn btn-primary btn-sm" type="submit">发表评论</button>
        </div>
      </form>
    </section>
  </div>`,S(a),H(a);const d=a.querySelector("#like-btn");d.addEventListener("click",async()=>{try{const t=await l.likePost(e.id);d.classList.toggle("active",t.liked),d.querySelector("span").textContent=String(t.count||"赞")}catch(t){s(t.message,"err")}}),(f=a.querySelector("#del-post"))==null||f.addEventListener("click",async()=>{if(await g("删除文章",`《${e.title}》删除后无法恢复，确定吗？`))try{await l.deletePost(e.id),s("已删除","ok"),location.hash="#/posts"}catch(t){s(t.message,"err")}});let m="";const u=a.querySelector("#reply-hint"),v=a.querySelector("#comment-area");v.addEventListener("click",async t=>{var c,$;const p=t.target,o=p.closest("[data-reply]");if(o){m=(c=o.dataset.reply)!=null?c:"",u.textContent=`回复 ${m}`,a.querySelector("#comment-form textarea").focus();return}const n=p.closest("[data-del-comment]");if(n){if(!await g("删除评论","确定删除这条评论吗？"))return;try{await l.deleteComment(e.id,Number(n.dataset.delComment)),($=n.closest(".comment"))==null||$.remove(),s("已删除","ok")}catch(L){s(L.message,"err")}}}),a.querySelector("#comment-form").addEventListener("submit",async t=>{t.preventDefault();const o=t.currentTarget.querySelector("textarea"),n=o.value.trim();if(n)try{const c=await l.commentPost(e.id,n,m);e.comments.push(c),v.innerHTML=k(e.comments),o.value="",m="",u.textContent="",s("评论已发布","ok")}catch(c){s(c.message,"err")}})}export{N as renderPost};
