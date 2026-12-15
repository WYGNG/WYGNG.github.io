import {buildTravel,mapSelection,period} from "./travel-data.js";

const svgNS = "http://www.w3.org/2000/svg";
const overview = [60,20,5480,4660];
const labels = {
  哈尔滨:[4210,745], 长春:[4760,1270], 沈阳:[4630,1615], 北京:[3530,1370],
  烟台:[4720,2010], 西安:[2900,2230], 郑州:[3250,2640], 上海:[4810,2590],
  池州:[4080,3430], 武汉:[3170,3150], 长沙:[3460,3540]
};
// Keep close neighbours legible in the province view. Offsets are in map units.
const nudges = {
  无锡:[-4,0], 苏州:[5,0], 芜湖:[-6,-3], 宣城:[5,2],
  平顶山:[-10,0], 许昌:[9,0], 开封:[-6,0], 商丘:[7,0],
  西安:[2,14], 咸阳:[-8,-14]
};

function node(tag,attrs,text) {
  const el=document.createElementNS(svgNS,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  if (text!==undefined) el.textContent=text;
  return el;
}
function add(parent,tag,text,cls) {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  if (text!==undefined) el.textContent=text;
  parent.append(el);
  return el;
}
function button(parent,text,action,cls) {
  const el=add(parent,"button",text,cls);
  el.type="button";
  el.onclick=action;
  return el;
}
function jump(target) {
  target.scrollIntoView({block:"start"});
}
async function read(name) {
  const response=await fetch("assets/"+name+".json",{cache:"no-cache"});
  if (!response.ok) throw Error("旅行数据暂时无法加载");
  return response.json();
}

// The handscroll and full atlas share one set of public shapes and records.
let atlasData;
export function loadAtlas() {
  if (!atlasData) {
    atlasData=Promise.all(["travel-records","city-shapes","province-shapes"].map(read))
      .then(([records,shapes,provinces])=>({data:buildTravel(records,shapes),provinces}))
      .catch(error=>{atlasData=null;throw error;});
  }
  return atlasData;
}
function nationalBase(base,provinces) {
  const mainland=node("svg",{width:5540,height:4330,overflow:"hidden"});
  mainland.append(...provinces.map(p=>node("path",{d:p.path})));
  base.append(mainland);
  const inset=node("svg",{x:4830,y:3560,width:565,height:877,viewBox:"3260 3340 1630 2530",class:"atlas-sea"});
  inset.append(node("rect",{x:3260,y:3340,width:1630,height:2530}),
    ...provinces.filter(p=>["","海南","广东","台湾","广西","福建","澳门","香港"].includes(p.name)).map(p=>node("path",{d:p.path})));
  base.append(inset);
}

export function sketchAtlas(svg,{data,provinces}) {
  svg.setAttribute("viewBox",overview.join(" "));
  const base=node("g",{class:"atlas-base"});
  nationalBase(base,provinces);
  const lit=node("g",{class:"roll-lit"});
  const marks=node("g",{class:"roll-places"});
  for (const [i,city] of [...data.cities.values()].entries()) {
    const shape=node("path",{d:city.path,class:city.homes.length?"resident":""});
    shape.style.animationDelay=(i*14)+"ms";
    lit.append(shape);
    if (!labels[city.name] || !["哈尔滨","北京","上海","池州","西安","长沙"].includes(city.name)) continue;
    const [x,y]=city.label,[tx,ty]=labels[city.name];
    marks.append(node("path",{d:`M${x},${y} L${tx},${ty}`}),
      node("circle",{cx:x,cy:y,r:31}),
      node("text",{x:tx,y:ty,"text-anchor":tx<x?"end":"start","dominant-baseline":"central"},city.name));
  }
  svg.replaceChildren(base,lit,marks);
}

export async function mountAtlas(root, locate, initialCity) {
  const {data,provinces}=await loadAtlas();
  if (!root.isConnected) return;
  const {years,start,end,amap}=data;
  const fmt=value=>value.toLocaleString("zh-CN");
  root.innerHTML=`
    <div class="atlas-range">
      <span>${start} — ${end}</span>
      <button type="button" data-jump="growth">历年增长 ↓</button>
      <button type="button" data-jump="timeline">旅行时间轴 ↓</button>
    </div>
    <dl class="atlas-stats">
      <div><dt>累计到访</dt><dd>${data.cities.size}<small>城</small></dd></div>
      <div><dt>省级行政区</dt><dd>${data.provinces.size}<small>个</small></dd></div>
      <div><dt>旅行到访</dt><dd>${fmt(data.count)}<small>次</small></dd></div>
      <div><dt>高德探索角落</dt><dd>${fmt(amap.corners)}<small>个</small></dd></div>
      <div><dt>高德到访地点</dt><dd>${fmt(amap.places)}<small>个</small></dd></div>
    </dl>
    <div class="atlas-badges"><span>常驻</span></div>
    <section class="atlas-explore" aria-label="城市地图与省市名录">
      <div class="atlas-tools">
        <select aria-label="地图年份" id="atlasYear"></select>
        <div class="atlas-modes" role="group" aria-label="地图统计范围" hidden>
          <button type="button" aria-pressed="true">当年</button><button type="button" aria-pressed="false">累计</button>
        </div>
        <span class="atlas-summary" role="status"></span>
      </div>
      <div class="atlas-spread">
        <div class="atlas-chart">
          <svg class="atlas-compass" aria-hidden="true" viewBox="0 0 68 84">
            <text x="34" y="14" text-anchor="middle" fill="currentColor" font-size="14">北</text>
            <g stroke="currentColor" stroke-width=".9" fill="none">
              <circle cx="34" cy="51" r="22"/><circle cx="34" cy="51" r="26" stroke-dasharray="1 4.44"/>
              <path d="M34 20 39 46 64 51 39 56 34 82 29 56 4 51 29 46Z"/>
              <path fill="currentColor" d="M34 20V51L29 46ZM64 51H34L39 46ZM34 82V51L39 56ZM4 51H34L29 46Z"/>
            </g>
          </svg>
          <button type="button" class="atlas-reset" hidden>‹ 全国</button>
          <svg class="atlas-map" role="img" aria-label="中国旅行足迹"></svg>
          <div class="atlas-key"><span>到访</span><span>常驻</span></div>
          <div class="atlas-hint" hidden></div>
        </div>
        <section class="atlas-directory" aria-label="足迹名录">
          <div class="atlas-heading"><h3 tabindex="-1">省份探索</h3><button type="button" hidden>全部省市</button></div>
          <input type="search" aria-label="搜索省份或城市" placeholder="搜索省份或城市" autocomplete="off">
          <div class="atlas-detail" aria-live="polite" hidden></div>
          <div class="atlas-list"></div>
        </section>
      </div>
    </section>
    <p class="atlas-source">按地级行政区统计，直辖市各计一城。旅行每到一城计一次，常驻只计入城市覆盖。城市边界参考 DataV.GeoAtlas。</p>
    <details class="amap-snapshot"><summary>高德足迹留念</summary>
      <p>高德记录历时 ${fmt(amap.days)} 天，约点亮 ${fmt(amap.areaKm2)} km²。旅行时间轴按实际到访时间整理。</p>
    </details>
    <section class="atlas-growth" aria-label="历年增长">
      <div class="atlas-heading"><h3>历年增长</h3><span>单位 · 城</span></div>
      <div class="growth-key"><span>累计城市</span><span>年度新增</span></div>
      <div class="growth-scroll"></div>
      <div class="growth-summary" aria-live="polite"></div>
    </section>
    <section class="atlas-timeline" aria-label="旅行时间轴">
      <div class="atlas-heading"><h3>旅行时间轴</h3><button type="button">回到地图 ↑</button></div>
      <div class="timeline-tools"><label>旅行年份 <select aria-label="旅行年份"></select></label><button type="button">倒序查看</button></div>
      <div class="year-list"></div>
    </section>`;
  const get=s=>root.querySelector(s);
  const map=get(".atlas-map"),list=get(".atlas-list"),detail=get(".atlas-detail");
  const search=get("input"), heading=get(".atlas-directory h3"), hint=get(".atlas-hint");
  const back=get(".atlas-directory .atlas-heading button"),reset=get(".atlas-reset");
  const picker=get("#atlasYear"),modes=get(".atlas-modes");
  const timeline=get(".atlas-timeline select"),explore=get(".atlas-explore");
  let year=0,cumulative=false,selection,region="",selected=null;
  const residence = city=>city.homes.some(h=>!year || (cumulative ? h.year<=year : h.year===year));
  for (const link of root.querySelectorAll("[data-jump]"))
    link.onclick=()=>jump(get(".atlas-"+link.dataset.jump));
  get(".atlas-timeline .atlas-heading button").onclick=()=>jump(explore);
  for (const select of [picker,timeline]) {
    select.add(new Option("全部年份","0"));
    for (const r of [...years].reverse()) select.add(new Option(r.year+" 年",r.year));
  }
  for (const name of new Set(data.homes.map(h=>h.city)))
    button(get(".atlas-badges"),name,()=>openCity(name),"home-link");
  for (const item of mapSelection(data).provinces) {
    if (item.total>1 && item.total===item.cities.length)
      button(get(".atlas-badges"),item.name+" · "+item.total+" 市全部点亮",()=>{
        setYear(0);
        chooseRegion(item.name);
        jump(explore);
      },"achievement");
  }

  function draw() {
    const visible=region ? selection.grouped.get(region) : selection.visible;
    const base=node("g",{class:"atlas-base","pointer-events":"none"});
    const lit=node("g",{class:"atlas-lit"});
    const titles=node("g",{"pointer-events":"none"});
    map.replaceChildren(base,lit,titles);
    reset.hidden=!region;
    hint.hidden=true;
    let box=overview;
    // Land stays in place while filtering. A province view includes unvisited
    // prefectures to show its full extent even in a single-city year.
    if (!region) {
      nationalBase(base,provinces);
    } else {
      base.append(node("path",{d:provinces.find(p=>p.name===region).path}));
      for (const shape of data.regions.get(region)) base.append(node("path",{d:shape.path}));
      const {x,y,width,height}=base.getBBox();
      const ratio=overview[2]/overview[3];
      const size=Math.max(width/ratio,height)*1.34;
      box=[x+width/2-size*ratio/2,y+height/2-size/2,size*ratio,size];
    }
    for (const city of visible) {
      const shape=node("path",{d:city.path,"data-city":city.name,class:residence(city)?"resident":""});
      shape.onclick=()=>choose(city);
      shape.onpointerenter=e=>{
        if (e.pointerType!=="mouse") return;
        hint.textContent=city.name+" · "+period(city.first);
        hint.hidden=false;
      };
      shape.onpointerleave=()=>{hint.hidden=true};
      lit.append(shape);
    }
    map.setAttribute("viewBox",box.join(" "));
    map.setAttribute("aria-label",(region||"全国")+" · 点亮 "+visible.length+" 城");
    for (const city of visible) {
      const [x,y]=city.label;
      if (!region && !labels[city.name]) continue;
      const [dx,dy]=nudges[city.name] || [0,0];
      const [tx,ty]=region ? [x+dx,y+dy] : labels[city.name];
      if (!region) {
        titles.append(node("path",{d:`M${x},${y} L${tx},${ty}`,stroke:"#ffe1a5","stroke-width":.9,fill:"none"}),
          node("circle",{cx:x,cy:y,r:19,fill:"#fff2c1"}));
      }
      const size=region ? box[3]*(visible.length>8 ? .032 : .035) : 180;
      titles.append(node("text",{x:tx,y:ty,"text-anchor":region?"middle":tx<x?"end":"start",
        "dominant-baseline":"central","font-size":size,"stroke-width":size*.25},city.name));
    }
  }

  function directory() {
    const q=search.value.trim().replace(/[市省]$/,"");
    list.replaceChildren();
    detail.replaceChildren();
    detail.hidden=true;
    heading.textContent=region || (q ? "搜索结果" : "省份探索");
    back.hidden=!region && !q;
    if (!selection.visible.length) {
      add(list,"p","这一年没有到访记录。");
    } else if (!region && !q) {
      for (const p of selection.provinces) {
        const b=button(list,p.name,()=>chooseRegion(p.name),"province");
        b.dataset.region=p.name;
        add(b,"small",p.cities.length+"/"+p.total);
        add(b,"span",Number(p.percent.toFixed(1))+"%");
        b.style.setProperty("--percent",p.percent+"%");
      }
    } else {
      const found=region ? selection.grouped.get(region) : selection.visible.filter(c=>c.name.includes(q)||c.region.includes(q));
      for (const city of found) {
        const b=button(list,city.name,()=>choose(city));
        b.dataset.city=city.name;
        b.classList.toggle("resident",residence(city));
        add(b,"small",region ? (residence(city)?"常驻":"") : city.region);
      }
      if (!found.length) add(list,"p","此范围内没有匹配城市。");
    }
  }

  function chooseRegion(name,city=null) {
    region=name;
    selected=city;
    search.value="";
    draw();
    directory();
    if (city) highlight();
    heading.focus({preventScroll:true});
    if (matchMedia("(max-width: 760px)").matches) get(".atlas-chart").scrollIntoView({block:"nearest"});
  }

  function highlight() {
    for (const el of root.querySelectorAll(".atlas-spread [data-city]")) {
      const active=el.dataset.city===selected.name;
      el.classList.toggle("is-current",active);
      if (el.tagName==="BUTTON") el.setAttribute("aria-pressed",String(active));
    }
    detail.hidden=false;
    detail.replaceChildren();
    const label=selected.region===selected.name ? selected.name : selected.region+" · "+selected.name;
    const bar=add(detail,"div",null,"atlas-heading");
    add(bar,"strong",label);
    button(bar,"高德地图定位 ↓",()=>locate(selected));
    add(detail,"p","首次到访 "+period(selected.first)+"　·　旅行 "+selected.visits.length+" 次");
    for (const home of selected.homes) add(detail,"p","常驻　"+period(home),"home-date");
    if (selected.visits.length) {
      const history=add(detail,"div",null,"city-history");
      for (const entry of selected.visits) add(history,"time",period(entry)).dateTime=entry.date;
    }
  }

  function choose(city) {
    if (city.region!==region) chooseRegion(city.region,city);
    else {
      selected=city;
      highlight();
    }
    detail.scrollIntoView({block:"nearest"});
  }
  function openCity(name) {
    const city=data.cities.get(name);
    if (!selection.visible.includes(city)) setYear(0);
    chooseRegion(city.region,city);
    jump(explore);
  }

  function setYear(value) {
    year=Number(value);
    picker.value=String(year);
    if (!year) cumulative=false;
    modes.hidden=!year;
    modes.children[0].setAttribute("aria-pressed",String(!cumulative));
    modes.children[1].setAttribute("aria-pressed",String(cumulative));
    selection=mapSelection(data,year,cumulative);
    const {row,visible}=selection;
    get(".atlas-summary").textContent=!row ? "全国 · "+visible.length+" 城" :
      (cumulative ? "截至 "+year+" 年" : year+" 年")+" · "+visible.length+" 城　当年新增 "+row.added+" 城";
    region="";
    selected=null;
    search.value="";
    draw();
    directory();
  }
  picker.onchange=()=>setYear(picker.value);
  Array.from(modes.children).forEach((b,i)=>b.onclick=()=>{cumulative=i===1;setYear(year)});
  reset.onclick=back.onclick=()=>chooseRegion("");
  search.oninput=()=>{
    if (region) {
      region="";
      selected=null;
      draw();
    }
    directory();
  };
  setYear(0);
  renderGrowth(get(".atlas-growth"),data,r=>{
    cumulative=false;
    setYear(r.year);
    jump(explore);
  });
  renderTimeline(get(".atlas-timeline"),data,openCity);
  if (data.cities.has(initialCity)) openCity(initialCity);
}

function renderGrowth(section,data,showYear) {
  const {years,cities}=data;
  const wrap=section.querySelector(".growth-scroll");
  const summary=section.querySelector(".growth-summary");
  const plot=add(wrap,"div",null,"growth-plot");
  const line=node("svg",{viewBox:"0 0 1000 100",preserveAspectRatio:"none","aria-hidden":"true"});
  const x=i=>1000*(i+.5)/years.length;
  const step=Math.ceil(cities.size/20)*5;
  const height=n=>n/(4*step)*100;
  for (let i=0;i<=4;i++) add(plot,"small",i*step).style.bottom=i*25+"%";
  const points=years.map((row,i)=>x(i)+","+(100-height(row.total))).join(" ");
  line.append(node("polygon",{points:x(0)+",100 "+points+" "+x(years.length-1)+",100"}),
    node("polyline",{points,fill:"none","vector-effect":"non-scaling-stroke"}));
  plot.append(line);
  const controls=[];
  function focusYear(row) {
    for (const [i,b] of controls.entries()) b.setAttribute("aria-pressed",String(years[i]===row));
    summary.replaceChildren();
    add(summary,"strong",row.year+" 年");
    add(summary,"span","新增 "+row.added+" 城　累计 "+row.total+" 城　旅行 "+row.count+" 次");
    button(summary,"查看地图 ↑",()=>showYear(row));
  }
  years.forEach((row,i)=>{
    const b=button(plot,"",()=>focusYear(row));
    b.setAttribute("aria-label",row.year+" 年，新增 "+row.added+" 城，累计 "+row.total+" 城");
    b.style.setProperty("--total",height(row.total)+"%");
    b.style.setProperty("--added",height(row.added)+"%");
    b.title=b.getAttribute("aria-label");
    b.onfocus=()=>focusYear(row);
    add(b,"i");
    add(b,"span",row.year);
    if (i%4===0 && years.length-1-i>1 || i===years.length-1) b.classList.add("tick");
    controls.push(b);
  });
  focusYear(years.at(-1));
  const details=add(section,"details",null,"annual-table");
  add(details,"summary","查看年度明细");
  const table=add(details,"table");
  const head=add(add(table,"thead"),"tr");
  for (const text of ["年份","旅行到访","年度新增","累计城市"]) add(head,"th",text);
  const body=add(table,"tbody");
  for (const row of years) {
    const tr=add(body,"tr");
    button(add(tr,"td"),row.year,()=>showYear(row));
    for (const value of [row.count,row.added,row.total]) add(tr,"td",value);
  }
}

function renderTimeline(section,data,openCity) {
  const list=section.querySelector(".year-list");
  const picker=section.querySelector("select");
  const order=section.querySelector(".timeline-tools button");
  let reverse=false;
  function render() {
    list.replaceChildren();
    const chosen=Number(picker.value);
    const rows=data.years.filter(row=>(!chosen || row.year===chosen) && row.cities.size);
    if (!rows.length) add(list,"p",chosen+" 年没有到访记录。");
    if (reverse) rows.reverse();
    for (const row of rows) {
      const block=add(list,"section",null,"travel-year");
      const head=add(block,"h4",row.year+" 年");
      add(head,"span","新增 "+row.added+" 城　累计 "+row.total+" 城");
      const entries=reverse ? [...row.timeline].reverse() : row.timeline;
      for (const entry of entries) {
        const line=add(block,"div",null,entry.city ? "timeline-row home-date" : "timeline-row");
        add(line,"time",period(entry,false)).dateTime=entry.date;
        if (entry.city) {
          button(line,entry.city+" · 常驻",()=>openCity(entry.city));
          continue;
        }
        const cities=add(line,"div");
        for (const name of entry.cities) button(cities,name,()=>openCity(name));
      }
    }
  }
  order.onclick=()=>{
    reverse=!reverse;
    order.textContent=reverse?"正序查看":"倒序查看";
    render();
  };
  picker.onchange=render;
  render();
}
