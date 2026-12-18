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
const normalize=s=>String(s).normalize("NFC").trim().toLowerCase();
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
function mediaUrl(item,size){
  return "/api/onedrive/media?"+new URLSearchParams({ticket:item.ticket,size});
}
function stopVideo(parent) {
  for(const el of parent.querySelectorAll("video")){
    el.pause();el.removeAttribute("src");el.load();
  }
}
function mediaGrid(parent,items,open) {
  const grid=add(parent,"div",undefined,"drive-grid");
  items.forEach((item,i)=>{
    const tile=action(grid,"",()=>open(items,i),"drive-tile");
    tile.setAttribute("aria-label",(item.kind==="video"?"播放 ":"查看 ")+item.name);
    const thumb=add(tile,"img");
    thumb.loading="lazy";
    thumb.alt="";
    thumb.onerror=()=>{thumb.hidden=true};
    thumb.src=mediaUrl(item,"medium");
    add(tile,"span",(item.kind==="video"?"▶ ":"")+item.name);
  });
}
function makeViewer(host) {
  const box=add(host,"dialog",undefined,"drive-viewer");
  box.setAttribute("aria-label","云端影像");
  const close=()=>{
    stopVideo(box);
    if(box.open)box.close();
    box.replaceChildren();
    box.onkeydown=null;
  };
  box.oncancel=e=>{e.preventDefault();close()};
  function show(items,pos){
    stopVideo(box);
    box.replaceChildren();
    const item=items[pos], video=item.kind==="video";
    const bar=add(box,"div",undefined,"album-line");
    add(bar,"span",(pos+1)+" / "+items.length);
    action(bar,"关闭 ×",close);
    const stage=add(box,"div",undefined,"drive-stage");
    const picture=add(stage,video?"video":"img");
    const status=add(stage,"p","正在载入…");
    if(video){
      picture.controls=true;
      picture.playsInline=true;
      picture.autoplay=true;
      picture.onloadeddata=()=>status.hidden=true;
    }else{
      picture.alt=item.name;
      picture.onload=()=>status.hidden=true;
    }
    picture.onerror=()=>{status.hidden=false;status.textContent="预览失败，请检查登录状态或文件格式。"};
    picture.src=mediaUrl(item,video?"original":"large");
    const bottom=add(box,"div",undefined,"album-line");
    action(bottom,"‹ 上一张",()=>show(items,pos-1)).disabled=pos===0;
    add(bottom,"span",item.name);
    action(bottom,"下一张 ›",()=>show(items,pos+1)).disabled=pos===items.length-1;
    if(!video)action(bottom,"查看原图",e=>{
      status.hidden=false;status.textContent="正在载入原图…";
      picture.src=mediaUrl(item,"original");e.currentTarget.remove();
    });
    box.onkeydown=e=>{
      if(e.target===picture && video)return;
      if(e.key==="ArrowLeft" && pos>0)show(items,pos-1);
      if(e.key==="ArrowRight" && pos+1<items.length)show(items,pos+1);
    };
    if(!box.open)box.showModal();
  }
  return {show,close};
}

