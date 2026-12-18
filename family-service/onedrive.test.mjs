import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import {sealApp,prepare} from "./prepare-onedrive.mjs";
import {mkdtemp,mkdir,writeFile,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {crypt,base64,random,cookie} from "./vault-tools.mjs";

const origin="https://family.test";
const graph="https://graph.microsoft.com/v1.0";
const app={clientId:"bdbb0b30-ef40-4141-9196-885e5510ae7b",clientSecret:"only-for-fixtures"};
const folder=(id,name)=>({id,name,folder:{childCount:2}});
const image=name=>({id:"img",name,file:{mimeType:"image/jpeg"}});
const json=async res=>{assert.equal(res.status,200);return res.json()};

async function fixture(t){
  const state=new Map();
  const store={get:async k=>state.get(k),put:async(k,v)=>state.set(k,v),
    delete:async k=>state.delete(k),transaction:fn=>fn(store)};
  const env={CLIENT_ID:"github",CLIENT_SECRET:"fixture",ORIGIN:origin,DRIVE_STORE:store,
    SESSION_KEY:base64(random(32)),DATA_KEY:base64(random(32))};
  const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const receiver={point:base64(new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey))),
    wrapped:await crypt(env.DATA_KEY,"home-import-v1",await crypto.subtle.exportKey("jwk",pair.privateKey))};
  const registration=await sealApp(receiver,{...app,origin});
  const session=async()=>cookie("session",await crypt(env.SESSION_KEY,"session",{token:"gh",expires:Date.now()+1800000}),1800).split(";")[0];
  const auth=await session();
  const api=(endpoint="",body,opts={})=>worker.fetch(new Request(origin+(opts.path||"/api/onedrive"+endpoint),{
    method:opts.method||(body?"POST":"GET"),
    headers:{origin,cookie:auth,"Content-Type":"application/json",...opts.headers},
    body:body&&JSON.stringify(body)
  }),env);
  const calls=[];
  const mock={registration,private:true,code:0,refresh:0,
    cdn:"https://abc.files.1drv.com/short-lived",
    listing:url=>url.includes("/root/children")?
      {value:[folder("item!42","Selected"),image("private.jpg"),{...folder("id","shared"),remoteItem:{}}]}:
      {value:[image("a b.jpg"),image("video.MP4"),folder("i","sub"),image("ignore.svg"),
        image("../outside.jpg"),{...image("secret.jpg"),remoteItem:{}},image("notes.txt")]}};
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    calls.push({url,options});
    if(url.endsWith("/WYGNG-private"))return Response.json({private:mock.private});
    if(url.endsWith("/contents/albums/onedrive.enc?ref=main")){
      if(!mock.registration)return Response.json({},{status:404});
      return Response.json({size:mock.registration.length,content:Buffer.from(mock.registration).toString("base64")});
    }
    if(url.endsWith("/oauth2/v2.0/token")){
      mock.params=options.body;
      if(options.body.get("grant_type")==="refresh_token")mock.refresh++;else mock.code++;
      return mock.exchange?.()||Response.json({access_token:"ms-access",refresh_token:"ms-refresh",expires_in:mock.expiry||3600});
    }
    if(url.startsWith(graph+"/")){
      if(url.endsWith("/content"))return mock.content?.() || Response.redirect(mock.cdn);
      if(url.endsWith("/thumbnails") && mock.thumbnails)return Response.json(mock.thumbnails);
      return Response.json(mock.listing(url));
    }
    if(url.startsWith("https://test1-mediap.svc.ms/"))return new Response(new Uint8Array([255,216,255,1]),{
      headers:{"Content-Type":"application/octet-stream","Content-Length":"4"}});
    if(url.startsWith("https://abc.files.1drv.com/"))return new Response("test",{
      status:206,headers:{"Content-Type":mock.type||"image/jpeg","Content-Range":"bytes 0-3/10"}});
    throw Error("unexpected request");
  });
  async function begin(){
    const response=await api("/connect",{});
    const cookie=response.headers.get("set-cookie");
    assert.match(cookie,/HttpOnly/);
    assert.ok(!cookie.includes(app.clientSecret));
    const authorize=new URL((await json(response)).authorize);
    assert.equal(authorize.origin+authorize.pathname,"https://login.microsoftonline.com/consumers/oauth2/v2.0/authorize");
    assert.ok(!authorize.toString().includes(app.clientSecret));
    const args=authorize.searchParams;
    assert.equal(args.get("scope"),"offline_access https://graph.microsoft.com/Files.Read");
    assert.equal(args.get("redirect_uri"),origin+"/auth/onedrive/callback");
    const complete=(state=args.get("state"),cookieValue=auth)=>api("",null,{
      path:"/auth/onedrive/callback?code=mock-code&state="+state,
      headers:{cookie:cookieValue+"; "+cookie.split(";")[0]}});
    return {args,complete};
  }
  async function connect(){
    const {complete}=await begin();
    assert.equal((await complete()).headers.get("location"),"/family.html?drive=ready#albums");
  }
  async function bind(){
    await connect();
    const {items}=await json(await api("/list",{}));
    assert.deepEqual(items.map(i=>i.name),["Selected"]);
    assert.deepEqual(await json(await api("/choose",{ticket:items[0].ticket})),{folder:"Selected"});
    return items[0].ticket;
  }
  return {api,session,begin,connect,bind,calls,mock,state,env};
}

