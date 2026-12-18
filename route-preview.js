import {coordinates,services,mapPlayer} from "./route-map.js?v=4";
import {planDrive,routeCaption,planLocal} from "./amap-driving.js?v=5";
import {issues} from "./amap-status.js";
import {validPoint} from "./place-points.js";

// This document has no access to family cookies or archives. The parent sends
// one requested segment without apartment details, never in a URL.
const origin = "https://yugang-family.yugang.workers.dev";
const send = data => parent.postMessage(data, origin);
const fail = (error,type="error") => {
  const allowed=["sdk","plugin","start","end","both","map",...Object.keys(issues)];
  send({type,code:allowed.includes(error?.message)?error.message:"map"});
};

function directions(route,road) {
  const list=document.getElementById("steps");
  const instructions=route.steps?.map(step=>step.instruction).filter(Boolean);
  if (!instructions?.length) return;
  for (const text of [road[0].keyword,...instructions,road[1].keyword]) {
    const item=document.createElement("li");
    item.textContent=text;
    list.append(item);
  }
  list.parentElement.hidden=false;
}

// The base map often works even if the route/search plugins are unavailable.
// City centres set the camera only. Only a user's click creates a new point.
function pickOnMap(A,map,road,known,fixed) {
  const centres={"上海市":[121.47,31.23],"池州市":[117.85,30.64],"南阳市":[112.53,33]};
  const bar=document.createElement("div");
  bar.className="pick-road";
  const hint=document.createElement("span");
  hint.setAttribute("role","status");
  const labels=["起点","终点"];
  const buttons=labels.map((label,i)=>{
    const button=document.createElement("button");
    button.textContent="选"+label;
    button.hidden=!!fixed?.[i];
    button.onclick=()=>choose(i);
    bar.append(button);
    return button;
  });
  bar.append(hint);
  document.body.prepend(bar);
  const markers=[];
  let active;
  function mark(i,p) {
    if (markers[i]) markers[i].setPosition(p);
    else {
      markers[i]=new A.Marker({position:p,title:labels[i]});
      map.add(markers[i]);
    }
  }
  function choose(i) {
    active=i;
    buttons.forEach((b,n)=>b.setAttribute("aria-pressed",String(n===i)));
    hint.textContent="放大地图，点击"+labels[i]+" · "+road[i].keyword;
    const centre=known[i] || centres[road[i].city];
    if (centre) map.setZoomAndCenter(known[i]?16:12,centre,true);
  }
  known.forEach((p,i)=>{if (p) mark(i,p);});
  choose(known[0]?1:0);
  map.on("click",e=>{
    if (active===null) return;
    const point=coordinates(e.lnglat);
    if (!point) return;
    const index=active;
    known[index]=point;
    mark(index,point);
    send({type:"picked",index,point});
    active=null;
    buttons[index].setAttribute("aria-pressed","false");
    hint.textContent=known.every(Boolean)?"已选点，请在上方核对并保存。":"已选"+labels[index]+"，请点击「选"+labels[1-index]+"」。";
  });
}

// These city centres illustrate the same stops as the scroll. They are never
// used as search results, road geometry or inputs to the navigation link.
const landmarks=new Map([
  ["湖州",[120.087,30.894]],["宣城",[118.759,30.94]],["南京",[118.797,32.06]],
  ["合肥",[117.227,31.821]],["信阳",[114.091,32.148]]
]);

function overview(A,map,points,via,code) {
  const stops=[["起点",...points[0]],...via.filter(city=>landmarks.has(city))
    .map(city=>[city,...landmarks.get(city)]),["终点",...points[1]]];
  map.clearMap?.();
  mapPlayer(A,map,document.body,{service:{stops},overview:true});
  send({type:"result",points,overview:true,code:Object.hasOwn(issues,code)?code:"route",
    caption:"行程示意 · 虚线仅表示地点顺序，实际道路请查看高德导航。"});
}

function markEnds(A,map,points,code) {
  map.clearMap?.();
  const pins=points.map((position,i)=>new A.Marker({position,anchor:"center",
    content:i?'<span class="road-end destination">终</span>':'<span class="road-end origin">起</span>'}));
  map.add(pins);
  map.setFitView?.(pins,true,[50,40,50,40]);
  send({type:"result",points,pinsOnly:true,code,caption:"仅显示起终点"});
}

function drawRoad(A,map,points,route) {
  const path=route.steps.flatMap(step=>step.path);
  const line=new A.Polyline({path,strokeColor:"#137566",strokeWeight:6,isOutline:true,outlineColor:"#fff3d6"});
  const pins=points.map((position,i)=>new A.Marker({position,anchor:"center",zIndex:220,
    content:i?'<span class="road-end destination">终</span>':'<span class="road-end origin">起</span>'}));
  map.add([line,...pins]);
  return {map,route,points,caption:routeCaption(route)};
}

async function preview({rail,road,pins,fixed,via=[],serverRoute,serverIssue,commute=false,mode="car"}) {
  const holder = document.getElementById("map");
  holder.textContent = "";
  const A = await loadAMap().catch(()=>{throw Error("sdk");});
  if (rail) {
    const reverse = rail[1] === "AOH";
    const service = services[reverse ? rail[0] : rail[1]];
    const stops = reverse ? [...service.stops].reverse() : service.stops;
    const map = new A.Map(holder,{zoom:6,center:stops[0].slice(1),viewMode:"2D"});
    mapPlayer(A,map,document.body,{service:{stops}});
    const label = reverse ? "返程示意站序" : service.number+" 参考站序";
    send({type:"result",caption:label+" · 虚线连接车站，实际经停以 12306 为准。"});
    return;
  }
  let canvas,known=pins?.slice() || [null,null];
  const createMap=()=>canvas ??= new A.Map(holder,{zoom:6,viewMode:"2D",resizeEnable:true});
  let result;
  try {
    if (serverRoute && known.every(validPoint)) {
      result=drawRoad(A,createMap(),known,serverRoute);
      if(mode!=="car")result.caption=routeCaption(serverRoute,mode==="ride"?"高德电动车":"地铁与步行");
    } else if(mode==="metro" || mode==="ride") {
      const local=await planLocal(A,mode,road,known,coords=>{
        known=coords;
        send({type:"points",points:coords});
      });
      result=drawRoad(A,createMap(),known,local.route);
      result.caption=routeCaption(local.route,local.label);
    } else result=await planDrive(A,road,known,coords=>{
      known=coords;
      send({type:"points",points:coords});
    },createMap);
  } catch (error) {
    if (commute && known.every(validPoint) && A.Marker) {
      markEnds(A,createMap(),known,serverIssue || error.message);
    } else if (!commute && known.every(validPoint) && A.Marker && A.Polyline) {
      overview(A,createMap(),known,via,serverIssue || error.message);
    } else if (!known.every(Boolean) && createMap().on) {
      pickOnMap(A,canvas,road,known,fixed);
      fail(error,"picker");
    } else fail(error);
    return;
  }
  const {map,route,points,caption}=result;
  send({type:"result",caption,points});
  directions(route,road);
  if (Number(route.distance)>0) mapPlayer(A,map,document.body,{route});
  requestAnimationFrame(()=>map.setFitView?.());
}

function receive(event) {
  if (event.origin!==origin || event.source!==parent) return;
  window.removeEventListener("message",receive);
  preview(event.data).catch(fail);
}
if (parent!==window) {
  window.addEventListener("message",receive);
  send({type:"ready"});
}
