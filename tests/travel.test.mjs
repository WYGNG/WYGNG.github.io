import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildTravel, mapSelection, period} from "../travel-data.js";

const json=name=>JSON.parse(readFileSync(new URL("../assets/"+name+".json",import.meta.url),"utf8"));
const shapes=json("city-shapes");
const records=json("travel-records");
const data=buildTravel(records,shapes);
const day=date=>data.years.flatMap(y=>y.timeline).find(e=>e.date===date);

test("城市与省级行政区和清单一致，省份完成率使用完整地级区划",()=>{
  const {provinces,grouped}=mapSelection(data);
  const expected={
    安徽:"合肥 芜湖 铜陵 池州 宣城 黄山 马鞍山 安庆 滁州 蚌埠 淮南 宿州 阜阳 六安",
    江苏:"南京 苏州 无锡 常州 镇江 扬州 泰州 南通 盐城 淮安 宿迁 徐州 连云港",
    浙江:"杭州 湖州 嘉兴 绍兴 金华 宁波 舟山", 山东:"青岛 枣庄 烟台 潍坊 威海 日照 菏泽",
    河南:"郑州 开封 平顶山 许昌 商丘 南阳 周口", 辽宁:"沈阳 大连 鞍山 营口 辽阳 铁岭",
    江西:"萍乡 新余 宜春", 湖南:"长沙 岳阳 株洲", 陕西:"西安 咸阳 渭南",
    湖北:"武汉 咸宁", 吉林:"长春 松原", 黑龙江:"哈尔滨", 河北:"廊坊", 北京:"北京", 上海:"上海"
  };
  assert.equal(data.cities.size,71);
  assert.equal(provinces.length,15);
  const base=json("province-shapes");
  for (const [region,names] of Object.entries(expected)) {
    assert.ok(base.some(p=>p.name===region && p.path));
    const cities=grouped.get(region);
    assert.deepEqual(cities.map(c=>c.name).sort(),names.split(" ").sort());
    assert.ok(cities.every(c=>c.path && c.label.length===2 && c.center.length===2));
  }
  assert.deepEqual(provinces.filter(p=>p.total>1 && p.percent===100).map(p=>p.name),["江苏"]);
  assert.equal(provinces.find(p=>p.name==="安徽").percent,87.5);
  assert.equal(data.amap.corners,979);
  assert.equal(data.amap.places,4041);
});

test("年度点亮、新增、累计和旅行次数，含空白年份",()=>{
  assert.equal(data.years.length,22);
  assert.equal(data.count,123);
  assert.equal(data.years.flatMap(y=>y.timeline).length,55);
  assert.deepEqual(data.years.filter(y=>y.cities.size).map(y=>[y.year,y.cities.size,y.added,y.total,y.count]),[
    [2005,1,1,1,1], [2006,2,2,3,2], [2007,1,1,4,1], [2012,8,8,12,8],
    [2017,3,3,15,3], [2019,3,2,17,3], [2020,4,2,19,2], [2021,3,1,20,3],
    [2022,4,1,21,4], [2023,31,22,43,32], [2024,11,0,43,11], [2025,33,23,66,33],
    [2026,20,5,71,20]
  ]);
  for (const row of data.years) {
    assert.equal(mapSelection(data,row.year,false).visible.length,row.cities.size);
    assert.equal(mapSelection(data,row.year,true).visible.length,row.total);
  }
  assert.equal(mapSelection(data,2010,true).visible.length,4);
  assert.equal(mapSelection(data,2010,false).visible.length,0);
});

test("部分日期保持原有精度，山东和北京按实际到访年份计算",()=>{
  assert.equal(period(data.cities.get("杭州").first),"2005年");
  assert.equal(period(data.cities.get("六安").first),"2007年暑假");
  assert.equal(period(data.cities.get("北京").first),"2017年11月");
  assert.equal(period(data.cities.get("南京").visits[1]),"2019年 · 月份待定");
  for (const city of mapSelection(data).grouped.get("山东")) assert.equal(period(city.first),"2012年暑假");
  assert.deepEqual(day("2023-05-07").cities,["廊坊","南通","连云港","淮安","扬州","泰州","安庆"]);
  assert.equal(day("2025-05-18").cities.length,11);
});

test("常驻与旅行分开统计，保留真实复访",()=>{
  assert.deepEqual(data.homes.map(h=>[h.city,h.date]),[["上海","2020-07-29"],["池州","2020-10-02"]]);
  assert.equal(data.cities.get("上海").first.date,"2019-09");
  assert.equal(data.cities.get("上海").visits.length,1);
  assert.equal(data.cities.get("池州").visits.length,0);
  assert.equal(data.cities.get("苏州").visits.length,8);
  assert.equal(data.cities.get("芜湖").visits.length,6);
});

test("增补城市、早期记录和同日多城自动更新各项指标，不合并月份不明的记录",()=>{
  const copy=structuredClone(records);
  copy.visits.push(
    {date:"2028-01-02",cities:["杭州"]},
    {date:"2028-01-01",cities:["淮北"]},
    {date:"2028-01-01",cities:["芜湖"]},
    {date:"2004",cities:["杭州"]},
    {date:"2004",cities:["南京"]}
  );
  const changed=buildTravel(copy,shapes);
  assert.equal(changed.years[0].timeline.length,2);
  assert.equal(changed.cities.get("杭州").first.year,2004);
  assert.equal(changed.years[1].added,0);
  const last=changed.years.at(-1);
  assert.deepEqual(last.timeline.map(e=>e.cities),[["淮北","芜湖"],["杭州"]]);
  assert.equal(last.total,72);
  assert.equal(last.added,1);
  assert.equal(changed.count,128);
});

test("拒绝无效日期和缺失轮廓",()=>{
  for (const date of ["2025-02-29","2024-02-30","2024-13","2024-00","20"]) {
    assert.throws(()=>buildTravel({visits:[{date,cities:["杭州"]}],residences:[]},shapes),/日期/);
  }
  assert.throws(()=>buildTravel({visits:[{date:"2024-02-29",cities:["未知城市"]}],residences:[]},shapes),/未找到城市轮廓/);
});
