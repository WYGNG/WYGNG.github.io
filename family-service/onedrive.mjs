// The GitHub owner session, private repository check and Origin check run in worker.mjs.
// Neither OAuth credentials nor Graph download URLs may leave the family service.
import {crypt,encoder,url64,random,cookie,getCookie,headers,reply,redirect} from "./vault-tools.mjs";

const authority="https://login.microsoftonline.com/consumers/oauth2/v2.0/";
const graph="https://graph.microsoft.com/v1.0";
const scope="offline_access https://graph.microsoft.com/Files.Read";
const callback="/auth/onedrive/callback";
const slot="onedrive-v1";
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const digest=async s=>url64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(s))));
const nonce=()=>url64(random(32));
class DriveError extends Error {
  constructor(reason,status=400){super(reason);this.status=status}
}
function fail(reason,status){throw new DriveError(reason,status)}
async function input(req) {
  if (req.headers.get("content-type")?.split(";")[0]!=="application/json") fail("input",415);
  if (+req.headers.get("content-length")>16384) fail("input",413);
  const value=await req.text();
  if (value.length>16384) fail("input",413);
  try {
    const obj=JSON.parse(value);
    if (obj && typeof obj==="object" && !Array.isArray(obj)) return obj;
  } catch {}
  fail("input");
}

async function exchange(app,params) {
  const res=await fetch(authority+"token",{
    method:"POST",redirect:"manual",headers:{"Content-Type":"application/x-www-form-urlencoded"},
    body:new URLSearchParams({client_id:app.clientId,client_secret:app.clientSecret,scope,...params})
  });
  const data=await res.json();
  if (!res.ok || !data.access_token) {
    if (data.error==="invalid_client") fail("client",422);
    if (data.error==="invalid_grant" || data.error==="interaction_required") fail("renew",428);
    fail("microsoft",502);
  }
  if (!data.refresh_token && !params.refresh_token) fail("renew",428);
  return {access:data.access_token,refresh:data.refresh_token||params.refresh_token,
    expires:Date.now()+1000*(Number(data.expires_in)||3000)};
}

const redirects=[301,302,303,307,308];
async function graphGet(access,url,accept="application/json") {
  if (!url.startsWith(graph+"/")) fail("path");
  const res=await fetch(url,{redirect:"manual",headers:{Authorization:"Bearer "+access,Accept:accept}});
  if (res.status===401 || res.status===403) fail("renew",428);
  if (res.status===404) fail("missing",404);
  if (res.status===429) fail("limit",429);
  if (!res.ok && !(accept==="*/*" && redirects.includes(res.status))) fail("microsoft",502);
  return res;
}

