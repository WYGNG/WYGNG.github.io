import {validPoint} from "../place-points.js";
import {routeIssue} from "../amap-status.js";

function routeFrom(plan,parts) {
  const distance=Number(plan?.distance),duration=Number(plan?.cost?.duration ?? plan?.duration);
  if(!Number.isFinite(distance) || distance<=0 || !Array.isArray(parts))return null;
  const steps=[];
  let count=0;
  for(const step of parts){
    if(typeof step?.polyline!=="string")return null;
    const path=step.polyline.split(";").filter(Boolean).map(pair=>pair.split(",").map(Number));
    count+=path.length;
    if(!path.length || !path.every(validPoint) || count>100000)return null;
    steps.push({path,instruction:typeof step.instruction==="string"?step.instruction:""});
  }
  return count<2?null:{distance,time:Number.isFinite(duration) && duration>0?duration:0,steps};
}

function metroRoute(plans) {
  // Require geometry for each walking leg and every subway ride. A bus,
  // a taxi or a line drawn between stations is not a subway itinerary.
  plans: for(const plan of plans||[]){
    if(!Array.isArray(plan.segments))continue;
    const parts=[];
    let subway=false;
    for(const segment of plan.segments){
      const {walking,bus,taxi,railway}=segment;
      if(taxi?.distance || railway?.name || railway?.id)continue plans;
      if(walking?.steps?.length)parts.push(...walking.steps);
      else if(Number(walking?.distance)>0)continue plans;
      if(!bus?.buslines?.length)continue;
      const line=bus.buslines.find(item=>/地铁|轨道交通|SUBWAY/i.test(item.type+" "+item.name));
      if(!line)continue plans;
      subway=true;
      const instruction=[line.name,line.departure_stop?.name,line.arrival_stop?.name]
        .filter(part=>typeof part==="string" && part).join(" · ");
      parts.push({polyline:line.polyline,instruction});
    }
    const route=subway && routeFrom(plan,parts);
    if(route)return route;
  }
  return null;
}

const endpoints={car:"v3/direction/driving",ride:"v5/direction/electrobike",metro:"v3/direction/transit/integrated"};
// Only the private Worker uses this credential. Do not forward provider
// metadata, raw errors, private address fields or upstream URLs.
export async function drivingRoute(key,points,mode="car") {
  if(typeof mode!=="string" || !Object.hasOwn(endpoints,mode) || !Array.isArray(points) || points.length!==2 ||
      !points.every(validPoint) || points[0].join()===points[1].join())return {issue:"points"};
  if(mode==="metro" && !points.every(([x,y])=>x>=120.8 && x<=122.2 && y>=30.6 && y<=31.9))return {issue:"points"};
  const params=mode==="ride"?{show_fields:"cost,polyline"}:{strategy:"0",extensions:"all"};
  if(mode==="metro")Object.assign(params,{city:"310000",cityd:"310000"});
  const query=new URLSearchParams({key,origin:points[0].join(),destination:points[1].join(),...params,output:"json"});
  const abort=new AbortController();
  const timer=setTimeout(()=>abort.abort(),9000);
  try {
    const response=await fetch("https://restapi.amap.com/"+endpoints[mode]+"?"+query,
      {redirect:"manual",signal:abort.signal});
    if (!response.ok) return {issue:response.status===429?"quota":"network"};
    const data=await response.json();
    if (String(data.status)!=="1") return {issue:routeIssue(data)};
    const first=data.route?.paths?.[0];
    const route=mode==="metro"?metroRoute(data.route?.transits):routeFrom(first,first?.steps);
    return route?{route}:{issue:"route"};
  } catch {return {issue:"network"};}
  finally {clearTimeout(timer);}
}
