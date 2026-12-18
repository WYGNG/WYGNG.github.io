import {routeKey,setRouteKey} from "./amap-settings.mjs";
import {feishu} from "./feishu.mjs";
import {beijing} from "../family-calendar.js";
import {daysSince} from "../handscroll-data.js";
import {encoder,decoder,random,base64,unbase,url64,crypt,cookie,getCookie,reply,redirect} from "./vault-tools.mjs";
import {oneDrive} from "./onedrive.mjs";
import {albumId,editAlbum,photoBytes,photoLimit,validAlbumIndex} from "../album-data.js";
import {drivingRoute} from "./amap-route.mjs";
import {validPoint,isShare} from "../place-points.js";
import {attachShares,resolveShare} from "./amap-share.mjs";

// A GitHub App installed only on the private repository issues user access tokens.
const repo = "https://api.github.com/repos/WYGNG/WYGNG-private";
const owner = 36793022;
const books = ["home","records","journal","couple","reminders","homecoming","commute","albums"];
async function github(token,url,options={}) {
  return fetch(url,{redirect:"manual",...options,headers:{
    Authorization:"Bearer "+token,"User-Agent":"yugang-family",
    Accept:"application/vnd.github+json","Content-Type":"application/json",...options.headers
  }});
}
async function readSession(req,env,name) {
  try {
    const value = await crypt(env.SESSION_KEY,name,getCookie(req,name),true);
    return value.expires>Date.now() ? value : null;
  } catch { return null; }
}
// The sender never receives the vault key. Only the public point and an
// authenticated, sealed copy of the receiver's private key leave the Worker.
async function prepareImport(token,secret) {
  const url=repo+"/contents/home/import.pub";
  const existing=await github(token,url+"?ref=main");
  if(existing.ok) return reply({pending:true});
  if(existing.status!==404) return reply({},502);
  const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const point=base64(new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey)));
  const wrapped=await crypt(secret,"home-import-v1",await crypto.subtle.exportKey("jwk",pair.privateKey));
  const saved=await github(token,url,{method:"PUT",body:JSON.stringify({
    branch:"main",message:"准备加密导入",content:base64(encoder.encode(JSON.stringify({point,wrapped})))
  })});
  return saved.ok ? reply({pending:true}) : reply({},502);
}
async function readImport(secret,envelope,book) {
  const [,point,wrapped,payload]=envelope.split(".");
  const algorithm={name:"ECDH",namedCurve:"P-256"};
  const receiver=await crypto.subtle.importKey("jwk",await crypt(secret,"home-import-v1",wrapped,true),algorithm,false,["deriveBits"]);
  const sender=await crypto.subtle.importKey("raw",unbase(point),algorithm,false,[]);
  const shared=await crypto.subtle.deriveBits({name:"ECDH",public:sender},receiver,256);
  const key=await crypto.subtle.digest("SHA-256",shared);
  // The original receiver stays sealed under home-import-v1. Each transfer
  // authenticates its own destination to prevent swapping encrypted books.
  return crypt(base64(new Uint8Array(key)),book,payload,true);
}
function hasMoments(items) {
  const roles = ["love","wedding","birthdayLeft","birthdayRight"];
  const fixed = items.filter(row=>row.kind);
  return fixed.length===roles.length && roles.every(role=>fixed.some(row=>
    row.kind===role && row.title && /^\d{4}-\d{2}-\d{2}$/.test(row.day) &&
    Number.isFinite(Date.parse(row.day)) && new Date(row.day).toISOString().startsWith(row.day) &&
    (!["love","birthdayLeft"].includes(role) || row.image)
  ));
}
function archivePath(book) {
  if (book==="commute") return repo+"/contents/home/commute.enc";
  if (book==="homecoming") return repo+"/contents/home/journey.enc";
  return repo+"/contents/"+(book==="rooms" ? "home/rooms.enc" : book+"/archive.enc");
}
async function loadBook(token,secret,book) {
  const path=archivePath(book);
  const file=await github(token,path+"?ref=main");
  if(file.status===404) return ["couple","reminders","rooms","homecoming","commute","albums"].includes(book) ? reply({},404) : {items:[],sha:null};
  if(!file.ok) return reply({},502);
  const {sha,size,content}=await file.json();
  if(size>9*1024*1024 || !/^[a-f0-9]{40}$/.test(sha)) return reply({},422);
  // GitHub omits inline content above 1 MB. Fetch the same immutable blob.
  let encrypted;
  if(content) encrypted=decoder.decode(unbase(content));
  else {
    const blob=await github(token,repo+"/git/blobs/"+sha,{headers:{Accept:"application/vnd.github.raw+json"}});
    if(!blob.ok) return reply({},502);
    encrypted=await blob.text();
  }
  if(book==="home" && encrypted.startsWith("pending1.")) return reply({pending:true},428);
  const items = ["home","couple","reminders","rooms","homecoming","commute","albums"].includes(book) && encrypted.startsWith("transfer1.")
    ? await readImport(secret,encrypted,book)
    : await crypt(secret,book,encrypted,true);
  if(book==="couple" && !hasMoments(items)) return reply({},422);
  return {sha,items};
}
// Keep share imports separate from the editable archive. Neither a newly
// imported link nor a failed lookup can overwrite a manually saved point.
async function journeyWithShares(token,secret,book,ids=["start","jiuhua","wolong"]) {
  try {
    const file=await github(token,repo+"/contents/home/route-shares.enc?ref=main");
    if (!file.ok) return book;
    const {size,content}=await file.json();
    if (!content || size>8192) return book;
    const envelope=decoder.decode(unbase(content));
    if (!envelope.startsWith("transfer1.")) return book;
    const links=await readImport(secret,envelope,"route-shares");
    const missing=ids.filter(id=>book.items[id] &&
      isShare(links[id]) && !validPoint(book.items[id].point));
    const entries=await Promise.all(missing.map(async id=>({
      id,link:links[id],point:await resolveShare(links[id])
    })));
    attachShares(book.items,entries);
  } catch { /* Optional supplement. Preserve existing addresses on any failure. */ }
  return book;
}
// Resolve links only on an explicit map request. Neither the browser nor
// AMap receives another household member's trip or a postal address here.
async function locateCommute(req,token,secret) {
  if(req.method!=="POST")return reply({},405);
  if(req.headers.get("content-type")?.split(";")[0]!=="application/json")return reply({},415);
  if(Number(req.headers.get("content-length"))>128)return reply({},413);
  const text=await req.text();
  if(text.length>128)return reply({},413);
  let office,inspect;
  try{({office,inspect}=JSON.parse(text))}catch{return reply({},400)}
  if(!["mine","partner"].includes(office))return reply({},400);
  const book=await loadBook(token,secret,"commute");
  if(book instanceof Response)return book;
  const {start,[office]:work}=book.items;
  async function homePin(){
    if(validPoint(start.point))return start.point;
    const saved=await loadBook(token,secret,"homecoming");
    if(saved instanceof Response)return null;
    const {items}=await journeyWithShares(token,secret,saved,["start"]);
    return items.start?.point || items.start?.sharePoint || null;
  }
  const other=book.items[office==="mine"?"partner":"mine"];
  let matched=false;
  const [home,workPoint]=await Promise.all([homePin(), validPoint(work.point) ? work.point :
    resolveShare(work.share,other.match,test=>{matched=test(work.match)||test(work.name)})]);
  // Same-city sanity check only. Never supply a city centre as a fallback.
  const local=p=>validPoint(p) && p[0]>=120.8 && p[0]<=122.2 && p[1]>=30.6 && p[1]<=31.9 ? p : null;
  const result={start:local(home),[office]:local(workPoint)};
  if(inspect===true)result.source=!result[office]?"missing":validPoint(work.point)?"saved":matched?"matched":"position";
  return reply(result);
}
async function familyReminders(token,secret) {
  // Read-only view: include only named dates, never diary entries or portraits.
  const [family,couple]=await Promise.all(["reminders","couple"].map(book=>loadBook(token,secret,book)));
  if (family instanceof Response) return family;
  if (couple instanceof Response) return couple;
  const relatives=family.items.map(({kind,title,day,relation,calendar})=>({kind,title,day,relation,calendar}));
  const fixed=couple.items.filter(item=>item.kind).map(({kind,title,day})=>({kind,title,day}));
  return reply({items:[...relatives,...fixed]});
}
// The drawing is immutable here. Only the named room’s notes and costs may
// change. GitHub's blob SHA still guards against a concurrent update.
async function changeRoom(token,secret,input) {
  const {sha,id,changes}=input;
  if (!/^[a-f0-9]{40}$/.test(sha) || typeof id!=="string" || !changes) return reply({},400);
  const {plan,dimensions,budget,spent,status}=changes;
  if (![plan,dimensions].every(s=>typeof s==="string" && s.length<=4000) ||
      ![budget,spent].every(n=>n===null || (Number.isSafeInteger(n) && n>=0 && n<=99999999999)) ||
      !["待确认","已规划","施工中","已完成"].includes(status)) return reply({},400);
  const current=await loadBook(token,secret,"rooms");
  if (current instanceof Response) return current;
  if (current.sha!==sha) return reply({},409);
  const room=current.items.rooms.find(r=>r.id===id);
  if (!room) return reply({},404);
  Object.assign(room,{plan,dimensions,budget,spent,status});
  return current.items;
}
// Only the coordinates for explicitly selected home locations can change.
// Keep names, unit numbers and the other places from the authenticated file.
async function changePoints(token,secret,input,book) {
  const ids=book==="commute"?["start","mine","partner"]:["start","jiuhua","wolong"];
  const {sha,points}=input;
  if (typeof sha!=="string" || !/^[a-f0-9]{40}$/.test(sha) ||
      !points || typeof points!=="object" || Array.isArray(points) ||
      !Object.keys(points).length || !Object.entries(points).every(([id,p])=>
        ids.includes(id) && (p===null || validPoint(p)))) return reply({},400);
  const current=await loadBook(token,secret,book);
  if (current instanceof Response) return current;
  if (current.sha!==sha) return reply({},409);
  for (const [id,point] of Object.entries(points)) {
    const place=current.items[id];
    if (!place) return reply({},400);
    if (point===null) delete place.point;
    else place.point=point;
  }
  return current.items;
}

