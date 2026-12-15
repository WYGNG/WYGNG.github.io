import {destinations,routeFor,journeyAt,chinaToday,trainLink,navigationLink} from "./home-routes.js";
import {carriage} from "./carriage.js";
import {services,mapPlayer} from "./route-map.js";
import {drawScroll} from "./home-scroll.js";

const icons={
  drive:'<path d="m4 10 2-6h12l2 6m-16 0h16l2 3v5H2v-5zM5 18v2m14-2v2M5 14h2m10 0h2m-9 1h4"/>',
  rail:'<rect x="5" y="2" width="14" height="16" rx="4"/><path d="M5 11h14M5 6h14M8 15h1m6 0h1M8 18l-3 4m11-4 3 4M7 20h10"/>',
  play:'<path fill="currentColor" d="M7 4v16l12-8z"/>',
  pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  replay:'<path d="M4 10a8.4 8.4 0 1 1 1 7M4 4v6h6"/>',
  map:'<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
  arrow:'<path d="M5 19 19 5M6 5h13v13"/>',
};
const icon=name=>`<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;

// An optional live AMap preview for each road segment. Keep the outbound links
// independent of SDK availability and disregard replies after switching journeys.
function routePreview(root,loadAMap) {
  const sheet=root.querySelector(".return-map"),status=sheet.querySelector("[role=status]");
  const holder=sheet.querySelector(".return-map-box");
  let map,trigger,timeout,disposeMap;
  function close() {
    clearTimeout(timeout);
    trigger?.setAttribute("aria-expanded","false");
    trigger=null;
    disposeMap?.();disposeMap=null;
    map?.destroy();
    map=null;
    holder.replaceChildren();
    sheet.hidden=true;
  }
  sheet.querySelector("button").onclick=()=>{
    const previous=trigger;
    close();
    previous?.focus();
  };
  return {close,async open(leg,button,link) {
    const same=button===trigger;
    close();
    if (same) return;
    trigger=button;
    button.setAttribute("aria-expanded","true");
    sheet.hidden=false;
    const service=leg.train && services[leg.to.code];
    status.textContent=service?"正在展开高铁站序…":"正在向高德查询驾车路线…";
    const frame=document.createElement("div");
    holder.append(frame);
    sheet.scrollIntoView({block:"nearest"});
    const current=()=>frame.isConnected && trigger===button;
    const fail=()=>{
      if (!current()) return;
      clearTimeout(timeout);
      map?.destroy();
      map=null;
      frame.remove();
      if (service) {
        status.textContent="地图暂不可用 · "+service.number+" 参考站序　"+service.stops.map(([name])=>name).join(" → ");
        return;
      }
      status.textContent="暂时无法显示路线，可用「高德导航」或";
      const search=document.createElement("a");
      search.href="https://uri.amap.com/search?"+new URLSearchParams({
        keyword:leg.to.name,city:leg.to.city,src:"yugang",callnative:"1"
      });
      search.target="_blank";
      search.rel="noopener noreferrer";
      search.textContent="在高德搜索终点 ↗";
      status.append(search);
    };
    timeout=setTimeout(fail,18000);
    try {
      const A=await loadAMap();
      if (!current()) return;
      if (service) {
        clearTimeout(timeout);
        map=new A.Map(frame,{zoom:6,center:leg.from.point,viewMode:"2D"});
        status.textContent=service.number+" 参考站序 · 虚线连接车站，不代表实际轨道。";
        disposeMap=mapPlayer(A,map,sheet,{service});
        return;
      }
      A.plugin("AMap.Driving",()=>{
        if (!current()) return;
        try {
          map=new A.Map(frame,{zoom:6,center:leg.from.point,viewMode:"2D"});
          const driving=new A.Driving({map,autoFitView:true});
          const places=[leg.from,leg.to].map(p=>({keyword:p.name,city:p.city}));
          driving.search(places,(state,result)=>{
            if (!current()) return;
            const route=result?.routes?.[0];
            if (state!=="complete" || !Number.isFinite(route?.time) || !Number.isFinite(route?.distance)) return fail();
            clearTimeout(timeout);
            const mins=Math.ceil(route.time/60);
            const duration=mins>=60?Math.floor(mins/60)+" 小时 "+mins%60+" 分钟":mins+" 分钟";
            status.textContent="高德驾车 · "+(route.distance/1000).toFixed(1)+" 公里 · 预计 "+duration;
            const points=[result.origin,result.destination].map(p=>p && Number.isFinite(p.lng) && Number.isFinite(p.lat)?[p.lng,p.lat]:null);
            link.dataset.planned="1";
            link.href=navigationLink(leg,points);
            disposeMap=mapPlayer(A,map,sheet,{route});
          });
        } catch { fail(); }
      });
    } catch { fail(); }
  }};
}

export function mountHomecoming(root,loadAMap) {
  const find=selector=>root.querySelector(selector);
  root.innerHTML=`
    <div class="return-heading">
      <h2>回家<small>归途</small></h2>
      <div class="return-dest" role="group" aria-label="目的地">
        ${Object.entries(destinations).map(([key,d])=>`<button data-target="${key}"><span>${d.region} · </span>${d.name}</button>`).join("")}
      </div>
      <div class="return-mode" role="group" aria-label="交通方式">
        <button data-mode="drive">${icon("drive")}自驾</button><button data-mode="rail">${icon("rail")}高铁</button>
      </div>
    </div>
    <div class="return-scroll">
      <div class="return-stage">
        <img alt="" width="2042" height="770">
        <svg viewBox="0 0 1000 377" class="return-art" aria-hidden="true"></svg>
        <canvas class="return-window" hidden aria-hidden="true"></canvas>
        <button class="return-lens" aria-pressed="false">车窗视角</button>
        <span class="return-from">上海张江</span>
        <span class="return-to"></span>
      </div>
      <div class="return-player">
        <button class="return-play"></button>
        <span class="return-now" role="status"></span>
        <input type="range" aria-label="归途动画进度" min="0" max="1000" value="0">
        <output aria-live="off"></output>
        <button class="return-replay" aria-label="重新播放" title="重新播放">${icon("replay")}</button>
      </div>
    </div>
    <div class="return-waypoints" role="group" aria-label="选择沿途地点"></div>
    <div class="return-detail">
      <div class="return-subhead">
        <h3>出行安排</h3>
        <label>乘车日<input type="date" aria-label="乘车日期"></label>
      </div>
      <div class="return-legs"></div>
      <section id="returnMap" class="return-map" aria-label="高德路线" hidden>
        <div><span role="status"></span><button>收起地图</button></div>
        <div class="return-map-box"></div>
      </section>
      <div class="return-note"><span></span><a href="#travel">山河足迹 →</a></div>
    </div>`;
  const preview=routePreview(root,loadAMap);
  const date=find('[type="date"]'),seek=find('[type="range"]'),play=find(".return-play");
  const now=find(".return-now"),percent=find("output"),stops=find(".return-waypoints");
  const stage=find(".return-stage"),paint=drawScroll(find(".return-art"));
  const lens=find(".return-lens"),windowView=find(".return-window"),outside=carriage(windowView,()=>render(progress));
  const photo=find(".return-stage img");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const selectors=root.querySelectorAll("[data-target],[data-mode]");
  let route,progress=0,playing=false,frame=0,last=0,shown=-1;
  // Only refine a keyword destination with a matching local visitor centre.
  // A direct URI still works when the browser cannot load the AMap SDK.
  const resolved=new Map();
  async function resolveCentre(leg,target,link) {
    if (resolved.has(target)) {
      link.href=navigationLink(leg,[null,resolved.get(target)]);
      return;
    }
    try {
      const A=await loadAMap();
      if (!link.isConnected || !A.plugin) return;
      A.plugin("AMap.PlaceSearch",()=>{
        if (!link.isConnected || !A.PlaceSearch) return;
        const search=new A.PlaceSearch({city:target.city,citylimit:true,pageSize:5});
        search.search(leg.to.name,(state,result)=>{
          if (state!=="complete" || !link.isConnected || link.dataset.planned) return;
          const match=result.poiList?.pois?.find(item=>item.name?.includes(target.name) &&
            /游客(服务)?中心$/.test(item.name) && Number.isFinite(item.location?.lng) && Number.isFinite(item.location?.lat));
          if (!match) return;
          const point=[match.location.lng,match.location.lat];
          resolved.set(target,point);
          link.href=navigationLink(leg,[null,point]);
        });
      });
    } catch { /* Keep the keyword link available. */ }
  }
  date.min=date.value=chinaToday();
  function updateTicket() {
    const ticket=find(".return-ticket");
    if (!ticket) return;
    if (date.value && date.validity.valid) ticket.href=trainLink(route.legs[1],date.value);
    else ticket.removeAttribute("href");
  }
  date.oninput=updateTicket;
  date.onchange=()=>{if (!date.value || !date.validity.valid) {date.value=chinaToday();updateTicket();}};
  function makeLegs() {
    const box=find(".return-legs");
    box.replaceChildren();
    route.legs.forEach(leg=>{
      const row=document.createElement("div");
      row.className="return-leg";
      row.innerHTML=`<span class="return-leg-type">${icon(leg.train?"rail":"drive")}${leg.name}</span>
        <div class="return-pair"><span>${leg.from.name}</span><i aria-hidden="true">→</i><span>${leg.to.name}</span></div>
        <div class="return-actions">
          <button aria-expanded="false" aria-controls="returnMap" aria-label="${leg.name}，查看高德地图">${icon("map")}${leg.train?"看站序":"看地图"}</button>
          <a class="${leg.train?"return-ticket":""}" target="_blank" rel="noopener noreferrer" aria-label="${leg.from.name}到${leg.to.name}，${leg.train?"铁路12306查车次":"高德导航"}">${leg.train?"12306 查车次":"高德导航"}${icon("arrow")}</a>
        </div>`;
      {
        const link=row.querySelector("a"),button=row.querySelector("button");
        if (!leg.train) link.href=navigationLink(leg);
        button.onclick=()=>{setPlaying(false);preview.open(leg,button,link);};
      }
      box.append(row);
      if (leg.to===route.target.arrival) resolveCentre(leg,route.target,row.querySelector("a"));
    });
    updateTicket();
  }
  function render(p) {
    progress=Math.min(1,Math.max(0,p));
    const {index,leg,arrived,train}=journeyAt(route,progress);
    if (windowView.hidden) paint(progress,train);
    else {
      outside(route,progress,train,photo);
      stage.classList.toggle("on-train",train);
    }
    seek.value=Math.round(progress*1000);
    seek.style.setProperty("--done",progress*100+"%");
    const value=Math.floor(progress*100)+"%";
    if (percent.textContent!==value) percent.textContent=value;
    if (shown===index) return;
    shown=index;
    now.textContent=arrived?"抵达"+route.target.name:route.stops[index].name+" → "+route.stops[index+1].name;
    [...stops.children].forEach((b,i)=>{
      b.classList.toggle("passed",i<=index);
      if (i===index) b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
    });
    root.querySelectorAll(".return-leg").forEach((row,i)=>row.classList.toggle("current",leg===i));
  }
  function tick(time) {
    if (!playing) return;
    if (last && time-last<1000/30) {frame=requestAnimationFrame(tick);return;}
    const delta=last?Math.min(time-last,100):0;
    last=time;
    render(progress+delta/(route.mode==="rail"?21000:18000));
    if (progress>=1) setPlaying(false);
    else frame=requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    cancelAnimationFrame(frame);
    playing=on;
    last=0;
    if (on) {
      if (progress>=1) render(0);
      frame=requestAnimationFrame(tick);
    }
    play.innerHTML=icon(on?"pause":"play");
    play.title=on?"暂停动画":"播放动画";
    play.setAttribute("aria-label",play.title);
  }
  function select(key,mode) {
    preview.close();
    route=routeFor(key,mode);
    shown=-1;
    selectors.forEach(button=>button.setAttribute("aria-pressed",button.dataset.target===key || button.dataset.mode===mode));
    const image=find(".return-stage img");
    const src="assets/home-"+key+".webp";
    if (image.getAttribute("src")!==src) image.src=src;
    find(".return-to").textContent=route.target.city.slice(0,-1)+" · "+route.target.name;
    stops.innerHTML=route.stops.map(s=>`<button aria-label="跳到${s.name}"><i></i>${s.name}</button>`).join("");
    route.stops.forEach((s,i)=>stops.children[i].onclick=()=>{setPlaying(false);render(s.at);});
    find(".return-subhead label").hidden=mode!=="rail";
    find(".return-note span").textContent=mode==="rail"?
      "动画仅示意行程，停靠站与车次以铁路 12306 为准。":"动画仅示意行程，实际路线与用时以高德为准。";
    makeLegs();
    render(0);
    setPlaying(!motion.matches && !document.body.classList.contains("motion-off") && !document.hidden);
  }
  selectors.forEach(button=>button.onclick=()=>{
    const key=button.dataset.target || route.key, mode=button.dataset.mode || route.mode;
    if (key!==route.key || mode!==route.mode) select(key,mode);
  });
  lens.onclick=()=>{
    windowView.hidden=!windowView.hidden;
    stage.classList.toggle("through-window",!windowView.hidden);
    lens.setAttribute("aria-pressed",String(!windowView.hidden));
    lens.textContent=windowView.hidden?"车窗视角":"山水长卷";
    render(progress);
  };
  photo.onload=()=>render(progress);
  play.onclick=()=>setPlaying(!playing);
  seek.oninput=()=>{setPlaying(false);render(+seek.value/1000);};
  find(".return-replay").onclick=()=>{render(0);setPlaying(true);};
  const lifecycle=new AbortController();
  const pause=()=>setPlaying(false);
  motion.addEventListener("change",pause,{signal:lifecycle.signal});
  let resume=false;
  document.addEventListener("visibilitychange",()=>{
    if (document.hidden) {resume=playing;pause();}
    else if (resume) setPlaying(true);
  },{signal:lifecycle.signal});
  const size=new ResizeObserver(()=>render(progress));
  const panel=root.closest("#panel");
  const observer=new MutationObserver(()=>{
    if (!root.isConnected || panel.hidden) {
      pause();
      lifecycle.abort();
      size.disconnect();
      observer.disconnect();
      preview.close();
    }
  });
  select("jiuhua","drive");
  size.observe(stage);
  observer.observe(panel,{attributes:true,attributeFilter:["hidden"]});
  observer.observe(root.parentNode,{childList:true});
}