test("OneDrive requires owner session, private repo, same origin, JSON and a genuine folder choice",async t=>{
  const {api,calls,mock}=await fixture(t);
  for(const path of ["","/media?ticket=x&size=large","/connect","/list","/disconnect"])
    assert.equal((await api(path,null,{headers:{cookie:""}})).status,401);
  assert.equal((await api("/connect",app,{headers:{origin:"https://wrong.test"}})).status,403);
  assert.equal(calls.length,0);
  mock.private=false;
  assert.equal((await api("/connect",app)).status,403);
  mock.private=true;
  assert.equal((await api("/connect",app,{headers:{"content-type":"text/plain"}})).status,415);
  mock.registration=null;
  assert.equal((await api("/connect",app)).status,424); // no caller-supplied credentials
  assert.equal((await api("/connect",{...app,clientSecret:"x".repeat(18000)})).status,413);
  assert.equal((await api("/list",{})).status,428);
  assert.equal((await api("/disconnect")).status,404);
  assert.deepEqual(await json(await api()),{configured:false,connected:false,folder:null});
});

test("OneDrive checks PKCE, OAuth state, the initiating session, replay and encrypted persistence",async t=>{
  const {begin,mock,state,session,api}=await fixture(t);
  const {args,complete}=await begin();
  assert.match((await complete("wrong")).headers.get("location"),/drive=invalid/);
  assert.match((await complete(undefined,await session())).headers.get("location"),/drive=invalid/);
  assert.equal(mock.code,0);
  assert.match((await complete()).headers.get("location"),/drive=ready/);
  const challenge=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(mock.params.get("code_verifier")));
  assert.equal(Buffer.from(challenge).toString("base64url"),args.get("code_challenge"));
  assert.equal(mock.params.get("client_secret"),app.clientSecret);
  assert.match((await complete()).headers.get("location"),/drive=invalid/);
  assert.equal(mock.code,1);
  for(const value of state.values())assert.doesNotMatch(value,/only-for-fixtures|ms-access|ms-refresh/);
  assert.deepEqual(await json(await api()),{configured:true,connected:true,folder:null});
  const another=await begin();
  await api("/disconnect",{});
  assert.match((await another.complete()).headers.get("location"),/drive=invalid/);
  assert.deepEqual(await json(await api()),{configured:true,connected:false,folder:null});
});

test("Folder tickets bind paths to the selected directory, current owner session and connection",async t=>{
  const {api,calls,session,bind}=await fixture(t);
  const old=await bind();
  assert.equal((await api("/list",{ticket:old})).status,400);
  assert.equal((await api("/list",{ticket:"../any"})).status,400);
  const {items}=await json(await api("/list",{id:"other",path:"other",next:"https://invalid.test"}));
  assert.deepEqual(items.map(v=>v.kind),["photo","video","folder"]);
  assert.ok(calls.at(-1).url.startsWith(graph+"/me/drive/items/item!42/children?"));
  const ticket=items[2].ticket;
  assert.equal((await api("/choose",{ticket})).status,400);
  assert.equal((await api("/list",{ticket},{headers:{cookie:await session()}})).status,400);
  assert.equal((await api("/list",{ticket:items[0].ticket})).status,400);
  await json(await api("/list",{ticket}));
  assert.match(calls.at(-1).url,/item!42:\/sub:\/children/);
  await json(await api("/unbind",{}));
  assert.equal((await api("/list",{ticket})).status,400);
  assert.equal((await json(await api())).folder,null);
  await json(await api("/disconnect",{}));
  assert.deepEqual(await json(await api()),{configured:true,connected:false,folder:null});
  assert.equal((await api("/list",{})).status,428);
});

