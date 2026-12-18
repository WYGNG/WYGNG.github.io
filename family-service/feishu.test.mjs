import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";
import {base64,cookie,crypt,random} from "./vault-tools.mjs";

const origin="https://example.test";
const accounts="https://accounts.feishu.cn/oauth/";
const wiki="https://open.feishu.cn/open-apis/wiki/v2/spaces";

test("Feishu Wiki requires owner and private repo, binds only Life, returns live metadata and clears tokens",async t=>{
  const state=new Map();
  const store={get:async k=>state.get(k),put:async(k,v)=>state.set(k,v),
    delete:async k=>state.delete(k),transaction:fn=>fn(store)};
  const env={CLIENT_ID:"github",CLIENT_SECRET:"fixture",ORIGIN:origin,DRIVE_STORE:store,
    SESSION_KEY:base64(random(32)),DATA_KEY:base64(random(32))};
  let now=Date.now();
  t.mock.method(Date,"now",()=>now);
  const session=async token=>cookie("session",await crypt(env.SESSION_KEY,"session",{token,expires:now+1800000}),1800).split(";")[0];
  const auth=await session("gh");
  const call=(body,token=auth,from=origin)=>worker.fetch(new Request(origin+"/api/feishu",{
    method:"POST",headers:{Cookie:token,Origin:from,"Content-Type":"application/json"},body:JSON.stringify(body)
  }),env);
  const action=async (action,other={})=>{
    const res=await call({action,...other});
    assert.equal(res.status,200);
    assert.equal(res.headers.get("Cache-Control"),"no-store");
    const value=await res.json();
    assert.doesNotMatch(JSON.stringify(value),/fixture-secret|fixture-access|fixture-device|fixture-refresh|work-secret|never-return/);
    return value;
  };
  let redirected=true,isPrivate=true,poll=0,refresh=0,rev=0,nodes=0;
  const device={device_code:"fixture-device",user_code:"test-code",interval:5,expires_in:600};
  const page=(items,more=false)=>Response.json({code:0,data:{items,has_more:more,page_token:more?"page2":undefined}});
  t.mock.method(globalThis,"fetch",async(url,opt)=>{
    if (url.endsWith("/WYGNG-private")) return Response.json({private:isPrivate});
    assert.equal(opt.redirect,"manual");
    if (url===accounts+"v1/app/registration") {
      if(redirected)return Response.redirect("https://other.invalid/");
      if (opt.body.get("action")==="begin") return Response.json(device);
      return Response.json({client_id:"app",client_secret:"fixture-secret"});
    }
    if (url===accounts+"v1/device_authorization") {
      assert.equal(opt.body.get("scope"),"wiki:space:retrieve wiki:node:retrieve offline_access");
      return Response.json({...device,verification_uri_complete:"https://accounts.feishu.cn/oauth/v1/device/verify?user_code=test-code"});
    }
    if (url===accounts+"v3/token") {
      if (opt.body.get("grant_type")==="refresh_token") refresh++;
      else if (!poll++) return Response.json({error:"authorization_pending"},{status:400});
      return Response.json({access_token:"fixture-access",refresh_token:"fixture-refresh",expires_in:200});
    }
    assert.equal(opt.headers.Authorization,"Bearer fixture-access");
    const {searchParams,pathname}=new URL(url);
    if (pathname.endsWith("/spaces")) {
      assert.ok(url.startsWith(wiki));
      return page([{space_id:"1",name:"Work"},{space_id:"2",name:"HI LIFE"}]);
    }
    assert.ok(url.startsWith(wiki+"/2/nodes?"));
    nodes++;
    const row={node_token:"publicTest",obj_type:"docx",space_id:"2",obj_token:"never-return"};
    if (searchParams.has("parent_node_token")) {
      assert.equal(searchParams.get("parent_node_token"),"publicTest");
      return page([{...row,node_token:"child",parent_node_token:"publicTest",title:"child"}]);
    }
    if (searchParams.has("page_token")) return page([{...row,node_token:"second",title:"Page 2"}]);
    return page([{...row,title:"Live "+(++rev),has_child:true},{...row,space_id:"1",title:"work-secret"},
      {...row,origin_space_id:"1",title:"work-secret"},{...row,node_type:"shortcut",title:"work-secret"}],true);
  });
  assert.equal((await call({action:"open"},"")).status,401);
  assert.equal((await call({action:"open"},auth,"https://elsewhere.test")).status,403);
  isPrivate=false;
  assert.equal((await call({action:"connect"})).status,403);
  isPrivate=true;
  assert.equal((await action("open")).connected,false);
  assert.deepEqual(await action("connect"),{issue:"upstream",phase:"register"});
  assert.equal(state.size,0);
  redirected=false;
  assert.equal((await action("connect")).step,"register");
  assert.equal((await (await call({action:"check"},await session("other"))).json()).issue,"expired");
  now+=6000;
  assert.equal((await action("check")).step,"access");
  now+=6000;
  assert.equal((await action("check")).step,"access");
  now+=6000;
  const root=await action("check");
  assert.deepEqual(root.items.map(n=>n.title),["Live 1","Page 2"]);
  assert.equal(root.items[0].url,"https://my.feishu.cn/wiki/publicTest");
  const branch=root.items[0].branch;
  assert.equal((await action("open",{branch:"arbitrary"})).issue,"branch");
  assert.equal(nodes,2);
  assert.equal((await action("open",{branch})).items[0].title,"child");
  now+=130000;
  assert.equal((await action("open",{space_id:"1"})).items[0].title,"Live 2");
  assert.equal(refresh,1);
  assert.doesNotMatch([...state.values()].join(""),/Live|fixture-|publicTest|work-secret/);
  assert.equal((await action("disconnect")).connected,false);
  assert.equal(state.size,0);
  assert.equal((await action("open",{branch})).connected,false);
});