// Photo bundles use a separate authenticated context per album. Reading the
// timeline never downloads image contents or exposes GitHub download URLs.
async function illustratedAlbums(token) {
  const response=await github(token,repo+"/contents/albums/photos?ref=main");
  if (response.status===404) return [];
  if (!response.ok) return null;
  const files=await response.json();
  // The GitHub Contents endpoint truncates large directories.
  if (!Array.isArray(files) || files.length>=1000) return null;
  return files.filter(f=>f.type==="dir" && albumId.test(f.name)).map(f=>f.name);
}
function validPhotos(items) {
  return Array.isArray(items) && items.length<=photoLimit &&
    items.every(image=>typeof image==="string" && /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image));
}
async function albumsRequest(req,token,secret,id) {
  const book=id?"albums/photos/"+id:"albums";
  if (req.method==="GET") {
    const result=await loadBook(token,secret,book);
    if (result instanceof Response) return result;
    if (id) return validPhotos(result.items) ? reply(result) : reply({},422);
    if (!validAlbumIndex(result.items)) return reply({},422);
    const {entries,stories}=result.items;
    const illustrated=await illustratedAlbums(token).catch(()=>null);
    return reply({sha:result.sha,items:{entries,stories},illustrated});
  }
  if (req.method!=="PUT") return reply({},405);
  if (req.headers.get("Content-Type")?.split(";")[0]!=="application/json") return reply({},415);
  const limit=id?photoBytes:65536;
  if (Number(req.headers.get("Content-Length"))>limit) return reply({},413);
  const bytes=await req.arrayBuffer();
  if (bytes.byteLength>limit) return reply({},413);
  let input;
  try { input=JSON.parse(decoder.decode(bytes)); } catch { return reply({},400); }
  const sha=input?.sha;
  if (!(id && sha===null) && !(typeof sha==="string" && /^[a-f0-9]{40}$/.test(sha))) return reply({},400);
  const index=await loadBook(token,secret,"albums");
  if (index instanceof Response) return index;
  if (!validAlbumIndex(index.items)) return reply({},422);
  let items,updatedId=id;
  if (id) {
    if (!index.items.entries.some(row=>row.id===id)) return reply({},404);
    if (!validPhotos(input.items) || (!input.items.length && sha===null)) return reply({},400);
    items=input.items;
  } else {
    if (index.sha!==sha) return reply({},409);
    updatedId=editAlbum(index.items,input.id,input.changes);
    if (!updatedId) return reply({},400);
    items=index.items;
    if (encoder.encode(JSON.stringify(items)).length>photoBytes) return reply({},413);
  }
  // GitHub checks the previous blob SHA atomically, including when removing
  // the last photo. Photo changes never rewrite the text index.
  const empty=id && !items.length;
  const content=empty ? undefined : base64(encoder.encode(await crypt(secret,book,items)));
  const saved=await github(token,archivePath(book),{method:empty?"DELETE":"PUT",body:JSON.stringify({
    branch:"main",message:"更新加密卷册",sha:sha||undefined,content
  })});
  if (!saved.ok) return reply({},[409,422].includes(saved.status)?409:502);
  return reply({id:updatedId,sha:empty?null:(await saved.json()).content.sha});
}

