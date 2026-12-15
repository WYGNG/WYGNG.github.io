import test from "node:test";
import assert from "node:assert/strict";
import {planDrive} from "../amap-driving.js";
import {parsePoint} from "../place-points.js";
import {navigationLink,routeFor} from "../home-routes.js";

const a=[121.45,31.22],b=[117.9,30.6];
const road=[{keyword:"甲地",city:"甲市"},{keyword:"乙地",city:"乙市"}];
const places={
  start:{city:"甲市",name:"甲地",point:a,unit:"not-for-export"},
  jiuhua:{city:"乙市",name:"乙地",point:b}
};

test("高德定位支持经纬度、地点和完整路线链接，不使用屏幕中心或短链",()=>{
  for(const input of ["121.45，31.22","121.45 31.22","121.45, 31.22",
    "https://uri.amap.com/marker?position=121.45%2C31.22"]) assert.deepEqual(parsePoint(input),a);
  const full="https://ditu.amap.com/dir?from[lnglat]=121.45,31.22&to[lnglat]=117.9,30.6";
  assert.deepEqual(parsePoint(full,"from"),a);
  assert.deepEqual(parsePoint(full,"to"),b);
  for(const input of ["31,121","0,0","https://amap.com/place/B123?center=121.45,31.22",
    "https://example.com/?position=121,31","https://surl.amap.com/abc","", "1e2,20"])
    assert.equal(parsePoint(input),null);
});

test("确认地点后，外部路线独立于站内预览，返程和接驳共享坐标",()=>{
  for(const reverse of [true,false]) {
    const drive=routeFor("jiuhua","drive",places,reverse).legs[0];
    const url=new URL(navigationLink(drive));
    assert.ok(url.searchParams.get("from").startsWith((reverse?b:a)+","));
    assert.ok(url.searchParams.get("to").startsWith((reverse?a:b)+","));
    assert.ok(!decodeURIComponent(url.href).includes(places.start.unit));
    const [first,train,last]=routeFor("jiuhua","rail",places,reverse).legs;
    assert.ok(navigationLink(first));
    assert.equal(navigationLink(train),null);
    assert.ok(navigationLink(last));
    assert.equal(navigationLink(drive,[null,null]),null);
  }
});

function sdk(drive) {
  return {
    plugin(name,ready){ready();},
    PlaceSearch:class {
      constructor({city,citylimit}) {this.city=city; assert.equal(citylimit,true);}
      search(name,done) {
        const idx=road.findIndex(r=>r.city===this.city && r.keyword===name);
        const location=[a,b][idx];
        done("complete",{poiList:{pois:[{name:name+"便利店",location:b},{name,location}]}});
      }
    },
    Driving:class {search(...args){drive(...args);}}
  };
}

test("先按城市分别定位，驾车接口拒绝后仍能用坐标打开高德",async()=>{
  const sequence=[];
  const A=sdk((start,end,done)=>{
    sequence.push("drive");
    assert.deepEqual([start,end],[a,b]);
    done("error",{info:"INVALID_USER_SCODE"});
  });
  await assert.rejects(planDrive(A,road,[],points=>{
    sequence.push("points");
    assert.deepEqual(points,[a,b]);
  },()=>({})),/auth/);
  assert.deepEqual(sequence,["points","drive"]);
});

test("已定位不再查关键词，允许数字字符串或缺失用时的有效路线",async()=>{
  const A=sdk((start,end,done)=>{
    assert.ok(start instanceof A.LngLat && end instanceof A.LngLat);
    assert.deepEqual([start.p,end.p],[a,b]);
    done("complete",{routes:[{distance:"12500",time:"435"}]});
  });
  A.LngLat=class {constructor(...p){this.p=p;}};
  A.PlaceSearch=class {constructor(){throw Error("unexpected lookup");}};
  const result=await planDrive(A,road,[a,b],()=>{},()=>({}));
  assert.deepEqual(result.points,[a,b]);
  assert.equal(result.caption,"高德驾车 · 12.5 公里 · 预计 8 分钟");
});

