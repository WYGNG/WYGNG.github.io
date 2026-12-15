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
