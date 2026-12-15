// Sample stop sequences and WGS84 → GCJ-02 station points.
// Chinese Railway GTFS (2026-11-21), OpenStreetMap contributors. See README for attribution.
export const services={
  "NOF": {
    "number": "G1476",
    "stops": [
      [
        "上海虹桥",
        121.320713,
        31.194014
      ],
      [
        "苏州北",
        120.64314,
        31.421606
      ],
      [
        "无锡东",
        120.460094,
        31.596992
      ],
      [
        "常州北",
        119.955428,
        31.854004
      ],
      [
        "南京南",
        118.798232,
        31.96875
      ],
      [
        "蚌埠南",
        117.442618,
        32.901953
      ],
      [
        "徐州东",
        117.306004,
        34.267917
      ],
      [
        "商丘",
        115.657364,
        34.444705
      ],
      [
        "兰考南",
        114.823857,
        34.770978
      ],
      [
        "郑州东",
        113.779407,
        34.759183
      ],
      [
        "平顶山西",
        113.087123,
        33.817217
      ],
      [
        "南阳东",
        112.661691,
        32.950645
      ]
    ]
  },
  "JSU": {
    "number": "G7136",
    "stops": [
      [
        "上海虹桥",
        121.320713,
        31.194014
      ],
      [
        "苏州",
        120.610853,
        31.329706
      ],
      [
        "无锡",
        120.306414,
        31.587913
      ],
      [
        "丹阳",
        119.593459,
        32.001795
      ],
      [
        "南京南",
        118.798232,
        31.96875
      ],
      [
        "马鞍山东",
        118.541141,
        31.692505
      ],
      [
        "芜湖",
        118.391413,
        31.347942
      ],
      [
        "池州",
        117.522397,
        30.619425
      ],
      [
        "九华山",
        117.85658,
        30.595624
      ]
    ]
  }
};

// JSAPI versions return LngLat objects, POIs wrapping a location, or tuples.
// A route geometry is also usable when the endpoint object is missing.
export function coordinates(value) {
  const point=value?.location ?? value;
  const lng=point?.getLng?.() ?? point?.lng ?? point?.[0];
  const lat=point?.getLat?.() ?? point?.lat ?? point?.[1];
  const numeric=n=>typeof n==="number" || (typeof n==="string" && /^-?\d+(?:\.\d+)?$/.test(n));
  return numeric(lng) && numeric(lat) && Number.isFinite(+lng) && Number.isFinite(+lat) ? [+lng,+lat] : null;
}

export function drivingPoints(result) {
  const steps=result.routes?.[0]?.steps;
  return [
    coordinates(result.origin) ?? coordinates(result.start) ?? coordinates(steps?.[0]?.path?.[0]),
    coordinates(result.destination) ?? coordinates(result.end) ?? coordinates(steps?.at(-1)?.path?.at(-1))
  ];
}

// Weight each segment by geographic distance, not by the number of points
// the routing service happened to return around each bend.
export function measurePath(raw) {
  const pts=[],dist=[0],angles=[];
  for (const item of raw) {
    const [x,y]=coordinates(item) ?? [];
    if (!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>180||Math.abs(y)>90) continue;
    if (pts.length) {
      const [a,b]=pts.at(-1);
      const dx=(x-a)*Math.cos((y+b)*Math.PI/360),dy=y-b;
      if (!dx&&!dy) continue;
      dist.push(dist.at(-1)+Math.hypot(dx,dy)*111195);
      angles.push(Math.atan2(dx,dy)*180/Math.PI);
    }
    pts.push([x,y]);
  }
  if (pts.length<2) return null;
  return {
    points:pts,
    at(p) {
      const target=dist.at(-1)*Math.min(1,Math.max(0,p));
      let lo=0,hi=pts.length-1;
      while (hi-lo>1) {
        const mid=(lo+hi)>>1;
        if (dist[mid]<=target) lo=mid;
        else hi=mid;
      }
      const f=(target-dist[lo])/(dist[hi]-dist[lo]);
      const position=pts[lo].map((v,i)=>v+(pts[hi][i]-v)*f);
      return {position,angle:angles[lo],index:lo};
    }
  };
}

