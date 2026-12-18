import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import {base64,crypt,random,cookie} from "./vault-tools.mjs";

test("owner-only Web service configuration validates before encrypting, never echoes or commits a key",async t=>{
  const origin="https://family.test",key="a".repeat(32);
  const store=new Map();
  const env={CLIENT_ID:"mock",CLIENT_SECRET:"mock",SESSION_KEY:base64(random(32)),DATA_KEY:base64(random(32)),
    ORIGIN:origin,DRIVE_STORE:{get:k=>store.get(k),put:(k,v)=>store.set(k,v),delete:k=>store.delete(k)}};
  const auth=cookie("session",await crypt(env.SESSION_KEY,"session",{token:"gh",expires:Date.now()+90000}),90);
  const call=(data,headers={},path="/api/commute/service")=>worker.fetch(new Request(origin+path,{method:"POST",
    headers:{Origin:origin,Cookie:auth,"Content-Type":"application/json",...headers},body:JSON.stringify(data)}),env);
  let privateRepo=true,valid=false;
  const sent=[];
  t.mock.method(globalThis,"fetch",async(url,opts)=>{
    if(url.endsWith("WYGNG-private"))return Response.json({private:privateRepo});
    sent.push([url,opts]);
    if(!valid)return Response.json({status:0,info:"INVALID_USER_KEY "+key});
    return Response.json({status:1,route:{paths:[{distance:150,steps:[{polyline:"121,31;121.1,31.1;121.2,31.1"}]}]}});
  });
  const body={key,action:"save"};
  assert.equal((await call(body,{Cookie:""})).status,401);
  assert.equal((await call(body,{Origin:"https://other.invalid"})).status,403);
  privateRepo=false;
  assert.equal((await call(body)).status,403);
  privateRepo=true;
  assert.equal((await call(body,{"Content-Type":"text/plain"})).status,415);
  assert.equal((await call({action:"save",key:"a".repeat(150)})).status,413);
  assert.deepEqual(await (await call({key:"bad",action:"save"})).json(),{issue:"auth-key"});
  assert.equal(sent.length,0);
  assert.deepEqual(await (await call(body)).json(),{issue:"auth-key"});
  assert.equal(store.size,0);
  valid=true;
  assert.deepEqual(await (await call(body)).json(),{enabled:true});
  assert.equal(store.size,1);
  assert.deepEqual(await (await call({action:"status"})).json(),{enabled:true});
  assert.ok(![...store.values()][0].includes(key));
  const points=[[121,31],[121.2,31.1]];
  const query=()=>call({points},{},"/api/homecoming/drive");
  assert.equal((await (await query()).json()).route.distance,150);
  for(const [url,options] of sent){
    assert.equal(new URL(url).origin,"https://restapi.amap.com");
    assert.equal(new URL(url).searchParams.get("key"),key);
    assert.equal(options.redirect,"manual");
    assert.equal(options.headers,undefined);
  }
  env.AMAP_WEB_SERVICE_KEY="configured";
  assert.equal((await call(body)).status,409);
  delete env.AMAP_WEB_SERVICE_KEY;
  assert.deepEqual(await (await call({action:"remove"})).json(),{enabled:false});
  assert.equal(store.size,1);
  assert.deepEqual(await (await call({action:"status"})).json(),{enabled:false});
  assert.equal((await query()).status,404);
});

test("one private transfer configures both journeys, verifies on demand and stays removed",async t=>{
  const origin="https://family.test",key="b".repeat(32);
  const store=new Map();
  const storage={get:k=>store.get(k),put:(k,v)=>store.set(k,v),transaction:fn=>fn(storage)};
  const env={ORIGIN:origin,CLIENT_ID:"test",CLIENT_SECRET:"test",SESSION_KEY:base64(random(32)),
    DATA_KEY:base64(random(32)),DRIVE_STORE:storage};
  const session=cookie("session",await crypt(env.SESSION_KEY,"session",{token:"gh",expires:Date.now()+90000}),90);
  const call=async(path,body)=>{
    const res=await worker.fetch(new Request(origin+"/api/"+path,{
      method:body?"POST":"GET",headers:{Cookie:session,Origin:origin,"Content-Type":"application/json"},
      body:body?JSON.stringify(body):undefined
    }),env);
    const text=await res.text();
    assert.equal(text.includes(key),false);
    assert.equal(res.status,200);
    return JSON.parse(text);
  };
  const {createECDH,createHash,createCipheriv}=await import("node:crypto");
  const receiver=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const wrapped=await crypt(env.DATA_KEY,"home-import-v1",await crypto.subtle.exportKey("jwk",receiver.privateKey));
  const sender=createECDH("prime256v1"),point=sender.generateKeys().toString("base64");
  const raw=await crypto.subtle.exportKey("raw",receiver.publicKey);
  const shared=createHash("sha256").update(sender.computeSecret(Buffer.from(raw))).digest();
  const envelope=(origin,purpose="amap-web-import-v1")=>{
    const iv=random(12),cipher=createCipheriv("aes-256-gcm",shared,iv);
    cipher.setAAD(Buffer.from(purpose));
    const encrypted=Buffer.concat([iv,cipher.update(JSON.stringify({origin,key})),cipher.final(),cipher.getAuthTag()]);
    return ["transfer1",point,wrapped,encrypted.toString("base64")].join(".");
  };
  const file=data=>Response.json({content:Buffer.from(data).toString("base64"),size:data.length,sha:"c".repeat(40)});
  let transfers=0,routes=0,source=envelope("https://other.invalid");
  t.mock.method(globalThis,"fetch",async(url,opt)=>{
    if(url.endsWith("/WYGNG-private"))return Response.json({private:true});
    if(url.endsWith("/home/amap-web.enc?ref=main")){
      assert.equal(opt.headers.Authorization,"Bearer gh");
      transfers++;
      return file(source);
    }
    if(url.endsWith("/home/route-shares.enc?ref=main"))return new Response(null,{status:404});
    if(url.includes("/contents/home/"))return file(await crypt(env.DATA_KEY,url.includes("journey")?"homecoming":"commute",{}));
    if(url.startsWith("https://restapi.amap.com/")){
      assert.equal(new URL(url).searchParams.get("key"),key);
      assert.equal(opt.headers,undefined);
      routes++;
      return Response.json({status:1,route:{paths:[{distance:400,steps:[{polyline:"121,31;121.1,31.1;121.2,31.2"}]}]}});
    }
    throw Error("unexpected request");
  });
  assert.equal((await call("homecoming")).serviceUnavailable,true);
  source=envelope(origin,"commute");
  assert.equal((await call("commute")).serviceUnavailable,true);
  source=envelope(origin);
  for(const legacy of [false,true]){
    store.clear();
    if(legacy)store.set("amap-web-v1",await crypt(env.DATA_KEY,"amap-web-v1","a".repeat(32)));
    const before=transfers;
    assert.equal((await call("homecoming")).serverDriving,true);
    assert.equal((await call("commute")).serverDriving,true);
    assert.equal(store.get("amap-web-v1").includes(key),false);
    assert.deepEqual(await call("commute/service",{action:"status"}),{enabled:true});
    const query=await call("homecoming/drive",{mode:"car",points:[[121,31],[121.2,31.2]]});
    assert.equal(query.route.distance,400);
    await call("commute/service",{action:"remove"});
    for(const path of ["homecoming","commute"])assert.equal((await call(path)).serverDriving,undefined);
    assert.equal(transfers,before+1);
  }
  assert.equal(routes,2);
});
