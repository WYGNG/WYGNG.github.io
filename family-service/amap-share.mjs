import {parsePoint,validPoint,isShare} from "../place-points.js";

// AMap's short-link redirects encode p as POI ID, latitude, longitude, label.
// Some app handoffs wrap that query in a second encoded URL. Do not use a
// map's viewport, a search result list or an arbitrary coordinate in HTML.
export function sharePoint(url) {
  if (url.searchParams.has("coordinate") && url.searchParams.get("coordinate")!=="gaode") return null;
  let query=url.search;
  for (let i=0;i<3;i++) {
    const match=query.match(/[?&]p=[^,&]{0,64},(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)(?=,|&|$)/i);
    if (match) {
      const point=[Number(match[2]),Number(match[1])];
      return validPoint(point) ? point : null;
    }
    if (!query.includes("%")) break;
    try {query=decodeURIComponent(query);} catch {break;}
  }
  const q=url.searchParams;
  const lng=q.get("lng") || q.get("lon") || q.get("longitude");
  const lat=q.get("lat") || q.get("latitude");
  return parsePoint(url.href) || (lng && lat ? parsePoint(lng+","+lat) : null);
}

const hosts=new Set(["surl.amap.com","wb.amap.com","uri.amap.com","m.amap.com","www.amap.com","amap.com"]);

// Only resolve links from the authenticated, encrypted supplement. No client
// URL, cookies, GitHub credentials, building numbers or referrers go to AMap.
export async function resolveShare(link,conflictingName,inspect) {
  if (!isShare(link)) return null;
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),3200);
  try {
    let url=new URL(link);
    for (let hop=0;hop<4;hop++) {
      const response=await fetch(url.href,{redirect:"manual",signal:controller.signal});
      const target=response.headers.get("Location");
      await response.body?.cancel();
      if (response.status<300 || response.status>=400 || !target || target.length>8192) return null;
      url=new URL(target,url);
      if (!hosts.has(url.hostname) || url.username || url.password || url.port ||
          !["https:","http:"].includes(url.protocol)) return null;
      url.protocol="https:";
      const point=sharePoint(url);
      if (point) {
        // A labelled redirect for the other workplace must not silently
        // become the selected destination, even within the same city.
        if (conflictingName || inspect) {
          let query=url.search;
          for(let i=0;i<3 && query.includes("%");i++){
            try {query=decodeURIComponent(query)} catch {break}
          }
          const normalized=text=>text.normalize("NFKC").toLowerCase().replace(/[\s+·._()\-]/g,"");
          const label=normalized(query.match(/[?&]p=[^,&]*,[\d.]+,[\d.]+,([^&,]*)/i)?.[1] ||
            query.match(/[?&](?:name|poiname|title)=([^&]+)/i)?.[1] || "");
          if(conflictingName && normalized(query).includes(normalized(conflictingName)))return null;
          if(inspect)inspect(expected=>!!expected && label.includes(normalized(expected)));
        }
        return point;
      }
    }
  } catch { /* A blocked or expired share must not block the existing itinerary. */ }
  finally {clearTimeout(timer);}
  return null;
}

// Coarse city bounds catch mixed-up links. Never use these as coordinates.
// Reorder a pair only if both resolved positions confirm the swap.
const regions={
  start:[120.8,30.6,122.2,31.9],
  jiuhua:[117.6,30.3,118.2,30.9],
  wolong:[110.9,32.2,113.9,33.9]
};
export function attachShares(places,entries) {
  const matches=(id,[lng,lat])=>{
    const [west,south,east,north]=regions[id];
    return lng>=west && lng<=east && lat>=south && lat<=north;
  };
  for (const {id,link,point} of entries) {
    let target=id;
    if (point && !matches(id,point)) {
      const other=entries.find(item=>item.point && matches(item.id,point) && matches(id,item.point));
      if (!other) continue;
      target=other.id;
    }
    places[target].share=link;
    if (point) places[target].sharePoint=point;
  }
}
