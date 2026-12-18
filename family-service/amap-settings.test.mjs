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
  assert.equal(store.size,0);
  assert.equal((await query()).status,404);
});
