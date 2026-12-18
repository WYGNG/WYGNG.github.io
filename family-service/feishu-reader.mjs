import {crypt,reply,headers} from "./vault-tools.mjs";

// No raw Wiki/object/media IDs in client input. A sealed handle binds one
// selected Life node to one owner session and connection for ten minutes.
const valid=s=>typeof s==="string" && /^[a-zA-Z0-9_-]{1,190}$/.test(s);
const supported=new Set(["docx","sheet"]);
export function localNode(row,space,parent){
  return row?.space_id===space && (!row.origin_space_id || row.origin_space_id===space) &&
    row.node_type!=="shortcut" && (row.parent_node_token||"")===parent && valid(row.node_token);
}
export function readerTicket(env,state,sid,row,parent) {
  if(!supported.has(row.obj_type) || !valid(row.obj_token))return null;
  return crypt(env.SESSION_KEY,"life/"+state.binding+"/"+sid,{
    node:row.node_token,parent,type:row.obj_type,id:row.obj_token,expires:Date.now()+600000
  });
}
const error=issue=>reply({issue});
const contentKeys=["text","heading1","heading2","heading3","heading4","heading5","heading6","heading7",
  "heading8","heading9","bullet","ordered","code","quote","todo","equation","callout","grid","grid_column",
  "table","table_cell","quote_container","divider","image","sheet","board","file","view"];
