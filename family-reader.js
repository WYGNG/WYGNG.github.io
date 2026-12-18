// A single in-memory reader. Never interpret document text as HTML, execute
// embedded objects, or follow links found in the contents.
function add(parent,tag,text,cls){
  const el=document.createElement(tag);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
function button(parent,text,click){
  const el=add(parent,"button",text);
  el.type="button";
  el.onclick=click;
  return el;
}
const errors={
  stale:"阅读链接已过期或文档位置有变，请返回并刷新目录。",
  readAccess:"飞书未授予此内容的读取权限，请重新授权。",
  busy:"飞书当前请求较多，请稍后重试。",
  renew:"飞书授权已过期，请重新授权。",
  large:"文档过长，请在飞书查看全文。"
};

export function openReader(root,row,{active,lock,back,authorize,refresh}){
  const top=add(root,"div",null,"wiki-bar");
  button(top,"‹ 返回目录",back);
  const tools=add(top,"div",null,"reader-tools");
  button(tools,"刷新原文",load);
  const link=add(tools,"a","飞书原文 ↗");
  link.href=row.url;link.target="_blank";link.rel="noopener noreferrer";
  add(root,"h3",row.title);
  const article=add(root,"article");
  let controller;
  function clear(){
    controller?.abort();
    article.replaceChildren();
  }
  async function load(){
    clear();
    const {signal}=controller=new AbortController();
    const current=()=>active() && !signal.aborted;
    const notice=add(article,"p","正在读取飞书最新版…");
    notice.setAttribute("role","status");
    async function request(ticket,options={}){
      const res=await fetch("/api/feishu",{method:"POST",signal,cache:"no-store",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"read",ticket,...options})});
      if(!current())throw Error();
      if([401,403].includes(res.status)){lock();throw Error()}
      if(!res.ok)throw Error();
      if(res.headers.get("Content-Type")?.startsWith("image/")){
        const blob=await res.blob();
        if(!current())throw Error();
        const src=URL.createObjectURL(blob);
        signal.addEventListener("abort",()=>URL.revokeObjectURL(src),{once:true});
        return {src};
      }
      const data=await res.json();
      if(!current() || data.step || data.connected===false)throw Error("renew");
      if(data.issue)throw Error(data.issue);
      return data;
    }
    function failed(node,e,again){
      if(!current())return;
      node.replaceChildren();
      add(node,"p",errors[e.message]||"暂时无法读取这部分内容，可打开飞书原文。");
      if(["readAccess","renew"].includes(e.message))button(node,"重新授权",authorize);
      else if(e.message==="stale")button(node,"刷新目录",refresh);
      else if(e.message!=="large")button(node,"重试",again);
    }
    async function image(node,ticket){
      node.textContent="正在载入图片…";
      try{
        const {src}=await request(ticket);
        if(!src)throw Error();
        const img=new Image();
        img.src=src;img.alt="文档插图";
        await img.decode();
        if(!current())return;
        node.replaceChildren(img);
        img.onclick=()=>node.classList.toggle("reader-zoom");
      }catch(e){failed(node,e,()=>image(node,ticket))}
    }
    function tabs(node,items){
      const menu=add(node,"div",null,"reader-tools");
      const grid=add(node,"div");
      let index=0,sequence=0;
      async function show(row=0,col=0){
        const id=++sequence;
        for(const [i,b] of [...menu.children].entries())b.setAttribute("aria-pressed",String(i===index));
        grid.textContent="正在读取单元格…";
        try{
          const data=await request(items[index].ticket,{row,col});
          if(id!==sequence || !current())return;
          grid.replaceChildren();
          const pages=add(grid,"div",null,"reader-tools");
          button(pages,"上 50 行",()=>show(row-50,col)).disabled=row===0;
          button(pages,"下 50 行",()=>show(row+50,col)).disabled=row+50>=data.rows;
          if(data.cols>20){
            button(pages,"前 20 列",()=>show(row,col-20)).disabled=col===0;
            button(pages,"后 20 列",()=>show(row,col+20)).disabled=col+20>=data.cols;
          }
          const box=add(grid,"div",null,"reader-table");
          box.tabIndex=0;
          const table=add(box,"table");
          const header=add(add(table,"thead"),"tr");
          add(header,"th","");
          data.columns.forEach(c=>add(header,"th",c));
          const body=add(table,"tbody");
          data.cells.forEach((cells,r)=>{
            const tr=add(body,"tr");
            add(tr,"th",row+r+1);
            for(const cell of cells)add(tr,"td",cell);
          });
        }catch(e){if(id===sequence)failed(grid,e,()=>show(row,col))}
      }
      items.forEach((tab,i)=>button(menu,tab.title,()=>{index=i;show()}));
      show();
    }
    async function sheet(node,ticket){
      node.textContent="正在展开表格…";
      try{
        const data=await request(ticket);
        node.replaceChildren();
        tabs(node,data.tabs);
      }catch(e){failed(node,e,()=>sheet(node,ticket))}
    }
    function documentTree(blocks){
      const seen=new Set();
      function draw(parent,i,depth=0){
        const part=blocks[i];
        if(!part || seen.has(i) || depth>60)return;
        seen.add(i);
        const {type,text,children,ticket}=part;
        let target=parent;
        if(type==="table" && Number.isInteger(part.cols) && part.cols>0){
          const box=add(parent,"div",null,"reader-table");
          box.tabIndex=0;
          const tbody=add(add(box,"table"),"tbody");
          let tr;
          children.forEach((cell,j)=>{
            if(j%part.cols===0)tr=add(tbody,"tr");
            draw(add(tr,"td"),cell,depth+1);
          });
          return;
        }
        if(type==="image" && ticket){
          const box=add(parent,"figure");
          button(box,"查看插图",()=>image(box,ticket));
        }else if(type==="sheet" && ticket){
          const box=add(parent,"section");
          button(box,"展开内嵌表格",()=>sheet(box,ticket));
        }else if(type==="divider")add(parent,"hr");
        else if(["callout","quote_container","quote"].includes(type))target=add(parent,"blockquote");
        else if(["image","sheet","file","board","other"].includes(type) && !children.length)
          add(parent,"small","此内容请在飞书原文查看");
        if(type!=="page" && text){
          const heading=/^heading[1-9]$/.test(type);
          const tag=heading?"h"+Math.min(6,3+Number(type.at(-1))):type==="code"?"pre":"p";
          const prefix=type==="todo"?(part.done?"☑ ":"☐ "):type==="bullet"?"• ":type==="ordered"?"▸ ":"";
          add(target,tag,prefix+text);
        }
        if(children.length && ["bullet","ordered","todo"].includes(type))target=add(parent,"div",null,"reader-indent");
        children.forEach(child=>draw(target,child,depth+1));
      }
      const page=blocks.findIndex(v=>v.type==="page");
      if(page>=0)draw(article,page);
      blocks.forEach((_,i)=>draw(article,i));
      if(!article.childElementCount)add(article,"p","这篇文档暂无可显示的正文。");
    }
    try{
      const data=await request(row.ticket);
      notice.remove();
      if(data.tabs)tabs(article,data.tabs);
      else if(data.blocks)documentTree(data.blocks);
      else throw Error();
    }catch(e){failed(article,e,load)}
  }
  load();
  return clear;
}