test("驾车请求无回调时超时退出，已取得的起终点仍可导航",async t=>{
  t.mock.timers.enable({apis:["setTimeout"]});
  let points;
  const A=sdk(()=>t.mock.timers.tick(10000));
  await assert.rejects(planDrive(A,road,[],p=>{points=p;},()=>({})),/network/);
  assert.deepEqual(points,[a,b]);
});

test("单点搜索不可用时保留驾车关键词查询，识别返回的 start 和 end",async()=>{
  const A=sdk((input,done)=>{
    assert.deepEqual(input,road);
    done("complete",{routes:[{steps:[]}],start:{location:a},end:{location:b}});
  });
  delete A.PlaceSearch;
  const result=await planDrive(A,road,[],()=>{},()=>({}));
  assert.deepEqual(result.points,[a,b]);
  assert.equal(result.caption,"高德驾车");
});

test("同名地点不能随意选中，缺失终点时报告具体原因",async()=>{
  const A=sdk((input,done)=>done("no_data",{}));
  A.PlaceSearch=class {
    search(name,done) {done("complete",{poiList:{pois:[{name,location:b},{name,location:a}]}});}
  };
  await assert.rejects(planDrive(A,road,[a,null],p=>assert.deepEqual(p,[a,null]),()=>({})),/end/);
});

test("空坐标不能当成已定位的家庭地点",async()=>{
  const A=sdk((input,done)=>done("no_data",{}));
  A.PlaceSearch=class {
    search(name,done) {done("complete",{poiList:{pois:[{name,location:[0,0]}]}});}
  };
  await assert.rejects(planDrive(A,road,[[0,0],b],p=>assert.deepEqual(p,[null,b]),()=>({})),/start/);
});

test("家庭分享坐标用于往返和接驳，导航参数不携带分享码或门牌",()=>{
  const ref="https://surl.amap.com/demoPoint";
  const source={start:places.start,wolong:{name:"乙地",city:"乙市",share:ref,sharePoint:b}};
  for (const reverse of [true,false]) {
    const leg=routeFor("wolong","drive",source,reverse).legs[0];
    const href=navigationLink(leg);
    assert.equal(new URL(href).searchParams.get(reverse?"from":"to"),b+",乙市乙地");
    assert.ok(!href.includes("demoPoint"));
    assert.ok(!href.includes(places.start.unit));
    assert.ok(navigationLink(routeFor("wolong","rail",source,reverse).legs[reverse?0:2]));
  }
});

test("仅一端有分享坐标时，关键词查询不会替换分享位置",async()=>{
  const calls=[];
  const A=sdk((...args)=>{
    const done=args.pop();
    calls.push(args);
    done("complete",{origin:a,destination:[118,32],routes:[{distance:500}]});
  });
  delete A.PlaceSearch;
  const result=await planDrive(A,road,[null,b],()=>{},()=>({}));
  assert.deepEqual(result.points,[a,b]);
  assert.deepEqual(calls,[[road],[a,b]]);
});

test("地点名称未匹配时尝试精确地址解析，拒绝城市中心",async()=>{
  let level="兴趣点";
  const A=sdk((...args)=>{
    const done=args.pop();
    if(args.length===1) return done("no_data",{});
    done("complete",{routes:[{distance:500}]});
  });
  A.PlaceSearch=class {search(name,cb){cb("no_data",{});}};
  A.Geocoder=class {
    getLocation(address,done) {
      assert.equal(address,"甲市甲地");
      done("complete",{geocodes:[{location:a,level,addressComponent:{city:"甲市"}}]});
    }
  };
  const result=await planDrive(A,road,[null,b],()=>{},()=>({}));
  assert.deepEqual(result.points,[a,b]);
  level="市";
  await assert.rejects(planDrive(A,road,[null,b],()=>{},()=>({})),/start/);
});
