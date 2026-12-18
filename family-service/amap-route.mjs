import {validPoint} from "../place-points.js";
import {routeIssue} from "../amap-status.js";

// Optional AMap Web Service credential. Only the private worker uses it.
// Do not forward response metadata, upstream URLs or raw errors.
export async function drivingRoute(key,points,mode="car") {
  if (!["car","ride"].includes(mode) || !Array.isArray(points) || points.length!==2 || !points.every(validPoint) ||
      points[0].join()===points[1].join()) return {issue:"points"};
  const query=new URLSearchParams({key,origin:points[0].join(),destination:points[1].join(),
    ...(mode==="ride"?{show_fields:"cost,polyline"}:{strategy:"0",extensions:"all"}),output:"json"});
  const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),9000);
  try {
    const path=mode==="ride"?"v5/direction/electrobike":"v3/direction/driving";
    const response=await fetch("https://restapi.amap.com/"+path+"?"+query,
      {redirect:"manual",signal:abort.signal});
    if (!response.ok) return {issue:response.status===429?"quota":"network"};
    const data=await response.json();
    if (String(data.status)!=="1") return {issue:routeIssue(data)};
    const first=data.route?.paths?.[0];
    const distance=Number(first?.distance),duration=Number(first?.cost?.duration ?? first?.duration);
    if (!Number.isFinite(distance) || distance<=0 || !Array.isArray(first?.steps)) return {issue:"route"};
    const steps=[];
    let count=0;
    for (const step of first.steps) {
      if (typeof step.polyline!=="string") return {issue:"route"};
      const path=step.polyline.split(";").filter(Boolean).map(pair=>pair.split(",").map(Number));
      count+=path.length;
      if (!path.length || !path.every(validPoint) || count>100000) return {issue:"route"};
      steps.push({path,instruction:typeof step.instruction==="string"?step.instruction:""});
    }
    if (count<2) return {issue:"route"};
    return {route:{distance,time:Number.isFinite(duration) && duration>0?duration:0,steps}};
  } catch {return {issue:"network"};}
  finally {clearTimeout(timer);}
}