function plain(item){
  if(typeof item==="string" || typeof item==="number" || typeof item==="boolean")return String(item);
  if(Array.isArray(item))return item.map(plain).join("");
  const text=item?.text_run?.content ?? item?.equation?.content ?? item?.mention_doc?.title ?? item?.text ?? item?.value;
  if(typeof text==="string" || typeof text==="number")return String(text);
  return item?.mention_user?"@成员":"";
}
function column(n) {
  let s="";
  for(n++;n>0;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;
  return s;
}
const offset=(v,max)=>Number.isSafeInteger(v) && v>=0 && v<max;

// Only follow explicit Feishu image and sheet blocks. Ignore links, embeds,
// attachment URLs, mentions and references supplied by the browser.
export async function readLife(input,env,state,sid,list,direct){
  if(!state.reader)return error("readAccess");
  const purpose="life/"+state.binding+"/"+sid;
  let ref;
  if(typeof input.ticket!=="string" || input.ticket.length>1800)return error("stale");
  try{ref=await crypt(env.SESSION_KEY,purpose,input.ticket,true)}catch{return error("stale")}
  if(ref.expires<=Date.now() || !valid(ref.node) || !valid(ref.id) || !supported.has(ref.type))return error("stale");
  // Re-check membership on every read. A move out of Life invalidates the
  // handle even before it expires, including handles for images and tabs.
  const {access}=state.grant;
  const listing=await list(access,state.space,ref.parent);
  if(listing.issue)return error(listing.issue);
  if(!listing.items.some(row=>localNode(row,state.space,ref.parent) && row.node_token===ref.node &&
    row.obj_token===ref.id && row.obj_type===ref.type))return error("stale");
  const seal=part=>crypt(env.SESSION_KEY,purpose,{...ref,...part});
  async function get(path){
    const res=await direct("https://open.feishu.cn/open-apis/"+path,{
      headers:{Authorization:"Bearer "+access},cache:"no-store",signal:AbortSignal.timeout(16000)
    });
    if(res.status===401)throw Error("renew");
    if(res.status===403)throw Error("readAccess");
    if(res.status===429)throw Error("busy");
    return res;
  }
  async function data(path){
    const res=await get(path);
    const json=await res.json();
    if([99991663,99991668,99991677].includes(json.code))throw Error("renew");
    if([99991672,99991679].includes(json.code))throw Error("readAccess");
    if(!res.ok || json.code!==0 || !json.data)throw Error("article");
    return json.data;
  }
  try{
    if(ref.image){
      if(!valid(ref.image) || ref.type!=="docx")return error("stale");
      const res=await get("drive/v1/medias/"+ref.image+"/download");
      const mime=res.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase();
      if(!res.ok || !/^image\/(jpeg|png|gif|webp|avif|bmp)$/.test(mime)){
        await res.body?.cancel();
        return error("article");
      }
      return new Response(res.body,{headers:{...headers,"Content-Type":mime,
        "Content-Security-Policy":"default-src 'none'; sandbox","Cross-Origin-Resource-Policy":"same-origin"}});
    }
    if(ref.tab){
      if(!valid(ref.tab) || !valid(ref.book))return error("stale");
      const row=input.row??0,col=input.col??0;
      if(!offset(row,ref.rows) || !offset(col,ref.cols))return error("stale");
      const end=Math.min(row+50,ref.rows),right=Math.min(col+20,ref.cols);
      const range=ref.tab+"!"+column(col)+(row+1)+":"+column(right-1)+end;
      const result=await data("sheets/v2/spreadsheets/"+ref.book+"/values/"+range+"?valueRenderOption=FormattedValue");
      if(result.spreadsheetToken!==ref.book || !result.valueRange?.range?.startsWith(ref.tab+"!"))return error("stale");
      const values=result.valueRange.values||[];
      const cells=Array.from({length:end-row},(_,r)=>Array.from({length:right-col},(_,c)=>plain(values[r]?.[c])));
      const columns=Array.from({length:right-col},(_,c)=>column(col+c));
      return reply({cells,columns,row,col,rows:ref.rows,cols:ref.cols});
    }
    if(ref.type==="sheet" || ref.embedded){
      const book=ref.embedded?.book || ref.id;
      if(!valid(book))return error("stale");
      const result=await data("sheets/v3/spreadsheets/"+book+"/sheets/query");
      const tabs=[];
      for(const tab of result.sheets||[]){
        if(!valid(tab.sheet_id) || tab.hidden || ref.embedded && tab.sheet_id!==ref.embedded.tab)continue;
        const rows=Number(tab.grid_properties?.row_count),cols=Number(tab.grid_properties?.column_count);
        if(!offset(0,rows) || !offset(0,cols) || rows>10000000 || cols>20000)continue;
        tabs.push({title:tab.title||"工作表",ticket:await seal({tab:tab.sheet_id,book,rows,cols})});
      }
      return tabs.length?reply({tabs}):error("article");
    }
    const raw=[],indices=new Map();
    const url=new URLSearchParams({page_size:"500",document_revision_id:"-1"});
    for(let n=0;n<10;n++){
      const result=await data("docx/v1/documents/"+ref.id+"/blocks?"+url);
      if(!Array.isArray(result.items))return error("article");
      for(const block of result.items){
        if(!valid(block.block_id) || indices.has(block.block_id))return error("article");
        indices.set(block.block_id,raw.length);
        raw.push(block);
      }
      if(!result.has_more)break;
      if(!result.page_token || n===9)return error("large");
      url.set("page_token",result.page_token);
    }
    const blocks=[];
    for(const block of raw){
      const type=block.block_type===1?"page":contentKeys.find(name=>block[name])||"other";
      const field=block[type];
      const item={type,children:(block.children||[]).map(id=>indices.get(id)).filter(Number.isInteger)};
      if(Array.isArray(field?.elements))item.text=plain(field.elements);
      if(type==="todo")item.done=field.style?.done===true;
      if(type==="table")item.cols=field.property?.column_size;
      if(type==="image" && valid(field.token))item.ticket=await seal({image:field.token});
      if(type==="sheet" && typeof field.token==="string"){
        const i=field.token.lastIndexOf("_"),book=field.token.slice(0,i),tab=field.token.slice(i+1);
        if(i>0 && valid(book) && valid(tab))item.ticket=await seal({embedded:{book,tab}});
      }
      blocks.push(item);
    }
    return reply({blocks});
  }catch(e){
    return error(["busy","renew","readAccess"].includes(e.message)?e.message:"article");
  }
}
