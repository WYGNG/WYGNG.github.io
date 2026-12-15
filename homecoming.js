import {destinations,routeFor,journeyAt,chinaToday,trainLink,navigationLink} from "./home-routes.js?v=4";
import {carriage} from "./carriage.js";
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

// The AMap SDK runs on the public site's separate origin, never in the vault.
// Send only the chosen leg, after a click. No address enters the frame URL.
const mapSite="https://wygng.github.io";
function routePreview(root) {
  const sheet=root.querySelector(".return-map"),status=sheet.querySelector("[role=status]");
  const holder=sheet.querySelector(".return-map-box");
  const actions=sheet.querySelector(".return-map-actions");
  const native=navigator.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  function action(text,href) {
    const link=document.createElement("a");
    link.href=href;
    link.target="_blank";
    link.rel="noopener noreferrer";
    link.textContent=text+" ↗";
    actions.append(link);
  }
  function searchLinks(leg) {
    for (const [place,title] of [[leg.from,"搜索起点"],[leg.to,"搜索终点"]]) {
      action(title,"https://uri.amap.com/search?"+new URLSearchParams({
        keyword:place.name,city:place.city,src:"yugang",callnative:native?"1":"0"
      }));
    }
  }
  let trigger,timeout,events;
  function close() {
    clearTimeout(timeout);
    events?.abort();
    trigger?.setAttribute("aria-expanded","false");
    trigger=null;
    holder.replaceChildren();
    actions.replaceChildren();
    status.textContent="";
    sheet.hidden=true;
  }
  sheet.querySelector("button").onclick=()=>{
    const previous=trigger;
    close();
    previous?.focus();
  };
  return {close,open(leg,button) {
    const same=button===trigger;
    close();
    if (same) return;
    trigger=button;
    button.setAttribute("aria-expanded","true");
    sheet.hidden=false;
    status.textContent=leg.train?"正在展开高铁站序…":"正在向高德查询驾车路线…";
    const frame=document.createElement("iframe");
    frame.title=leg.train?"参考站序":"高德驾车路线与分段指引";
    frame.referrerPolicy="no-referrer";
    frame.sandbox="allow-scripts allow-same-origin";
    frame.src=mapSite+"/route-preview.html";
    events=new AbortController();
    const fail=()=>{
      events.abort();
      holder.replaceChildren();
      status.textContent=leg.train ? "地图暂不可用，请在 12306 查看车次与经停站。" : "高德未能规划路线，请重试或分别核对起终点。";
      if (!leg.train) searchLinks(leg);
    };
    timeout=setTimeout(fail,22000);
    window.addEventListener("message",e=>{
      if (e.origin!==mapSite || e.source!==frame.contentWindow || !e.data) return;
      if (e.data.type==="ready") {
        const plan=leg.train ? {rail:[leg.from.code,leg.to.code]} :
          {road:[leg.from,leg.to].map(({name,city})=>({keyword:name,city}))};
        frame.contentWindow.postMessage(plan,mapSite);
      }
      if (e.data.type==="error") {clearTimeout(timeout);fail();}
      if (e.data.type!=="result" || typeof e.data.caption!=="string") return;
      clearTimeout(timeout);
      events.abort();
      status.textContent=e.data.caption;
      if (!leg.train) {
        const url=navigationLink(leg,e.data.points,native);
        if (url) action(native?"打开高德导航":"高德网页版",url);
        else {
          status.textContent+=" · 坐标不完整，请核对起终点。";
          searchLinks(leg);
        }
      }
      sheet.scrollIntoView({block:"nearest"});
    },{signal:events.signal});
    holder.append(frame);
    sheet.scrollIntoView({block:"nearest"});
  }};
}