test("OneDrive only follows sealed Graph pagination and refuses external next links",async t=>{
  const {mock,calls,api,bind}=await fixture(t);
  await bind();
  const page=graph+"/me/drive/items/item!42/children?$skiptoken=next";
  mock.listing=url=>url===page?{value:[image("last.jpg")]}:{value:[],"@odata.nextLink":page};
  const {next}=await json(await api("/list",{}));
  assert.ok(next&&!next.includes("skiptoken"));
  assert.equal((await json(await api("/list",{ticket:next}))).items[0].name,"last.jpg");
  mock.listing=()=>({value:[],"@odata.nextLink":"https://unrelated.test/list"});
  assert.equal((await api("/list",{})).status,400);
  assert.ok(calls.every(c=>!c.url.includes("unrelated")));
});

test("Media proxy isolates signed URLs, rejects wrong content and streams video ranges without bearer tokens",async t=>{
  const {api,calls,bind,mock}=await fixture(t);
  await bind();
  const {items}=await json(await api("/list",{}));
  const media=(row,size="original",range="bytes=0-3")=>api("/media?"+new URLSearchParams({size,ticket:row.ticket}),null,{headers:{range}});
  assert.equal((await media(items[2])).status,400);
  assert.equal((await media(items[1],"original","bytes=2-3,8-9")).status,416);
  const photo=await media(items[0],"medium");
  assert.equal(photo.status,206);
  assert.equal(photo.headers.get("cache-control"),"no-store");
  assert.match(calls.at(-2).url,/item!42:\/a%20b.jpg:\/thumbnails\/0\/medium\/content$/);
  assert.equal(calls.at(-2).options.headers.Authorization,"Bearer ms-access");
  assert.deepEqual(calls.at(-1).options.headers,{Range:"bytes=0-3"});
  assert.equal(photo.headers.get("location"),null);
  mock.type="video/mp4";
  const video=await media(items[1]);
  assert.equal(video.headers.get("content-range"),"bytes 0-3/10");
  assert.equal(await video.text(),"test");
  mock.type="text/html";
  assert.equal((await media(items[0])).status,415);
  mock.cdn="https://abc.files.1drv.com.wrong.test/x";
  assert.equal((await media(items[1])).status,502);
  assert.ok(!calls.some(c=>c.url.includes("wrong.test")));
  await api("/disconnect",{});
  assert.equal((await media(items[0])).status,428);
});

test("OneDrive rotates expiring grants, fails closed after revocation and cannot resurrect a disconnected account",async t=>{
  const {api,connect,mock}=await fixture(t);
  mock.expiry=5;
  await connect();
  await json(await api("/list",{}));
  assert.equal(mock.refresh,1);
  assert.equal(mock.params.get("refresh_token"),"ms-refresh");
  mock.exchange=()=>Response.json({error:"invalid_grant"},{status:400});
  assert.equal((await api("/list",{})).status,428);
  mock.exchange=async()=>{
    await json(await api("/disconnect",{}));
    return Response.json({access_token:"revoked",expires_in:3600});
  };
  assert.equal((await api("/list",{})).status,409);
  assert.equal((await json(await api())).connected,false);
});

test("Registration requests only delegated Files.Read and writes only an encrypted envelope",async t=>{
  const dir=await mkdtemp(join(tmpdir(),"onedrive-fixture-"));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const pair=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  await mkdir(join(dir,"home"));await mkdir(join(dir,"albums"));
  await writeFile(join(dir,"home","import.pub"),JSON.stringify({
    point:base64(new Uint8Array(await crypto.subtle.exportKey("raw",pair.publicKey))),wrapped:"wrapped"
  }));
  const id=crypto.randomUUID();
  const calls=[];
  function graph(method,path,body){
    calls.push(path);
    assert.equal(method,"post");
    if(!path){
      assert.equal(body.signInAudience,"PersonalMicrosoftAccount");
      assert.deepEqual(body.web.redirectUris,["https://yugang-family.yugang.workers.dev/auth/onedrive/callback"]);
      assert.deepEqual(body.requiredResourceAccess[0].resourceAccess,[{type:"Scope",id:"10465720-29dd-4523-a11a-6a75c743c9d9"}]);
      return {...body,id,appId:app.clientId};
    }
    assert.equal(path,"/"+id+"/addPassword");
    return {secretText:app.clientSecret};
  }
  await prepare(dir,null,graph);
  const file=await readFile(join(dir,"albums","onedrive.enc"),"utf8");
  assert.match(file,/^transfer1\./);
  assert.ok(!file.includes(app.clientId)&&!file.includes(app.clientSecret));
  await assert.rejects(prepare(dir,null,graph),/已有加密配置/);
  assert.equal(calls.length,2);
});

