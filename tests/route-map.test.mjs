import assert from "node:assert/strict";
import test from "node:test";
import {measurePath,services} from "../route-map.js";
import {routeFor} from "../home-routes.js";

test("驾车回放按路段长度插值，忽略重复点与无效数据",()=>{
  const track=measurePath([null,[122,NaN],{lng:118,lat:30},[118,30],[119,30],[122,30]]);
  assert.deepEqual(track.points,[[118,30],[119,30],[122,30]]);
  assert.deepEqual(track.at(-1).position,[118,30]);
  assert.deepEqual(track.at(.5).position,[120,30]);
  assert.equal(track.at(.5).angle,90);
  assert.deepEqual(track.at(1).position,[122,30]);
  assert.equal(measurePath([[118,30],[118,30]]),null);
  assert.equal(measurePath([[181,31],[0,91]]),null);
});
test("高铁站序衔接上海虹桥及两座到达站，途经点顺序与归途动画一致",()=>{
  for(const key of ["jiuhua","wolong"]) {
    const {legs,target}=routeFor(key,"rail",{start:{name:"A",city:"甲"},[key]:{name:"B",city:"乙"}});
    const {from,to}=legs[1],{stops}=services[to.code];
    assert.deepEqual(stops[0].slice(1),from.point);
    assert.deepEqual(stops.at(-1).slice(1),to.point);
    const names=stops.map(([name])=>name);
    assert.deepEqual(names.filter(n=>target.rail.includes(n)),target.rail);
    assert.equal(names.at(-1)+"站",to.name);
  }
});
test("行程示意与长卷共用城市顺序，返程反转，车站接驳只使用两端",()=>{
  for (const key of ["jiuhua","wolong"]) {
    const places={start:{name:"甲",city:"甲市"},[key]:{name:"乙",city:"乙市"}};
    const outward=routeFor(key,"drive",places);
    const back=routeFor(key,"drive",places,true);
    assert.deepEqual(outward.legs[0].via,outward.target.drive);
    assert.deepEqual(back.legs[0].via,outward.legs[0].via.toReversed());
    assert.deepEqual(back.legs[0].via,back.stops.slice(1,-1).map(s=>s.name));
    for(const leg of routeFor(key,"rail",places).legs) assert.equal(leg.via,undefined);
  }
});
