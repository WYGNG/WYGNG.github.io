import {loadAtlas,sketchAtlas} from "./atlas.js?v=4";
import {cover,passage,town} from "./life-scroll.js?v=4";
import {recommend} from "./music.js?v=6";
import {civilDay,daysSince,seasonOf,travelMemories} from "./handscroll-data.js";

const paper=$("chronicle"),night=$("gatherings"),summit=$("summit");
const reader=$("rollReader"),readerBody=$("readerBody");
const rail=$("scrollRail"),panel=$("panel");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const animate=()=>!reduced.matches && !document.body.classList.contains("motion-off");
const compact=new Intl.NumberFormat("zh-CN");
const dates=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Shanghai"});
const today=()=>dates.format(new Date());

function make(tag,parent,text) {
  const el=document.createElement(tag);
  if (text!==undefined) el.textContent=text;
  parent.append(el);
  return el;
}
function go(id) {
  const section=$(id);
  section.focus({preventScroll:true});
  section.scrollIntoView({block:"start",behavior:animate()?"smooth":"instant"});
}
for (const button of document.querySelectorAll("[data-scroll]")) {
  button.onclick=()=>go(button.dataset.scroll);
}

// The scroll position is read once per animation frame. Never trap wheel or touch input.
let scheduled=false;
let currentSection;
function position() {
  scheduled=false;
  const view=innerHeight,top=paper.getBoundingClientRect().top;
  const below=night.getBoundingClientRect().top;
  const active=below<view*.42 ? night : top<view*.54 ? paper : summit;
  document.body.classList.toggle("below-fold",top<view*.74);
  document.body.classList.toggle("past-cover",top<=0);
  if (active!==currentSection) {
    currentSection=active;
    for (const button of rail.children) {
      if (button.dataset.scroll===active.id) button.setAttribute("aria-current","location");
      else button.removeAttribute("aria-current");
    }
  }
  if (animate() && top<view && below>0) {
    const y=Math.min(1,Math.max(-1,top/view));
    paper.style.setProperty("--rise",y.toFixed(3));
  }
}
function schedule() {
  if (scheduled) return;
  scheduled=true;
  requestAnimationFrame(position);
}
addEventListener("scroll",schedule,{passive:true});
addEventListener("resize",schedule);
new ResizeObserver(schedule).observe(summit);
position();

const reveal=new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    if (!isIntersecting) continue;
    target.classList.add("in-view");
    reveal.unobserve(target);
  }
},{threshold:.13});
document.querySelectorAll("[data-rise]").forEach(el=>reveal.observe(el));

let returnTo;
document.addEventListener("click",e=>{
  const trigger=e.target.closest("[data-page],.chapter-window");
  if (!trigger || !panel.hidden) return;
  returnTo=trigger;
  if (!animate() || trigger.dataset.page==="family") return;
  const rect=trigger.getBoundingClientRect();
  const ring=make("div",document.body);
  ring.className="gold-ripple";
  ring.style.left=(e.detail ? e.clientX : rect.left+rect.width/2)+"px";
  ring.style.top=(e.detail ? e.clientY : rect.top+rect.height/2)+"px";
  ring.addEventListener("animationend",()=>ring.remove(),{once:true});
  setTimeout(()=>ring.remove(),600);
},true);
function syncPanel() {
  for (const el of [summit,$("handscroll"),rail,$("tinyPlayer")]) el.inert=!panel.hidden;
  if (panel.hidden) {
    returnTo?.focus({preventScroll:true});
    returnTo=null;
  }
}
new MutationObserver(syncPanel).observe(panel,{attributes:true,attributeFilter:["hidden"]});
syncPanel();

// One timeline, with the same deep links, captions and artwork as 人生长卷.
const trail=$("yearTrail");
const stageNames=["幼年","小太阳","童之梦","实验小学","青阳三中","青阳中学","合工大","中科大","蔚来","字节跳动"];
function chapter(i) {
  const [from,to,name]=lifeStages[i];
  [...trail.children].forEach((button,n)=>button.setAttribute("aria-pressed",String(i===n)));
  $("chapterWindow").href="#lifescroll/"+(i+1);
  $("chapterNumber").textContent="卷"+"一二三四五六七八九十"[i];
  $("chapterArt").src=cover(i);
  $("chapterName").textContent=name;
  $("chapterSpan").textContent=from+" — "+to+"　"+town(i);
  $("chapterCaption").textContent=passage(i);
}
for (const [i,[year,,name]] of lifeStages.entries()) {
  const button=make("button",trail);
  button.setAttribute("aria-label",year+"年 · "+name);
  make("b",button,year);
  make("span",button,stageNames[i] || name);
  button.onclick=()=>chapter(i);
}
chapter(0);
$("rollVolumes").textContent=lifeStages.length;

