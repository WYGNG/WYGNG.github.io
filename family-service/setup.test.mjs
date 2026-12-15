import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {register,originFor} from './setup.mjs';

test('local registration validates state and stores only the required secrets',async t=>{
  assert.throws(()=>originFor('other.example/'));
  const dir=await mkdtemp(join(tmpdir(),'family-test-'));
  const file=join(dir,'test.json');
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const origin=originFor('example');
  let calls=0;
  const {server,url}=await register(origin,file,async endpoint=>{
    calls++;
    assert.equal(endpoint,'https://api.github.com/app-manifests/mock/conversions');
    return Response.json({owner:{id:36793022},slug:'yugang-family-'+state.slice(0,8),
      client_id:'mock',client_secret:'test-secret',pem:'excluded'});
  });
  t.after(()=>server.close());
  const state=new URL(url).pathname.slice(1);
  const page=await (await fetch(url)).text();
  const app=JSON.parse(page.match(/value='([^']+)'/)[1]);
  assert.equal(app.public,false);
  assert.equal(app.url,origin);
  assert.deepEqual(app.hook_attributes,{url:origin+'/webhook',active:false});
  assert.deepEqual(app.default_permissions,{contents:'write'});
  assert.deepEqual(app.callback_urls,[origin+'/auth/callback']);
  const callback=app.redirect_url+'?code=mock&state=';
  assert.equal((await fetch(callback+'invalid')).status,403);
  assert.equal(calls,0);
  const result=await (await fetch(callback+state)).text();
  assert.match(result,/installations\/new/);
  assert.ok(!result.includes('test-secret'));
  const config=JSON.parse(await readFile(file,'utf8'));
  assert.equal(config.CLIENT_SECRET,'test-secret');
  assert.ok(!config.pem && config.SESSION_KEY!==config.DATA_KEY);
  assert.equal(Buffer.from(config.DATA_KEY,'base64').length,32);
});
