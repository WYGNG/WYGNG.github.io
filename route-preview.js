import {services,mapPlayer,drivingPoints} from "./route-map.js?v=2";

// This document has no access to family cookies or archives. The parent sends
// one requested segment without apartment details, never in a URL.
const origin = "https://yugang-family.yugang.workers.dev";
const send = data => parent.postMessage(data, origin);
const fail = () => send({type:"error"});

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

async function preview({rail,road}) {
  const holder = document.getElementById("map");
  holder.textContent = "";
  const A = await loadAMap();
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
  A.plugin("AMap.Driving",()=>{
    try {
      const map = new A.Map(holder,{zoom:6,viewMode:"2D",resizeEnable:true});
      const driving = new A.Driving({map,autoFitView:true});
      driving.search(road,(state,result)=>{
        const route = result?.routes?.[0];
        if (state!=="complete" || !Number.isFinite(route?.time) || !Number.isFinite(route?.distance)) return fail();
        const mins = Math.ceil(route.time/60);
        const duration = mins>=60 ? Math.floor(mins/60)+" 小时 "+mins%60+" 分钟" : mins+" 分钟";
        const caption = "高德驾车 · "+(route.distance/1000).toFixed(1)+" 公里 · 预计 "+duration;
        const points = drivingPoints(result);
        directions(route,road);
        send({type:"result",caption,points});
        mapPlayer(A,map,document.body,{route});
        requestAnimationFrame(()=>map.setFitView?.());
      });
    } catch { fail(); }
  });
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