export function mapPlayer(A,map,sheet,{route,service,overview=false}) {
  const path=measurePath(service ? service.stops.map(s=>s.slice(1)) : (route.steps||[]).flatMap(step=>step.path||[]));
  if (!path || !A.Marker) return;
  let trace;
  if (service) {
    trace=new A.Polyline({path:path.points,strokeColor:"#a83e26",strokeStyle:"dashed",strokeWeight:4});
    const stations=path.points.map((position,i)=>{
      const edge=i===0?"起":i===path.points.length-1?"终":"";
      const marker=overview && edge
        ? '<span class="road-end '+(i===0?"origin":"destination")+'">'+edge+'</span>'
        : '<span class="return-station"></span>';
      return new A.Marker({position,anchor:"center",zIndex:overview&&edge?220:110,title:service.stops[i][0],content:marker});
    });
    map.add([trace,...stations]);
    map.setFitView([trace],true,[50,40,50,40]);
  }
  const marker=new A.Marker({position:path.points[0],anchor:"center",zIndex:200,
    content:'<span class="return-arrow"></span>'});
  map.add(marker);
  const bar=document.createElement("div");
  bar.className="map-playback";
  bar.innerHTML='<button>播放路线</button><input type="range" min="0" max="1000" value="0" aria-label="地图路线进度"><output aria-live="off"></output><label><input type="checkbox">跟随</label>';
  sheet.append(bar);
  const [play,seek,label]=bar.children,follow=bar.querySelector('[type=checkbox]');
  const playLabel=overview?"播放示意":"播放路线";
  play.textContent=playLabel;
  if (overview) {
    // City centres are for the illustrated trip only, never for navigation.
    const picks=document.createElement("nav");
    picks.className="map-stops";
    picks.setAttribute("aria-label","查看沿途地点");
    const add=(label,action)=>{
      const button=document.createElement("button");
      button.textContent=label;
      button.onclick=()=>{pause();follow.checked=false;action();};
      picks.append(button);
    };
    add("全程",()=>map.setFitView([trace],true,[50,40,50,40]));
    path.points.forEach((position,i)=>{
      const edge=!i || i===path.points.length-1;
      add(edge?(!i?"起点":"终点"):service.stops[i][0],()=>map.setZoomAndCenter(edge?16:10,position,true));
    });
    sheet.prepend(picks);
    requestAnimationFrame(()=>map.setFitView([trace],true,[50,40,50,40]));
  }
  let last=0,frame=0,p=0;
  function paint(value) {
    p=Math.max(0,Math.min(1,value));
    const {position,angle,index}=path.at(p);
    marker.setPosition(position);marker.setAngle(angle);
    if (follow.checked) map.setCenter(position,true);
    seek.value=String(Math.round(1000*p));
    label.textContent=service ? p===1?"抵达"+service.stops.at(-1)[0]:service.stops[index][0]+" → "+service.stops[index+1][0]
                              :(p*route.distance/1000).toFixed(1)+" 公里";
  }
  function pause() {
    cancelAnimationFrame(frame);frame=0;last=0;
    play.textContent=p===1?"重新播放":playLabel;
  }
  function tick(t) {
    if (last && t-last<40) {frame=requestAnimationFrame(tick);return;}
    paint(p+(last?Math.min(t-last,120):0)/26000);
    last=t;
    if (p>=1) pause();
    else frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>{
    if (frame) return pause();
    if (p>=1) paint(0);
    play.textContent="暂停路线";
    frame=requestAnimationFrame(tick);
  };
  follow.onchange=()=>{
    if (follow.checked) map.setZoomAndCenter(service?8:11,path.at(p).position,true);
    else map.setFitView(null,true);
  };
  seek.oninput=()=>{paint(+seek.value/1000);pause();};
  document.addEventListener("visibilitychange",pause);
  paint(0);
  return ()=>{pause();bar.remove();document.removeEventListener("visibilitychange",pause);};
}
