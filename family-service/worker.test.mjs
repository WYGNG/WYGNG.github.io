import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.mjs";

test("GitHub App login, private volume, conflict and logout", async t=>{
  const origin="https://example.test";
  const key=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64");
  const env={ORIGIN:origin,CLIENT_ID:"test",CLIENT_SECRET:"mock",SESSION_KEY:key(),DATA_KEY:key()};
  const sha="b".repeat(40);
  let transport, relatives, rooms, journey, shares, commute;
  let shareCalls=0;
  const albumFiles=new Map();
  let owner=0, privateRepo=true, file, tokenCalls=0, challenge;
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    if (url.startsWith("https://restapi.amap.com/")) {
      assert.equal(new URL(url).searchParams.get("key"),env.AMAP_WEB_SERVICE_KEY);
      assert.equal(options.headers,undefined);
      return Response.json({status:"0",info:"INVALID_USER_DOMAIN"});
    }
    if(url.endsWith("/access_token")){
      tokenCalls++;
      const {code_verifier}=JSON.parse(options.body);
      assert.equal(Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code_verifier))).toString("base64url"),challenge);
      return Response.json({access_token:"mock-access-token"});
    }
    if (url==="https://surl.amap.com/demoOffice") {
      shareCalls++;
      return Response.redirect("https://wb.amap.com/?p=B001,31.25,121.5,Studio");
    }
    if (url==="https://surl.amap.com/demoStart") {
      shareCalls++;
      assert.equal(options.headers,undefined);
      return Response.redirect("https://wb.amap.com/?p=B000,31.1,121.4,Demo");
    }
    assert.equal(options.headers.Authorization,"Bearer mock-access-token");
    if (url.includes("/contents/home/route-shares.enc")) {
      return shares ? Response.json({sha,content:shares,size:shares.length}) : Response.json({}, {status:404});
    }
    if(url.endsWith("/user")) return Response.json({id:owner});
    if(url.endsWith("/WYGNG-private")) return Response.json({private:privateRepo});
    if (url.includes("/contents/albums/")) {
      const path=new URL(url).pathname.split("/contents/")[1];
      if (path==="albums/photos") {
        const dirs=[...albumFiles.keys()].filter(p=>p.startsWith("albums/photos/"));
        return dirs.length ? Response.json(dirs.map(p=>({type:"dir",name:p.split("/")[2]}))) : Response.json({}, {status:404});
      }
      if (options.method==="PUT" || options.method==="DELETE") {
        const update=JSON.parse(options.body);
        if (update.sha!==(albumFiles.has(path)?sha:undefined)) return Response.json({}, {status:409});
        if (options.method==="DELETE") albumFiles.delete(path);
        else albumFiles.set(path,update.content);
        return Response.json({content:{sha}});
      }
      const content=albumFiles.get(path);
      return content ? Response.json({sha,size:content.length,content}) : Response.json({}, {status:404});
    }
    if(url.includes("/contents/home/import.pub")){
      if(options.method==="PUT"){
        transport=JSON.parse(Buffer.from(JSON.parse(options.body).content,"base64").toString());
        return Response.json({});
      }
      return Response.json({}, {status:transport?200:404});
    }
    if(url.includes("/contents/home/commute.enc")){
      if(options.method==="PUT"){
        commute=JSON.parse(options.body).content;
        return Response.json({content:{sha}});
      }
      return commute ? Response.json({sha,content:commute,size:commute.length}) : Response.json({},{status:404});
    }
    if(url.includes("/contents/home/journey.enc")){
      if (options.method==="PUT") {
        const update=JSON.parse(options.body);
        assert.equal(update.sha,sha);
        journey=update.content;
        return Response.json({content:{sha}});
      }
      assert.ok(!options.method || options.method==="GET");
      return journey ? Response.json({sha,content:journey,size:journey.length}) : Response.json({}, {status:404});
    }
    if(url.includes("/contents/home/rooms.enc")) {
      if(options.method==="PUT") {
        const update=JSON.parse(options.body);
        assert.equal(update.sha,sha);
        rooms=update.content;
        return Response.json({content:{sha}});
      }
      return rooms ? Response.json({sha,content:rooms,size:rooms.length}):Response.json({}, {status:404});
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
  // Older links should keep the selected book without carrying over display preferences.
  assert.equal((await call("/auth/login?book=journal&mono=1",cookie)).headers.get("location"),"/family.html#journal");
  assert.equal((await call("/auth/login?book=journal",cookie)).headers.get("location"),"/family.html#journal");
  assert.equal((await call("/auth/login?book=reminders",cookie)).headers.get("location"),"/family.html#reminders");
  assert.equal((await call("/auth/login?book=couple",cookie)).headers.get("location"),"/family.html#couple");
  assert.equal((await call("/auth/login?book=https://example.com",cookie)).headers.get("location"),"/family.html#shelf");
  assert.ok(!cookie.includes("mock-access-token"));
  assert.equal((await call("/api/home")).status,401);
  assert.equal((await call("/api/reminders")).status,401);
  assert.equal((await call("/api/rooms")).status,401);
  assert.equal((await call("/api/rooms","","PUT","{}")).status,401);
  assert.equal((await call("/api/reminders",cookie,"PUT","{}")).status,405);
  assert.equal((await call("/api/couple")).status,401);
  assert.equal((await call("/api/couple","","PUT","{}")).status,401);
  assert.equal((await call("/api/home",cookie+"bad")).status,401);
  assert.equal((await call("/api/other",cookie)).status,404);
  privateRepo=false;
  assert.equal((await call("/api/home",cookie)).status,403);
  assert.equal((await call("/api/couple",cookie)).status,403);
  assert.equal((await call("/api/reminders",cookie)).status,403);
  assert.equal((await call("/api/rooms",cookie)).status,403);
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
  await t.test("Owner-only album index, authenticated import, revisions and separate encrypted photos",async()=>{
    const index="/api/albums",photos=index+"/L0001/photos",indexPath="albums/archive.enc";
    assert.equal((await call("/auth/login?book=albums",cookie)).headers.get("location"),"/family.html#albums");
    for (const path of [index,photos]) {
      assert.equal((await call(path)).status,401);
      assert.equal((await call(path,"","PUT","{}")).status,401);
      assert.equal((await call(path,cookie,"PUT","{}","https://elsewhere.test")).status,403);
      privateRepo=false;
      assert.equal((await call(path,cookie)).status,403);
      assert.equal((await call(path,cookie,"PUT","{}")).status,403);
      privateRepo=true;
      assert.equal((await call(path,cookie,"POST")).status,405);
    }
    assert.equal((await call("/api/albums/other/photos",cookie)).status,404);
    assert.equal((await call("/api/albums/photos/L0001",cookie)).status,404);
    assert.equal((await call(index,cookie)).status,404);
    const fields={title:"example folder",day:"2003",category:"sample",tags:"example",note:""};
    const doc={entries:[{id:"L0001",...fields}],stories:[{title:"theme",body:"demo",ids:["L0001"]}]};
    albumFiles.set(indexPath,pack("home",doc));
    assert.equal((await call(index,cookie)).status,500);
    albumFiles.set(indexPath,pack("albums",{...doc,preface:"never send to client"}));
    const read=await call(index,cookie);
    assert.equal(read.headers.get("Cache-Control"),"no-store");
    assert.deepEqual(await read.json(),{sha,items:doc,illustrated:[]});
    const put=(path,update)=>call(path,cookie,"PUT",JSON.stringify(update));
    const change={sha,id:"L0001",changes:{...fields,title:"revised title",note:"private example"}};
    assert.equal((await put(index,{...change,sha:"c".repeat(40)})).status,409);
    assert.equal((await put(index,{...change,changes:{...fields,id:"L0002"}})).status,400);
    assert.equal((await put(index,{...change,changes:{...fields,note:"x".repeat(65536)}})).status,413);
    assert.deepEqual(await (await put(index,change)).json(),{sha,id:"L0001"});
    assert.deepEqual(await (await put(index,{...change,id:null})).json(),{sha,id:"L0002"});
    const saved=(await (await call(index,cookie)).json()).items;
    assert.equal(saved.entries[0].folder,fields.title);
    assert.equal(saved.entries[0].note,change.changes.note);
    assert.deepEqual(saved.stories,doc.stories);
    const encrypted=albumFiles.get(indexPath);
    assert.ok(!Buffer.from(encrypted,"base64").toString().includes(change.changes.note));
    const photo={sha:null,items:["data:image/jpeg;base64,/9j/2Q=="]};
    assert.deepEqual(await (await call(photos,cookie)).json(),{items:[],sha:null});
    assert.equal((await put(index+"/L0099/photos",photo)).status,404);
    assert.equal((await put(photos,{...photo,items:["data:text/html;base64,AA=="]})).status,400);
    assert.equal((await put(photos,{...photo,items:Array(13).fill(photo.items[0])})).status,400);
    assert.equal((await put(photos,{...photo,items:[]})).status,400);
    assert.deepEqual(await (await put(photos,photo)).json(),{sha,id:"L0001"});
    assert.equal((await put(photos,photo)).status,409);
    assert.equal((await put(photos,{...photo,sha:"c".repeat(40)})).status,409);
    const result=await call(photos,cookie);
    assert.equal(result.headers.get("Cache-Control"),"no-store");
    assert.deepEqual(await result.json(),{...photo,sha});
    assert.deepEqual((await (await call(index,cookie)).json()).illustrated,["L0001"]);
    const bundle=albumFiles.get("albums/photos/L0001/archive.enc");
    assert.ok(!Buffer.from(bundle,"base64").toString().includes(photo.items[0]));
    albumFiles.set("albums/photos/L0002/archive.enc",bundle);
    assert.equal((await call(index+"/L0002/photos",cookie)).status,500);
    albumFiles.delete("albums/photos/L0002/archive.enc");
    assert.deepEqual(await (await put(photos,{sha,items:[]})).json(),{sha:null,id:"L0001"});
    assert.deepEqual((await (await call(index,cookie)).json()).illustrated,[]);
    assert.equal(albumFiles.get(indexPath),encrypted);
  });
  // The route archive is authenticated, read-only and bound to this view only.
  assert.equal((await call("/auth/login?book=homecoming",cookie)).headers.get("location"),"/family.html#homecoming");
  assert.equal((await call("/api/homecoming")).status,401);
  assert.equal((await call("/api/homecoming",cookie)).status,404);
  const locations={start:{name:"example",unit:"private-unit"}};
  journey=pack("home",locations);
  assert.equal((await call("/api/homecoming",cookie)).status,500);
  journey=pack("homecoming",locations);
  privateRepo=false;
  assert.equal((await call("/api/homecoming",cookie)).status,403);
  privateRepo=true;
  const trip=await call("/api/homecoming",cookie);
  assert.equal(trip.headers.get("Cache-Control"),"no-store");
  assert.deepEqual(await trip.json(),{sha,items:locations});
  for(const method of ["PUT","POST"]) assert.equal((await call("/api/homecoming",cookie,method,"{}")).status,405);
  const drive="/api/homecoming/drive";
  const pair=JSON.stringify({points:[[121,31],[118,32]]});
  assert.equal((await call(drive,"","POST",pair)).status,401);
  assert.equal((await call(drive,cookie)).status,405);
  assert.equal((await call(drive,cookie,"POST",pair)).status,404);
  env.AMAP_WEB_SERVICE_KEY="private-key-mock";
  assert.equal((await call(drive,cookie,"POST",pair,"https://other.test")).status,403);
  privateRepo=false;
  assert.equal((await call(drive,cookie,"POST",pair)).status,403);
  privateRepo=true;
  assert.equal((await call(drive,cookie,"POST","{}")).status,400);
  assert.equal((await call(drive,cookie,"POST"," ".repeat(513))).status,413);
  const available=await (await call("/api/homecoming",cookie)).json();
  assert.deepEqual(available,{sha,items:locations,serverDriving:true});
  const denied=await call(drive,cookie,"POST",pair);
  assert.equal(denied.headers.get("Cache-Control"),"no-store");
  assert.deepEqual(await denied.json(),{issue:"auth-domain"});
  delete env.AMAP_WEB_SERVICE_KEY;
  const ref="https://surl.amap.com/demoStart";
  shares=pack("homecoming",{start:ref});
  assert.deepEqual((await (await call("/api/homecoming",cookie)).json()).items,locations);
  shares=pack("route-shares",{start:ref});
  assert.equal((await call("/api/homecoming")).status,401);
  assert.equal(shareCalls,0);
  const withShare=await (await call("/api/homecoming",cookie)).json();
  assert.deepEqual(withShare.items.start,{...locations.start,share:ref,sharePoint:[121.4,31.1]});
  assert.equal(shareCalls,1);
  // Only the authenticated point patch can change the location archive.
  const edit="/api/homecoming/points";
  const pin={sha,points:{start:[121,31]}};
  const updatePin=(body,auth=cookie)=>call(edit,auth,"PUT",JSON.stringify(body));
  assert.equal((await updatePin(pin,"")).status,401);
  assert.equal((await call(edit,cookie)).status,405);
  assert.equal((await updatePin({...pin,sha:"0".repeat(40)})).status,409);
  for (const points of [{}, {unit:[121,31]}, {start:[31,121]}, {start:"text"}, {start:[0,0]}, {start:[121,31,0]}])
    assert.equal((await updatePin({sha,points})).status,400);
  assert.equal((await updatePin({...pin,items:{start:{name:"changed"}}})).status,200);
  assert.ok(!Buffer.from(journey,"base64").toString().includes("private-unit"));
  const savedPlaces=await (await call("/api/homecoming",cookie)).json();
  assert.deepEqual(savedPlaces.items,{start:{...locations.start,point:[121,31]}});
  assert.equal(shareCalls,1);
  shares=undefined;
  assert.equal((await updatePin({sha,points:{start:null}})).status,200);
  assert.deepEqual((await (await call("/api/homecoming",cookie)).json()).items,locations);
  await t.test("commute is an independent private book, resolves only saved links and restricts edits to pins",async()=>{
    const path="/api/commute",lookup=path+"/locate",edit=path+"/points";
    assert.equal((await call("/auth/login?book=commute",cookie)).headers.get("location"),"/family.html#commute");
    assert.equal((await call(path,cookie)).status,404);
    const data={start:{address:"mock-private-unit",zip:"000000"},mine:{name:"Studio",share:"https://surl.amap.com/demoOffice"},
      partner:{match:"Other",name:"Other"}};
    commute=pack("homecoming",data);
    assert.equal((await call(path,cookie)).status,500);
    commute=pack("commute",data);
    const post=JSON.stringify({office:"mine",share:"https://untrusted.invalid"});
    const visits=shareCalls;
    assert.equal((await call(path)).status,401);
    assert.equal((await call(lookup,"","POST",post)).status,401);
    assert.equal((await call(lookup,cookie,"POST",post,"https://other.invalid")).status,403);
    privateRepo=false;
    assert.equal((await call(path,cookie)).status,403);
    privateRepo=true;
    assert.equal((await call(path,cookie,"PUT","{}")).status,405);
    const res=await call(path,cookie);
    assert.equal(res.headers.get("cache-control"),"no-store");
    assert.deepEqual((await res.json()).items,data);
    assert.equal((await call(lookup,cookie,"POST","{}")).status,400);
    assert.equal(shareCalls,visits);
    shares=pack("route-shares",{start:ref,jiuhua:ref,wolong:ref});
    assert.deepEqual(await (await call(lookup,cookie,"POST",post)).json(),{start:[121.4,31.1],mine:[121.5,31.25]});
    assert.equal(shareCalls,visits+2);
    const check=await call(lookup,cookie,"POST",JSON.stringify({office:"mine",inspect:true}));
    assert.deepEqual(await check.json(),{start:[121.4,31.1],mine:[121.5,31.25],source:"matched"});
    const patch=(points,rev=sha)=>call(edit,cookie,"PUT",JSON.stringify({points,sha:rev}));
    assert.equal((await patch({address:[121,31]})).status,400);
    assert.equal((await patch({mine:[121,31]},"c".repeat(40))).status,409);
    assert.equal((await patch({mine:[121,31]})).status,200);
    assert.doesNotMatch(Buffer.from(commute,"base64").toString(),/mock-private-unit|Studio/);
    assert.deepEqual((await (await call(path,cookie)).json()).items,{...data,mine:{...data.mine,point:[121,31]}});
    shares=undefined;
  });
  // Use a synthetic plan. A successful save must not alter other rooms,
  // geometry, the original archive, or a different book.
  assert.equal((await call("/api/rooms",cookie)).status,404);
  const source={rooms:[{id:"test",points:"0,0 40,0 40,40"},{id:"other",status:"待确认"}]};
  rooms=pack("home",source);
  assert.equal((await call("/api/rooms",cookie)).status,500);
  rooms=pack("rooms",source);
  const board=await call("/api/rooms",cookie);
  assert.equal(board.headers.get("Cache-Control"),"no-store");
  assert.deepEqual(await board.json(),{sha,items:source});
  const changes={plan:"sample room proposal",dimensions:"size",spent:311,budget:null,status:"已规划"};
  const patch={sha,id:"test",changes:{...changes,points:"replaced"}};
  const put=async input=>(await call("/api/rooms",cookie,"PUT",JSON.stringify(input))).status;
  assert.equal(await put({...patch,sha:"c".repeat(40)}),409);
  assert.equal(await put({...patch,id:"unknown"}),404);
  assert.equal(await put({...patch,changes:{...changes,spent:-5}}),400);
  assert.equal(await put({...patch,changes:{...changes,plan:"a".repeat(4001)}}),400);
  assert.equal(await put({...patch,changes:{...changes,status:"other"}}),400);
  const original=file;
  assert.equal(await put(patch),200);
  assert.equal(file,original);
  assert.ok(!Buffer.from(rooms,"base64").toString().includes(changes.plan));
  Object.assign(source.rooms[0],changes);
  assert.deepEqual(await (await call("/api/rooms",cookie)).json(),{sha,items:source});
  file=pack("home",items);
  assert.deepEqual(await (await call("/api/home",cookie)).json(),{items,sha});
  assert.equal((await call("/api/couple",cookie)).status,500);
  file=pack("home",items,true);
  assert.equal((await call("/api/home",cookie)).status,500);
  const moments=["love","wedding","birthdayLeft","birthdayRight"].map(kind=>({
    ...items[0],kind,image:"data:image/webp;base64,YQ=="
  }));
  assert.equal((await call("/api/days")).status,401);
  assert.equal((await call("/auth/login?book=days",cookie)).headers.get("location"),"/family.html#days");
  assert.equal((await call("/auth/login?book=feishu",cookie)).headers.get("location"),"/family.html#feishu");
  file=pack("couple",moments);
  const count=await (await call("/api/days",cookie)).json();
  assert.deepEqual(Object.keys(count).sort(),["days","untilMidnight"]);
  assert.equal(count.days,Math.floor((Date.now()+8*3600000-Date.parse(moments[2].day))/86400000));
  assert.ok(count.untilMidnight>0 && count.untilMidnight<=86400000);
  assert.equal((await call("/api/days",cookie,"PUT","{}")).status,405);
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