let atlas;
function daily() {
  const date=today();
  $("rollYears").textContent=Number(date.slice(0,4))-lifeStages[0][0];
  const ageField=$("rollYears").closest("div");
  ageField.title="按公历年份计算，自 "+lifeStages[0][0]+" 年起";
  recommend(civilDay(date));
  if (!atlas) return;
  const {entries,exact}=travelMemories(atlas.data,date);
  const tip=$("pastJourney");
  tip.removeAttribute("title");
  tip.textContent="翻开本机日录";
  if (entries.length) {
    const entry=entries[0];
    const label=entry.date.replaceAll("-",".")+" · "+entry.cities.join("、");
    tip.textContent=(exact?"":"往年此月 · ")+label;
    tip.title=tip.textContent;
  }
}
daily();
setInterval(()=>{
  if (!document.hidden) daily();
},60000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) daily(); });

// Preserve the original local journal. Only append city-level public memories.
for (const button of document.querySelectorAll("[data-page=memories]")) {
  button.addEventListener("click",async()=>{
    const heading=main.querySelector("h2");
    const result=atlas || await loadAtlas().catch(()=>null);
    if (!result || !heading?.isConnected || panel.hidden) return;
    const {entries,exact}=travelMemories(result.data,today());
    if (!entries.length) return;
    const section=make("section",main);
    section.className="travel-almanac";
    make("h3",section,exact?"那年今日 · 山河足迹":"往年此月 · 山河足迹");
    for (const {date,cities} of entries) {
      const row=make("p",section);
      make("time",row,date.replaceAll("-",".")).dateTime=date;
      row.append(cities.join("、"));
    }
    make("button",section,"查看山河足迹 →").onclick=()=>page("travel");
  });
}

const previews=new IntersectionObserver(entries=>{
  if (!entries.some(entry=>entry.isIntersecting)) return;
  previews.disconnect();
  loadAtlas().then(result=>{
    atlas=result;
    const {data}=result;
    $("rollCities").textContent=data.cities.size;
    $("rollProvinces").textContent=data.provinces.size;
    $("mapYears").textContent=data.start+" — "+data.end+" · DataV.GeoAtlas";
    sketchAtlas($("rollAtlas"),atlas);
    $("mapWait").hidden=true;
    daily();
  }).catch(()=>{ $("mapWait").textContent="地图暂时无法加载，点此打开山河足迹"; });
},{rootMargin:"400px"});
previews.observe(paper);

const seasons=["春","夏","秋","冬"];
const seals=night.querySelector(".season-seals");
let season=-1;
function painting(i) {
  season=i;
  $("scenePrint").src="assets/"+scenes[i].file+".webp";
  $("scenePoem").textContent=scenes[i].label.slice(4);
  [...seals.children].forEach((button,n)=>button.setAttribute("aria-pressed",String(n===i)));
}
seasons.forEach((name,i)=>{
  const button=make("button",seals,name);
  button.onclick=()=>painting(i);
});
painting(seasonOf(today()));
$("viewSeason").onclick=()=>{
  chooseScene(season);
  go("summit");
};

function openReader(type,title) {
  reader.className=type;
  readerBody.replaceChildren();
  make("h2",readerBody,title).id="readerTitle";
  if (!reader.open) reader.showModal();
  reader.scrollTop=0;
}
$("exitReader").onclick=()=>reader.close();
reader.addEventListener("close",()=>readerBody.replaceChildren());
reader.addEventListener("click",e=>{ if(e.target===reader) reader.close(); });

$("guestDays").onclick=()=>{
  openReader("days-reader","天数计算器");
  const label=make("label",readerBody,"出生日期");
  const input=make("input",label);
  input.type="date";
  input.min="0001-01-01";
  input.max=today();
  const output=make("output",readerBody);
  make("p",readerBody,"按北京时间计算已过天数。日期只在本页计算，关闭即清除。");
  input.oninput=()=>{
    const days=daysSince(input.value,today());
    output.textContent=days===null ? "请选择今天或更早的日期" : "已走过 "+compact.format(days)+" 天";
  };
};