export function mountDrive(host,entries,access,onIndex) {
  const bar=add(host,"div",undefined,"album-line");
  const title=add(bar,"strong","云端相册 · OneDrive");
  const actions=add(bar,"div",undefined,"drive-actions");
  const status=add(host,"p","","drive-status");
  status.setAttribute("role","status");
  const panel=add(host,"div");
  const viewer=makeViewer(host);
  let state={}, navigation,scan, matches=new Map(), closed=false;
  const active=()=>!closed&&access.active();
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
      action(actions,state.folder?"浏览相册":"选择目录",()=>browse([]));
      if(state.folder)action(actions,"清点全部",census,"drive-quiet");
      action(actions,"管理",manage,"drive-quiet");
    }
  }
  async function load(message=""){
    clear();
    const controller=navigation=new AbortController();
    try{
      state=await request("",null,controller.signal);
      matches.clear();onIndex(new Set());
      controls();
      status.textContent=message;
      if(!state.configured)status.textContent="正在等待微软应用注册。完成后点「检查连接」，就能前往微软授权。";
      else if(state.connected && !state.folder)browse([]);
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
  async function list(folder,signal){
    const rows=[];
    let ticket=folder?.ticket;
    do{
      const page=await request("/list",{ticket},signal);
      rows.push(...page.items);
      ticket=page.next;
    }while(ticket);
    return rows;
  }
  function match(folders){
    const byName=new Map();
    for(const row of folders){
      const key=normalize(row.name);
      byName.set(key,byName.has(key)?null:row);
    }
    matches=new Map();
    const owners=new Map();
    for(const entry of entries){
      const key=normalize(entry.folder||entry.title);
      owners.set(key,owners.has(key)?null:entry.id);
    }
    for(const [key,id] of owners){
      const folder=byName.get(key);
      if(folder && id)matches.set(id,folder);
    }
    onIndex(new Set(matches.keys()));
  }
  async function indexRoot(signal){
    const rows=await list(null,signal);
    const folders=rows.filter(item=>item.kind==="folder");
    match(folders);
    status.textContent="首层 "+folders.length+" 个目录，匹配 "+matches.size+" 册。清点全部可查找下层相册。";
  }
  async function browse(path){
    clear();
    const controller=navigation=new AbortController();
    const top=add(panel,"div",undefined,"drive-actions");
    if(path.length)action(top,"‹ 上一级",()=>browse(path.slice(0,-1)),"drive-quiet");
    add(top,"strong",[state.folder||"OneDrive",...path.map(row=>row.name)].join(" / "));
    action(top,"收起",clear,"drive-quiet");
    if(!state.folder && path.length){
      action(top,"使用此目录",async e=>{
        e.currentTarget.disabled=true;
        try{
          await request("/choose",{ticket:path.at(-1).ticket},controller.signal);
          await load();
        }catch(error){report(error)}
      });
    }
    status.textContent="正在读取目录…";
    try{
      const rows=await list(path.at(-1),controller.signal);
      const folders=rows.filter(row=>row.kind==="folder"), media=rows.filter(row=>row.kind!=="folder");
      status.textContent=state.folder?folders.length+" 个子目录 · "+media.length+" 个影像文件":
        "仅列出文件夹。打开相册总目录后，点「使用此目录」。";
      if(!rows.length)add(panel,"p",state.folder?"该目录下没有可展示的内容。":"没有下级目录。");
      directoryList(folders.map(item=>({path:[...path,item]})));
      if(media.length)mediaGrid(panel,media,viewer.show);
    }catch(e){report(e)}
  }
  function directoryList(folders){
    if(!folders.length)return;
    const search=add(panel,"input");
    search.type="search";search.placeholder="查找目录";search.autocomplete="off";search.spellcheck=false;
    search.setAttribute("aria-label","查找云端目录");
    const items=add(panel,"div",undefined,"drive-folders");
    function filter(){
      items.replaceChildren();
      for(const row of folders){
        const name=row.path.map(item=>item.name).join(" / ")||state.folder;
        if(!normalize(name).includes(normalize(search.value)))continue;
        const button=action(items,name,()=>browse(row.path),"drive-quiet");
        if(row.count)add(button,"small",row.count);
      }
    }
    search.oninput=filter;
    filter();
  }
  async function census(){
    clear();
    const controller=scan=new AbortController();
    const stop=action(panel,"停止清点",()=>controller.abort(),"drive-quiet");
    const queue=[[]],folders=[];
    let photos=0,videos=0,incomplete=0;
    try{
      for(let i=0;i<queue.length;i++){
        const path=queue[i];
        status.textContent="正在清点第 "+(i+1)+" 个目录 · "+photos+" 张照片 · "+videos+" 段视频";
        let rows;
        try{rows=await list(path.at(-1),controller.signal)}
        catch(e){if(e.message==="missing"){incomplete++;continue}throw e}
        const p=rows.filter(r=>r.kind==="photo").length,v=rows.filter(r=>r.kind==="video").length;
        photos+=p;videos+=v;
        if(p+v)folders.push({name:path.at(-1)?.name||state.folder,ticket:path.at(-1)?.ticket,path,count:p+" 张 · "+v+" 段"});
        for(const item of rows)if(item.kind==="folder")queue.push([...path,item]);
      }
      match(folders);
      status.textContent=folders.length+" 个影像目录 · "+photos+" 张照片 · "+videos+" 段视频 · 匹配 "+matches.size+" 册"+
        (incomplete?" · "+incomplete+" 个目录未读，结果不完整":"");
      add(panel,"small","按文件扩展名统计，每个文件计一次。本次匹配只在当前页面有效。");
      directoryList(folders);
    }catch(e){
      if(controller.signal.aborted && scan===controller && stop.isConnected)status.textContent="已停止清点。";
      else report(e);
    }finally{stop.remove()}
  }
  load(callbackText[result]||"");
  return {
    gallery(parent,row,signal){
      const folder=matches.get(row.id);
      if(!folder)return;
      const area=add(parent,"div",undefined,"drive-linked");
      const info=add(area,"p","正在读取 OneDrive 影像…");
      list(folder,signal).then(items=>{
        const media=items.filter(r=>r.kind!=="folder");
        info.textContent="OneDrive · "+media.length+" 个影像文件";
        if(media.length)mediaGrid(area,media,viewer.show);
      }).catch(()=>{if(!signal.aborted)info.textContent="云端目录暂时无法读取，请回到相簿刷新授权。"});
    },
    dispose(){
      closed=true;clear();matches.clear();host.replaceChildren();
    }
  };
}