// Only a Graph-supplied CDN redirect can be used, never a URL from the browser.
// Forward the requested byte range, but no session cookies or Authorization header.
function isMediaHost(url) {
  if(url.protocol!=="https:" || url.port || url.username || url.password)return false;
  // Personal drives and migrated accounts use different thumbnail services.
  return [".1drv.com",".files.1drvusercontent.com",".storage.live.com",".onedrive.live.com",
    ".microsoftpersonalcontent.com",".sharepoint.com"].some(s=>url.hostname.endsWith(s)) ||
    /^[a-z0-9-]+-mediap\.svc\.ms$/.test(url.hostname) || url.hostname==="mediap.svc.ms";
}
async function cdn(location,range,base) {
  let url;
  try{url=new URL(location,base)}catch{fail("host",502)}
  if(!isMediaHost(url))fail("host",502);
  return fetch(url.href,{redirect:"manual",headers:range?{Range:range}:{}});
}
async function stream(req,access,target,kind,thumbnail) {
  const range=req.headers.get("Range");
  if (range && !/^bytes=(?:\d{1,16}-\d{0,16}|-\d{1,16})$/.test(range)) fail("range",416);
  let res=thumbnail ? await cdn(thumbnail,range) : await graphGet(access,target,"*/*");
  for(let i=0;i<3 && redirects.includes(res.status);i++){
    const location=res.headers.get("Location");
    await res.body?.cancel();
    if(!location)fail("host",502);
    res=await cdn(location,range,res.url||target);
  }
  let type=res.headers.get("content-type")?.split(";")[0].trim().toLowerCase()||"";
  if(type==="image/jpg")type="image/jpeg";
  // Some thumbnail responses are labelled as downloads. Never guess a type
  // from an extension or render HTML. Inspect only a bounded preview.
  if(kind==="photo" && (thumbnail || target.includes("/thumbnails/")) && res.status===200 &&
      (!type || type==="application/octet-stream") && Number(res.headers.get("Content-Length"))>0 &&
      Number(res.headers.get("Content-Length"))<=4*1024*1024) {
    const bytes=new Uint8Array(await res.arrayBuffer());
    const starts=(...sig)=>sig.every((n,i)=>n===bytes[i]);
    if(starts(255,216,255))type="image/jpeg";
    if(starts(137,80,78,71,13,10,26,10))type="image/png";
    if(starts(82,73,70,70) && String.fromCharCode(...bytes.subarray(8,12))==="WEBP")type="image/webp";
    res=new Response(bytes,{headers:res.headers});
  }
  const supported=kind==="video"?/^video\/(mp4|webm|ogg|quicktime|x-m4v|mpeg|x-msvideo)$/:
    /^image\/(jpeg|png|gif|webp|avif|heic|heif|bmp|tiff)$/;
  if (![200,206].includes(res.status) || !supported.test(type)) {
    await res.body?.cancel();
    if(res.status===429)fail("limit",429);
    if(res.status===403 || res.status===404)fail("expired",502);
    fail("media",res.status===416?416:415);
  }
  const out=new Headers({...headers,"Content-Type":type,"Cross-Origin-Resource-Policy":"same-origin",
    "Content-Security-Policy":"default-src 'none'; sandbox; frame-ancestors 'none'"});
  for(const key of ["Content-Length","Content-Range","Accept-Ranges"]) {
    if(res.headers.has(key))out.set(key,res.headers.get(key));
  }
  return new Response(res.body,{status:res.status,headers:out});
}

// Keep both lookups relative to the bound folder, including after moves.
// Never return a signed URL to the client or automatically download originals.
async function previewImage(req,access,root,path,size) {
  const thumbnails=itemUrl(root,path,"thumbnails");
  let direct;
  try {
    return await stream(req,access,thumbnails+"/0/"+size+"/content","photo");
  } catch(error) {
    if(["renew","limit","range"].includes(error.message))throw error;
    direct=error;
  }
  // Some Graph providers expose sizes only through a thumbnailSet.
  const response=await graphGet(access,thumbnails);
  const {value}=await response.json();
  if(!Array.isArray(value))throw direct;
  const choices=size==="large"?["large","medium","small"]:["medium","small","large"];
  for(const variant of choices) {
    const href=value.find(set=>typeof set?.[variant]?.url==="string")?.[variant].url;
    if(!href)continue;
    const res=await stream(req,access,thumbnails,"photo",href);
    res.headers.set("X-Preview-Size",variant);
    return res;
  }
  if(direct.message==="host")throw direct;
  fail("thumbnail",422);
}

function typeOf(item) {
  if (item.remoteItem || item.package || item.deleted || typeof item.name!=="string" ||
      !item.name || /[/:\\\0]/.test(item.name) || /^\.{1,2}$/.test(item.name)) return;
  if (item.folder) return "folder";
  if (!item.file) return;
  if (/\.(jpe?g|jpe|jfif|heic|heif|hif|png|gif|avif|webp|bmp|tiff?|arw|cr[23]|dng|nef|raf|orf|rw2|pef|raw)$/i.test(item.name)) return "photo";
  if (/\.(mp4|mov|m4v|webm|ogv|mkv|avi|wmv|mpe?g|mts|m2ts|3gp|flv|mxf|vob|ts)$/i.test(item.name)) return "video";
}

