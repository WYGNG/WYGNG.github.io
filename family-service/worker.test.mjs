import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";

test("GitHub App login, private volume, conflict and logout", async t=>{
  const origin="https://example.test";
  const key=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
  const env={ORIGIN:origin,CLIENT_ID:"test",CLIENT_SECRET:"mock",SESSION_KEY:key(),DATA_KEY:key()};
  const sha="b".repeat(40);
  let transport, relatives;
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
    if(url.includes("/contents/home/import.pub")){
      if(options.method==="PUT"){
        transport=JSON.parse(Buffer.from(JSON.parse(options.body).content,"base64").toString());
        return Response.json({});
      }
      return Response.json({}, {status:transport?200:404});
    }
    if(url.includes("/contents/reminders/archive.enc")) {
      assert.ok(!options.method || options.method==="GET");
      return relatives ? Response.json({sha,content:relatives,size:relatives.length}):Response.json({}, {status:404});
    }
    assert.match(url,/\/contents\/(home|couple)\/archive\.enc/);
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
  assert.equal((await call("/auth/login?book=journal&mono=0",cookie)).headers.get("location"),"/family.html?mono=0#journal");
  assert.equal((await call("/auth/login?mono=other",cookie)).headers.get("location"),"/family.html#shelf");
  const grayLogin=await call("/auth/login?book=reminders&mono=1");
  const grayParams=new URL(grayLogin.headers.get("location")).searchParams;
  assert.equal(grayParams.has("mono"),false);
  challenge=grayParams.get("code_challenge");
  const grayFlow=grayLogin.headers.get("set-cookie").split(";")[0];
  const grayAuth=await call(callback+grayParams.get("state"),grayFlow);
  assert.equal(grayAuth.headers.get("location"),"/family.html?mono=1#reminders");
  assert.equal((await call("/auth/login?book=journal",cookie)).headers.get("location"),"/family.html#journal");
  assert.equal((await call("/auth/login?book=reminders",cookie)).headers.get("location"),"/family.html#reminders");
  assert.equal((await call("/auth/login?book=couple",cookie)).headers.get("location"),"/family.html#couple");
  assert.equal((await call("/auth/login?book=https://example.com",cookie)).headers.get("location"),"/family.html#shelf");
  assert.ok(!cookie.includes("mock-access-token"));
  assert.equal((await call("/api/home")).status,401);
  assert.equal((await call("/api/reminders")).status,401);
  assert.equal((await call("/api/reminders",cookie,"PUT","{}")).status,405);
  assert.equal((await call("/api/couple")).status,401);
  assert.equal((await call("/api/couple","","PUT","{}")).status,401);
  assert.equal((await call("/api/home",cookie+"bad")).status,401);
  assert.equal((await call("/api/other",cookie)).status,404);
  privateRepo=false;
  assert.equal((await call("/api/home",cookie)).status,403);
  assert.equal((await call("/api/couple",cookie)).status,403);
  assert.equal((await call("/api/reminders",cookie)).status,403);
  privateRepo=true;
  const items=[{title:"sample",day:"2026-02-01",body:"private test text",category:"装修",image:""}];
  const payload=JSON.stringify({items,sha:null});
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items:[],sha:null});
  assert.equal((await call("/api/couple",cookie)).status,404);
  assert.equal((await call("/api/home",cookie,"PUT",payload,"https://elsewhere.test")).status,403);
  assert.equal((await call("/api/home",cookie,"PUT",payload)).status,200);
  assert.ok(!Buffer.from(file,"base64").toString().includes("private test text"));
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items,sha});
  assert.equal((await call("/api/home",cookie,"PUT",payload)).status,409);
  file=Buffer.from("pending1.mock").toString("base64");
  assert.equal((await call("/api/home",cookie)).status,428);
  assert.equal((await call("/api/home","","POST")).status,401);
  assert.equal((await call("/api/home",cookie,"POST",undefined,"https://other.test")).status,403);
  assert.equal((await call("/api/home",cookie,"POST")).status,200);
  const first=transport;
  assert.equal((await call("/api/home",cookie,"POST")).status,200);
  assert.equal(first,transport);
  const {createECDH,createHash,createCipheriv,randomBytes}=await import("node:crypto");
  const sender=createECDH("prime256v1");
  const point=sender.generateKeys().toString("base64");
  const shared=sender.computeSecret(Buffer.from(transport.point,"base64"));
  const pack=(book,rows,corrupt=false)=>{
    const iv=randomBytes(12);
    const cipher=createCipheriv("aes-256-gcm",createHash("sha256").update(shared).digest(),iv);
    cipher.setAAD(Buffer.from(book));
    const encrypted=Buffer.concat([iv,cipher.update(JSON.stringify(rows)),cipher.final(),cipher.getAuthTag()]);
    if(corrupt) encrypted[20]^=1;
    return Buffer.from(["transfer1",point,transport.wrapped,encrypted.toString("base64")].join(".")).toString("base64");
  };
  file=pack("home",items);
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items,sha});
  assert.equal((await call("/api/couple",cookie)).status,500);
  file=pack("home",items,true);
  assert.equal((await call("/api/home",cookie)).status,500);
  const moments=["love","wedding","birthdayLeft","birthdayRight"].map(kind=>({
    ...items[0],kind,image:"data:image/webp;base64,YQ=="
  }));
  file=pack("couple",moments);
  const response=await call("/api/couple",cookie);
  assert.equal(response.headers.get("cache-control"),"no-store");
  assert.deepEqual(await response.json(),{items:moments,sha});
  assert.equal((await call("/api/home",cookie)).status,500);
  assert.equal((await call("/api/couple",cookie,"POST")).status,405);
  assert.equal((await call("/api/couple",cookie,"PUT",JSON.stringify({items,sha}))).status,400);
  file=null;
  const updated=[...moments,...items];
  assert.equal((await call("/api/couple",cookie,"PUT",JSON.stringify({items:updated,sha}))).status,200);
  assert.ok(!Buffer.from(file,"base64").toString().includes("private test text"));
  assert.deepEqual(await (await call("/api/couple",cookie)).json(),{items:updated,sha});
  assert.equal((await call("/api/reminders",cookie)).status,404);
  const birthday={kind:"birthday",title:"样例",day:"1985-03-04",calendar:"lunar",relation:"亲属"};
  relatives=pack("home",[birthday]);
  assert.equal((await call("/api/reminders",cookie)).status,500);
  relatives=pack("reminders",[birthday]);
  const fixed=moments.map(({kind,title,day})=>({kind,title,day}));
  for(const saved of [file,pack("couple",updated)]) {
    file=saved;
    const calendar=await call("/api/reminders",cookie);
    assert.equal(calendar.headers.get("cache-control"),"no-store");
    assert.deepEqual(await calendar.json(),{items:[birthday,...fixed]});
  }
  assert.match((await call("/api/logout",cookie,"POST")).headers.get("set-cookie"),/Max-Age=0/);
});
