import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {civilDay,daysSince,seasonOf,travelMemories} from "../handscroll-data.js";
import {buildTravel} from "../travel-data.js";

test("人生天数按自然日计算，包含闰日并拒绝无效或未来日期",()=>{
  assert.equal(daysSince("2024-02-28","2024-03-01"),2);
  assert.equal(daysSince("2024-02-29","2024-02-29"),0);
  assert.equal(daysSince("2024-03-10","2024-03-11"),1);
  assert.equal(daysSince("2024-02-29","2025-03-01"),366);
  assert.equal(daysSince("2025-03-01","2024-02-29"),null);
  for (const value of ["","2024-10","2023-02-29","2026-04-31","2024-1-2"]) {
    assert.ok(Number.isNaN(civilDay(value)));
    assert.equal(daysSince(value,"2026-12-31"),null);
  }
});

test("四季画廊按月份选择初始画作，冬季跨年",()=>{
  const indices=Array.from({length:12},(_,i)=>seasonOf("2026-"+String(i+1).padStart(2,"0")+"-01"));
  assert.deepEqual(indices,[3,3,0,0,0,1,1,1,2,2,2,3]);
});

const places=["杭州","南京","北京","上海"].map(name=>({name,region:"测试"}));
const data=buildTravel({
  residences:[{date:"2019-02-13",city:"上海"}],
  visits:[
    {date:"2016",cities:["南京"]},
    {date:"2017-02",cities:["北京"]},
    {date:"2018-02-12",cities:["南京"]},
    {date:"2020-02-29",cities:["杭州"]},
    {date:"2022-02-12",cities:["杭州"]},
    {date:"2022-02-12",cities:["南京"]},
    {date:"2024-02-12",cities:["上海"]},
    {date:"2025-02-12",cities:["北京"]}
  ]
},places);

test("那年今日只列往年同一天的旅行，保留同日多城与重复到访",()=>{
  const result=travelMemories(data,"2024-02-12");
  assert.ok(result.exact);
  assert.deepEqual(result.entries.map(row=>[row.date,row.cities]),[
    ["2022-02-12",["杭州","南京"]],["2018-02-12",["南京"]]
  ]);
  assert.equal(travelMemories(data,"2024-02-29").entries[0].date,"2020-02-29");
});

test("往年此月排除常驻、待定和本年记录，没有往事时留空",()=>{
  const result=travelMemories(data,"2024-02-13");
  assert.equal(result.exact,false);
  assert.deepEqual(result.entries.map(row=>row.date),["2022-02-12","2020-02-29","2018-02-12"]);
  assert.deepEqual(travelMemories(data,"2024-01-01"),{entries:[],exact:false});
  assert.deepEqual(travelMemories(data,"2018-02-12"),{entries:[],exact:false});
});

test("技术手记保留旧文正文、日期和代码",()=>{
  const posts=JSON.parse(readFileSync(new URL("../assets/selection/articles.json",import.meta.url),"utf8"));
  assert.ok(posts.length>0);
  for (const post of posts) {
    assert.ok(Number.isFinite(civilDay(post.date)));
    for (const field of ["title","short","lang","body","code"]) assert.ok(post[field].trim());
  }
});
