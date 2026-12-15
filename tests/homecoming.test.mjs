import test from "node:test";
import assert from "node:assert/strict";
import {routeFor,journeyAt,chinaToday,trainLink,navigationLink} from "../home-routes.js";

for (const [key,place,station,code] of [
  ["jiuhua","九华山","九华山","JSU"],["wolong","卧龙岗","南阳东","NOF"]
]) {
  test("张江自驾到"+place+"，终点为游客中心，非高铁站",()=>{
    const route=routeFor(key,"drive");
    assert.equal(route.legs.length,1);
    const [drive]=route.legs;
    assert.equal(drive.from.name,"张江高科地铁站");
    assert.ok(drive.to.name.includes(place));
    assert.match(drive.to.name,/游客服务中心$/);
    assert.ok(route.stops.every(s=>!journeyAt(route,s.at).train));
    const nav=new URL(navigationLink(drive));
    assert.equal(nav.origin+nav.pathname,"https://uri.amap.com/navigation");
    assert.equal(nav.searchParams.get("mode"),"car");
    assert.equal(nav.searchParams.get("coordinate"),"gaode");
    assert.equal(nav.searchParams.get("callnative"),"1");
    assert.ok(nav.searchParams.get("from").endsWith(drive.from.name));
    assert.ok(nav.searchParams.get("to").endsWith(drive.to.city+drive.to.name));
    const planned=new URL(navigationLink(drive,[null,[118,30]]));
    assert.ok(planned.searchParams.get("to").startsWith("118,30,"));
    assert.equal(nav.searchParams.get("from"),planned.searchParams.get("from"));
  });
  test("乘高铁到"+place+"，只有两站之间使用列车，前后高德接驳",()=>{
    const route=routeFor(key,"rail");
    const [first,train,last]=route.legs;
    assert.equal(first.to.name,"上海虹桥站");
    assert.equal(first.to,train.from);
    assert.equal(train.to,last.from);
    assert.equal(last.from.name,station+"站");
    assert.equal(last.to,route.target.arrival);
    assert.ok(new URL(navigationLink(first)).searchParams.get("to").endsWith(first.to.name));
    assert.ok(new URL(navigationLink(last)).searchParams.get("from").endsWith(station+"站"));
    const url=new URL(trainLink(train,"2027-02-01"));
    assert.equal(url.origin+url.pathname,"https://kyfw.12306.cn/otn/leftTicket/init");
    assert.equal(url.searchParams.get("fs"),"上海虹桥,AOH");
    assert.equal(url.searchParams.get("ts"),station+","+code);
    assert.equal(url.searchParams.get("date"),"2027-02-01");
    assert.equal(journeyAt(route,0).train,false);
    for (const [i,stop] of route.stops.entries()) {
      const state=journeyAt(route,stop.at);
      assert.equal(state.index,i);
      assert.equal(state.train,i>=train.start && i<last.start);
      assert.equal(state.arrived,i===route.stops.length-1);
    }
    assert.equal(journeyAt(route,1).arrived,true);
  });
}
test("12306 默认日期按北京时间跨年",()=>{
  assert.equal(chinaToday(new Date("2026-12-31T15:59:59Z")),"2026-12-31");
  assert.equal(chinaToday(new Date("2026-12-31T16:00:00Z")),"2027-01-01");
});
