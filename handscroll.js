import {loadAtlas,sketchAtlas} from "./atlas.js?v=4";
import {cover,passage,town} from "./life-scroll.js?v=2";
import {recommend} from "./music.js?v=4";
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

$("countDays").onclick=()=>{
  openReader("days-reader","我的人生天数");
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
  ["coffee.png","一杯咖啡","Rachel Michetti · Pikolo Espresso Bar · CC0"],
  ["rocket.jpg","暮色中的猎鹰九号","SpaceX · 公有领域"],
  ["hubble_deep_field.jpg","哈勃极深场","NASA / ESA · 哈勃空间望远镜"]
];
let printIndex=0;
function viewPrint(i) {
  printIndex=(i+photos.length)%photos.length;
  const [file,title,credit]=photos[printIndex];
  if (!reader.open) {
    openReader("photo-reader",title);
    make("img",readerBody);
    const bar=make("div",readerBody);
    make("button",bar,"上一幅").onclick=()=>viewPrint(printIndex-1);
    make("small",bar);
    make("button",bar,"下一幅").onclick=()=>viewPrint(printIndex+1);
  }
  $("readerTitle").textContent=title;
  const img=readerBody.querySelector("img");
  img.alt=title;
  img.src="assets/selection/"+file;
  readerBody.querySelector("small").textContent=credit;
}
reader.addEventListener("keydown",e=>{
  if (!reader.classList.contains("photo-reader")) return;
  if (e.key==="ArrowLeft") viewPrint(printIndex-1);
  if (e.key==="ArrowRight") viewPrint(printIndex+1);
});
photos.forEach(([file,title],i)=>{
  const button=make("button",$("publicPrints"));
  const img=make("img",button);
  img.alt="";
  img.loading="lazy";
  img.src="assets/selection/"+file;
  make("span",button,title);
  button.onclick=()=>viewPrint(i);
});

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
}).catch(()=>{ $("essayList").textContent="文章暂时无法载入，可从技术问道进入旧站归档。"; });
