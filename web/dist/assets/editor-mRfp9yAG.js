import{c as K,i as d,e as k,k as Vt,l as Zt,t as h}from"./index-DrJcysN_.js";import{p as xt,m as ft}from"./image-BpcH7nHr.js";import{b as Gt,r as Jt,h as Qt}from"./md-8t1r8Kw7.js";const Ut=["随笔","城市","旅行","技术","阅读","生活"],Ht="`".repeat(3),qt=30,Xt=[{value:"ts",label:"ts"},{value:"js",label:"js"},{value:"python",label:"py"},{value:"go",label:"go"},{value:"rust",label:"rust"},{value:"java",label:"java"},{value:"csharp",label:"c#"},{value:"cpp",label:"c++"},{value:"c",label:"c"},{value:"php",label:"php"},{value:"ruby",label:"ruby"},{value:"swift",label:"swift"},{value:"kotlin",label:"kotlin"},{value:"html",label:"html"},{value:"css",label:"css"},{value:"json",label:"json"},{value:"yaml",label:"yaml"},{value:"sql",label:"sql"},{value:"bash",label:"bash"},{value:"markdown",label:"md"},{value:"diff",label:"diff"},{value:"plaintext",label:"txt"}];let et=null;const At="qz.editor.mode",mt="qz.editor.split";async function le(u,O){var Et,St,Ct,Tt,It,Dt,Mt;const p=O.params.id?Number(O.params.id):0;let i=null;if(p&&(i=await K.post(p),!i.canEdit)){u.innerHTML='<div class="page narrow"><div class="card empty"><p class="empty-title">只能编辑自己的文章</p></div></div>';return}et==null||et();const L=new AbortController;let z=null,R=!1,W=0,nt=0,st=0,lt=!1;et=()=>{if(R=!0,window.clearTimeout(W),window.clearTimeout(nt),window.clearTimeout(st),!lt)try{M.classList.contains("dirty")&&l.value.trim()&&localStorage.setItem(B,JSON.stringify(wt()))}catch{}L.abort(),z==null||z(),document.body.classList.remove("writer-mode")};let y=(Et=i==null?void 0:i.cover)!=null?Et:"",_=(St=i==null?void 0:i.images)!=null?St:[];const B=`qz.draft.${p||"new"}`;let I=Yt(),V=Number(localStorage.getItem(mt))||50;document.body.classList.add("writer-mode"),u.innerHTML=`<div class="wr" id="wr">
    <header class="wr-bar">
      <a class="wr-back" href="${p?`#/post/${p}`:"#/home"}" title="返回">${d("back",16)}</a>
      <input class="wr-title" id="title" maxlength="80" placeholder="标题" value="${k((Ct=i==null?void 0:i.title)!=null?Ct:"")}" autocomplete="off">
      <span class="wr-state" id="save-state">未保存</span>
      <div class="wr-modes" id="mode-switch">
        <button data-mode="edit" title="只显示编辑区（Ctrl+Shift+E）">编辑</button>
        <button data-mode="split" title="左右分屏（Ctrl+Shift+S）">分屏</button>
        <button data-mode="preview" title="只看效果（Ctrl+Shift+V）">预览</button>
      </div>
      <div class="wr-tools">
        <button class="wr-ibtn" id="btn-outline" title="大纲">${d("outline",16)}</button>
        <button class="wr-ibtn wr-only-mobile" id="btn-eye" title="预览">${d("eye",16)}</button>
        <button class="wr-ibtn" id="btn-side" title="封面与可见范围">${d("settings",16)}</button>
        <button class="wr-ibtn" id="btn-full" title="全屏写作（F11）">${d("expand",15)}</button>
        ${Vt("btn-theme",16,"wr-ibtn")}
        <button class="wr-ibtn" id="btn-help" title="快捷键（Ctrl+/）">?</button>
        <button class="btn btn-primary btn-sm" id="save-btn">${d("check",13)} ${p?"保存修改":"发布"}</button>
      </div>
    </header>

    <div class="wr-draft" id="draft-bar" hidden>
      <span id="draft-text">发现未发布的草稿</span>
      <button class="btn btn-ghost btn-sm" id="draft-restore">恢复草稿</button>
      <button class="text-btn" id="draft-discard">丢弃</button>
    </div>

    <div class="wr-body" id="body" data-mode="${I}" style="--split:${V}%">
      <section class="wr-pane wr-edit" id="pane-edit">
        <div class="wr-toolbar" id="toolbar">
          <div class="tb-group">
            <button class="tb-btn" data-cmd="h1" title="一级标题（Ctrl+1）">H1</button>
            <button class="tb-btn" data-cmd="h2" title="二级标题（Ctrl+2）">H2</button>
            <button class="tb-btn" data-cmd="h3" title="三级标题（Ctrl+3）">H3</button>
          </div>
          <div class="tb-group">
            <button class="tb-btn" data-cmd="bold" title="加粗（Ctrl+B）"><b>B</b></button>
            <button class="tb-btn" data-cmd="italic" title="斜体（Ctrl+I）"><i>I</i></button>
            <button class="tb-btn" data-cmd="strike" title="删除线"><s>S</s></button>
            <button class="tb-btn" data-cmd="code" title="行内代码（Ctrl+E）">${d("codeInline",15)}</button>
          </div>
          <div class="tb-group">
            <button class="tb-btn" data-cmd="quote" title="引用">${d("message",15)}</button>
            <button class="tb-btn" data-cmd="codeblock" title="代码块（Ctrl+Shift+C）">${d("codeBlock",15)}</button>
            <button class="tb-btn" data-cmd="ul" title="无序列表">${d("listUl",15)}</button>
            <button class="tb-btn" data-cmd="ol" title="有序列表">${d("listOl",15)}</button>
            <button class="tb-btn" data-cmd="task" title="任务列表">${d("task",15)}</button>
          </div>
          <div class="tb-group">
            <button class="tb-btn" data-cmd="link" title="链接（Ctrl+K）">${d("link",15)}</button>
            <label class="tb-btn" title="插入图片（也可直接粘贴或拖入）">
              ${d("image",15)}<input type="file" id="img-input" accept="image/*" multiple hidden>
            </label>
            <button class="tb-btn" data-cmd="table" title="表格">${d("table",15)}</button>
            <button class="tb-btn" data-cmd="hr" title="分割线">—</button>
          </div>
          <div class="tb-group">
            <button class="tb-btn" id="btn-undo" title="撤销（Ctrl+Z）">${d("undo",15)}</button>
            <button class="tb-btn" id="btn-redo" title="重做（Ctrl+Shift+Z）">${d("redo",15)}</button>
          </div>
          <div class="tb-group tb-lang">
            <span class="tb-label">${d("codeBlock",14)}</span>
            <select class="tb-select" id="cb-lang" title="插入代码块的语言（决定语法高亮）">
              ${Xt.map(t=>`<option value="${t.value}" ${t.value==="ts"?"selected":""}>${t.label}</option>`).join("")}
            </select>
          </div>
          <span class="tb-hint" id="tb-hint">Ctrl+V 直接粘贴截图</span>
        </div>
        <div class="wr-scroll" id="edit-scroll">
          <textarea class="wr-input" id="content" spellcheck="false" wrap="soft" placeholder="从这里开始写…

## 小标题
- 列表项，回车自动续行
> 引用一段话

直接按 Ctrl+V 粘贴截图，图片会先压缩再插入正文。">${k((Tt=i==null?void 0:i.content)!=null?Tt:"")}</textarea>
        </div>
      </section>

      <div class="wr-splitter" id="splitter" title="拖动调整左右比例"><i></i></div>

      <section class="wr-pane wr-preview" id="pane-preview">
        <div class="wr-pv-bar">
          <span>预览</span>
          <span class="wr-pv-meta" id="pv-meta"></span>
        </div>
        <div class="wr-scroll" id="pv-scroll">
          <div class="md-preview markdown" id="preview"></div>
        </div>
      </section>

      <aside class="wr-drawer wr-outline" id="outline" data-open="false">
        <div class="wr-drawer-head">
          <b>大纲</b>
          <button class="wr-ibtn" data-close="outline" title="关闭">${d("close",14)}</button>
        </div>
        <div class="wr-outline-list" id="outline-list"></div>
      </aside>

      <aside class="wr-drawer wr-side" id="side" data-open="false">
        <div class="wr-drawer-head">
          <b>文章设置</b>
          <button class="wr-ibtn" data-close="side" title="关闭">${d("close",14)}</button>
        </div>
        <div class="wr-drawer-body">
          <section class="rail-card">
            <h3>封面</h3>
            <div class="cover-slot" id="cover-slot">
              ${y?`<img src="${k(y)}" alt="">`:"<span>点击上传封面</span>"}
              <input type="file" id="cover-input" accept="image/*" hidden>
            </div>
          </section>
          <section class="rail-card">
            <h3>文章设置</h3>
            <label class="field">
              <span>分类</span>
              <input class="input" id="category" list="cat-list" maxlength="16" value="${k((It=i==null?void 0:i.category)!=null?It:"随笔")}">
              <datalist id="cat-list">${Ut.map(t=>`<option value="${t}">`).join("")}</datalist>
            </label>
            <label class="field">
              <span>可见范围</span>
              <select class="input" id="visibility">
                <option value="public" ${(i==null?void 0:i.visibility)==="public"?"selected":""}>所有人可见</option>
                <option value="unlisted" ${(i==null?void 0:i.visibility)==="unlisted"?"selected":""}>不公开列出（仅链接可见）</option>
                <option value="private" ${(i==null?void 0:i.visibility)==="private"?"selected":""}>仅自己可见</option>
              </select>
            </label>
            <label class="checkline">
              <input type="checkbox" id="pinned" ${i!=null&&i.pinned?"checked":""}>
              <span>在首页置顶</span>
            </label>
          </section>
          <section class="rail-card">
            <h3>正文配图</h3>
            <div class="editor-thumbs" id="thumbs">
              ${_.map(t=>`<img src="${k(t)}" alt="" data-zoom="${k(t)}">`).join("")||'<span class="muted">还没有配图</span>'}
            </div>
          </section>
        </div>
      </aside>
    </div>

    <footer class="wr-status">
      <span id="stat-words">0 字</span>
      <span class="dot">·</span>
      <span id="stat-read">约 1 分钟</span>
      <span class="dot">·</span>
      <span id="stat-cursor">第 1 行</span>
      <span class="wr-grow"></span>
      <span class="wr-hint">Tab 缩进 · 回车续行 · ${qt}MB 内图片自动压缩</span>
    </footer>

    <div class="wr-help" id="help" hidden>
      <div class="wr-help-card">
        <div class="wr-help-head">
          <b>快捷键</b>
          <button class="wr-ibtn" id="help-close">${d("close",14)}</button>
        </div>
        <div class="wr-help-grid">
          ${[["Ctrl + B / I","加粗 / 斜体"],["Ctrl + E","行内代码"],["Ctrl + K","插入链接"],["Ctrl + 1 / 2 / 3","一 / 二 / 三级标题"],["Ctrl + Shift + C","代码块（语言取工具栏下拉）"],["Ctrl + Shift + 8 / 7","无序 / 有序列表"],["Ctrl + Shift + Q","引用"],["Ctrl + Shift + E / S / V","编辑 / 分屏 / 预览"],["Ctrl + S","保存"],["Ctrl + Z / Ctrl + Shift + Z","撤销 / 重做"],["Tab / Shift + Tab","整行缩进 / 反缩进"],["Ctrl + V","粘贴截图直接插图"],["F11","全屏写作"],["Ctrl + /","打开本面板"]].map(([t,e])=>`<div class="k"><kbd>${t}</kbd><span>${e}</span></div>`).join("")}
        </div>
      </div>
    </div>
  </div>`;const a=t=>u.querySelector(t);z=Zt(u,"btn-theme");const D=a("#title"),l=a("#content"),Z=a("#preview"),G=a("#body"),f=a("#splitter"),at=a("#pv-scroll"),jt=a("#thumbs"),M=a("#save-state"),Ot=a("#stat-words"),zt=a("#stat-read"),Rt=a("#stat-cursor"),Bt=a("#pv-meta"),it=a("#draft-bar"),E=a("#outline"),ot=a("#outline-list"),x=a("#side"),F=a("#help"),S=t=>{I=t,G.dataset.mode=t,localStorage.setItem(At,t),u.querySelectorAll("#mode-switch button").forEach(e=>{e.classList.toggle("active",e.dataset.mode===t)}),a("#btn-eye").classList.toggle("on",t==="preview"),t==="preview"?Q(!0):l.focus()};u.querySelectorAll("#mode-switch button").forEach(t=>{t.addEventListener("click",()=>S(t.dataset.mode))}),a("#btn-eye").addEventListener("click",()=>S(I==="edit"?"preview":"edit"));const H=(t,e)=>{t.dataset.open=String(e),t===E&&a("#btn-outline").classList.toggle("on",e),t===x&&a("#btn-side").classList.toggle("on",e)};a("#btn-outline").addEventListener("click",()=>H(E,E.dataset.open!=="true")),a("#btn-side").addEventListener("click",()=>H(x,x.dataset.open!=="true")),u.querySelectorAll("[data-close]").forEach(t=>{t.addEventListener("click",()=>H(t.dataset.close==="side"?x:E,!1))});const rt=a("#wr"),J=a("#btn-full"),Ft=()=>{var t;document.fullscreenElement?document.exitFullscreen():(t=rt.requestFullscreen)==null||t.call(rt).catch(()=>h("当前环境不支持全屏","err"))};J.addEventListener("click",Ft),document.addEventListener("fullscreenchange",()=>{const t=!!document.fullscreenElement;J.innerHTML=t?d("compress",15):d("expand",15),J.classList.toggle("on",t),J.title=t?"退出全屏":"全屏写作"},{signal:L.signal});function Q(t=!1){window.clearTimeout(nt);const e=()=>{if(R)return;const n=l.value;Z.innerHTML=n.trim()?Jt(n):'<p class="muted">预览会显示在这里</p>',Qt(Z);const s=Z.querySelectorAll("h1,h2,h3,h4,p,li,pre,blockquote,table").length;Bt.textContent=`${s} 个段落`};t?e():nt=window.setTimeout(e,140)}function ht(){var o,r;const t=l.value,e=((o=t.match(/[\u3400-\u9fa5]/g))!=null?o:[]).length,n=((r=t.replace(/[\u3400-\u9fa5]/g," ").match(/[A-Za-z0-9_]+/g))!=null?r:[]).length,s=e+n;Ot.textContent=`${s.toLocaleString()} 字`,zt.textContent=`约 ${Math.max(1,Math.round(s/400))} 分钟`}function q(){const t=l.selectionStart,e=l.value.slice(0,t),n=e.split(`
`).length,s=t-(e.lastIndexOf(`
`)+1)+1;Rt.textContent=`第 ${n} 行 · 第 ${s} 列`}function gt(){window.clearTimeout(st),st=window.setTimeout(()=>{if(R)return;const t=te(l.value);if(!t.length){ot.innerHTML='<p class="muted">标题会出现在这里</p>';return}ot.innerHTML=t.map((e,n)=>`<button class="ol-item lv${e.level}" data-i="${n}"><span>${k(e.text)}</span></button>`).join(""),ot.querySelectorAll(".ol-item").forEach(e=>{e.addEventListener("click",()=>{const n=t[Number(e.dataset.i)];n&&Pt(n.offset),window.innerWidth<1e3&&H(E,!1)})})},260)}function Pt(t){const e=getComputedStyle(l),n=parseFloat(e.paddingLeft)+parseFloat(e.paddingRight),s=document.createElement("div");s.style.cssText=["position:absolute","visibility:hidden","top:0","left:0",`width:${Math.max(80,l.clientWidth-n)}px`,`font:${e.font}`,`line-height:${e.lineHeight}`,`letter-spacing:${e.letterSpacing}`,"white-space:pre-wrap","overflow-wrap:break-word","word-break:break-word"].join(";");const o=l.value.lastIndexOf(`
`,t-1)+1;s.textContent=l.value.slice(0,o),document.body.appendChild(s);const r=s.getBoundingClientRect().height;s.remove(),l.scrollTop=Math.max(0,r-8),l.focus(),l.setSelectionRange(t,t),q()}const Nt=()=>{try{const t=localStorage.getItem(B);return t?JSON.parse(t):null}catch{return null}},wt=()=>{var t,e,n,s,o,r;return{title:D.value,content:l.value,category:(e=(t=a("#category"))==null?void 0:t.value)!=null?e:"随笔",visibility:(s=(n=a("#visibility"))==null?void 0:n.value)!=null?s:"public",pinned:(r=(o=a("#pinned"))==null?void 0:o.checked)!=null?r:!1,cover:y,savedAt:Date.now()}},U=()=>{window.clearTimeout(W),M.textContent="未保存",M.classList.add("dirty"),W=window.setTimeout(()=>{if(R||lt)return;localStorage.setItem(B,JSON.stringify(wt()));const t=new Date;M.textContent=`已存草稿 ${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")}`,M.classList.remove("dirty")},1200)},g=Nt();if(g&&(g.content!==((Dt=i==null?void 0:i.content)!=null?Dt:"")||g.title!==((Mt=i==null?void 0:i.title)!=null?Mt:""))){const t=new Date(g.savedAt);a("#draft-text").textContent=`发现 ${t.getMonth()+1} 月 ${t.getDate()} 日 ${String(t.getHours()).padStart(2,"0")}:${String(t.getMinutes()).padStart(2,"0")} 的草稿`,it.hidden=!1,a("#draft-restore").addEventListener("click",()=>{D.value=g.title,l.value=g.content,a("#category").value=g.category||"随笔",a("#visibility").value=g.visibility||"public",a("#pinned").checked=!!g.pinned,y=g.cover||y,y&&kt(y),it.hidden=!0,X(),Q(!0),h("已恢复草稿","ok")}),a("#draft-discard").addEventListener("click",()=>{localStorage.removeItem(B),it.hidden=!0})}const X=()=>{ht(),q(),Q(),gt(),U()},A=(t,e,n,s,o)=>{l.focus(),l.setSelectionRange(t,e);let r=!1;try{r=document.execCommand("insertText",!1,n)}catch{r=!1}r||l.setRangeText(n,t,e,"end"),l.setSelectionRange(s,o),X()},P=(t,e=0,n=0)=>{const s=l.selectionStart,o=l.selectionEnd;A(s,o,t,s+e,s+(n||t.length))},Y=(t,e,n)=>{const s=l.selectionStart,o=l.selectionEnd,r=l.value.slice(s,o)||n;A(s,o,t+r+e,s+t.length,s+t.length+r.length)},yt=()=>{const t=l.selectionStart,e=l.selectionEnd,n=l.value.lastIndexOf(`
`,Math.max(0,t-1))+1,s=l.value.indexOf(`
`,e),o=s===-1?l.value.length:s;return{lineStart:n,lineEnd:o}},C=(t,e)=>{const{lineStart:n,lineEnd:s}=yt(),r=(l.value.slice(n,s)||e).split(`
`),b=r.every(c=>c.startsWith(t)),m=r.map(c=>b?c.slice(t.length):t+c.replace(/^([-*+]\s+|\d+\.\s+|>\s+|#{1,6}\s+)/,"")).join(`
`);A(n,s,m,n,n+m.length)},v={h1:()=>C("# ","一级标题"),h2:()=>C("## ","二级标题"),h3:()=>C("### ","三级标题"),bold:()=>Y("**","**","加粗文字"),italic:()=>Y("*","*","斜体文字"),strike:()=>Y("~~","~~","删除线"),code:()=>Y("`","`","code"),quote:()=>C("> ","引用一段话"),ul:()=>C("- ","列表项"),ol:()=>C("1. ","列表项"),task:()=>C("- [ ] ","待办事项"),codeblock:()=>{const t=a("#cb-lang").value||"ts",n=`
${`${Ht}${t}`}
`,s=t==="plaintext"?"文本":"code";P(`${n}${s}
${Ht}
`,n.length,n.length+s.length)},hr:()=>P(`
---
`),link:()=>{const t=l.value.slice(l.selectionStart,l.selectionEnd);P(`[${t||"链接文字"}](https://)`,t?t.length+3:1,t?t.length+11:5)},table:()=>P(`
| 列一 | 列二 |
| --- | --- |
| 内容 | 内容 |
`)};a("#toolbar").addEventListener("click",t=>{var n,s;const e=t.target.closest("[data-cmd]");e&&(t.preventDefault(),(s=v[(n=e.dataset.cmd)!=null?n:""])==null||s.call(v))});const ct=t=>{l.focus();try{document.execCommand(t,!1)}catch{}X()};a("#btn-undo").addEventListener("click",()=>ct("undo")),a("#btn-redo").addEventListener("click",()=>ct("redo"));const Kt=/^(\s*)([-*+]|\d+\.)\s+(\[[ x]\]\s+)?/,Wt=()=>{const t=l.selectionStart;if(t!==l.selectionEnd)return!1;const e=l.value.lastIndexOf(`
`,t-1)+1,n=l.value.slice(e,t),s=n.match(Kt);if(!s)return!1;const[,o,r,b]=s;if(!n.slice(s[0].length).trim())return A(e,t,"",e,e),!0;let c=`
`+o;return/^\d+\.$/.test(r)?c+=`${parseInt(r,10)+1}. `:c+=r+" ",b&&(c+="[ ] "),A(t,t,c,t+c.length,t+c.length),!0},_t=t=>{var T;const{lineStart:e,lineEnd:n}=yt(),o=l.value.slice(e,n).split(`
`),r=o.map($=>t?$.replace(/^ {1,2}|^\t/,""):"  "+$).join(`
`),b=l.selectionStart===l.selectionEnd;let m=e,c=e+r.length;if(b){const $=l.selectionStart-e,w=((T=o[0].match(/^ {1,2}|^\t/))!=null?T:[""])[0].length,bt=t?Math.max(0,$-w):$+2;m=e+bt,c=m}A(e,n,r,m,c)};l.addEventListener("keydown",t=>{const e=t.metaKey||t.ctrlKey,n=t.key.toLowerCase();if(t.key==="Tab"){t.preventDefault(),_t(t.shiftKey);return}if(!e&&t.key==="Enter"&&!t.altKey&&!t.isComposing&&Wt()){t.preventDefault();return}if(e){if(t.shiftKey){n==="c"?(t.preventDefault(),v.codeblock()):t.key==="8"||t.key==="*"?(t.preventDefault(),v.ul()):t.key==="7"||t.key==="&"?(t.preventDefault(),v.ol()):n==="q"?(t.preventDefault(),v.quote()):n==="e"?(t.preventDefault(),S("edit")):n==="s"?(t.preventDefault(),S("split")):n==="v"?(t.preventDefault(),S("preview")):n==="z"&&(t.preventDefault(),ct("redo"));return}n==="b"?(t.preventDefault(),v.bold()):n==="i"?(t.preventDefault(),v.italic()):n==="k"?(t.preventDefault(),v.link()):n==="e"?(t.preventDefault(),v.code()):n==="s"?(t.preventDefault(),Lt()):n==="1"||n==="2"||n==="3"?(t.preventDefault(),v[`h${n}`]()):n==="/"&&(t.preventDefault(),N())}}),l.addEventListener("keyup",q),l.addEventListener("click",q),l.addEventListener("select",q),l.addEventListener("input",X);let dt=!1;const $t=(t,e)=>{if(I!=="split"||dt)return;dt=!0;const n=t.scrollHeight-t.clientHeight,s=n>0?t.scrollTop/n:0;e.scrollTop=s*(e.scrollHeight-e.clientHeight),requestAnimationFrame(()=>{dt=!1})};l.addEventListener("scroll",()=>$t(l,at),{passive:!0}),at.addEventListener("scroll",()=>$t(at,l),{passive:!0}),f.addEventListener("pointerdown",t=>{I!=="split"&&S("split"),t.preventDefault(),f.setPointerCapture(t.pointerId),f.classList.add("dragging"),document.body.classList.add("wr-resizing");const e=s=>{const o=G.getBoundingClientRect(),r=(s.clientX-o.left)/o.width*100,b=Math.min(78,Math.max(22,r));V=b,G.style.setProperty("--split",`${b}%`)},n=()=>{f.classList.remove("dragging"),document.body.classList.remove("wr-resizing"),localStorage.setItem(mt,String(Math.round(V))),f.removeEventListener("pointermove",e),f.removeEventListener("pointerup",n),f.removeEventListener("pointercancel",n)};f.addEventListener("pointermove",e),f.addEventListener("pointerup",n),f.addEventListener("pointercancel",n)}),f.addEventListener("dblclick",()=>{V=50,G.style.setProperty("--split","50%"),localStorage.setItem(mt,"50")});const ut=new Set,pt=async(t,e="图片")=>{const n=t.filter(c=>c.type.startsWith("image/")?!0:(h("只能插入图片文件","err"),!1));if(!n.length)return;const s=new Array(n.length).fill(null);let o=0;const r=async()=>{for(;o<n.length;){const c=o++,T=n[c],$=`${T.name}-${T.size}`;if(!ut.has($)){ut.add($);try{const w=await xt(T);if(w.size>qt*1024*1024)throw new Error(`压缩后仍有 ${ft(w.size)}，超过上限`);const{url:bt}=await K.upload(w.file);s[c]={url:bt,name:(T.name||e).replace(/\.[^.]+$/,"")||e,note:w.compressed?`已压缩 ${ft(w.originalSize)} → ${ft(w.size)}`:null}}catch(w){h(w.message,"err")}finally{ut.delete($)}}}};h(n.length>1?`正在处理 ${n.length} 张…`:`正在处理 ${n[0].name||e}…`),await Promise.all([r(),r(),r()]);let b=0;for(const c of s)c&&(_.push(c.url),P(`
![${c.name}](${c.url})
`),c.note&&b++);jt.innerHTML=_.map(c=>`<img src="${k(c)}" alt="">`).join("");const m=s.filter(Boolean).length;m&&h(b?`${m} 张已插入，其中 ${b} 张经过压缩`:`${m} 张图片已插入`,"ok")};l.addEventListener("paste",t=>{const e=t.clipboardData;if(!e)return;const n=Array.from(e.items).filter(s=>s.kind==="file"&&s.type.startsWith("image/")).map(s=>s.getAsFile()).filter(s=>!!s);n.length&&(t.preventDefault(),pt(n,"粘贴的图片"))});const j=a("#pane-edit");j.addEventListener("dragover",t=>{var e;(e=t.dataTransfer)!=null&&e.types.includes("Files")&&(t.preventDefault(),j.classList.add("dropping"))}),j.addEventListener("dragleave",()=>j.classList.remove("dropping")),j.addEventListener("drop",t=>{var n,s;const e=Array.from((s=(n=t.dataTransfer)==null?void 0:n.files)!=null?s:[]).filter(o=>o.type.startsWith("image/"));e.length&&(t.preventDefault(),j.classList.remove("dropping"),pt(e))}),a("#img-input").addEventListener("change",async t=>{var s;const e=t.target,n=Array.from((s=e.files)!=null?s:[]);n.length&&await pt(n),e.value=""});const tt=a("#cover-slot"),vt=a("#cover-input"),kt=t=>{var e,n;(e=tt.querySelector("img"))==null||e.remove(),(n=tt.querySelector("span"))==null||n.remove(),tt.insertAdjacentHTML("afterbegin",t?`<img src="${k(t)}" alt="">`:"<span>点击上传封面</span>")};tt.addEventListener("click",()=>vt.click()),vt.addEventListener("change",async()=>{var e;const t=(e=vt.files)==null?void 0:e[0];if(t)try{const n=await xt(t),{url:s}=await K.upload(n.file);y=s,kt(s),U(),h("封面已更新","ok")}catch(n){h(n.message,"err")}});function N(t){const e=t!=null?t:F.hidden;F.hidden=!e}a("#btn-help").addEventListener("click",()=>N()),a("#help-close").addEventListener("click",()=>N(!1)),F.addEventListener("click",t=>{t.target===F&&N(!1)}),document.addEventListener("keydown",t=>{t.key==="Escape"&&(F.hidden?E.dataset.open==="true"?H(E,!1):x.dataset.open==="true"&&H(x,!1):N(!1))},{signal:L.signal}),D.addEventListener("input",U),u.querySelectorAll("#category,#visibility,#pinned").forEach(t=>t.addEventListener("change",U));const Lt=async()=>{const t={title:D.value.trim(),content:l.value,cover:y,category:a("#category").value.trim()||"随笔",visibility:a("#visibility").value,pinned:a("#pinned").checked,images:_};if(!t.title&&!t.content.trim()){h("写个标题或正文再发布","err");return}const e=a("#save-btn");e.disabled=!0,e.textContent="保存中…";try{const n=p?await K.updatePost(p,t):await K.createPost(t);lt=!0,window.clearTimeout(W),localStorage.removeItem(B),h(p?"已保存":"已发布","ok"),location.hash=`#/post/${n.id}`}catch(n){h(n.message,"err"),e.disabled=!1,e.innerHTML=`${d("check",13)} ${p?"保存修改":"发布"}`}};a("#save-btn").addEventListener("click",()=>void Lt()),window.addEventListener("beforeunload",t=>{M.classList.contains("dirty")&&l.value.trim()&&(t.preventDefault(),t.returnValue="")},{signal:L.signal}),ht(),q(),gt(),Q(!0),Gt(Z),S(I),D.addEventListener("keydown",t=>{t.key==="Enter"&&(t.preventDefault(),l.focus(),l.setSelectionRange(0,0))}),window.innerWidth<1e3&&!(i!=null&&i.title)?D.focus():(l.focus(),l.setSelectionRange(l.value.length,l.value.length))}function Yt(){const u=localStorage.getItem(At);return u==="edit"||u==="split"||u==="preview"?u:window.innerWidth>=1e3?"split":"edit"}function te(u){var L;const O=[],p=/^(#{1,6})[ \t]+(.+?)[ \t]*$/gm;let i;for(;i=p.exec(u);)((L=u.slice(0,i.index).match(/^```/gm))!=null?L:[]).length%2!==1&&O.push({level:i[1].length,text:i[2].replace(/[*_`~]/g,""),offset:i.index});return O}export{le as renderEditor};