test("reader upgrade preserves directory access and accepts only live, local, session-bound Life handles",async t=>{
  let now=Date.now(),moved=false,granted=false;
  t.mock.method(Date,"now",()=>now);
  const state=new Map();
  const slot="feishu-wiki-v1";
  const store={get:async k=>state.get(k),put:async(k,v)=>state.set(k,v),
    delete:async k=>state.delete(k),transaction:fn=>fn(store)};
  const env={CLIENT_ID:"github",CLIENT_SECRET:"fixture",ORIGIN:origin,DRIVE_STORE:store,
    SESSION_KEY:base64(random(32)),DATA_KEY:base64(random(32))};
  const auth=async token=>cookie("session",await crypt(env.SESSION_KEY,"session",{token,expires:now+1800000}),1800);
  const owner=await auth("owner");
  const request=(body,Cookie=owner)=>worker.fetch(new Request(origin+"/api/feishu",{
    method:"POST",headers:{Cookie,Origin:origin,"Content-Type":"application/json"},body:JSON.stringify(body)
  }),env);
  const run=async(action,ticket,other={})=>{
    const res=await request({action,ticket,...other});
    assert.equal(res.headers.get("cache-control"),"no-store");
    const data=await res.json();
    assert.doesNotMatch(JSON.stringify(data),/hiddenToken|outsideTitle|imageId|secretBook|rawSession/);
    return data;
  };
  const record={space:"2",binding:"old",app:{id:"test",secret:"rawSession"},grant:{access:"wiki",expires:now+900000}};
  state.set(slot,await crypt(env.DATA_KEY,slot,record));
  const ok=data=>Response.json({data,code:0});
  let content=0;
  t.mock.method(globalThis,"fetch",async(url,opt)=>{
    if(url.endsWith("/WYGNG-private"))return Response.json({private:true});
    assert.equal(opt.redirect,"manual");
    if(url===accounts+"v1/device_authorization"){
      assert.match(opt.body.get("scope"),/docx:document:readonly/);
      assert.doesNotMatch(opt.body.get("scope"),/write|edit|create/);
      return Response.json({device_code:"test",user_code:"ok",verification_uri:"https://accounts.feishu.cn/oauth/v1/device/verify"});
    }
    if(url===accounts+"v3/token"){
      granted=true;
      return Response.json({access_token:"new",expires_in:2000});
    }
    assert.equal(opt.headers.Authorization,"Bearer "+(granted?"new":"wiki"));
    const {pathname,searchParams}=new URL(url);
    if(pathname.endsWith("/spaces"))return ok({items:[{name:"Life",space_id:"2"}]});
    if(pathname.endsWith("/2/nodes"))return ok({items:[
      {node_token:"local",space_id:moved?"1":"2",obj_token:"hiddenToken",obj_type:"docx",title:"insideTitle"},
      {node_token:"outside",space_id:"2",origin_space_id:"1",obj_type:"docx",title:"outsideTitle"},
      {node_token:"tab",space_id:"2",obj_token:"secretBook",obj_type:"sheet",title:"sheetTitle"}
    ]});
    content++;
    if(pathname.endsWith("/hiddenToken/blocks")){
      if(searchParams.has("page_token"))return ok({items:[
        {block_id:"two",image:{token:"imageId"}},{block_id:"three",sheet:{token:"secretBook_tab1"}}]});
      return ok({items:[{block_type:1,block_id:"doc",children:["one","two","three"]},
        {block_id:"one",text:{elements:[{text_run:{content:"<script>sample</script>"}}]}}],
        has_more:true,page_token:"more"});
    }
    if(pathname.endsWith("/imageId/download"))return new Response("picture",{headers:{"Content-Type":"image/png"}});
    if(pathname.endsWith("/secretBook/sheets/query"))return ok({sheets:[
      {sheet_id:"tab1",title:"show",grid_properties:{row_count:51,column_count:21}},
      {sheet_id:"tab2",hidden:true,title:"outsideTitle",grid_properties:{row_count:1,column_count:1}}]});
    if(pathname.endsWith("/values/tab1!U51:U51"))return ok({spreadsheetToken:"secretBook",valueRange:{range:"tab1!U51:U51",values:[[0]]}});
    throw Error("Unexpected request");
  });
  assert.equal((await run("open")).items[0].ticket,null);
  assert.equal((await run("read","fake")).issue,"readAccess");
  assert.equal((await run("enableReader")).reader,true);
  assert.equal((await run("cancel")).reader,false);
  await run("enableReader");now+=6000;
  const root=await run("check");
  assert.equal(root.reader,true);
  const [doc,sheet]=root.items;
  assert.equal((await run("read","arbitrary",{obj_token:"hiddenToken"})).issue,"stale");
  const other=await request({action:"read",ticket:doc.ticket},await auth("other"));
  assert.equal((await other.json()).issue,"stale");
  assert.equal(content,0);
  const {blocks}=await run("read",doc.ticket);
  assert.equal(blocks[1].text,"<script>sample</script>");
  assert.deepEqual(blocks[0].children,[1,2,3]);
  const pic=await request({action:"read",ticket:blocks[2].ticket});
  assert.equal(pic.headers.get("cache-control"),"no-store");
  assert.equal(await pic.text(),"picture");
  for(const ticket of [sheet.ticket,blocks[3].ticket]){
    const {tabs}=await run("read",ticket);
    assert.equal(tabs.length,1);
    assert.equal((await run("read",tabs[0].ticket,{row:-1})).issue,"stale");
    const result=await run("read",tabs[0].ticket,{row:50,col:20});
    assert.deepEqual(result.cells,[["0"]]);
    assert.deepEqual(result.columns,["U"]);
  }
  const before=content;
  moved=true;
  assert.equal((await run("read",doc.ticket)).issue,"stale");
  assert.equal((await run("read",blocks[2].ticket)).issue,"stale");
  moved=false;now+=601000;
  assert.equal((await run("read",doc.ticket)).issue,"stale");
  assert.equal(content,before);
  const saved=await crypt(env.DATA_KEY,slot,state.get(slot),true);
  assert.doesNotMatch(JSON.stringify(saved),/insideTitle|hiddenToken|script|imageId|secretBook/);
});
