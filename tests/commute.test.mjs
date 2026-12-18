import test from "node:test";
import assert from "node:assert/strict";
import {commuteLeg} from "../commute.js";
import {navigationLink} from "../home-routes.js";
import {planLocal,subwayPlan} from "../amap-driving.js";

const home={city:"示例市",name:"家园",point:[121,31],address:"unit-detail",zip:"000000"};
const demo={start:home,mine:{...home,name:"楼甲",point:[121.1,31.1]},partner:{...home,name:"楼乙",point:[121.2,31.2]}};
test("both directions and both destinations preserve pins, exclude address fields and map to the chosen mode",()=>{
  for(const office of ["mine","partner"])for(const reverse of [true,false]){
    for(const [mode,id] of [["ride","ride"],["metro","bus"],["car","car"]]){
      const leg=commuteLeg(demo,office,mode,reverse);
      assert.doesNotMatch(JSON.stringify(leg),/unit-detail|000000|address/);
      assert.equal(leg.from.id,reverse?office:"start");
      assert.equal(leg.to.id,reverse?"start":office);
      const url=new URL(navigationLink(leg));
      assert.equal(url.searchParams.get("mode"),id);
      assert.ok(url.searchParams.get("from").startsWith(leg.from.point.join()+","));
      assert.ok(url.searchParams.get("to").startsWith(leg.to.point.join()+","));
    }
  }
  assert.throws(()=>commuteLeg(demo,"unknown","ride"));
  assert.equal(navigationLink(commuteLeg({...demo,mine:{name:"unknown"}},"mine","car")),null);
});
test("subway with walks skips bus alternatives, ordinary cycling stays labelled",async()=>{
  const path=[home.point,demo.mine.point];
  const walk={transit_mode:"WALK",distance:102,path};
  const bus={transit_mode:"BUS",path};
  const rail={transit_mode:"SUBWAY",transit:{lines:[{name:"地铁示例线",path}]}};
  assert.equal(subwayPlan([{segments:[bus,rail]}]),null);
  const route=subwayPlan([{segments:[bus]},{segments:[walk,rail,walk]}]);
  assert.equal(route.steps.length,3);
  assert.equal(route.steps[1].instruction,"地铁示例线");
  const A={plugin:(_,fn)=>fn(),Riding:class {search(a,b,cb){cb("complete",{routes:[{rides:[{path}]}]})}}};
  const result=await planLocal(A,"ride",[{},{}],path,()=>{});
  assert.match(result.label,/普通骑行参考/);
  assert.deepEqual(result.route.steps[0].path,path);
});