test("summary pages return only counts and folder handles, resume via sealed continuation",async t=>{
  const {api,bind,mock}=await fixture(t);
  await bind();
  let n=0;
  mock.listing=()=>({value:[image("hidden.jpg"),image("hidden.mp4"),image("ignore.txt"),folder("id","folder")],
    "@odata.nextLink":++n<9?graph+"/me/drive/items/item!42/children?$skiptoken="+n:null});
  const batch=await json(await api("/list",{summary:true}));
  assert.deepEqual([batch.photos,batch.videos,batch.items.length,n],[8,8,8,8]);
  assert.ok(batch.next && batch.items.every(r=>r.kind==="folder"));
  assert.doesNotMatch(JSON.stringify(batch),/hidden|ignore|skiptoken/);
  const end=await json(await api("/list",{summary:true,ticket:batch.next}));
  assert.deepEqual([end.photos,end.videos,end.next,n],[1,1,null,9]);
  mock.listing=()=>({value:[],"@odata.nextLink":"https://outside.invalid/children"});
  assert.equal((await api("/list",{summary:true})).status,400);
});

test("private preview refuses cross-site requests, mismatched sessions and original video POST",async t=>{
  const {api,bind,session}=await fixture(t);
  await bind();
  const {items}=await json(await api("/list",{}));
  const params={ticket:items[0].ticket,size:"large"};
  const res=await api("/preview",params);
  assert.equal(res.status,206);
  assert.equal(res.headers.get("cache-control"),"no-store");
  assert.equal(res.headers.get("cross-origin-resource-policy"),"same-origin");
  assert.equal((await api("/preview",params,{headers:{cookie:""}})).status,401);
  assert.equal((await api("/preview",params,{headers:{cookie:await session()}})).status,400);
  assert.equal((await api("/preview",params,{headers:{"Sec-Fetch-Site":"cross-site"}})).status,403);
  assert.equal((await api("/preview",{ticket:items[1].ticket,size:"original"})).status,400);
});

test("private preview accepts Microsoft thumbnail servers and does not pass cookies or tokens",async t=>{
  const {api,bind,mock,calls}=await fixture(t);
  await bind();
  const {items}=await json(await api("/list",{}));
  const href="https://test1-mediap.svc.ms/transform/thumbnail?auth=sample";
  mock.content=()=>Response.redirect(href,307);
  const preview=()=>api("/preview",{ticket:items[0].ticket,size:"medium"});
  const res=await preview();
  assert.equal(res.status,200);
  assert.equal(res.headers.get("content-type"),"image/jpeg");
  assert.equal(res.headers.get("location"),null);
  assert.deepEqual(calls.at(-1).options.headers,{});
  assert.equal(calls.at(-1).options.redirect,"manual");
  mock.content=()=>Response.redirect("https://test1-mediap.svc.ms.elsewhere.example/file");
  assert.equal((await preview()).status,502);
  assert.ok(!calls.some(c=>c.url.includes("elsewhere.example")));
});

test("a missing large thumbnail can use a smaller bound Graph thumbnailSet without revealing its URL",async t=>{
  const {api,bind,mock,calls}=await fixture(t);
  await bind();
  const {items}=await json(await api("/list",{}));
  mock.content=()=>new Response(null,{status:404});
  mock.thumbnails={value:[{medium:{url:mock.cdn}}]};
  const preview=()=>api("/preview",{ticket:items[0].ticket,size:"large"});
  const res=await preview();
  assert.equal(res.headers.get("x-preview-size"),"medium");
  assert.equal(await res.text(),"test");
  assert.match(calls.at(-2).url,/item!42:.*a%20b.jpg:.*thumbnails$/);
  assert.deepEqual(calls.at(-1).options.headers,{});
  assert.ok(!calls.some(c=>c.url.endsWith(".jpg:/content")));
  mock.thumbnails.value[0].medium.url="https://evil.invalid/external";
  assert.equal((await preview()).status,502);
  assert.ok(!calls.some(c=>c.url.includes("evil.invalid")));
  mock.thumbnails.value=[];
  assert.equal((await preview()).status,422);
  mock.content=()=>new Response(null,{status:429});
  assert.equal((await preview()).status,429);
  assert.ok(calls.at(-1).url.endsWith("/content"));
});
