// GCJ-02 longitude, latitude. Reject swapped coordinates and placeholders.
export function validPoint(p) {
  return Array.isArray(p) && p.length===2 && p.every(Number.isFinite)
    && p[0]>=73 && p[0]<=136 && p[1]>=3 && p[1]<=54;
}

// Parse locally. Do not fetch pasted URLs or treat a map's viewport centre
// as a confirmed destination.
export function parsePoint(input,side) {
  let text=input.trim();
  if (/^https?:/i.test(text)) {
    let url;
    try { url=new URL(text); } catch { return null; }
    if (!/(^|\.)amap\.com$/i.test(url.hostname)) return null;
    const q=url.searchParams;
    text=q.get(side+"[lnglat]") || q.get(side) || q.get("position") || q.get("location") || q.get("lnglat") || "";
    text=text.split(",").slice(0,2).join(",");
  }
  const pair=text.trim().match(/^(\d+(?:\.\d+)?)\s*[,，\s]\s*(\d+(?:\.\d+)?)$/);
  if (!pair) return null;
  const p=[Number(pair[1]),Number(pair[2])];
  return validPoint(p)?p:null;
}

export function isShare(value) {
  return typeof value==="string" && /^https:\/\/surl\.amap\.com\/[A-Za-z0-9_-]{4,64}$/.test(value);
}
