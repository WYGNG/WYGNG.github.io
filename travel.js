"use strict";
const amapKey="ec6d4321b0504f824b8238b106dc994a";
let amapPromise,mapInstance,footprints=[];try{footprints=JSON.parse(localStorage.getItem("shanhai-footprints")||"[]");if(!Array.isArray(footprints))footprints=[]}catch{}
function loadAMap(){if(window.AMap)return Promise.resolve(window.AMap);if(amapPromise)return amapPromise;amapPromise=new Promise((resolve,reject)=>{const tag=document.createElement("script");const timer=setTimeout(()=>{tag.remove();amapPromise=null;reject(Error("地图加载超时"))},15000);tag.src="https://webapi.amap.com/maps?v=2.0&key="+encodeURIComponent(amapKey);tag.onload=()=>{clearTimeout(timer);if(window.AMap)resolve(window.AMap);else{amapPromise=null;reject(Error("地图未初始化"))}};tag.onerror=()=>{clearTimeout(timer);amapPromise=null;reject(Error("地图加载失败"))};document.head.append(tag)});return amapPromise}
function travelPage(cityName){if(mapInstance){mapInstance.destroy();mapInstance=null}main.innerHTML='<div class="trip-title"><h2>山河足迹</h2><a class="trip-home" href="#homecoming">回家</a><button id="toMap">高德地图 ↓</button></div><section id="cityAtlas" aria-label="城市足迹">正在展开城市图…</section><div class="trip-map-title" id="mapTop"><h3>高德地图</h3><button id="toAtlas">城市全览 ↑</button></div><div id="mapStatus" role="status">正在加载高德地图…</div><div id="travelMap"></div><h3>人生迁徙</h3><div id="lifePlaces" class="stage-grid"></div><p>青阳 → 合肥 → 苏州独墅湖 → 上海张江 · 城市级阶段地点，不代表精确住址或实际旅行路线。</p><form id="placeSearch"><input name="q" placeholder="搜索城市、学校、景点" required><button>搜索地点</button></form><div id="placeResults"></div><form id="footForm"><label>地点 <input name="name" required></label><label>日期 <input type="date" name="date"></label><label>经度 <input type="number" name="lng" step="any" min="-180" max="180" required></label><label>纬度 <input type="number" name="lat" step="any" min="-90" max="90" required></label><label>备注 <input name="note"></label><button>保存足迹</button></form><p>点击地图可选坐标。手动添加的地点仅保存在当前浏览器，不自动读取高德账号历史。</p><h3>我的足迹</h3><div id="footList"></div><button id="footExport">导出 JSON</button><label>导入 JSON <input id="footImport" type="file" accept=".json,application/json"></label>';const el=$("travelMap"),status=$("mapStatus"),form=$("footForm");let markers=[];
const atlas = $("cityAtlas");
const mapTop = $("mapTop");
let pendingCity, mapReady = false;
function focusCity(city) {
  mapInstance.setZoomAndCenter(10, city.center);
  status.textContent = city.name + " · 城市中心参考位置";
}
function locate(city) {
  if (mapReady) focusCity(city);
  else pendingCity = city;
  mapTop.scrollIntoView({block:"start"});
}
$("toMap").onclick = () => mapTop.scrollIntoView({block:"start"});
$("toAtlas").onclick = () => { $("panel").scrollTop = 0; };
import("./atlas.js?v=3").then(m => m.mountAtlas(atlas,locate,cityName)).catch(() => {
  atlas.textContent = "城市图暂时无法加载，请刷新重试。";
});
const places=[{name:"青阳 · 童年与求学",pos:[117.85,30.64],years:"1996—2015"},{name:"合肥 · 合肥工业大学",pos:[117.23,31.82],years:"2015—2019"},{name:"苏州独墅湖 · 中国科学技术大学",pos:[120.73,31.27],years:"2019—2022"},{name:"上海张江 · 职业生涯",pos:[121.60,31.20],years:"2023—2026"}];$("lifePlaces").innerHTML=places.map((p,i)=>'<button data-life-place="'+i+'"><b>'+esc(p.name)+'</b><small>'+p.years+'</small></button>').join("");main.querySelectorAll("[data-life-place]").forEach(b=>b.onclick=()=>{if(mapInstance)mapInstance.setZoomAndCenter(10,places[+b.dataset.lifePlace].pos)});function render(){if(!el.isConnected)return;$("footList").innerHTML=footprints.map((p,i)=>'<article class="event"><b>'+esc(p.name)+'</b> '+esc(p.date)+'<p>'+esc(p.note)+'</p><button data-foot="'+i+'">定位</button> <button data-foot-delete="'+i+'">删除</button></article>').join("")||"<p>暂无足迹</p>";main.querySelectorAll("[data-foot]").forEach(b=>b.onclick=()=>{const p=footprints[+b.dataset.foot];if(mapInstance)mapInstance.setZoomAndCenter(12,[p.lng,p.lat])});main.querySelectorAll("[data-foot-delete]").forEach(b=>b.onclick=()=>{if(confirm("删除此足迹？")){footprints.splice(+b.dataset.footDelete,1);save()}});if(mapInstance){mapInstance.remove(markers);markers=footprints.map(p=>new AMap.Marker({position:[p.lng,p.lat],title:p.name}));mapInstance.add(markers)}}function save(){try{localStorage.setItem("shanhai-footprints",JSON.stringify(footprints));render()}catch{alert("保存失败")}}form.onsubmit=e=>{e.preventDefault();const f=new FormData(form);footprints.push({name:String(f.get("name")),date:String(f.get("date")),lng:+f.get("lng"),lat:+f.get("lat"),note:String(f.get("note"))});save();form.reset()};$("footExport").onclick=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(footprints,null,2)],{type:"application/json"}));a.download="footprints.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};$("footImport").onchange=async e=>{try{const a=JSON.parse(await e.target.files[0].text());if(!Array.isArray(a)||!a.every(p=>typeof p.name==="string"&&Number.isFinite(p.lng)&&Math.abs(p.lng)<=180&&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90))throw Error();footprints.push(...a.map(p=>({name:p.name,lng:p.lng,lat:p.lat,date:String(p.date||""),note:String(p.note||"")})));save()}catch{alert("无效足迹文件")}};$("placeSearch").onsubmit=e=>{e.preventDefault();const out=$("placeResults");if(!mapInstance){out.textContent="地图尚未连接，可手动输入坐标";return}const q=new FormData(e.target).get("q");out.textContent="搜索中…";AMap.plugin("AMap.PlaceSearch",()=>{new AMap.PlaceSearch({pageSize:8,city:"全国"}).search(q,(state,result)=>{if(!out.isConnected)return;out.replaceChildren();if(state!=="complete"){out.textContent="搜索失败，请检查高德服务配置";return}for(const p of result.poiList?.pois||[]){if(!p.location)continue;const b=document.createElement("button");b.textContent=p.name+" · "+(p.address||"");b.onclick=()=>{form.elements.name.value=p.name;form.elements.lng.value=p.location.lng;form.elements.lat.value=p.location.lat;mapInstance.setZoomAndCenter(13,[p.location.lng,p.location.lat])};out.append(b)}})})};render();loadAMap().then(A=>{if(!el.isConnected)return;mapInstance=new A.Map(el,{zoom:5,center:[105,35],viewMode:"2D"});mapInstance.add(places.map(p=>new A.Marker({position:p.pos,title:p.name,label:{content:p.name,direction:"top"}})));mapInstance.on("complete",()=>{if(!el.isConnected)return;mapReady=true;if(pendingCity)focusCity(pendingCity);else status.textContent="高德地图 · 点击地点添加足迹"});mapInstance.on("click",e=>{form.elements.lng.value=e.lnglat.lng;form.elements.lat.value=e.lnglat.lat});render()}).catch(()=>status.textContent="高德地图加载失败，请检查域名白名单及安全代理配置。手动足迹管理仍可使用。")}