// Only the server decrypts the app registration. Grant/refresh tokens live in
// the Durable Object and never go to GitHub, even in encrypted form.
async function privateSetting(token,env,path,purpose) {
  const file=await github(token,repo+"/contents/"+path+"?ref=main");
  if(file.status===404)return null;
  if(!file.ok)throw Error("setting");
  const {size,content}=await file.json();
  if(!content || size>8192)throw Error("setting");
  const envelope=decoder.decode(unbase(content));
  if(!envelope.startsWith("transfer1."))throw Error("setting");
  const value=await readImport(env.DATA_KEY,envelope,purpose);
  if(value.origin!==env.ORIGIN)throw Error("setting");
  return value;
}

async function handle(req,env) {
  const {pathname,origin,searchParams}=new URL(req.url);
  if(origin!==env.ORIGIN) return reply({},403);
  if(pathname==="/") return redirect("/family.html");
  if(!pathname.startsWith("/api/")&&!pathname.startsWith("/auth/")) {
    const asset = await env.ASSETS.fetch(req);
    const res = new Response(asset.body,asset);
    res.headers.set("X-Frame-Options","DENY");
    res.headers.set("Referrer-Policy","no-referrer");
    return res;
  }
  if(!["GET","POST","PUT"].includes(req.method)) return reply({},405);
  if(req.method!=="GET" && req.headers.get("Origin")!==origin) return reply({},403);
  if (!env.CLIENT_ID || !env.CLIENT_SECRET || !env.SESSION_KEY || !env.DATA_KEY ||
      env.SESSION_KEY===env.DATA_KEY) return reply({},503);
  if(pathname==="/api/session" && req.method==="GET") {
    const session=await readSession(req,env,"session");
    return reply({remaining:session ? Math.max(0,session.expires-Date.now()) : 0});
  }
  const callback = origin+"/auth/callback";
  if(pathname==="/auth/login" && req.method==="GET") {
    const book=[...books,"feishu","days"].includes(searchParams.get("book"))?searchParams.get("book"):"shelf";
    if (await readSession(req,env,"session")) return redirect("/family.html#"+book);
    const state=url64(random(32)),verifier=url64(random(32));
    const value=await crypt(env.SESSION_KEY,"flow",{state,verifier,book,expires:Date.now()+600000});
    const params=new URLSearchParams({client_id:env.CLIENT_ID,redirect_uri:callback,state,
      code_challenge:url64(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(verifier)))),
      code_challenge_method:"S256"});
    return redirect("https://github.com/login/oauth/authorize?"+params,cookie("flow",value,600));
  }
  if(pathname==="/auth/callback" && req.method==="GET") {
    const flow=await readSession(req,env,"flow");
    const code=searchParams.get("code");
    if(!flow || flow.state!==searchParams.get("state") || !code) return reply({error:"登录请求无效，请返回页面重试。"},403);
    const exchange=await fetch("https://github.com/login/oauth/access_token",{
      method:"POST",redirect:"manual",headers:{Accept:"application/json","Content-Type":"application/json"},
      body:JSON.stringify({client_id:env.CLIENT_ID,client_secret:env.CLIENT_SECRET,code,code_verifier:flow.verifier,redirect_uri:callback})
    });
    if(!exchange.ok) return reply({},403);
    const token=(await exchange.json()).access_token;
    if(!token) return reply({error:"登录失败"},403);
    const me=await github(token,"https://api.github.com/user");
    if(!me.ok || (await me.json()).id!==owner) return reply({error:"此账号无权访问。"},403);
    const session=await crypt(env.SESSION_KEY,"session",{token,expires:Date.now()+1800000});
    return redirect("/family.html#"+flow.book,cookie("session",session,1800),cookie("flow","",0));
  }
  if(pathname==="/api/logout" && req.method==="POST") {
    const response=reply({});
    response.headers.append("Set-Cookie",cookie("session","",0));
    response.headers.append("Set-Cookie",cookie("msflow","",0));
    return response;
  }
  const drive=pathname==="/api/homecoming/drive";
  if (drive && req.method!=="POST") return reply({},405);
  const configure=pathname==="/api/commute/service";
  const locate=pathname==="/api/commute/locate";
  const commuteEdit=pathname==="/api/commute/points";
  const editPoints=commuteEdit || pathname==="/api/homecoming/points";
  if (editPoints && req.method!=="PUT") return reply({},405);
  const photos=pathname.match(/^\/api\/albums\/(L[0-9]{4})\/photos$/);
  const microsoft=pathname==="/auth/onedrive/callback" || pathname==="/api/onedrive" || pathname.startsWith("/api/onedrive/");
  const wiki=pathname==="/api/feishu";
  const days=pathname==="/api/days";
  const book=photos||microsoft?"albums":(configure || locate || commuteEdit)?"commute":(editPoints || drive)?"homecoming":pathname.slice(5);
  if (!wiki && !days && !books.includes(book) && book!=="rooms") return reply({},404);
  const session=await readSession(req,env,"session");
  if(!session) return reply({},401);
  const token=session.token;
  const info=await github(token,repo);
  if(!info.ok || (await info.json()).private!==true) return reply({},403);
  const readTransfer=()=>privateSetting(token,env,"home/amap-web.enc","amap-web-import-v1");
  if (configure) return setRouteKey(req,env,readTransfer);
  if (locate) return locateCommute(req,token,env.DATA_KEY);
  if (wiki) return feishu(req,env,session);
  if (days) {
    if (req.method!=="GET") return reply({},405);
    const couple=await loadBook(token,env.DATA_KEY,"couple");
    if (couple instanceof Response) return couple;
    const {today,untilMidnight}=beijing();
    const count=daysSince(couple.items.find(row=>row.kind==="birthdayLeft").day,today);
    return count===null ? reply({},422) : reply({days:count,untilMidnight});
  }
  if (microsoft) return oneDrive(req,env,()=>privateSetting(token,env,"albums/onedrive.enc","onedrive-app-v1"));
  if (book==="albums") return albumsRequest(req,token,env.DATA_KEY,photos?.[1]);
  if (drive) {
    const key=await routeKey(env,readTransfer);
    if (!key) return reply({},404);
    if (req.headers.get("Content-Type")?.split(";")[0]!=="application/json") return reply({},415);
    if (Number(req.headers.get("Content-Length"))>512) return reply({},413);
    const bytes=await req.arrayBuffer();
    if (bytes.byteLength>512) return reply({},413);
    let input;
    try {input=JSON.parse(decoder.decode(bytes));} catch {return reply({},400);}
    const result=await drivingRoute(key,input?.points,input?.mode);
    return result.issue==="points" ? reply({},400) : reply(result);
  }
  const path=archivePath(book);
  if(book==="home" && req.method==="POST") return prepareImport(token,env.DATA_KEY);
  if(req.method==="GET") {
    if (book==="reminders") return familyReminders(token,env.DATA_KEY);
    const result=await loadBook(token,env.DATA_KEY,book);
    if (result instanceof Response) return result;
    if (["commute","homecoming"].includes(book)) {
      try {
        if(await routeKey(env,readTransfer))result.serverDriving=true;
        if(book==="commute" && env.AMAP_WEB_SERVICE_KEY)result.managedKey=true;
      } catch {
        // A temporary configuration failure must not hide addresses or trains.
        result.serviceUnavailable=true;
      }
    }
    return reply(book==="homecoming" ? await journeyWithShares(token,env.DATA_KEY,result) : result);
  }
  if(book==="reminders" || (["commute","homecoming"].includes(book) && !editPoints) || req.method!=="PUT") return reply({},405);
  if(!req.headers.get("Content-Type")?.startsWith("application/json")) return reply({},415);
  const limit=editPoints?1024:book==="rooms"?65536:6*1024*1024;
  if(Number(req.headers.get("Content-Length"))>limit) return reply({},413);
  const bytes=await req.arrayBuffer();
  if(bytes.byteLength>limit) return reply({},413);
  let input;
  try { input=JSON.parse(decoder.decode(bytes)); } catch { return reply({},400); }
  if (!input || typeof input!=="object") return reply({},400);
  const {sha}=input;
  const items=editPoints ? await changePoints(token,env.DATA_KEY,input,book)
    : book==="rooms" ? await changeRoom(token,env.DATA_KEY,input) : input.items;
  if (items instanceof Response) return items;
  if(!editPoints && book!=="rooms" && (!Array.isArray(items) || !items.every(row=>row &&
      ["title","day","body","category","image"].every(k=>typeof row[k]==="string") &&
      (!row.image || /^data:image\/(jpeg|png|webp);base64,/.test(row.image))) ||
      !(sha===null || typeof sha==="string" && /^[a-f0-9]{40}$/.test(sha)))) return reply({},400);
  if(book==="couple" && (!sha || !hasMoments(items))) return reply({},400);
  const encrypted=await crypt(env.DATA_KEY,book,items);
  const saved=await github(token,path,{method:"PUT",body:JSON.stringify({
    message:"更新加密卷册",branch:"main",sha:sha||undefined,content:base64(encoder.encode(encrypted))
  })});
  if(!saved.ok) return reply({},[409,422].includes(saved.status)?409:502);
  return reply({sha:(await saved.json()).content.sha});
}
export default {async fetch(request,env) {
  try { return await handle(request,env); }
  catch { return reply({error:"服务暂时不可用"},500); }
}};
