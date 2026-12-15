import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";

test("GitHub App login, private volume, conflict and logout", async t=>{
  const origin="https://example.test";
  const key=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
  const env={ORIGIN:origin,CLIENT_ID:"test",CLIENT_SECRET:"mock",SESSION_KEY:key(),DATA_KEY:key()};
  const sha="b".repeat(40);
  let owner=0, privateRepo=true, file, tokenCalls=0, challenge;
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    if(url.endsWith("/access_token")){
      tokenCalls++;
      const {code_verifier}=JSON.parse(options.body);
      assert.equal(Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code_verifier))).toString("base64url"),challenge);
      return Response.json({access_token:"mock-access-token"});
    }
    assert.equal(options.headers.Authorization,"Bearer mock-access-token");
    if(url.endsWith("/user")) return Response.json({id:owner});
    if(url.endsWith("/WYGNG-private")) return Response.json({private:privateRepo});
    assert.ok(url.includes("/contents/home/archive.enc"));
    if(options.method==="PUT"){
      if(file) return Response.json({}, {status:409});
      file=JSON.parse(options.body).content;
      return Response.json({content:{sha}});
    }
    return file ? Response.json({sha,content:file,size:file.length}):Response.json({}, {status:404});
  });
  const call=(path,cookie="",method="GET",body,from=origin)=>worker.fetch(new Request(origin+path,{
    method,headers:{cookie,origin:from,"content-type":"application/json"},body
  }),env);
  const login=await call("/auth/login?book=home");
  const params=new URL(login.headers.get("location")).searchParams;
  challenge=params.get("code_challenge");
  const flow=login.headers.get("set-cookie").split(";")[0];
  const callback="/auth/callback?code=test&state=";
  assert.equal((await call(callback+"wrong",flow)).status,403);
  assert.equal(tokenCalls,0);
  const url=callback+params.get("state");
  assert.equal((await call(url,flow)).status,403);
  owner=36793022;
  const auth=await call(url,flow);
  assert.equal(auth.headers.get("location"),"/family.html#home");
  const cookie=auth.headers.get("set-cookie").split(";")[0];
  assert.deepEqual(await (await call("/api/session")).json(),{remaining:0});
  const status=await (await call("/api/session",cookie)).json();
  assert.deepEqual(Object.keys(status),["remaining"]);
  assert.ok(status.remaining>0 && status.remaining<=1800000);
  const now=Date.now();
  const clock=t.mock.method(Date,"now",()=>now+1800001);
  assert.equal((await call("/api/home",cookie)).status,401);
  assert.deepEqual(await (await call("/api/session",cookie)).json(),{remaining:0});
  clock.mock.restore();
  assert.equal((await call("/auth/login",cookie)).headers.get("location"),"/family.html#shelf");
  assert.equal((await call("/auth/login?book=journal",cookie)).headers.get("location"),"/family.html#journal");
  assert.equal((await call("/auth/login?book=https://example.com",cookie)).headers.get("location"),"/family.html#shelf");
  assert.ok(!cookie.includes("mock-access-token"));
  assert.equal((await call("/api/home")).status,401);
  assert.equal((await call("/api/home",cookie+"bad")).status,401);
  assert.equal((await call("/api/other",cookie)).status,404);
  privateRepo=false;
  assert.equal((await call("/api/home",cookie)).status,403);
  privateRepo=true;
  const items=[{title:"sample",day:"2026-02-01",body:"private test text",category:"装修",image:""}];
  const payload=JSON.stringify({items,sha:null});
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items:[],sha:null});
  assert.equal((await call("/api/home",cookie,"PUT",payload,"https://elsewhere.test")).status,403);
  assert.equal((await call("/api/home",cookie,"PUT",payload)).status,200);
  assert.ok(!Buffer.from(file,"base64").toString().includes("private test text"));
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items,sha});
  assert.equal((await call("/api/home",cookie,"PUT",payload)).status,409);
  assert.match((await call("/api/logout",cookie,"POST")).headers.get("set-cookie"),/Max-Age=0/);
});
