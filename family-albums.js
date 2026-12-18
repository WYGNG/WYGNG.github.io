import {mountDrive} from "./family-onedrive.js?v=3";
import {selectAlbums,validEntry,albumFields,photoBytes,photoLimit} from "./album-data.js";

function node(tag,parent,text,cls) {
  const el=document.createElement(tag);
  if (text!==undefined) el.textContent=text;
  if (cls) el.className=cls;
  parent.append(el);
  return el;
}
function button(parent,label,fn,cls) {
  const el=node("button",parent,label,cls);
  el.type="button";
  el.onclick=fn;
  return el;
}
function dateLabel(day) {
  const [year,month,date]=day.split("-");
  return year+" 年"+(month?" "+month+" 月":"")+(date?" "+date+" 日":"");
}

// Only the rasterized JPEG goes into the encrypted bundle. Never send the
// original file, its name, EXIF fields, location or a local file path.
async function copyPhoto(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size>20*1024*1024)
    throw Error("请选择 20 MB 以内的 JPEG、PNG 或 WebP 图片。");
  const bitmap=await createImageBitmap(file);
  try {
    const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(bitmap.width*scale));
    canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#fff";
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
    return canvas.toDataURL("image/jpeg",.82);
  } finally { bitmap.close(); }
}

export function mountAlbums(host,book,access) {
  const index=book.items;
  const illustrated=new Set(book.illustrated || []);
  // Static markup only. All archive-provided strings go through DOM text or value.
  host.innerHTML=`
    <div class="album-hero">
      <div class="album-line"><a href="#shelf">‹　家庭空间</a><a href="https://wygng.github.io/#life">回到人生如梦 ↗</a></div>
      <h2>流年相簿<span class="date-seal">私藏</span></h2>
      <div class="album-line"><p class="album-totals"></p><button class="album-add">＋ 新建相册</button></div>
    </div>
    <div class="album-paper">
      <div class="album-line chapter-picker">
        <label>人生十卷　<select aria-label="按人生阶段筛选"></select></label>
        <a href="#feishu">个人记录 · 飞书 ↗</a>
      </div>
      <p class="album-foot chapter-hint" hidden></p>
      <section class="drive" aria-label="OneDrive 云端相册"></section>
      <div class="album-stories" role="group" aria-label="回忆专题"></div>
      <p class="album-story" hidden></p>
      <div class="album-controls">
        <input type="search" aria-label="搜索相册" placeholder="搜标题、编号、标签或回忆" autocomplete="off" spellcheck="false">
        <select aria-label="选择年份"></select>
        <select aria-label="选择分类"></select>
      </div>
      <div class="album-line album-options">
        <label><input type="checkbox"> 只看有照片的相册</label>
        <button class="album-reset">清除筛选</button>
      </div>
      <div class="album-line">
        <span class="album-count" role="status"></span>
        <button class="album-random">随手翻一页 ↗</button>
      </div>
      <div class="album-list"></div>
      <button class="album-more">继续翻阅 ↓</button>
      <p class="album-foot">日期沿用相册记录。只记得年份的条目按年展示。</p>
    </div>
    <dialog aria-labelledby="albumTitle" class="album-detail"></dialog>`;
  const get=s=>host.querySelector(s);
  const panel=get("dialog"),list=get(".album-list"),more=get(".album-more");
  const query=get('[type="search"]'),[chapter,year,category]=host.querySelectorAll("select"),photos=get('[type="checkbox"]');
  const topics=get(".album-stories"),intro=get(".album-story"),random=get(".album-random");
  const batch=18;
  let linked=new Set();
  let story=null,visible=[],limit=batch,loading,busy=false;

  function populate(select,label,values) {
    const value=select.value;
    select.replaceChildren(new Option(label,""),...values.map(v=>new Option(v,v)));
    if (values.includes(value)) select.value=value;
  }
  chapter.add(new Option("全部篇章",""));
  lifeStages.forEach(([a,b,name],i)=>chapter.add(new Option(name+" · "+a+"—"+b,i)));
  chapter.onchange=()=>{
    year.value="";
    render();
  };
  function options() {
    const years=[...new Set(index.entries.map(r=>r.day.slice(0,4)))].sort().reverse();
    const categories=[...new Set(index.entries.map(r=>r.category))].sort((a,b)=>a.localeCompare(b,"zh"));
    populate(year,"全部年份",years);
    populate(category,"全部分类",categories);
    get(".album-totals").textContent=years.length+" 个年份　·　"+index.entries.length+" 册　·　"+categories.length+" 类";
    photos.disabled=!Array.isArray(book.illustrated);
    if (photos.disabled) {
      photos.parentElement.lastChild.textContent=" 照片筛选暂不可用";
      photos.parentElement.title="仍可逐册查看";
    }
  }
  function render(extend=false,keepPage=false) {
    if (!extend && !keepPage) limit=batch;
    const period=chapter.value==="" ? null : lifeStages[Number(chapter.value)];
    const back=get(".album-hero a:nth-child(2)");
    back.href="https://wygng.github.io/"+(period?"#lifescroll/"+(Number(chapter.value)+1):"#life");
    back.textContent=period?"展开本卷 ↗":"回到人生如梦 ↗";
    const hint=get(".chapter-hint");
    hint.hidden=!period;
    hint.textContent=period?"按起止年份筛选，交接年份的相册在相邻两卷都能找到。":"";
    visible=selectAlbums(index,{
      query:query.value,year:year.value,category:category.value,story,
      period,photos:photos.checked ? new Set([...illustrated,...linked]) : null
    });
    get(".album-count").textContent="共 "+visible.length+" 册";
    random.disabled=!visible.length;
    const start=extend ? limit : 0;
    if (extend) limit+=batch;
    else list.replaceChildren();
    let group=list.lastElementChild;
    for (const entry of visible.slice(start,limit)) {
      const value=entry.day.slice(0,4);
      if (group?.dataset.year!==value) {
        group=node("section",list);
        group.dataset.year=value;
        node("h3",group,value+" 年");
        node("div",group,undefined,"album-grid");
      }
      const card=button(group.lastElementChild,"",()=>open(entry),"album-card");
      const line=node("span",card,undefined,"album-line");
      node("small",line,entry.day.length===4?"仅年份":entry.day.length===7?entry.day.slice(5)+" 月":entry.day.slice(5).replace("-"," · "));
      node("small",line,linked.has(entry.id)?"云端目录":illustrated.has(entry.id)?"有照片":entry.id);
      node("strong",card,entry.title);
      node("span",card,[entry.category,entry.tags].filter(Boolean).join(" · "),"album-kind");
    }
    more.hidden=limit>=visible.length;
    if (!visible.length) node("p",list,"没有符合条件的相册，试试清除筛选。","album-foot");
  }
  function choose(next) {
    story=next;
    query.value=year.value=category.value=chapter.value="";
    photos.checked=false;
    [...topics.children].forEach((b,i)=>b.setAttribute("aria-pressed",String((index.stories[i-1]||null)===story)));
    intro.hidden=!story;
    intro.textContent=story?.body||"";
    render();
  }
  button(topics,"全部回忆",()=>choose(null));
  for (const item of index.stories) button(topics,item.title,()=>choose(item));
  get(".album-reset").onclick=()=>choose(null);
  for (const el of [query,year,category,photos]) el.oninput=()=>render();
  more.onclick=()=>render(true);
  random.onclick=()=>open(visible[Math.floor(Math.random()*visible.length)]);
  get(".album-add").onclick=()=>open(null);
  options();
  choose(null);
  const drive=mountDrive(get(".drive"),index.entries,access,ids=>{
    linked=ids;
    if(!photos.disabled)photos.parentElement.lastChild.textContent=linked.size?" 只看有照片或云端目录的相册":" 只看有照片的相册";
    render(false,true);
  });

  function readableError(e) {
    return e.name==="Error" ? e.message : "操作失败，请重试。";
  }
  function close() {
    if (busy || !access.discard()) return;
    access.change(false);
    loading?.abort();
    panel.close();
    panel.replaceChildren();
  }
  panel.oncancel=e=>{e.preventDefault();close()};
  function open(row,edit=false) {
    loading?.abort();
    loading=new AbortController();
    const {signal}=loading;
    const current=()=>access.active() && !signal.aborted;
    panel.replaceChildren();
    const top=node("div",panel,undefined,"album-line album-top");
    node("span",top,row?row.id+" · "+dateLabel(row.day):"新建相册");
    button(top,"关闭 ×",close);
    const content=node("div",panel,undefined,"album-content");
    node("h3",content,row?.title||"新建相册").id="albumTitle";
    const status=node("p",content,"","album-status");
    status.setAttribute("role","status");
    if (!panel.open) panel.showModal();
    panel.scrollTop=0;
    if (!row || edit) {
      editor(content,row,status,current);
      return;
    }
    const meta=node("div",content,undefined,"album-line album-meta");
    node("span",meta,[row.category,row.tags].filter(Boolean).join(" · "));
    button(meta,"编辑记录",()=>{if (!busy && access.discard()) {access.change(false);open(row,true)}});
    if (row.folder && row.folder!==row.title) node("small",content,"原文件夹名 · "+row.folder);
    if (row.note) node("p",content,row.note,"album-note");
    drive.gallery(content,row,signal);
    const gallery=node("div",content,undefined,"album-gallery");
    gallery.textContent="正在读取照片…";
    const pos=visible.indexOf(row);
    if (pos!==-1 && visible.length>1) {
      const paging=node("div",content,undefined,"album-line album-paging");
      function move(n) {
        if (busy || !access.discard()) return;
        access.change(false);
        open(visible[pos+n]);
      }
      button(paging,"‹ 上一册",()=>move(-1)).disabled=pos===0;
      node("span",paging,(pos+1)+" / "+visible.length);
      button(paging,"下一册 ›",()=>move(1)).disabled=pos===visible.length-1;
    }
    access.photos(row.id,signal).then(bundle=>{
      if (!current()) return;
      gallery.replaceChildren();
      showGallery(gallery,bundle,row,current);
    }).catch(()=>{if (current()) gallery.textContent="照片暂时无法载入，请关闭后重试。"});
  }

  function editor(content,row,status,current) {
    const form=node("form",content);
    form.autocomplete="off";
    form.spellcheck=false;
    const labels={title:"相册标题",day:"日期 · 年、年月或年月日",category:"分类",tags:"标签",note:"写下回忆"};
    for (const [name,max] of Object.entries(albumFields)) {
      const label=node("label",form,labels[name]);
      const input=node(name==="note"?"textarea":"input",label);
      input.name=name;
      input.maxLength=max;
      input.value=row?.[name]||"";
      input.required=["title","day","category"].includes(name);
      if (name==="day") input.placeholder="YYYY、YYYY-MM 或 YYYY-MM-DD";
      if (name==="note") input.rows=4;
      if (name==="category") {
        const choices=node("datalist",form);
        choices.id="albumCategories";
        for (const op of category.options) if (op.value) choices.append(new Option(op.value,op.value));
        input.setAttribute("list",choices.id);
      }
    }
    form.oninput=()=>access.change(true);
    const bar=node("div",form,undefined,"album-line");
    button(bar,"取消",()=>{
      if (!row) return close();
      if (busy || !access.discard()) return;
      access.change(false);open(row);
    });
    const save=node("button",bar,"保存到私密相簿");
    save.type="submit";
    form.onsubmit=async e=>{
      e.preventDefault();
      if (busy) return;
      const changes=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]));
      if (!validEntry(changes)) {
        status.textContent="请检查标题、分类和日期，日期可填四位年份。";
        status.scrollIntoView({block:"center"});
        return;
      }
      busy=true;
      for (const el of form.elements) el.disabled=true;
      try {
        const saved=await access.save(null,{changes,id:row?.id??null,sha:book.sha});
        if (!current()) return;
        const item=row||{id:saved.id};
        if (row && item.title!==changes.title && !item.folder) item.folder=item.title;
        Object.assign(item,changes);
        if (!row) index.entries.push(item);
        book.sha=saved.sha;
        access.change(false);
        options();
        drive.reindex();
        if (row) render(false,true); else choose(null);
        open(item);
      } catch(e) {
        if (!current()) return;
        status.textContent=readableError(e);
        status.scrollIntoView({block:"center"});
        for (const el of form.elements) el.disabled=false;
      } finally {busy=false}
    };
    form.elements.namedItem("title").focus({preventScroll:true});
  }

  function showGallery(gallery,bundle,row,current) {
    let images=bundle.items.slice(),position=0,changed=false;
    const stage=node("div",gallery,undefined,"album-frame");
    const rail=node("div",gallery,undefined,"album-thumbs");
    const tools=node("div",gallery,undefined,"album-line album-tools");
    const picker=node("input",gallery);
    picker.type="file";
    picker.multiple=true;
    picker.accept="image/jpeg,image/png,image/webp";
    picker.hidden=true;
    const add=button(tools,"＋ 选照片",()=>{if(!busy)picker.click()});
    const remove=button(tools,"移出此张",()=>{
      if (busy) return;
      images.splice(position,1);
      position=Math.max(0,Math.min(images.length-1,position));
      change();
    });
    const save=button(tools,"保存照片",async()=>{
      if (busy || !changed) return;
      // Match each saved copy once, even when photos are identical.
      const remaining=images.slice();
      const removed=bundle.items.some(image=>{
        const n=remaining.indexOf(image);
        if (n<0) return true;
        remaining.splice(n,1);
        return false;
      });
      if (removed &&
          !confirm("确认保存移除操作？当前相册将移除所选照片，私库的加密历史版本仍会保留。")) return;
      if (!images.length && bundle.sha===null) {
        changed=false;
        access.change(false);
        renderGallery();
        return;
      }
      busy=true;
      notice.textContent="正在加密保存…";
      setDisabled();
      try {
        const saved=await access.save(row.id,{sha:bundle.sha,items:images});
        if (!current()) return;
        bundle.sha=saved.sha;
        bundle.items=images.slice();
        if (images.length) illustrated.add(row.id);else illustrated.delete(row.id);
        changed=false;
        access.change(false);
        notice.textContent="照片已保存。";
        render(false,true);
      } catch(e) { if (current()) notice.textContent=readableError(e); }
      finally {busy=false;if(current())setDisabled()}
    });
    const notice=node("p",gallery,"","album-status");
    notice.setAttribute("role","status");
    node("small",gallery,"仅保存压缩副本，长边最多 1600 像素。每册最多 "+photoLimit+" 张，编码后合计 6 MB。请另存原图。");
    function setDisabled() {
      save.disabled=busy||!changed;
      add.disabled=busy||images.length>=photoLimit;
      remove.disabled=busy||!images.length;
    }
    function change() {
      changed=true;
      access.change(true);
      notice.textContent="尚未保存，点「保存照片」后才会写入私库。";
      renderGallery();
    }
    function renderGallery() {
      stage.replaceChildren();
      rail.replaceChildren();
      if (!images.length) node("p",stage,"此页留给日后的照片。");
      else {
        const photo=node("img",stage);
        photo.src=images[position];
        photo.alt="相册照片 "+(position+1);
        node("span",stage,(position+1)+" / "+images.length);
        images.forEach((image,n)=>{
          const thumb=button(rail,"",()=>{
            position=n;
            photo.src=image;
            photo.alt="相册照片 "+(position+1);
            stage.lastElementChild.textContent=(position+1)+" / "+images.length;
            [...rail.children].forEach((el,i)=>el.setAttribute("aria-pressed",String(n===i)));
          });
          thumb.setAttribute("aria-label","查看第 "+(n+1)+" 张照片");
          thumb.setAttribute("aria-pressed",String(n===position));
          const img=node("img",thumb);
          img.alt="";
          img.src=image;
        });
      }
      setDisabled();
    }
    picker.onchange=async()=>{
      const files=[...picker.files];
      picker.value="";
      if (busy || !files.length) return;
      if (files.length+images.length>photoLimit) {
        notice.textContent="超过每册照片上限，请分册保存。";
        return;
      }
      busy=true;
      setDisabled();
      notice.textContent="正在本机制作照片副本…";
      try {
        const next=images.slice();
        for (const file of files) {
          next.push(await copyPhoto(file));
          if (!current()) return;
          if (JSON.stringify({items:next,sha:bundle.sha}).length>photoBytes)
            throw Error("本次选择超出 6 MB，请减少照片后重试。");
        }
        position=images.length;
        images=next;
        change();
      } catch(e) { if (current()) notice.textContent=readableError(e); }
      finally {busy=false;if(current())setDisabled()}
    };
    renderGallery();
  }

  return ()=>{
    drive.dispose();
    loading?.abort();
    if (panel.open) panel.close();
    panel.replaceChildren();
    host.replaceChildren();
  };
}
