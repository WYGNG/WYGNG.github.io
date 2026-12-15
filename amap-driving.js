import {coordinates,drivingPoints} from "./route-map.js?v=3";
import {validPoint} from "./place-points.js";

// Only known error codes cross the frame boundary. A provider error can include
// request details, so never echo it or send the full response to the parent.
function reason(result) {
  const info=String(result?.info ?? result?.message ?? result ?? "").toUpperCase();
  if (/INVALID_USER_SCODE|INVALID_USER_SIGNATURE|USERKEY_PLAT_NOMATCH|INVALID_USER_KEY|USER_KEY_RECYCLED|INVALID_USER_DOMAIN|INVALID_USER_IP|INSUFFICIENT_PRIVILEGES|SERVICE_NOT_AVAILABLE|INVALID_PARAMS_KEY|NO_AUTH/.test(info)) return "auth";
  if (/OVER_LIMIT|QUOTA|TOO_FREQUENT|LIMIT_EXCEEDED/.test(info)) return "quota";
  if (/TIMEOUT|NETWORK|NOT_SUPPORT|SERVICE_RESPONSE_ERROR/.test(info)) return "network";
  return "route";
}

function plugin(A,name) {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("plugin")),5000);
    A.plugin("AMap."+name,()=>{
      clearTimeout(timer);
      if (A[name]) resolve(A[name]);
      else reject(Error("plugin"));
    });
  });
}

// Match the two places independently within their respective cities. Do not
// replace an ambiguous name with an arbitrary shop or a city centre.
async function resolvePlace(PlaceSearch,{city,keyword}) {
  const search=new PlaceSearch({city,citylimit:true,pageSize:8});
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>resolve(null),4500);
    search.search(keyword,(state,result)=>{
      clearTimeout(timer);
      if (state!=="complete") {
        if (state==="error") reject(Error(reason(result)));
        else resolve(null);
        return;
      }
      const normalize=s=>s.replace(/[\s·]/g,"").replace(/小区$/,"");
      const name=normalize(keyword);
      const matches=(result?.poiList?.pois || []).filter(p=>{
        const title=normalize(p.name || "");
        return title && (name===title || (title.length>=3 && name.endsWith(title))) && validPoint(coordinates(p));
      });
      resolve(matches.length===1 ? coordinates(matches[0]) : null);
    });
  });
}

function requestRoute(A,driving,road,points) {
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("network")),10000);
    const done=(state,result)=>{
      clearTimeout(timer);
      resolve({state,result});
    };
    try {
      if (points.every(Boolean)) {
        const [from,to]=points.map(p=>A.LngLat ? new A.LngLat(...p) : p);
        driving.search(from,to,done);
      } else driving.search(road,done);
    } catch {
      clearTimeout(timer);
      reject(Error("route"));
    }
  });
}

// Let the caller open the normal AMap website as soon as both points are
// known. Driving can fail separately, e.g. when a quota is reached.
export async function planDrive(A,road,pins,onPoints,createMap) {
  let points=road.map((_,i)=>validPoint(pins?.[i]) ? pins[i] : null);
  let placeError;
  if (!points.every(Boolean)) {
    try {
      const PlaceSearch=await plugin(A,"PlaceSearch");
      const found=await Promise.allSettled(road.map((p,i)=>points[i] || resolvePlace(PlaceSearch,p)));
      points=found.map((r,i)=>r.value ?? points[i]);
      placeError=found.find(r=>r.status==="rejected")?.reason?.message;
    } catch { /* The keyword overload of Driving also resolves names. */ }
  }
  if (points.some(Boolean)) onPoints(points);
  const Driving=await plugin(A,"Driving");
  const map=createMap();
  const driving=new Driving({map,autoFitView:true});
  const {state,result}=await requestRoute(A,driving,road,points);
  const route=result?.routes?.[0];
  if (state!=="complete" || !route) {
    const code=reason(result);
    if (code!=="route") throw Error(code);
    if (placeError) throw Error(placeError);
    if (state==="no_data" && !points.every(Boolean)) {
      throw Error(!points.some(Boolean) ? "both" : points[0] ? "end" : "start");
    }
    throw Error("route");
  }
  const resolved=drivingPoints(result).map((p,i)=>points[i] ?? p);
  const labels=["高德驾车"];
  if (Number(route.distance)>0) labels.push((route.distance/1000).toFixed(1)+" 公里");
  const mins=Math.ceil(Number(route.time)/60);
  if (mins>0 && Number.isFinite(mins)) labels.push("预计 "+(mins>=60?Math.floor(mins/60)+" 小时 "+mins%60:mins)+" 分钟");
  return {map,route,points:resolved,caption:labels.join(" · ")};
}
