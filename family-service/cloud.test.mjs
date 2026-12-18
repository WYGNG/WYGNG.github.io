import test from 'node:test';
import assert from 'node:assert/strict';
import cloud,{FamilyVault} from './cloud.mjs';

test('browser-only installation binds once to the owner and keeps keys private',async t=>{
  const origin='https://yugang-family.yugang.workers.dev';
  let saved, calls=0;
  const storage={get:async()=>saved,put:async(_,record)=>{saved=record},transaction:f=>f(storage)};
  const vault=new FamilyVault({storage});
  const env={VAULT:{idFromName:x=>x,get:()=>vault}};
  const call=(path,cookie='')=>cloud.fetch(new Request(origin+path,{headers:{cookie}}),env);
  assert.equal((await cloud.fetch(new Request('https://other.example/'),env)).status,403);
  assert.equal((await call('/api/home')).status,503);
  const form=await call('/');
  const cookie=form.headers.get('set-cookie').split(';')[0];
  const state=cookie.split('=')[1];
  const manifest=JSON.parse((await form.text()).match(/value='([^']+)'/)[1]);
  assert.equal(manifest.public,false);
  assert.equal(manifest.url,origin);
  assert.deepEqual(manifest.hook_attributes,{url:origin+'/webhook',active:false});
  assert.deepEqual(manifest.callback_urls,[origin+'/auth/callback']);
  const callback='/setup/callback?code=mock&state='+state;
  let id=42;
  t.mock.method(globalThis,'fetch',async()=>{
    calls++;
    return Response.json({owner:{id},slug:manifest.name.toLowerCase(),external_url:origin,
      client_id:'mock',client_secret:'secret-content',pem:'excluded'});
  });
  assert.equal((await call(callback)).status,403);
  assert.equal(calls,0);
  assert.equal((await call(callback,cookie)).status,403);
  assert.equal(saved,undefined);
  id=36793022;
  const result=await (await call(callback,cookie)).text();
  assert.match(result,/installations\/new/);
  assert.ok(!result.includes('secret-content'));
  assert.ok(!saved.pem && saved.DATA_KEY!==saved.SESSION_KEY);
  const original=saved;
  await call(callback,cookie);
  assert.equal(calls,2);
  assert.equal(original,saved);
  assert.equal((await call('/')).status,303);
  assert.equal((await call('/api/home')).status,401);
  assert.equal((await call('/auth/login')).status,303);
});

test("public visit totals accept a bit, drop all headers and never touch the family object",async()=>{
  const map=new Map();
  const storage={get:async k=>map.get(k),put:async(k,v)=>map.set(k,v),transaction:fn=>fn(storage)};
  const counter=new FamilyVault({storage});
  const env={VAULT:{idFromName:x=>x,get:name=>{
    assert.equal(name,"public-visits-v1");
    return {fetch:r=>{
      assert.equal(r.headers.has("referer"),false);
      assert.equal(r.headers.has("user-agent"),false);
      assert.equal(new URL(r.url).search,"");
      return counter.fetch(r);
    }};
  }}};
  const origin="https://wygng.github.io";
  const call=(bit,headers={})=>cloud.fetch(new Request("https://yugang-family.yugang.workers.dev/site-stats?ignored=yes",{
    headers:{origin,"User-Agent":"ignored","Content-Length":String(bit?.length||0),...headers},
    ...(bit===undefined?{}:{method:"POST",body:bit})
  }),env);
  assert.equal((await call("1",{origin:"https://other.test"})).status,403);
  assert.equal((await call("1",{cookie:"session=bad"})).status,403);
  assert.equal((await call("private")).status,400);
  assert.equal((await call("x")).status,400);
  assert.deepEqual(await (await call()).json(),{views:0,browsers:0,since:null});
  const res=await call("1");
  assert.equal(res.headers.get("access-control-allow-origin"),origin);
  assert.equal(res.headers.get("cache-control"),"no-store");
  const {since}=await res.json();
  assert.match(since,/^\d{4}-\d{2}-\d{2}$/);
  await call("0");
  assert.deepEqual(await (await call()).json(),{views:2,browsers:1,since});
  assert.deepEqual([...map.keys()],["totals"]);
});
