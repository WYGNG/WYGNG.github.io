// Feishu's app registration and OAuth device flows run entirely in the family
// service. Reading content is a separate opt-in. Nothing is indexed or saved.
import {readLife,readerTicket,localNode} from "./feishu-reader.mjs";
import {crypt,encoder,reply,url64} from "./vault-tools.mjs";

const slot="feishu-wiki-v1";
const accounts="https://accounts.feishu.cn/oauth/";
const spaces="https://open.feishu.cn/open-apis/wiki/v2/spaces";
const scopes="wiki:space:retrieve wiki:node:retrieve offline_access";
const readerScopes=scopes+" docx:document:readonly docs:document.media:download sheets:spreadsheet.meta:read sheets:spreadsheet:read";
const validId=s=>typeof s==="string" && /^[a-zA-Z0-9_-]{1,190}$/.test(s);
const issue=reason=>reply({issue:reason});
const fingerprint=async s=>url64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(s))));

// The deployed Workers compatibility date rejects redirect:"error" before
// making a request. Fail closed on any redirect without forwarding credentials.
async function direct(url,options) {
  const response=await fetch(url,{...options,redirect:"manual"});
  if(response.status>=300 && response.status<400) {
    await response.body?.cancel();
    throw Error("redirect");
  }
  return response;
}

async function oauth(path,form,headers={}) {
  const response=await direct(accounts+path,{
    method:"POST",signal:AbortSignal.timeout(15000),
    headers:{"Content-Type":"application/x-www-form-urlencoded",...headers},
    body:new URLSearchParams(form)
  });
  const data=await response.json();
  if (!response.ok && !data.error) throw Error();
  return data;
}

async function begin(app,session,reader=false) {
  const params=app ? await oauth("v1/device_authorization",{
    client_id:app.id,scope:reader?readerScopes:scopes
  },{Authorization:"Basic "+btoa(app.id+":"+app.secret)}) : await oauth("v1/app/registration",{
    action:"begin",archetype:"PersonalAgent",auth_method:"client_secret",request_user_info:"open_id tenant_brand"
  });
  if (!params.device_code || !params.user_code) throw Error();
  const url=new URL(app ? params.verification_uri_complete || params.verification_uri : "https://open.feishu.cn/page/cli");
  if (app && (url.origin!=="https://accounts.feishu.cn" || url.pathname!=="/oauth/v1/device/verify")) throw Error();
  if (!app || !params.verification_uri_complete) url.searchParams.set("user_code",params.user_code);
  const interval=Math.min(60,Math.max(5,Number(params.interval)||5));
  return {session,reader,device:params.device_code,url:url.href,step:app?"access":"register",interval,
    next:Date.now()+interval*1000,expires:Date.now()+Math.min(900,Number(params.expire_in || params.expires_in)||600)*1000};
}
function pending(flow) {
  return reply({step:flow.step,reader:!!flow.reader,url:flow.url,wait:Math.max(1,Math.ceil((flow.next-Date.now())/1000))});
}

async function exchange(app,form) {
  const v=await oauth("v3/token",{...form,client_id:app.id,client_secret:app.secret});
  if (v.error) return {error:v.error};
  if (!v.access_token || v.token_type && v.token_type.toLowerCase()!=="bearer") throw Error();
  return {access:v.access_token,refresh:v.refresh_token||form.refresh_token,expires:Date.now()+(Number(v.expires_in)||7200)*1000};
}

async function list(access,space,parent) {
  const url=new URL(space ? spaces+"/"+space+"/nodes" : spaces);
  url.searchParams.set("page_size","50");
  if (parent) url.searchParams.set("parent_node_token",parent);
  const all=[];
  for (let n=0;n<20;n++) {
    const res=await direct(url.href,{cache:"no-store",signal:AbortSignal.timeout(14000),
      headers:{Authorization:"Bearer "+access}});
    const {code,data}=await res.json();
    if (res.status===401 || [99991663,99991668,99991677].includes(code)) return {issue:"renew"};
    if (res.status===403 || code===99991672) return {issue:"permission"};
    if (!res.ok || code!==0 || !Array.isArray(data?.items)) throw Error();
    all.push(...data.items);
    if (!data.has_more) return {items:all};
    if (!data.page_token || data.page_token===url.searchParams.get("page_token")) throw Error();
    url.searchParams.set("page_token",data.page_token);
  }
  throw Error();
}

// A caller can only expand a node returned by this binding. Do not accept
// arbitrary Wiki URLs, space IDs, document tokens or shortcuts from another space.
async function directory(env,record,ticket,sid) {
  const {space,grant}=record;
  const context=slot+"-branch-"+record.binding;
  let parent="";
  if (ticket!==undefined) {
    if (typeof ticket!=="string" || ticket.length>1024) return issue("branch");
    try { parent=await crypt(env.DATA_KEY,context,ticket,true); } catch { return issue("branch"); }
    if (!validId(parent)) return issue("branch");
  }
  const result=await list(grant.access,space,parent);
  if (result.issue) return issue(result.issue);
  const items=[];
  for (const row of result.items) {
    if(!localNode(row,space,parent))continue;
    items.push({title:String(row.title||"未命名文档").slice(0,512),type:row.obj_type,
      url:"https://my.feishu.cn/wiki/"+row.node_token,
      ticket:record.reader ? await readerTicket(env,record,sid,row,parent) : null,
      branch:row.has_child ? await crypt(env.DATA_KEY,context,row.node_token) : null});
  }
  return reply({items,reader:!!record.reader});
}

