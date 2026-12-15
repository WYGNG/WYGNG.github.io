import test from "node:test";
import assert from "node:assert/strict";
import {routeFor,journeyAt,chinaToday,trainLink,navigationLink} from "../home-routes.js";

const places={
  start:{name:"示例甲",city:"甲市",unit:"private-apartment"},
  jiuhua:{name:"示例乙",city:"乙市"},
  wolong:{name:"示例丙",city:"丙市"}
};
for (const [key,place,station,code] of [
  ["jiuhua","青阳","九华山","JSU"],["wolong","南阳","南阳东","NOF"]
]) {
  test("自驾到"+place+"，仅使用登录后读取的地名",()=>{
    const route=routeFor(key,"drive",places);
    assert.equal(route.legs.length,1);
    const [drive]=route.legs;
    assert.equal(drive.from.name,places.start.name);
    assert.deepEqual(drive.to,places[key]);
    assert.equal(route.stops.at(-1).name,place);
    assert.ok(!JSON.stringify(route).includes(places.start.unit));
    assert.ok(!decodeURIComponent(navigationLink(drive)).includes(places.start.unit));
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
  test(place+" 返程同步反转车站、接驳、车票和动画",()=>{
    for (const mode of ["drive","rail"]) {
      const outbound=routeFor(key,mode,places);
      const inbound=routeFor(key,mode,places,true);
      assert.deepEqual(inbound.stops.map(s=>s.name),outbound.stops.map(s=>s.name).reverse());
      assert.deepEqual(inbound.legs[0].from,places[key]);
      assert.equal(inbound.legs.at(-1).to.name,places.start.name);
      assert.ok(!JSON.stringify(inbound).includes(places.start.unit));
      assert.ok(journeyAt(inbound,1).arrived);
      if (mode==="rail") {
        const ticket=new URL(trainLink(inbound.legs[1],"2027-04-05"));
        assert.equal(ticket.searchParams.get("fs"),station+","+code);
        assert.equal(ticket.searchParams.get("ts"),"上海虹桥,AOH");
        assert.equal(inbound.legs[0].to,inbound.legs[1].from);
        assert.equal(inbound.legs[1].to,inbound.legs[2].from);
      }
    }
  });
  test("乘高铁到"+place+"，只有两站之间使用列车，前后高德接驳",()=>{
    const route=routeFor(key,"rail",places);
    const [first,train,last]=route.legs;
    assert.equal(first.to.name,"上海虹桥站");
    assert.equal(first.to,train.from);
    assert.equal(train.to,last.from);
    assert.equal(last.from.name,station+"站");
    assert.deepEqual(last.to,places[key]);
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