// Read relative to the chosen folder ID, including for previously listed items.
// Renaming or moving an item outside the folder invalidates its old relative path.
function itemUrl(root,path,suffix){
  const base=root?graph+"/me/drive/items/"+encodeURIComponent(root.id):graph+"/me/drive/root";
  return base+(path.length?":/"+path.map(encodeURIComponent).join("/")+":":"")+"/"+suffix;
}
function childrenUrl(root,path){
  return itemUrl(root,path,"children")+"?$top=100&$select=id,name,folder,file,remoteItem,package,deleted";
}

async function serve(req,env,readApp) {
  const url=new URL(req.url), route=url.pathname;
  // The OAuth callback is a top-level navigation from Microsoft. All other
  // requests must come from the family origin, including video byte ranges.
  const site=req.headers.get("Sec-Fetch-Site");
  if (route!==callback && site && site!=="same-origin") fail("origin",403);
  const storage=env.DRIVE_STORE;
  if (!storage) fail("unavailable",503);
  const raw=await storage.get(slot);
  const open=value=>crypt(env.DATA_KEY,slot,value,true);
  const data=raw ? await open(raw) : {};
  // A late token refresh or callback must never undo a disconnect / new binding.
  async function replace(record) {
    const sealed=await crypt(env.DATA_KEY,slot,record);
    const ok=await storage.transaction(async tx=>{
      if(await tx.get(slot)!==raw)return false;
      await tx.put(slot,sealed);
      return true;
    });
    if (!ok) fail("changed",409);
  }
  async function registration(expected) {
    const app=await readApp();
    if (!app) fail("setup",424);
    if (!uuid.test(app.clientId) || typeof app.clientSecret!=="string" ||
        !/^[!-~]{8,512}$/.test(app.clientSecret) || (expected && expected!==app.clientId)) fail("client",422);
    return app;
  }
  const callbackUrl=env.ORIGIN+callback;
  const session=await digest(getCookie(req,"session"));
  const post=req.method==="POST";
  if (route===callback && !post && req.method==="GET") {
    const back=code=>redirect("/family.html?drive="+code+"#albums",cookie("msflow","",0));
    try {
      const flow=await crypt(env.SESSION_KEY,"msflow",getCookie(req,"msflow"),true);
      if(!flow || flow.expires<Date.now() || flow.session!==session || flow.state!==url.searchParams.get("state") ||
         flow.version!==(data.version||null)) return back("invalid");
      if (url.searchParams.get("error")==="access_denied") return back("cancel");
      const code=url.searchParams.get("code");
      if (!code) return back("failed");
      const grant=await exchange(await registration(flow.clientId),{grant_type:"authorization_code",code,
        redirect_uri:callbackUrl,code_verifier:flow.verifier});
      // Re-authorization always starts with a fresh folder choice, even for a different account.
      await replace({version:nonce(),clientId:flow.clientId,grant});
      return back("ready");
    } catch(e) {return back(e.message==="client"?"client":"failed")}
  }
  if(route==="/api/onedrive" && req.method==="GET"){
    const configured=!!data.grant || !!(await readApp());
    return reply({configured,connected:!!data.grant,folder:data.root?.name||null});
  }
  if (req.method==="GET" && route!=="/api/onedrive/media") fail("route",404);
  if (req.method!=="GET" && !post) fail("method",405);
  const body=post?await input(req):{};
  if (route==="/api/onedrive/connect") {
    const app=await registration();
    const state=nonce(),verifier=nonce();
    const flow=await crypt(env.SESSION_KEY,"msflow",{clientId:app.clientId,session,state,verifier,expires:Date.now()+600000,version:data.version||null});
    const params=new URLSearchParams({client_id:app.clientId,redirect_uri:callbackUrl,
      response_type:"code",response_mode:"query",scope,state,prompt:"select_account",
      code_challenge:await digest(verifier),code_challenge_method:"S256"});
    const response=reply({authorize:authority+"authorize?"+params});
    response.headers.set("Set-Cookie",cookie("msflow",flow,600));
    return response;
  }
  if (route==="/api/onedrive/disconnect") {
    // Rotate even on an empty account so an earlier in-flight callback cannot win.
    await replace({version:nonce()});
    const response=reply({disconnected:true});
    response.headers.set("Set-Cookie",cookie("msflow","",0));
    return response;
  }
  if(!data.grant)fail("renew",428);
  const purpose=slot+"/item/"+data.version;
  const seal=item=>crypt(env.SESSION_KEY,purpose,item);
  async function unpack(ticket) {
    if (typeof ticket!=="string" || !ticket || ticket.length>12000)fail("path");
    let item;
    try {item=await crypt(env.SESSION_KEY,purpose,ticket,true)} catch {fail("path")}
    if (item.session!==session)fail("path");
    return item;
  }
  const preview=route==="/api/onedrive/preview";
  const media=preview || route==="/api/onedrive/media";
  const ticket=media && !preview?url.searchParams.get("ticket"):body.ticket;
  const item=ticket ? await unpack(ticket):{path:[],kind:"folder",session};
  if (route==="/api/onedrive/choose") {
    if(data.root || !item.id || item.kind!=="folder" || !item.path.length || item.next)fail("path");
    const root={id:item.id,name:item.path.at(-1)};
    await replace({...data,version:nonce(),root});
    return reply({folder:root.name});
  }
  if (route==="/api/onedrive/unbind") {
    await replace({...data,version:nonce(),root:null});
    return reply({folder:null});
  }
  if(media) {
    if(!data.root || !["photo","video"].includes(item.kind) || post!==preview)fail("path");
  } else if (route!=="/api/onedrive/list" || item.kind!=="folder")fail("path");

  let grant=data.grant;
  if(grant.expires<Date.now()+90000) {
    grant=await exchange(await registration(data.clientId),{grant_type:"refresh_token",refresh_token:grant.refresh});
    try {await replace({...data,grant})}
    catch(e) {
      if(e.message!=="changed")throw e;
      const fresh=await storage.get(slot);
      const saved=fresh && await open(fresh);
      if(saved?.version!==data.version || !saved.grant)throw e;
      grant=saved.grant;
    }
  }
  if(media){
    const size=preview?body.size:url.searchParams.get("size");
    if(preview && size==="original" && item.kind!=="photo") fail("input");
    if(!["medium","large","original"].includes(size))fail("input");
    if(size!=="original")return previewImage(req,grant.access,data.root,item.path,size);
    return stream(req,grant.access,itemUrl(data.root,item.path,"content"),item.kind);
  }
  // A census needs only folder references and counts. Never serialize or
  // encrypt a separate media ticket for every file when just counting.
  const summary=body.summary===true && !!data.root;
  let next=item.next||childrenUrl(data.root,item.path),photos=0,videos=0;
  const items=[];
  for (let n=0;next && n<(summary?8:1);n++) {
    const response=await graphGet(grant.access,next);
    const page=await response.json();
    if (!Array.isArray(page.value))fail("microsoft",502);
    const rows=await Promise.all(page.value.flatMap(row=>{
      const kind=typeOf(row);
      if(!kind || (!data.root && (kind!=="folder" || !row.id))) return [];
      if(summary && kind!=="folder") {
        if(kind==="photo")photos++;else videos++;
        return [];
      }
      const path=[...item.path,row.name];
      return [seal({session,kind,path,...(!data.root?{id:row.id}:{})})
        .then(ticket=>({name:row.name,kind,ticket}))];
    }));
    items.push(...rows);
    next=page["@odata.nextLink"];
    if(next && (typeof next!=="string" || !next.startsWith(graph+"/") ||
        !new URL(next).pathname.endsWith("/children")))fail("path");
  }
  // Drop late results if the binding was changed while a long scan ran.
  if (summary) {
    const current=await storage.get(slot);
    if (current!==raw && (!current || (await open(current)).version!==data.version))fail("changed",409);
  }
  return reply({items,next:next?await seal({...item,next}):null,...(summary?{photos,videos}:{})});
}

export async function oneDrive(req,env,readApp){
  try{return await serve(req,env,readApp)}
  catch(e){return e instanceof DriveError ? reply({reason:e.message},e.status) : reply({reason:"microsoft"},502)}
}
