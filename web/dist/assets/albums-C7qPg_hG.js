import{c as r,i as s,n as C,e as m,o as x,p as B,b as N,t as i,j as P,f as j}from"./index-DrJcysN_.js";import{p as I,m as _}from"./image-BpcH7nHr.js";import{d as D}from"./components-v3kDlYI5.js";async function U(n,S){n.innerHTML=`<div class="page">
    <header class="page-head">
      <div>
        <p class="page-eyebrow">GALLERY</p>
        <h1>相册</h1>
        <p class="page-sub" id="album-sub">正在读取…</p>
      </div>
      <button class="btn btn-primary" id="new-album">${s("plus",15)} 新建相册</button>
    </header>
    <div class="album-grid" id="album-grid"></div>
  </div>`;const w=n.querySelector("#album-grid"),g=async()=>{const a=await r.albums(),o=a.albums.reduce((b,f)=>b+f.count,0),y=a.albums.filter(b=>b.privacy!=="public").length;n.querySelector("#album-sub").textContent=`${a.albums.length} 个相册 · 共 ${o} 张照片`+(y?` · ${y} 个未公开`:""),w.innerHTML=a.albums.length?a.albums.map(D).join(""):`<div class="card empty"><div class="empty-mark">${s("image",22)}</div>
          <p class="empty-title">还没有相册</p><p class="empty-desc">把照片整理进来，它们会真实保存在服务器上。</p></div>`};await g(),n.querySelector("#new-album").addEventListener("click",async()=>{await C({title:"新建相册",body:`<div class="modal-form">
        <label class="field"><span>名称</span><input class="input" id="a-name" maxlength="24" placeholder="比如：2026 春天"></label>
        <label class="field"><span>描述</span><input class="input" id="a-desc" maxlength="120" placeholder="一句话说明"></label>
        <label class="field"><span>可见范围</span>
          <select class="input" id="a-priv">
            <option value="public">所有人可见</option>
            <option value="unlisted">不公开列出</option>
            <option value="private">仅自己可见</option>
          </select>
        </label>
      </div>`,confirmText:"创建",onConfirm:async a=>{const o=a.querySelector("#a-name").value.trim();return o?(await r.createAlbum({name:o,description:a.querySelector("#a-desc").value.trim(),privacy:a.querySelector("#a-priv").value}),i("相册已创建","ok"),await g(),!0):(i("请填写相册名称","err"),!1)}})})}const $={public:{label:"公开",desc:"出现在相册列表，所有人可看",icon:"globe"},unlisted:{label:"隐藏",desc:"不在列表出现，知道链接才能看",icon:"eyeoff"},private:{label:"仅自己",desc:"只有你登录后能看到",icon:"lock"}};async function V(n,S){const w=Number(S.params.id),g=j.guest;let a=await r.album(w);const o=()=>{var b,f,L,q,A;const y=(b=$[a.privacy])!=null?b:$.public;n.innerHTML=`<div class="page">
      <header class="page-head">
        <div>
          <a class="back-link" href="${g?"#/plaza":"#/albums"}">${s("back",14)} ${g?"返回广场":"全部相册"}</a>
          <h1>${m(a.name)}</h1>
          <p class="page-sub">${m(a.description||"没有描述")} · ${a.count} 张 · ${x(a.at)}创建
            <span class="pill album-state ${a.privacy}">${s(y.icon,11)}${y.label}</span>
          </p>
        </div>
        ${a.canEdit?`<div class="head-btns">
                <button class="btn btn-ghost btn-sm" id="album-config">${s("settings",14)} 设置</button>
                <label class="btn btn-primary btn-sm" title="单张上限 30MB，超过会自动压缩">${s("upload",14)} 上传照片
                  <input type="file" id="photo-file" accept="image/*" multiple hidden>
                </label>
                <button class="btn btn-ghost btn-sm danger" id="del-album" title="删除相册">${s("trash",14)}</button>
              </div>`:""}
      </header>
      <div class="photo-grid" id="photo-grid">
        ${(f=a.photos)!=null&&f.length?a.photos.map(e=>`<figure class="photo" data-pid="${e.id}">
                    <img src="${m(B(e.url,480))}" alt="${m(e.caption)}" loading="lazy" decoding="async" width="${e.width||800}" height="${e.height||600}" data-zoom="${m(e.url)}">
                    <figcaption>
                      <span>${m(e.caption||x(e.at))}</span>
                      <span class="photo-like">${s("heart",12)} ${e.likeCount}</span>
                    </figcaption>
                    <div class="photo-tools">
                      <button class="photo-btn" data-like="${e.id}" title="赞">${s("heart",14)}</button>
                      ${a.canEdit?`<button class="photo-btn danger" data-del="${e.id}" title="删除">${s("trash",14)}</button>`:""}
                    </div>
                  </figure>`).join(""):`<div class="card empty"><div class="empty-mark">${s("image",22)}</div>
                <p class="empty-title">相册还是空的</p><p class="empty-desc">上传一张照片，它会真实写入磁盘；大图会先在浏览器里压缩。</p></div>`}
      </div>
    </div>`,N(n),(L=n.querySelector("#album-config"))==null||L.addEventListener("click",async()=>{await C({title:"相册设置",body:`<div class="modal-form">
          <label class="field"><span>名称</span><input class="input" id="a-name" maxlength="24" value="${m(a.name)}"></label>
          <label class="field"><span>描述</span><input class="input" id="a-desc" maxlength="120" value="${m(a.description)}" placeholder="一句话说明"></label>
          <div class="field"><span>谁可以看到</span>
            <div class="vis-pick">
              ${Object.entries($).map(([e,l])=>`<label class="vis-opt">
                    <input type="radio" name="vis" value="${e}" ${a.privacy===e?"checked":""}>
                    <span class="vis-ico">${s(l.icon,15)}</span>
                    <b>${l.label}</b>
                    <i>${l.desc}</i>
                  </label>`).join("")}
            </div>
          </div>
        </div>`,confirmText:"保存",onConfirm:async e=>{var u,c;const l=e.querySelector("#a-name").value.trim();if(!l)return i("请填写相册名称","err"),!1;const t=(c=(u=e.querySelector("input[name=vis]:checked"))==null?void 0:u.value)!=null?c:a.privacy;return a=await r.updateAlbum(a.id,{name:l,description:e.querySelector("#a-desc").value.trim(),privacy:t}),i(t==="public"?"已设为公开":`已设为${$[t].label}`,"ok"),o(),!0}})}),(q=n.querySelector("#photo-file"))==null||q.addEventListener("change",async e=>{var u;const l=e.target,t=Array.from((u=l.files)!=null?u:[]);if(t.length){i(`正在处理 ${t.length} 张…`);try{const c=new Array(t.length).fill(null);let d=0;const h=async()=>{for(;d<t.length;){const p=d++,v=await I(t[p]),{url:H}=await r.upload(v.file);c[p]={url:H,size:v.size,w:v.width,h:v.height,saved:v.originalSize-v.size}}};await Promise.all([h(),h(),h()]);const z=[],E=[],M=[],T=[];let k=0;for(const p of c)p&&(z.push(p.url),E.push(p.size),M.push(p.w),T.push(p.h),k+=p.saved);a=await r.addPhotos(a.id,z,{sizes:E,widths:M,heights:T}),i(k>512*1024?`上传完成，压缩节省 ${_(k)}`:"上传完成","ok"),o()}catch(c){i(c.message,"err")}finally{l.value=""}}}),(A=n.querySelector("#del-album"))==null||A.addEventListener("click",async()=>{if(await P("删除相册",`《${a.name}》及其中 ${a.count} 张照片会一起删除。`))try{await r.deleteAlbum(a.id),i("相册已删除","ok"),location.hash="#/albums"}catch(e){i(e.message,"err")}}),n.querySelector("#photo-grid").addEventListener("click",async e=>{var c;const l=e.target,t=l.closest("[data-like]");if(t){if(e.stopPropagation(),j.guest){i("登录后才能点赞","err");return}try{const d=await r.likePhoto(Number(t.dataset.like));t.classList.toggle("active",d.liked);const h=(c=t.closest(".photo"))==null?void 0:c.querySelector(".photo-like");h&&(h.innerHTML=`${s("heart",12)} ${d.count}`)}catch(d){i(d.message,"err")}return}const u=l.closest("[data-del]");if(u){if(e.stopPropagation(),!await P("删除照片","确定从相册中删除这张照片吗？"))return;try{await r.deletePhoto(a.id,Number(u.dataset.del)),a=await r.album(a.id),o(),i("已删除","ok")}catch(d){i(d.message,"err")}}})};o()}export{$ as ALBUM_VIS,V as renderAlbum,U as renderAlbums};