export async function feishu(req,env,session) {
  if (req.method!=="POST") return reply({},405);
  if (req.headers.get("Content-Type")?.split(";")[0]!=="application/json") return reply({},415);
  if (Number(req.headers.get("Content-Length"))>2048) return reply({},413);
  const text=await req.text();
  if (text.length>2048) return reply({},413);
  let input;
  try { input=JSON.parse(text); } catch { return reply({},400); }
  if (!["open","connect","check","disconnect","read","enableReader","cancel"].includes(input?.action)) return reply({},400);
  const store=env.DRIVE_STORE;
  if (!store) return issue("unavailable");
  let phase="open";
  try {
    let previous=await store.get(slot);
    const state=previous ? await crypt(env.DATA_KEY,slot,previous,true) : {};
    const sid=await fingerprint(session.token+"|"+session.expires);
    // Never resurrect credentials after a concurrent disconnect or a new login.
    async function save() {
      const value=await crypt(env.DATA_KEY,slot,state);
      const ok=await store.transaction(async tx=>{
        if ((await tx.get(slot))!==previous) return false;
        await tx.put(slot,value);
        return true;
      });
      if (!ok) throw Error();
      previous=value;
    }
    if (input.action==="disconnect") {
      await store.delete(slot);
      return reply({connected:false});
    }
    if(input.action==="cancel" && state.flow?.session===sid){
      delete state.flow;
      await save();
    }
    if(input.action==="enableReader" && (!state.app || !state.grant))return issue("renew");
    if (input.action==="connect" || input.action==="enableReader") {
      if (state.flow?.session===sid && state.flow.expires>Date.now()) return pending(state.flow);
      phase=state.app?"device":"register";
      state.flow=await begin(state.app,sid,input.action==="enableReader" || !!state.reader);
      await save();
      return pending(state.flow);
    }
    if (input.action==="check") {
      const f=state.flow;
      if (!f || f.session!==sid || Date.now()>=f.expires) return issue("expired");
      if (Date.now()<f.next) return pending(f);
      f.next=Date.now()+f.interval*1000;
      await save();
      const register=f.step==="register";
      phase=register?"confirm":"token";
      const v=register ? await oauth("v1/app/registration",{action:"poll",device_code:f.device}) :
        await exchange(state.app,{grant_type:"urn:ietf:params:oauth:grant-type:device_code",device_code:f.device});
      if (v.error==="authorization_pending" || v.error==="slow_down") {
        if (v.error==="slow_down") {
          f.interval=Math.min(f.interval+5,60);
          f.next=Date.now()+f.interval*1000;
          await save();
        }
        return pending(f);
      }
      delete state.flow;
      if (v.error) { await save(); return issue(v.error==="access_denied"?"denied":"expired"); }
      if (register) {
        if (!v.client_id || !v.client_secret || v.user_info?.tenant_brand && v.user_info.tenant_brand!=="feishu") {
          await save();
          return issue("register");
        }
        state.app={id:v.client_id,secret:v.client_secret};
        await save();
        phase="device";
        state.flow=await begin(state.app,sid,input.action==="enableReader" || !!state.reader);
        await save();
        return pending(state.flow);
      }
      state.grant=v;
      state.reader=!!f.reader;
      delete state.space;
      state.binding=crypto.randomUUID();
      await save();
    }
    if (state.flow?.session===sid && Date.now()<state.flow.expires) return pending(state.flow);
    if (!state.grant) return reply({connected:false,registered:!!state.app});
    if (Date.now()+90000>=state.grant.expires) {
      if (!state.grant.refresh) return issue("renew");
      phase="refresh";
      const grant=await exchange(state.app,{grant_type:"refresh_token",refresh_token:state.grant.refresh});
      if (grant.error) return issue("renew");
      state.grant=grant;
      await save();
    }
    if (!state.space) {
      phase="spaces";
      const result=await list(state.grant.access);
      if (result.issue) return issue(result.issue);
      const choices=result.items.filter(r=>/^(?:hi\s+)?life$/i.test(r.name?.trim()) && validId(r.space_id));
      if (choices.length!==1) return issue("space");
      state.space=choices[0].space_id;
      await save();
    }
    const reading=input.action==="read";
    phase=reading?"article":"nodes";
    const result=reading?await readLife(input,env,state,sid,list,direct):await directory(env,state,input.branch,sid);
    if ((await store.get(slot))!==previous || session.expires<=Date.now()) return issue("expired");
    return result;
  } catch { return reply({issue:"upstream",phase}); }
}
