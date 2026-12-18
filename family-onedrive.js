import {directoryInfo,matchDirectories,filterDirectories} from "./drive-index.js";
// Only authenticated family pages mount this view. Directory and media handles
// are short-lived, session-bound references. Nothing is written to browser storage.
function add(parent,tag,label,cls) {
  const el=document.createElement(tag);
  if(label!==undefined)el.textContent=label;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
function action(parent,label,run,cls="") {
  const button=add(parent,"button",label,cls);
  button.type="button";
  button.onclick=run;
  return button;
}
function link(parent,label,url) {
  const anchor=add(parent,"a",label);
  anchor.href=url;
  anchor.target="_blank";
  anchor.rel="noopener noreferrer";
  return anchor;
}
const errorText={
  renew:"微软授权需要更新，请重新授权。", client:"微软应用凭据已更改或过期，需要更新服务配置。",
  setup:"微软应用还没有完成注册。配置好后，点「连接 OneDrive」即可授权。",
  missing:"目录或文件已移动，请刷新或更换目录。", changed:"另一台设备已修改连接，请重新载入。",
  limit:"OneDrive 暂时限制了请求频率，请稍后再试。",path:"目录引用已过期，请重新载入。",
  unavailable:"此部署尚未启用云端相册。"
};
const callbackText={
  cancel:"已取消微软授权。",ready:"已完成微软授权，请选择相册总目录。",
  invalid:"授权链接已过期，请重新连接。",client:errorText.client,
  failed:"微软未完成授权，请检查应用设置后重试。"
};
// The browser gets image bytes, never a Graph URL. Release each blob URL
// when its page, directory, dialog or session is closed.
const pageSize=24;
function makeMedia(host,access,active) {
  const box=add(host,"dialog",undefined,"drive-viewer");
  box.setAttribute("aria-label","云端影像");
  let pictureLoad,owner;
  function close() {
    pictureLoad?.abort();
    const player=box.querySelector("video");
    if(player) { player.pause(); player.removeAttribute("src"); player.load(); }
    if(box.open)box.close();
    box.replaceChildren();
    box.onkeydown=null;
    owner=undefined;
  }
  // A visible thumbnail can be reused in the viewer without another request.
  // Its lifetime is the grid's AbortSignal. Large/original images live only
  // until the viewer changes item or closes.
  const thumbs=new WeakMap();
  const messages={
    host:"微软返回了未验证的图片域名，已停止加载。",
    expired:"微软临时图片链接已失效，请重试。",
    thumbnail:"OneDrive 暂无这张缩略图。",
    media:"微软没有返回可显示的图片。",
    decode:"浏览器无法解码这种图片。",
    microsoft:"微软图片服务暂时不可用。",
    network:"网络中断，请重试。"
  };
  const describe=e=>errorText[e.message]||messages[e.message]||messages.network;
  async function image(item,size,signal) {
    const response=await fetch("/api/onedrive/preview",{
      method:"POST",cache:"no-store",signal,headers:{"Content-Type":"application/json"},
      body:JSON.stringify({ticket:item.ticket,size})
    });
    if (response.status===401 || response.status===403) {
      if(active() && !signal.aborted)access.lock();
      throw Error("path");
    }
    if (!response.ok)throw Error((await response.json().catch(()=>({}))).reason||"microsoft");
    if (!response.headers.get("Content-Type")?.startsWith("image/"))throw Error("media");
    const blob=await response.blob();
    signal.throwIfAborted();
    const src=URL.createObjectURL(blob);
    const release=()=>URL.revokeObjectURL(src);
    signal.addEventListener("abort",release,{once:true});
    // Swap only decoded images. A failing original must not erase the preview.
    const probe=new Image();
    probe.src=src;
    try {await probe.decode()}catch{release();throw Error("decode")}
    signal.throwIfAborted();
    return {src,size:response.headers.get("X-Preview-Size")||size};
  }
  function show(items,pos,signal) {
    if(!active() || signal.aborted)return;
    const last=box.querySelector("video");
    if(last) {last.pause();last.removeAttribute("src");last.load()}
    pictureLoad?.abort();
    owner=signal;
    box.replaceChildren();
    const item=items[pos],video=item.kind==="video";
    const bar=add(box,"div",undefined,"album-line");
    add(bar,"span",(pos+1)+" / "+items.length);
    const label=add(bar,"small","");
    action(bar,"关闭 ×",close);
    const stage=add(box,"div",undefined,"drive-stage");
    const picture=add(stage,video?"video":"img");
    const status=add(box,"div","正在载入…","drive-progress");
    status.setAttribute("role","status");
    const bottom=add(box,"div",undefined,"album-line");
    const prev=action(bottom,"‹ 上一张",()=>show(items,pos-1,signal));
    prev.disabled=pos===0;
    add(bottom,"span",item.name);
    const next=action(bottom,"下一张 ›",()=>show(items,pos+1,signal));
    next.disabled=pos===items.length-1;
    if(video) {
      picture.controls=true;
      picture.playsInline=true;
      picture.autoplay=true;
      picture.onloadeddata=()=>status.hidden=true;
      picture.onerror=()=>{
        status.hidden=false;
        status.textContent="视频未能播放，请检查浏览器是否支持此编码。";
        action(status,"重试",()=>show(items,pos,signal));
      };
      picture.src="/api/onedrive/media?"+new URLSearchParams({ticket:item.ticket,size:"original"});
    } else {
      picture.alt=item.name;
      const zoom=action(bar,"放大",()=>{
        const full=stage.classList.toggle("zoomed");
        zoom.textContent=full?"适应窗口":"放大";
        if(full)stage.scrollTo((stage.scrollWidth-stage.clientWidth)/2,(stage.scrollHeight-stage.clientHeight)/2);
      });
      picture.onclick=()=>zoom.click();
      const original=action(bottom,"查看原图",()=>read("original"));
      function display({src,size}) {
        picture.src=src;
        picture.hidden=false;
        zoom.disabled=false;
        label.textContent=size==="original"?"原图":size==="large"?"大图":"缩略图";
      }
      zoom.disabled=picture.hidden=true;
      if(thumbs.has(item))display(thumbs.get(item));
      const viewer=pictureLoad=new AbortController();
      let loading;
      async function read(size) {
        loading?.abort();
        const controller=loading=new AbortController();
        viewer.signal.addEventListener("abort",()=>controller.abort(),{once:true});
        status.hidden=false;
        status.textContent=size==="original"?"正在载入原图…":"正在载入大图…";
        original.disabled=size==="original";
        try {
          const result=await image(item,size,controller.signal);
          if(!active() || controller.signal.aborted)return;
          display(result);
          // Keep this image alive while a higher-resolution one is requested.
          loading=null;
          status.hidden=true;
          original.hidden=size==="original";
        }catch(e) {
          if(!active() || controller.signal.aborted)return;
          original.disabled=false;
          if(picture.hidden && thumbs.has(item))display(thumbs.get(item));
          status.textContent=describe(e);
          action(status,"重试",()=>read(size));
        }
      }
      read("large");
      let x,y;
      stage.ontouchstart=e=>{x=y=null;if(e.touches.length===1)({clientX:x,clientY:y}=e.touches[0])};
      stage.ontouchend=e=>{
        if(x===null || stage.classList.contains("zoomed") || e.touches.length)return;
        const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
        if(Math.abs(dx)>Math.max(55,Math.abs(dy)*1.5))(dx>0?prev:next).click();
      };
    }
    box.onkeydown=e=>{
      if(e.target===picture && video)return;
      if(e.key==="ArrowLeft")prev.click();
      if(e.key==="ArrowRight")next.click();
    };
    if(!box.open)box.showModal();
  }
  box.oncancel=e=>{e.preventDefault();close()};
  function grid(parent,items,start,signal) {
    const note=add(parent,"div","","drive-progress");
    note.hidden=true;
    const el=add(parent,"div",undefined,"drive-grid");
    const queue=[],failed=[];
    let running=0;
    function pump(){
      while(running<4 && queue.length && !signal.aborted && active()){
        const task=queue.shift(),{thumb,item}=task;
        running++;
        image(item,"medium",signal).then(result=>{
          if(signal.aborted || !active())return;
          thumbs.set(item,result);
          thumb.src=result.src;
          thumb.hidden=false;
          thumb.nextSibling.hidden=true;
        }).catch(e=>{
          if(signal.aborted || !active())return;
          failed.push(task);
          thumb.nextSibling.textContent="点开查看";
          if(!note.hidden)return;
          note.hidden=false;
          note.textContent=describe(e);
          action(note,"重试缩略图",()=>{
            note.hidden=true;
            queue.push(...failed.splice(0));
            pump();
          });
        }).finally(()=>{running--;pump()});
      }
    }
    const observer=new IntersectionObserver(changes=>{
      for (const {target,isIntersecting} of changes) {
        if(!isIntersecting)continue;
        observer.unobserve(target);
        queue.push({thumb:target.firstChild,item:items[+target.dataset.index]});
      }
      pump();
    },{rootMargin:"100px"});
    const visible=items.slice(start,start+pageSize);
    signal.addEventListener("abort",()=>{
      observer.disconnect();queue.length=0;
      visible.forEach(item=>thumbs.delete(item));
      if(owner===signal)close();
    },{once:true});
    visible.forEach((item,i)=>{
      const tile=action(el,"",()=>show(items,start+i,signal),"drive-tile");
      tile.setAttribute("aria-label",(item.kind==="video"?"播放 ":"查看 ")+item.name);
      tile.dataset.index=start+i;
      const thumb=add(tile,"img");
      thumb.alt="";thumb.hidden=true;
      add(tile,"small","载入中…");
      observer.observe(tile);
      add(tile,"span",(item.kind==="video"?"▶ ":"")+item.name);
    });
  }
  return {grid,close};
}

// Both the directory view and the "choose for this album" picker use the same
// bounded list. The view state can survive a trip into a subdirectory in memory.
function directoryList(parent,rows,view,open,scanned=false) {
  const tools=add(parent,"div",undefined,"drive-filters");
  const years=add(tools,"select");
  years.setAttribute("aria-label","目录年份");
  years.add(new Option("全部年份",""));
  const values=new Set(rows.map(r=>r.year));
  for(const year of [...values].filter(Boolean).sort().reverse())years.add(new Option(year+" 年",year));
  if(values.has(""))years.add(new Option("未标年份","other"));
  years.value=view.year||"";
  const search=add(tools,"input");
  search.type="search";search.placeholder="搜日期、地点或目录";search.autocomplete="off";search.spellcheck=false;
  search.setAttribute("aria-label","查找云端目录");
  search.value=view.query||"";
  const type=add(tools,"select");
  type.hidden=!scanned;
  type.setAttribute("aria-label","影像类型");
  type.add(new Option("全部影像",""));
  type.add(new Option("含照片","photo"));
  type.add(new Option("含视频","video"));
  type.value=view.type||"";
  const list=add(parent,"div",undefined,"drive-folders");
  const controls=add(parent,"div",undefined,"drive-pager");
  function draw() {
    const found=filterDirectories(rows,view);
    const pages=Math.max(1,Math.ceil(found.length/12));
    const page=view.page=Math.min(view.page||0,pages-1);
    list.replaceChildren();
    if (!found.length) add(list,"p","未找到匹配的目录。");
    for(const row of found.slice(page*12,page*12+12)) {
      const choice=action(list,"",()=>open(row),"drive-quiet");
      const prefix=row.path.slice(0,-1).map(f=>f.name).join(" / ");
      const label=row.day?row.day.replaceAll("-","."):"";
      if(prefix || label)add(choice,"small",[prefix,label].filter(Boolean).join(" · "));
      add(choice,"b",row.title);
      if(row.photos!==undefined)add(choice,"small",row.photos+" 张 · "+row.videos+" 段");
      choice.title=row.path.map(f=>f.name).join(" / ");
    }
    list.scrollTop=0;
    controls.replaceChildren();
    function turn(delta){view.page+=delta;draw()}
    action(controls,"上一页",()=>turn(-1),"drive-quiet").disabled=!page;
    add(controls,"span",found.length+" 个目录 · "+(page+1)+" / "+pages);
    action(controls,"下一页",()=>turn(1),"drive-quiet").disabled=page+1>=pages;
  }
  search.oninput=years.onchange=type.onchange=()=>{
    Object.assign(view,{query:search.value,year:years.value,type:type.value,page:0});
    draw();
  };
  draw();
}

export function mountDrive(host,entries,access,onIndex) {
  const bar=add(host,"div",undefined,"album-line");
  const title=add(bar,"strong","云端相册 · OneDrive");
  const actions=add(bar,"div",undefined,"drive-actions");
  const status=add(host,"p","","drive-status");
  status.setAttribute("role","status");
  const panel=add(host,"div");
  let root,roots=[],available=[],catalog,views=[{},{}],expanded=false;
  const manual=new Map();
  let state={}, navigation,scan, matches=new Map(), closed=false;
  const active=()=>!closed&&access.active();
  const viewer=makeMedia(host,access,active);
  const currentUrl=new URL(location.href);
  const result=currentUrl.searchParams.get("drive");
  if(result){
    currentUrl.searchParams.delete("drive");
    history.replaceState(null,"",currentUrl);
  }
  async function request(route,body,signal){
    const response=await fetch("/api/onedrive"+route,{cache:"no-store",signal,
      ...(body?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}:{})});
    if(response.status===401||response.status===403){access.lock();throw Error()}
    const data=await response.json();
    if(!response.ok)throw Error(data.reason);
    if(!active() || signal?.aborted)throw new DOMException("","AbortError");
    return data;
  }
  function report(error) {
    if(!active() || error.name==="AbortError")return;
    status.textContent=errorText[error.message]||"暂时无法连接 OneDrive，请稍后重试。";
    if(error.message==="renew" || error.message==="client")controls(true);
  }
  function clear() {
    navigation?.abort();
    scan?.abort();
    viewer.close();
    panel.replaceChildren();
    status.textContent="";
  }
  function controls(renew=false) {
    actions.replaceChildren();
    title.textContent=state.folder?"云端相册 · "+state.folder:"云端相册 · OneDrive";
    if(!state.configured){
      action(actions,"检查连接",()=>load());
      return;
    }
    if(renew || !state.connected)action(actions,renew?"重新授权":"连接 OneDrive",connect);
    if(state.connected){
      action(actions,state.folder?"浏览相册":"选择目录",()=>state.folder?showCatalog():choose([]));
      if(state.folder)action(actions,"清点全部",census,"drive-quiet");
      action(actions,"管理",manage,"drive-quiet");
    }
  }
  async function load(message=""){
    clear();
    const controller=navigation=new AbortController();
    try{
      roots=available=[];root=catalog=null;views=[{},{}];manual.clear();
      state=await request("",null,controller.signal);
      matches.clear();onIndex(new Set());
      controls();
      status.textContent=message;
      if(!state.configured)status.textContent="正在等待微软应用注册。完成后点「检查连接」，就能前往微软授权。";
      else if(state.connected && !state.folder)choose([]);
      else if(state.folder)await indexRoot(controller.signal);
      else if(!message)status.textContent="微软将授予网盘文件只读权限并允许续期。选定目录后，只展示该目录内的影像。";
    }catch(e){
      if(controller.signal.aborted)return;
      report(e);action(actions,"重试",()=>load());
    }
  }
  async function connect(event){
    const button=event.currentTarget;
    button.disabled=true;
    status.textContent="正在前往微软授权…";
    try{
      const {authorize}=await request("/connect",{});
      const url=new URL(authorize);
      if(url.origin!=="https://login.microsoftonline.com" || url.pathname!=="/consumers/oauth2/v2.0/authorize")throw Error();
      location.assign(url.href);
    }catch(e){report(e);button.disabled=false}
  }
  function manage(){
    clear();
    const box=add(panel,"div",undefined,"drive-box");
    add(box,"p","断开会清除本站保存的微软令牌、目录选择与自动续期。网盘中的文件不受影响。");
    const line=add(box,"div",undefined,"drive-actions");
    const change=async (route,params={})=>{
      try{await request(route,params);await load()}catch(e){report(e)}
    };
    if(state.folder)action(line,"更换目录",()=>{
      if(confirm("解除当前目录绑定，重新选择相册目录？"))change("/unbind");
    });
    action(line,"更新授权",connect,"drive-quiet");
    action(line,"断开连接",()=>{
      if(confirm("清除本站的 OneDrive 授权和目录选择？"))change("/disconnect");
    },"drive-quiet");
    link(line,"在微软撤销授权 ↗","https://account.live.com/consent/Manage");
  }
  async function summary(row,signal) {
    const folders=[];
    let ticket=row?.ticket,photos=0,videos=0;
    do {
      const page=await request("/list",{ticket,summary:true},signal);
      photos+=page.photos||0; videos+=page.videos||0;
      for(const item of page.items) {
        if(item.kind==="folder")folders.push(directoryInfo([...(row?.path||[]),item]));
      }
      ticket=page.next;
    } while(ticket);
    return {folders,photos,videos};
  }
  function rematch(){
    matches=matchDirectories(entries,available);
    for(const [id,folder] of manual)matches.set(id,folder);
    onIndex(new Set(matches.keys()));
  }
  function rootRow(counts){
    return {name:state.folder,title:state.folder,path:[],year:"",day:"",...counts};
  }
  async function indexRoot(signal){
    status.textContent="正在读取首层目录…";
    const {folders,photos,videos}=await summary(null,signal);
    root=rootRow({photos,videos});
    roots=available=folders;
    rematch();
    showCatalog();
  }
  async function choose(path) {
    clear();
    const {signal}=navigation=new AbortController();
    const top=add(panel,"div",undefined,"drive-actions");
    if(path.length)action(top,"‹ 上一级",()=>choose(path.slice(0,-1)),"drive-quiet");
    add(top,"strong",["OneDrive",...path.map(row=>row.name)].join(" / "));
    if(path.length)action(top,"使用此目录",async e=>{
      const button=e.currentTarget;
      button.disabled=true;
      try {
        await request("/choose",{ticket:path.at(-1).ticket},signal);
        await load();
      } catch(error) { button.disabled=false;report(error); }
    });
    status.textContent="正在读取目录…";
    try {
      const {folders}=await summary({path,ticket:path.at(-1)?.ticket},signal);
      status.textContent="只显示文件夹。打开相册总目录后，点「使用此目录」。";
      if(folders.length)directoryList(panel,folders,{},row=>choose(row.path));
      else add(panel,"p","没有下级目录。");
    }catch(e){report(e)}
  }
  function showCatalog() {
    if(!root)return;
    clear();
    const {signal}=navigation=new AbortController();
    const top=add(panel,"div",undefined,"drive-actions");
    const all=!!catalog && expanded;
    status.textContent=(all?catalog.summary:"首层 "+roots.length+" 个目录")+" · 匹配 "+matches.size+" 册";
    if(catalog)action(top,all?"只看首层":"全部影像目录",()=>{expanded=!expanded;showCatalog()});
    if(!all && (root.photos || root.videos))action(top,"首层散图与视频",()=>open(root));
    action(top,"刷新首层",()=>load(),"drive-quiet");
    action(top,"收起",clear,"drive-quiet");
    if(!roots.length && !root.photos && !root.videos)add(panel,"p","没有可显示的相册。");
    function open(row) {
      panel.replaceChildren();
      status.textContent="";
      folderView(panel,row,signal,showCatalog);
    }
    if(all || roots.length)directoryList(panel,all?catalog.rows:roots,views[+all],open,all);
    add(panel,"small",catalog?"清点与手动关联仅本次有效。":"按日期和标题匹配。点「清点全部」可查找下层目录和视频。");
  }
  async function census(){
    clear();
    const {signal}=scan=new AbortController();
    const stop=action(panel,"停止清点",()=>{if(root)showCatalog();else load()},"drive-quiet");
    const queue=[rootRow({})],rows=[];
    let photos=0,videos=0,incomplete=0;
    try{
      for(let i=0;i<queue.length;i++){
        const row=queue[i];
        status.textContent="清点 "+(i+1)+" / "+queue.length+" 个目录 · "+photos+" 张照片 · "+videos+" 段视频";
        let counts;
        try{counts=await summary(row,signal)}
        catch(e){if(e.message==="missing" && i){incomplete++;continue}throw e}
        photos+=row.photos=counts.photos;
        videos+=row.videos=counts.videos;
        if(row.photos || row.videos)rows.push(row);
        queue.push(...counts.folders);
      }
      root=queue[0];
      available=queue.slice(1).filter(row=>row.photos!==undefined);
      roots=available.filter(row=>row.path.length===1);
      for(const [id,old] of manual){
        const found=available.find(r=>r.path.length===old.path.length && r.path.every((v,i)=>v.name===old.path[i].name));
        if(found)manual.set(id,found);else manual.delete(id);
      }
      rematch();
      catalog={rows,summary:rows.length+" 个影像目录 · "+photos+" 张照片 · "+videos+" 段视频"+
        (incomplete?" · "+incomplete+" 个目录未读":"")};
      views=[{},{}];
      expanded=true;
      showCatalog();
    }catch(e){
      report(e);
      if(!signal.aborted && root)action(panel,"返回目录",showCatalog);
    }finally{stop.remove()}
  }

  // Keep Graph pagination separate from the small, visible grid. A sparse
  // media filter may need extra metadata pages, never extra image bytes.
  function folderView(parent,initial,signal,back) {
    let listing,grid;
    const stop=()=>{listing?.abort();grid?.abort()};
    signal.addEventListener("abort",stop,{once:true});
    function visit(row) {
      stop();
      parent.replaceChildren();
      const top=add(parent,"div",undefined,"drive-actions");
      if(back)action(top,"‹ 返回目录",back,"drive-quiet");
      if(row.path.length>initial.path.length || (back && row.path.length>1)) {
        action(top,"上一级",()=>visit(directoryInfo(row.path.slice(0,-1))),"drive-quiet");
      }
      add(top,"strong",row.path.map(f=>f.name).join(" / ")||row.name);
      const select=add(top,"select");
      select.setAttribute("aria-label","按文件类型筛选");
      for(const [label,type] of [["照片与视频",""],["仅照片","photo"],["仅视频","video"]])select.add(new Option(label,type));
      const note=add(parent,"p");
      note.setAttribute("role","status");
      const sub=add(parent,"div"),tiles=add(parent,"div"),pager=add(parent,"div",undefined,"drive-pager");
      const files=[],folders=[],folderState={};
      let next=row.ticket,done=false,page=0;
      const {signal:current}=listing=new AbortController();
      const filter=()=>select.value?files.filter(f=>f.kind===select.value):files;
      async function draw() {
        grid?.abort(); tiles.replaceChildren();pager.replaceChildren();
        select.disabled=true;
        note.textContent="正在读取影像…";
        let found=filter();
        try {
          while(!done && found.length<(page+1)*pageSize){
            const res=await request("/list",{ticket:next},current);
            for(const item of res.items) {
              if(item.kind!=="folder")files.push(item);
              else if(row.path.length)folders.push(directoryInfo([...row.path,item]));
            }
            next=res.next;
            done=!next;
            found=filter();
          }
        } catch(e) {
          if(current.aborted || !active())return;
          note.textContent=errorText[e.message]||"读取失败，请稍后重试。";
          action(pager,"重试",draw);
          return;
        } finally {select.disabled=false}
        sub.replaceChildren();
        if(folders.length)directoryList(sub,folders,folderState,visit);
        if(done)page=Math.min(page,Math.max(0,Math.ceil(found.length/pageSize)-1));
        note.textContent=found.length?(done?"共 ":"已读取 ")+found.length+" 项"+(done?"":" · 翻页继续读取"):"当前目录下没有相符影像。";
        if(!found.length)return;
        grid=new AbortController();
        viewer.grid(tiles,found,page*pageSize,grid.signal);
        action(pager,"上一页",()=>{page--;draw()},"drive-quiet").disabled=page===0;
        add(pager,"span","第 "+(page+1)+" 页"+(done?" / 共 "+Math.ceil(found.length/pageSize)+" 页":""));
        action(pager,"下一页",()=>{page++;draw()},"drive-quiet").disabled=done && (page+1)*pageSize>=found.length;
      }
      select.onchange=()=>{page=0;draw()};
      draw();
    }
    visit(initial);
    return ()=>{stop();signal.removeEventListener("abort",stop)};
  }

  const ready=load(callbackText[result]||"");
  return {
    reindex:rematch,
    async gallery(parent,row,signal){
      await ready;
      if(!active() || signal.aborted || !root)return;
      const area=add(parent,"div",undefined,"drive-linked");
      let stop;
      function render(pick=false) {
        stop?.();
        area.replaceChildren();
        const folder=matches.get(row.id);
        const tools=add(area,"div",undefined,"drive-actions");
        add(tools,"small",manual.has(row.id)?"OneDrive · 本次关联":"OneDrive");
        if(pick) {
          action(tools,"取消",()=>render(),"drive-quiet");
          add(area,"p","选择本次要看的目录。离开相簿后清除关联。");
          const query=row.day.length===10 && available.some(f=>f.day===row.day)?row.day:"";
          directoryList(area,available,{query},choice=>{
            manual.set(row.id,choice);rematch();render();
          });
          return;
        }
        action(tools,folder?"切换目录":"选择云端目录",()=>render(true),"drive-quiet");
        if(manual.has(row.id))action(tools,"取消关联",()=>{manual.delete(row.id);rematch();render()},"drive-quiet");
        if(folder)stop=folderView(add(area,"div"),folder,signal);
      }
      render();
    },
    dispose(){
      closed=true;clear();matches.clear();manual.clear();
      roots=available=[];root=catalog=null;views=[{},{}];host.replaceChildren();
    }
  };
}