function homecomingPage() {
  if (mapInstance) { mapInstance.destroy(); mapInstance=null; }
  main.innerHTML='<section id="returnTrip" aria-label="回家">正在展开归途画卷…</section>';
  const root=$("returnTrip");
  import("./homecoming.js?v=2").then(m=>{
    if (root.isConnected && !$("panel").hidden) m.mountHomecoming(root,loadAMap);
  }).catch(()=>{root.textContent="归途画卷加载失败，请刷新重试。"});
}

function lifeScrollPage() {
  if (mapInstance) { mapInstance.destroy(); mapInstance=null; }
  main.innerHTML='<div id="lifeInk" tabindex="0" aria-label="人生长卷">正在展开人生长卷…</div>';
  const root=$("lifeInk");
  const index=Number(location.hash.split("/")[1] || 1)-1;
  const leave=()=>history.replaceState(null,"",location.pathname+location.search);
  import("./life-scroll.js").then(m=>{
    if (!root.isConnected || $("panel").hidden) return;
    m.mountLife(root,lifeStages,index,{
      calendar(i) {
        leave();
        page("life");
        main.querySelectorAll("[data-stage]")[i].click();
        main.querySelector(".months")?.scrollIntoView({block:"center"});
      },
      atlas(i,name) {
        history.replaceState(null,"","#lifescroll/"+(i+1));
        history.pushState(null,"","#travel");
        travelPage(name);
        main.focus({preventScroll:true});
        $("panel").scrollTop=0;
      },
      covers() {leave();page("life");}
    });
  }).catch(()=>{root.textContent="长卷未能展开，请刷新重试。";});
}

// Both links work when opened directly, including after returning from navigation.
function openTravelLink() {
  if (location.hash === "#travel") page("travel");
  else if (location.hash === "#homecoming") page("homecoming");
  else if (/^#lifescroll(?:\/([1-9]|10))?$/.test(location.hash)) page("lifescroll");
  else if (($("returnTrip") || $("lifeInk")) && !$("panel").hidden) $("closePanel").click();
}
window.addEventListener("hashchange", openTravelLink);
$("closePanel").addEventListener("click", () => {
  if (["#travel","#homecoming"].includes(location.hash) || location.hash.startsWith("#lifescroll")) history.replaceState(null, "", location.pathname + location.search);
});
openTravelLink();
