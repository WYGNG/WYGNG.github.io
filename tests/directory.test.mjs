import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const script=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const source=script("resource-catalog.js")+"\n"+script("directory.js")+
  "\n;({directoryGroups,studyCatalog,resourceIndex,findResources,shelfStars})";
const readShelf=localStorage=>runInNewContext(source,{URL,localStorage});
const {directoryGroups,studyCatalog,resourceIndex,findResources}=readShelf();
const all=findResources("all","","");
const urls=items=>new Set(items.map(item=>item.url));

test("目录只包含无账号、查询参数和锚点的公开 HTTPS 入口",()=>{
  assert.ok(all.length>=260);
  for (const {name,url} of resourceIndex) {
    assert.ok(name.trim());
    const u=new URL(url);
    assert.equal(u.protocol,"https:");
    assert.equal(u.username+u.password+u.port+u.search+u.hash,"",name);
    assert.match(u.hostname,/\.[a-z]{2,}$/i);
    assert.doesNotMatch(u.hostname,/(?:^|\.)(?:internal|local|lan|localhost|corp|intranet|test|invalid)$/i);
    assert.doesNotMatch(decodeURIComponent(url),/\b(?:sessionid|access_token|password|api_key)\b|[\r\n]/i);
  }
});

test("跨栏目检索去重，保留各栏目中的共享入口",()=>{
  assert.equal(all.length,urls(resourceIndex).size);
  assert.equal(findResources("all",""," MDN ").filter(x=>x.name==="MDN").length,1);
  for (const key of ["tools","ai"]) assert.equal(findResources(key,"","chatgpt").length,1);
  for (const key of ["software","ai"]) assert.equal(findResources(key,"","vllm").length,1);
  assert.equal(findResources("all","","CUDA   nvidia.com").length,1);
  assert.equal(findResources("ai","开放数据与竞赛","Kaggle").length,2);
  assert.equal(findResources("books","","cuda").length,1);
  assert.equal(findResources("all","","<unmatched>").length,0);
});

test("星标只引用目录内的链接，损坏或禁用的存储不影响搜索",()=>{
  const sample=findResources("ai","","ChatGPT")[0];
  const stored=readShelf({getItem:()=>JSON.stringify([sample.url,sample.url,"https://unlisted.invalid/"])});
  assert.equal(stored.shelfStars.size,1);
  assert.equal(stored.findResources("stars","","",stored.shelfStars)[0].url,sample.url);
  for(const getItem of [()=>"{",()=>{throw Error("storage unavailable")},()=>"null"]) {
    const empty=readShelf({getItem});
    assert.equal(empty.shelfStars.size,0);
    assert.equal(empty.findResources("all","","").length,all.length);
  }
});

test("保留按章节索引记录的学习进度，每章至少有五个不同入口",()=>{
  const order={
    hardware:"电路与数字逻辑|半导体与芯片工艺|RTL与芯片设计|CPU指令集与架构|CPU微架构|SoC与总线|存储与互连|GPU与AI加速器|FPGA与验证|嵌入式与板级硬件|汽车电子与车载芯片|硬件调试与性能",
    software:"编程语言与工具链|算法与数据结构|操作系统原理|Linux内核与驱动|启动与嵌入式系统|Android系统与Framework|APP与跨平台开发|Web前端|网络与通信|后端与数据库|云原生与分布式|调试与性能优化|安全与工程质量|人工智能与大模型"
  };
  for (const [area,groups] of Object.entries(studyCatalog)) {
    assert.equal(groups.map(g=>g[0]).join("|"),order[area]);
    for(const [title,topics,practice,links] of groups) {
      assert.ok(topics && practice);
      const unique=urls(findResources(area,title,""));
      assert.equal(unique.size,links.length);
      assert.ok(unique.size>=5,title);
    }
  }
});

test("技术藏经阁每篇延伸阅读都对应原有学习章节",()=>{
  const titles=new Set(Object.values(studyCatalog).flat().map(row=>row[0]));
  const readings=directoryGroups.books.flatMap(([,entries])=>entries);
  assert.ok(readings.length>=14);
  for(const [name,,topic] of readings) assert.ok(titles.has(topic),name);
});