export function mountHomecoming(root,places) {
  const find=selector=>root.querySelector(selector);
  root.innerHTML=`
    <div class="return-heading">
      <h2>回家<small>归途</small></h2>
      <div class="return-dest" role="group" aria-label="家乡">
        ${Object.entries(destinations).map(([key,d])=>`<button data-target="${key}"><span>${d.region} · </span>${d.name}</button>`).join("")}
      </div>
      <div class="return-mode" role="group" aria-label="交通方式">
        <button data-mode="drive">${icon("drive")}自驾</button><button data-mode="rail">${icon("rail")}高铁</button>
      </div>
    </div>
    <div class="return-addresses">
      <div><small>出发</small><strong></strong></div>
      <button class="return-flip" aria-label="交换起点和终点" title="交换起点和终点">⇄</button>
      <div><small>到达</small><strong></strong></div>
    </div>
    <div class="return-scroll">
      <div class="return-stage">
        <img alt="" width="2042" height="770">
        <svg viewBox="0 0 1000 377" class="return-art" aria-hidden="true"></svg>
        <canvas class="return-window" hidden aria-hidden="true"></canvas>
        <button class="return-lens" aria-pressed="false">车窗视角</button>
        <span class="return-from"></span>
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
        <div><span role="status"></span><div class="return-map-actions"></div><button>收起地图</button></div>
        <div class="return-map-box"></div>
      </section>
      <div class="return-note"><span></span><a href="#shelf">返回书架 →</a></div>
    </div>`;
  const preview=routePreview(root);
  const date=find('[type="date"]'),seek=find('[type="range"]'),play=find(".return-play");
  const now=find(".return-now"),percent=find("output"),stops=find(".return-waypoints");
  const stage=find(".return-stage"),paint=drawScroll(find(".return-art"));
  const lens=find(".return-lens"),windowView=find(".return-window"),outside=carriage(windowView,()=>render(progress));
  const photo=find(".return-stage img");
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const selectors=root.querySelectorAll("[data-target],[data-mode]");
  let route,progress=0,playing=false,frame=0,last=0,shown=-1;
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
        <div class="return-pair"><span></span><i aria-hidden="true">→</i><span></span></div>
        <div class="return-actions">
          <button aria-expanded="false" aria-controls="returnMap" class="${leg.train?"":"return-driving"}">
            ${icon("map")}${leg.train?"看站序":"高德路线"}
          </button>
          ${leg.train?`<a class="return-ticket" target="_blank" rel="noopener noreferrer">12306 查车次${icon("arrow")}</a>`:""}
        </div>`;
      const [from,to]=row.querySelectorAll(".return-pair span");
      from.textContent=leg.from.name;
      to.textContent=leg.to.name;
      const button=row.querySelector("button");
      const pair=leg.from.name+"到"+leg.to.name+"，";
      button.setAttribute("aria-label",pair+(leg.train?"看站序":"高德路线"));
      if (leg.train) row.querySelector("a").setAttribute("aria-label",pair+"铁路12306查车次");
      button.onclick=()=>{setPlaying(false);preview.open(leg,button);};
      box.append(row);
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
    now.textContent=arrived?"抵达"+route.stops.at(-1).name:route.stops[index].name+" → "+route.stops[index+1].name;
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
  function select(key,mode,reverse=route?.reverse || false) {
    preview.close();
    route=routeFor(key,mode,places,reverse);
    const ends=[places.start,places[key]];
    if (reverse) ends.reverse();
    root.querySelectorAll(".return-addresses strong").forEach((node,i)=>{
      const place=ends[i];
      node.textContent=place.city+place.name+(place.unit?" · "+place.unit:"");
    });
    stage.classList.toggle("return-reversed",reverse);
    shown=-1;
    selectors.forEach(button=>button.setAttribute("aria-pressed",button.dataset.target===key || button.dataset.mode===mode));
    const image=find(".return-stage img");
    const src="assets/home-"+key+".webp";
    if (image.getAttribute("src")!==src) image.src=src;
    find(".return-from").textContent=route.stops[0].name;
    find(".return-to").textContent=route.stops.at(-1).name;
    stops.innerHTML=route.stops.map(s=>`<button aria-label="跳到${s.name}"><i></i>${s.name}</button>`).join("");
    route.stops.forEach((s,i)=>stops.children[i].onclick=()=>{setPlaying(false);render(s.at);});
    find(".return-subhead label").hidden=mode!=="rail";
    find(".return-note span").textContent=mode==="rail"?
      "动画仅示意行程，停靠站与车次以铁路 12306 为准。":"动画仅示意行程，实际路线与用时以高德为准。";
    find(".return-note span").textContent+=" 高德路线只使用地名，不传楼栋和房号。";
    makeLegs();
    render(0);
    setPlaying(!motion.matches && !document.body.classList.contains("motion-off") && !document.hidden);
  }
  selectors.forEach(button=>button.onclick=()=>{
    const key=button.dataset.target || route.key, mode=button.dataset.mode || route.mode;
    if (key!==route.key || mode!==route.mode) select(key,mode);
  });
  find(".return-flip").onclick=()=>select(route.key,route.mode,!route.reverse);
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
  select("jiuhua","drive");
  size.observe(stage);
  return ()=>{
    pause();
    lifecycle.abort();
    size.disconnect();
    photo.onload=null;
    preview.close();
    root.replaceChildren();
  };
}
