import test from "node:test";
import assert from "node:assert/strict";
import {isShare} from "../place-points.js";
import {sharePoint,resolveShare,attachShares} from "./amap-share.mjs";

const link="https://surl.amap.com/demoShare123";
const poi="B0DEMO,31.205,121.475,示例小区,1";
test("高德地点分享的 p 字段按纬度、经度读取，兼容应用跳转及双层编码",()=>{
  for (const path of ["?p="+poi,"?p="+encodeURIComponent(poi),
    "?android="+encodeURIComponent("androidamap?action=shorturl&p="+encodeURIComponent(poi)),
    "?position=121.475,31.205","?lat=31.205&lng=121.475"]) {
    assert.deepEqual(sharePoint(new URL("https://wb.amap.com/"+path)),[121.475,31.205]);
  }
  for(const path of ["?p=demo,121.47,31.2,reverse","?p=demo,0,0","?center=121,31",
    "?position=121,31&coordinate=wgs84","?p=bad%ZZ"]) {
    assert.equal(sharePoint(new URL("https://wb.amap.com/"+path)),null);
  }
});

test("分享跳转仅限高德 HTTPS，禁止外站、凭据、非标准端口和无界跳转",async t=>{
  const reached=[];
  let target;
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    reached.push(url);
    assert.equal(options.redirect,"manual");
    assert.equal(options.headers,undefined);
    return new Response(null,{status:302,headers:{Location:target}});
  });
  for (const value of ["http://surl.amap.com/demo","https://surl.amap.com.evil.test/demo",
    "https://surl.amap.com/demo?url=x","https://surl.amap.com/demo/other"]) {
    assert.equal(isShare(value),false);
    assert.equal(await resolveShare(value),null);
  }
  assert.equal(reached.length,0);
  for (const bad of ["https://example.test","https://wb.amap.com.bad.test","https://m.amap.com:444",
    "https://name@wb.amap.com","file:///foo"]) {
    target=bad+"/?position=120,30";
    assert.equal(await resolveShare(link),null);
  }
  assert.deepEqual(reached,Array(5).fill(link));
  target="http://wb.amap.com/";
  assert.equal(await resolveShare(link),null);
  assert.deepEqual(reached.slice(5),[link,...Array(3).fill("https://wb.amap.com/")]);
});

test("分享链接在城市范围内才用于导航，两个方向都能核实时纠正对调",()=>{
  const a={id:"start",link:"https://surl.amap.com/demoCityA",point:[121.5,31.2]};
  const b={id:"jiuhua",link:"https://surl.amap.com/demoCityB",point:[117.8,30.6]};
  const c={id:"wolong",link:"https://surl.amap.com/demoCityC",point:[112.6,33]};
  for (const entries of [[a,b,c],[{...a,id:b.id},{...b,id:a.id},c]]) {
    const places={start:{},jiuhua:{},wolong:{}};
    attachShares(places,entries);
    for (const row of [a,b,c]) assert.deepEqual(places[row.id],{share:row.link,sharePoint:row.point});
  }
  const places={start:{},jiuhua:{},wolong:{}};
  attachShares(places,[{...a,point:[116.4,39.9]},{...b,point:null},c]);
  assert.deepEqual(places.start,{});
  assert.deepEqual(places.jiuhua,{share:b.link});
  assert.deepEqual(places.wolong,{share:c.link,sharePoint:c.point});
});

test("定位区分办公楼名称匹配、仅有坐标、另一地点名称冲突",async t=>{
  let target;
  t.mock.method(globalThis,"fetch",async()=>Response.redirect(target,302));
  for(const [name,ok] of [["示例大厦 Ｙ２ 栋",true],["附近道路",false],["另一幢楼",false]]){
    target="https://wb.amap.com/?p="+encodeURIComponent("id,31.2,121.5,"+name);
    let matched=false;
    const point=await resolveShare(link,"另一幢楼",test=>{matched=test("示例大厦Y2")});
    assert.equal(matched,ok);
    assert.deepEqual(point,name==="另一幢楼"?null:[121.5,31.2]);
  }
});
