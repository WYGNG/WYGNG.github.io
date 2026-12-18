import test from "node:test";
import assert from "node:assert/strict";
import {drivingRoute} from "./amap-route.mjs";
import {routeIssue,issues} from "../amap-status.js";

const points=[[121.5,31.2],[117.8,30.6]];

test("驾车授权错误按类别展示，不透传服务返回的请求细节",()=>{
  for (const [type,code] of Object.entries({
    INVALID_USER_SCODE:"auth-security", INVALID_USER_DOMAIN:"auth-domain", USERKEY_PLAT_NOMATCH:"auth-platform",
    INVALID_USER_KEY:"auth-key",INVALID_USER_SIGNATURE:"auth-signature",INVALID_USER_IP:"auth-ip",
    INSUFFICIENT_PRIVILEGES:"auth-permission", DAILY_QUERY_OVER_LIMIT:"quota", TIMEOUT:"network"
  })) {
    const issue=routeIssue({info:type+"?key=hidden-content"});
    assert.equal(issue,code);
    assert.ok(issues[issue] && !issues[issue].includes("hidden-content"));
  }
});

test("服务端只投递坐标和规划参数，返回道路点列、里程、用时和指引",async t=>{
  const key="fake-private-service-key";
  let calls=0;
  t.mock.method(globalThis,"fetch",async (url,options)=>{
    calls++;
    const endpoint=new URL(url);
    assert.equal(endpoint.origin+endpoint.pathname,"https://restapi.amap.com/v3/direction/driving");
    assert.equal(options.redirect,"manual");
    assert.equal(options.headers,undefined);
    assert.equal(endpoint.searchParams.get("origin"),points[0].join());
    assert.equal(endpoint.searchParams.get("destination"),points[1].join());
    assert.equal(endpoint.searchParams.get("key"),key);
    return Response.json({status:"1",metadata:key,route:{paths:[{duration:"452",distance:"12000",
      steps:[{instruction:"示例道路",polyline:"121.5,31.2;117.8,30.6",extra:key}]}]}});
  });
  for (const wrong of [[],[points[0],points[0]],[[0,0],points[0]],null,[...points,[120,32]]])
    assert.deepEqual(await drivingRoute(key,wrong),{issue:"points"});
  assert.equal(calls,0);
  const data=await drivingRoute(key,points);
  assert.equal(calls,1);
  assert.deepEqual(data,{route:{distance:12000,time:452,steps:[{instruction:"示例道路",path:points}]}});
});

test("凭据错误、缺失道路、超限及网络故障均可安全回退",async t=>{
  let reply;
  t.mock.method(globalThis,"fetch",async()=>reply());
  for (const [create,issue] of [
    [()=>Response.json({status:"0",info:"INVALID_USER_KEY secret"}),"auth-key"],
    [()=>Response.json({status:"1",route:{paths:[{distance:45,steps:[{polyline:"121,31;0,0"}]}]}}),"route"],
    [()=>new Response(null,{status:429}),"quota"],
    [()=>{throw Error("url contains key");},"network"]
  ]) {
    reply=create;
    assert.deepEqual(await drivingRoute("mock",points),{issue});
  }
});

test("electric bicycle uses the dedicated service, follows no redirect and cannot request other routes",async t=>{
  let calls=0;
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    calls++;
    assert.equal(new URL(url).pathname,"/v5/direction/electrobike");
    assert.equal(options.redirect,"manual");
    return Response.json({status:"1",route:{paths:[{cost:{duration:92},distance:"420",
      steps:[{polyline:"121.5,31.2;121.51,31.21"}]}]}});
  });
  const local=[points[0],[121.51,31.21]];
  assert.equal((await drivingRoute("fixture",local,"ride")).route.time,92);
  assert.equal((await drivingRoute("fixture",local,"other")).issue,"points");
  assert.equal(calls,1);
});

test("Shanghai subway routes include the real walk to and from stations, no bus or missing geometry",async t=>{
  const walk={walking:{steps:[{instruction:"步行",polyline:"121,31;121.01,31.02"}]}};
  const ride={name:"地铁示例线",departure_stop:{name:"甲"},arrival_stop:{name:"乙"},polyline:"121.01,31.02;121.02,31.04;121.05,31.09"};
  const plan=line=>({distance:"5000",duration:"600",segments:[walk,{bus:{buslines:[line]}},
    {walking:{steps:[{polyline:"121.05,31.09;121.1,31.1"}]}}]});
  const transits=[plan({...ride,name:"示例公交"}),plan({...ride,polyline:null}),plan(ride)];
  t.mock.method(globalThis,"fetch",async url=>{
    const u=new URL(url);
    assert.equal(u.pathname,"/v3/direction/transit/integrated");
    assert.equal(u.searchParams.get("city"),"310000");
    return Response.json({status:"1",route:{transits}});
  });
  const run=()=>drivingRoute("fixture",[[121,31],[121.1,31.1]],"metro");
  const {route}=await run();
  assert.equal(route.steps.length,3);
  assert.equal(route.steps[1].instruction,"地铁示例线 · 甲 · 乙");
  assert.deepEqual(route.steps[1].path[1],[121.02,31.04]);
  transits.pop();
  assert.deepEqual(await run(),{issue:"route"});
});
