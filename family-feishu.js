import {openReader} from "./family-reader.js?v=2";
const kinds={docx:"文档",doc:"文档",sheet:"表格",bitable:"多维表格",mindnote:"思维导图",file:"文件",slides:"幻灯片",wiki_catalog:"目录"};
const phases={open:"服务连接",register:"创建应用",confirm:"确认应用",device:"申请授权",token:"确认授权",refresh:"更新授权",spaces:"查询知识库",nodes:"读取目录"};
const errors={
  space:"未找到唯一的 Life 知识库，请确认授权的是个人飞书账号。",
  denied:"已取消授权。",renew:"飞书授权已过期，请重新授权。",
  permission:"暂时没有读取目录的权限，请检查飞书应用授权。",
  expired:"本次确认已过期，请重新连接。",branch:"目录连接已变化，请返回顶层。",
  unavailable:"此环境未启用飞书连接。",register:"未完成应用登记，请使用个人飞书账号重试。",
  upstream:"暂时无法连接飞书。请重试，或直接前往飞书知识库。"
};
function add(parent,name,label,cls) {
  const el=document.createElement(name);
  el.textContent=label;
  if (cls) el.className=cls;
  parent.append(el);
  return el;
}
function link(parent,title,url,cls) {
  const a=add(parent,"a",title,cls);
  a.target="_blank"; a.rel="noopener noreferrer"; a.href=url;
  return a;
}
function button(parent,title,click) {
  const b=add(parent,"button",title);
  b.onclick=click;
  return b;
}
export function mountWiki(host,active,lock) {
  const head=add(host,"div","","wiki-head");
  add(head,"h2","云笺拾录");
  add(head,"p","飞书 Life　·　个人记录");
  const body=add(host,"div","","wiki-body");
  const status=add(body,"p","","wiki-status");
  status.setAttribute("role","status");
  const page=add(body,"div","");
  const path=[{title:"Life"}];
  let timer,controller,lastUrl,closeReader,resume,disposed=false;
  function disconnect() {
    if (confirm("断开后将清除本站的飞书授权和应用配置。飞书中的文档不受影响。")) load("disconnect");
  }
  function up(n) {
    resume=null;
    path.splice(n+1);
    load("open");
  }
  function connect() {
    add(page,"h3","连接个人飞书");
    add(page,"p","首次连接需在飞书确认应用和只读授权。此后打开或刷新目录会直接读取最新列表。");
    add(page,"p","连接后可查看 Life 目录，首次在站内阅读时再确认文档和表格的只读权限。本站不保存目录或正文。");
    button(page,"连接飞书",()=>load("connect"));
  }
  function wait(data) {
    const register=data.step==="register";
    if (lastUrl!==data.url) {
      lastUrl=data.url;
      page.replaceChildren();
      add(page,"h3",register?"第一步 · 创建个人飞书应用":data.reader?"确认站内阅读权限":"确认目录访问权限");
      if(register)add(page,"p","按飞书提示创建本站专用应用，完成后回到这里继续授权。");
      else if(data.reader){
        if(resume?.title)add(page,"p","《"+resume.title+"》","wiki-selection");
        add(page,"p","在飞书确认文档、插图和电子表格的只读权限。"+
          (resume?.url?"授权后回到此页，自动展开刚才选择的内容。":"授权后回到此页，点标题即可阅读。"));
      }else add(page,"p","在飞书确认读取知识库列表和目录。完成后回到这里，页面将自动载入。");
      link(page,register?"去飞书确认创建 ↗":"去飞书授权 ↗",data.url,"wiki-cta");
      button(page,"取消授权",()=>load("cancel"));
      body.scrollIntoView({block:"nearest"});
    }
    status.textContent="等待飞书确认…";
    timer=setTimeout(()=>load("check"),Math.max(1,data.wait)*1000);
  }
  // An upgraded grant invalidates all old branch handles. Keep only the
  // selected path in memory and follow fresh Life listings after approval.
  function enable(row){
    resume={parents:path.slice(1).map(p=>p.url),url:row?.url,title:row?.title};
    load("enableReader");
  }
  function enter(row){
    path.push({branch:row.branch,title:row.title,url:row.url});
    load("open");
  }
  function directory(items,canRead){
    let selected,missing=false;
    if(resume && canRead){
      const parent=resume.parents.shift();
      if(parent){
        const next=items.find(r=>r.url===parent && r.branch);
        if(next)return enter(next);
        missing=true;
      }else if(resume.url){
        selected=items.find(r=>r.url===resume.url);
        missing=!selected;
      }
    }
    resume=null;
    if(!canRead){
      const prompt=add(page,"div","","wiki-upgrade");
      add(prompt,"p","当前仅能查看目录。点文档或表格标题，按提示授权即可在这里阅读。飞书授权适用于账号可读内容，本站只读取 Life，不保存正文。");
      button(prompt,"开启站内阅读",()=>enable());
    }
    const notice=add(page,"p",missing?"原来的位置已变化，请在目录中重新选择。":"","wiki-notice");
    notice.setAttribute("role","status");
    function select(row){
      if(row.ticket)return read(row);
      if(!canRead)return enable(row);
      notice.textContent="未取得这篇内容的阅读凭证。请刷新目录重试，或点「原文」在飞书查看。";
      notice.scrollIntoView({block:"nearest"});
    }
    function read(row){
      closeReader?.();
      const oldY=scrollY;
      const reader=add(body,"div","","wiki-reader");
      page.hidden=status.hidden=true;
      function close(){
        closeReader?.();
        closeReader=null;
        reader.remove();
        page.hidden=status.hidden=false;
        scrollTo(0,oldY);
      }
      closeReader=openReader(reader,row,{
        active,lock,back:close,
        authorize:()=>{close();enable(row)},
        refresh:()=>{close();load("open")}
      });
      reader.scrollIntoView({block:"start"});
    }
    const bar=add(page,"div","","wiki-bar");
    const crumbs=add(bar,"div","","wiki-crumbs");
    path.forEach(({title},i)=>{
      if (i>0) add(crumbs,"span","／");
      if (i===path.length-1) add(crumbs,"strong",title);
      else button(crumbs,title,()=>up(i));
    });
    button(bar,"刷新目录",()=>load("open"));
    const query=add(page,"input","");
    query.type="search";query.placeholder="在本层查找";query.autocomplete="off";
    query.setAttribute("aria-label",query.placeholder);
    const list=add(page,"div","","wiki-list");
    function draw() {
      list.replaceChildren();
      const visible=items.filter(row=>row.title.toLowerCase().includes(query.value.trim().toLowerCase()));
      status.textContent=(canRead?"站内阅读　·　点标题查看正文":"Life 目录")+"　／　"+visible.length+" 项";
      if (!visible.length) add(list,"p",items.length?"没有找到相符的标题。":"此处暂无可见文档。");
      for (const row of visible) {
        const el=add(list,"div","","wiki-row");
        add(el,"small",kinds[row.type]||"文档");
        if(row.ticket || row.type==="docx" || row.type==="sheet"){
          button(el,row.title,()=>select(row)).className="wiki-title";
        }else add(el,"span",row.title,"wiki-label");
        if(row.branch)button(el,"子目录 ›",()=>enter(row));
        link(el,"原文 ↗",row.url,"wiki-source");
      }
    }
    query.oninput=draw;
    draw();
    const bottom=add(page,"div","","wiki-bar");
    link(bottom,"前往飞书知识库 ↗","https://my.feishu.cn/wiki/","wiki-source");
    button(bottom,"断开飞书",disconnect);
    if(selected)select(selected);
  }
  async function load(action) {
    if (disposed || !active()) return;
    if(["cancel","disconnect","connect"].includes(action))resume=null;
    clearTimeout(timer);
    controller?.abort();
    controller=new AbortController();
    const {signal}=controller;
    if (action!=="check") {
      page.replaceChildren();
      lastUrl="";
      status.textContent="正在连接…";
    }
    let data;
    try {
      const response=await fetch("/api/feishu",{method:"POST",cache:"no-store",signal,
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action,branch:action==="open"?path.at(-1).branch:undefined})});
      if (disposed || signal.aborted || !active()) return;
      if ([401,403].includes(response.status)) return lock();
      if (!response.ok) throw Error();
      data=await response.json();
    } catch { data={issue:"upstream"}; }
    if (disposed || signal.aborted || !active()) return;
    if (data.step) return wait(data);
    page.replaceChildren();
    status.textContent="";
    if (action!=="open") path.splice(1);
    if (data.issue) {
      if(data.issue!=="upstream")resume=null;
      const phase=Object.hasOwn(phases,data.phase)?phases[data.phase]:"";
      status.textContent=phase ? "飞书"+phase+"暂未成功，请稍后重试。" : errors[data.issue]||errors.upstream;
      if (data.issue==="upstream") button(page,"重试",()=>load(action==="disconnect"?"open":action));
      button(page,"返回顶层",()=>up(0));
      button(page,"重新连接",()=>load("connect"));
      button(page,"取消授权",()=>load("cancel"));
    } else if (data.items) directory(data.items,data.reader);
    else connect();
  }
  load("open");
  return ()=>{disposed=true;resume=null;closeReader?.();clearTimeout(timer);controller?.abort();path.length=0;host.replaceChildren()};
}