const photos=[
  ["moonwalk.jpg", "月球上的足迹", "1969 · NASA · 阿波罗 11 号", "阿波罗 11 号登月舱旁，人类第一次在地球以外的天体上漫步。"],
  ["golden-spike.jpg", "两洋铁路会师", "1869 · 安德鲁·拉塞尔", "在美国犹他州，两台机车迎头相对。人们站上车头，庆祝东西两段铁路接通。"],
  ["great-wall.jpg", "长城之行", "1972 · 美国白宫摄影办公室", "尼克松访华期间，与夫人来到长城。"],
  ["riis.jpg", "另一半人怎样生活", "雅各布·里斯 · 纽约", "里斯将镜头对准拥挤的纽约廉租公寓，把城市的另一面带到读者眼前。"],
  ["yosemite.jpg", "在优胜美地", "1903 · 安德伍德兄弟", "西奥多·罗斯福与约翰·缪尔站在冰川点，远处是优胜美地的山谷。"],
  ["edison.jpg", "爱迪生与实验室", "托马斯·爱迪生 · 发明史", "从留声机到电灯，实验室把许多人的日常生活连在了一起。"],
  ["assembly.jpg", "汽车装配线", "20 世纪初 · 福特汽车", "移动装配线把工序送到工人手边，改变了汽车的制造方式。"],
  ["paris.jpg", "巴黎和会", "1919 · 巴黎", "第一次世界大战结束后，英、美、法、意四国领导人齐聚巴黎。"],
  ["lindbergh.jpg", "飞越大西洋", "1927 · 查尔斯·林德伯格", "林德伯格驾驶“圣路易斯精神号”，完成从纽约到巴黎的不经停单人飞行。"],
  ["dust.jpg", "黑色风暴", "1935 · 美国大平原", "一道尘墙逼近农舍。干旱与土地侵蚀让昔日的耕地变成漫天尘土。"],
  ["normandy.jpg", "驶向诺曼底", "1944 · 盟军登陆行动", "登陆艇里的士兵面向海岸，海滩已在前方。"],
  ["yalta.jpg", "雅尔塔会议", "1945 · 克里米亚", "丘吉尔、罗斯福与斯大林在里瓦几亚宫外合影。"],
  ["berlin.jpg", "柏林空运", "1948—1949 · 柏林", "人们仰望运送补给的飞机。封锁期间，空中航线承担起城市的物资运输。"],
  ["shepard.jpg", "白宫里的发射直播", "1961 · 美国白宫", "肯尼迪等人通过电视关注首位进入太空的美国宇航员艾伦·谢泼德的飞行。"],

  ["coffee.png","一杯咖啡","Rachel Michetti · Pikolo Espresso Bar · CC0"],
  ["rocket.jpg","暮色中的猎鹰九号","SpaceX · 公有领域"],
  ["hubble_deep_field.jpg","哈勃极深场","NASA / ESA · 哈勃空间望远镜"]
];
let printIndex=0;
function viewPrint(i) {
  printIndex=(i+photos.length)%photos.length;
  const [file,title,credit,caption]=photos[printIndex];
  if (!reader.open) {
    openReader("photo-reader",title);
    make("img",readerBody);
    make("p",readerBody);
    const bar=make("div",readerBody);
    make("button",bar,"上一幅").onclick=()=>viewPrint(printIndex-1);
    make("small",bar);
    make("button",bar,"下一幅").onclick=()=>viewPrint(printIndex+1);
  }
  $("readerTitle").textContent=title;
  const img=readerBody.querySelector("img");
  img.alt=title;
  img.src="assets/selection/"+file;
  readerBody.querySelector("p").textContent=caption || "";
  readerBody.querySelector("small").textContent=(printIndex+1)+" / "+photos.length+"　"+credit;
}
reader.addEventListener("keydown",e=>{
  if (!reader.classList.contains("photo-reader")) return;
  if (e.key==="ArrowLeft") viewPrint(printIndex-1);
  if (e.key==="ArrowRight") viewPrint(printIndex+1);
});
const allPrints=$("allPrints");
function expandPrints(open) {
  allPrints.setAttribute("aria-expanded",String(open));
  allPrints.textContent=open?"收起影集 ↑":"全部 "+photos.length+" 幅 ↓";
  [...$("publicPrints").children].forEach((btn,i)=>{btn.hidden=!open && i>=3});
}
allPrints.onclick=()=>expandPrints(allPrints.getAttribute("aria-expanded")!=="true");
photos.forEach(([file,title],i)=>{
  const button=make("button",$("publicPrints"));
  const img=make("img",button);
  img.alt="";
  img.loading="lazy";
  img.src="assets/selection/"+file;
  make("span",button,title);
  button.onclick=()=>viewPrint(i);
});
expandPrints(false);

fetch("assets/selection/articles.json").then(response=>{
  if (!response.ok) throw Error();
  return response.json();
}).then(articles=>{
  for (const post of articles) {
    const button=make("button",$("essayList"));
    make("time",button,post.date.replaceAll("-",".")).dateTime=post.date;
    make("span",button,post.short);
    make("i",button,"↗");
    button.onclick=()=>{
      openReader("article-reader",post.title);
      make("small",readerBody,post.date+"　·　鱼缸屋旧文　·　"+post.lang);
      make("p",readerBody,post.body);
      make("code",make("pre",readerBody),post.code);
    };
  }
}).catch(()=>{ $("essayList").textContent="文章暂时无法载入，可从格物探微进入旧站归档。"; });
