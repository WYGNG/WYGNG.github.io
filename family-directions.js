import {issues} from "./amap-status.js";
import {navigationLink} from "./home-routes.js?v=8";
import {parsePoint,validPoint} from "./place-points.js";

const mapSite="https://wygng.github.io";
const native=navigator.userAgentData?.mobile ?? /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const errors={
  frame:"地图预览页未能加载。",
  sdk:"高德地图脚本未能加载。",
  plugin:"高德路线组件未能加载。",
  ...issues,
  start:"高德未能确定起点。",
  end:"高德未能确定终点。",
  both:"高德未能确定两个地点。",
  map:"地图预览未能显示。"
};

function external(parent,title,href) {
  const link=document.createElement("a");
  link.href=href;
  link.target="_blank";
  link.rel="noopener noreferrer";
  link.textContent=title+" ↗";
  parent.append(link);
}

// Saved coordinates let a normal link work even when the map SDK cannot load.
export function directLink(parent,leg) {
  const url=navigationLink(leg,[],native);
  if (url) external(parent,native?"打开高德":"高德网页版",url);
}

function calibrate(box,leg,save) {
  const ends=[leg.from,leg.to];
  let pending=true;
  box.innerHTML=`<details class="return-pins">
    <summary>调整位置（可选）</summary>
    <p>已自动使用家庭地址。仅在位置有偏差时，才需要用高德坐标或含坐标的地点链接校准。</p>
    <div class="pin-fields"></div>
    <div class="pin-controls">
      <a href="https://lbs.amap.com/tools/picker" target="_blank" rel="noopener noreferrer">高德坐标拾取器 ↗</a>
      <button type="button" disabled>加密保存</button>
    </div>
    <small role="status">确认地点后可保存到灯火可亲，往返路线共用。清空已存坐标并保存可取消定位。</small>
  </details>`;
  const fields=box.querySelector(".pin-fields");
  const button=box.querySelector("button"),note=box.querySelector("small");
  const actions=box.closest(".return-map").querySelector(".return-map-actions");
  const inputs=ends.map((place,i)=>{
    if (place.code) return null;
    const label=document.createElement("label");
    label.textContent=(i?"终点 · ":"起点 · ")+place.name;
    const input=document.createElement("input");
    input.type="text";
    input.autocomplete="off";
    input.spellcheck=false;
    input.placeholder="经度,纬度 或高德地点链接";
    input.value=place.point?.join(",") || "";
    input.oninput=()=>{input.dataset.edited="1";refresh();};
    label.append(input);
    fields.append(label);
    return input;
  });
  function read() {
    return inputs.map((input,i)=>input?parsePoint(input.value,i?"to":"from"):ends[i].point);
  }
  function changes(points) {
    const patch={};
    inputs.forEach((input,i)=>{
      const saved=ends[i].share ? "" : ends[i].point?.join(",") || "";
      if (input && (points[i]?.join(",") || "")!==saved)
        patch[ends[i].id]=points[i];
    });
    return patch;
  }
  function refresh() {
    const points=read();
    const url=navigationLink(leg,points,native);
    const bad=inputs.some((input,i)=>input?.value.trim() && !points[i]);
    const duplicate=points.every(Boolean) && !url;
    const changed=Object.keys(changes(points)).length>0;
    button.disabled=bad || duplicate || !changed;
    if (bad) note.textContent="请使用高德经纬度或含坐标的完整网址，短链接无法直接读取。";
    else if (duplicate) note.textContent="起点和终点不能相同。";
    else note.textContent=changed?"请核对地点。保存后，往返路线可直接打开高德。":"清空已存坐标并保存可取消定位。";
    actions.replaceChildren();
    if (url) external(actions,native?"打开高德导航":"高德网页版",url);
    else if (!pending) ends.forEach((place,i)=>{
      if (place.share) return external(actions,"查看"+place.city.replace(/市$/,"")+"分享位置",place.share);
      if (points[i]) return;
      external(actions,i?"搜索终点":"搜索起点","https://uri.amap.com/search?"+new URLSearchParams({
        keyword:place.name,city:place.city,src:"yugang",callnative:native?"1":"0"
      }));
    });
    return !!url;
  }
  button.onclick=async()=>{
    if (button.disabled) return;
    const patch=changes(read());
    button.disabled=true;
    inputs.forEach(input=>{if (input) input.disabled=true;});
    note.textContent="正在加密保存…";
    try { await save(patch); }
    catch (e) {
      inputs.forEach(input=>{if (input) input.disabled=false;});
      button.disabled=false;
      note.textContent=e.message || "保存失败，请重试。";
    }
  };
  refresh();
  return (points,picked,finished=false)=>{
    if (finished) pending=false;
    if (inputs.some(input=>input?.disabled)) return !!navigationLink(leg,read(),native);
    // Do not clobber a saved pin or a manual edit with a delayed map response.
    inputs.forEach((input,i)=>{
      if (!input || input.disabled || !validPoint(points?.[i])) return;
      if (i===picked) input.dataset.edited="1";
      else if (ends[i].point || input.dataset.edited) return;
      input.value=points[i].join(",");
    });
    return refresh();
  };
}

// Keep the actual turn-by-turn directions usable if the external base map
// fails. Project the service geometry locally, one line per step so a gap in
// the source can never turn into an invented road.
function showTrace(holder,route) {
  const points=route.steps.flatMap(step=>step.path);
  if(!points.length || !points.every(validPoint))return;
  const scaleX=Math.cos(points[0][1]*Math.PI/180);
  let west=Infinity,north=-Infinity,east=-Infinity,south=Infinity;
  for(const [x,y] of points){
    west=Math.min(west,x);east=Math.max(east,x);
    north=Math.max(north,y);south=Math.min(south,y);
  }
  const width=(east-west)*scaleX,height=north-south;
  const scale=Math.min(490/width,310/height);
  if(!Number.isFinite(scale))return;
  const project=([x,y])=>[280+((x-west)*scaleX-width/2)*scale,190+((north-y)-height/2)*scale];
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 560 380");
  svg.setAttribute("role","img");
  svg.setAttribute("aria-label","高德返回的路线轨迹，未加载地图底图");
  const list=document.createElement("ol");
  list.tabIndex=0;
  function draw(tag,attrs){
    const el=document.createElementNS(svg.namespaceURI,tag);
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);
    svg.append(el);
    return el;
  }
  for(const {path,instruction} of route.steps){
    draw("polyline",{points:path.map(project).join(" "),fill:"none",stroke:"#157265","stroke-linecap":"round","stroke-width":5});
    if(instruction){
      const row=document.createElement("li");
      row.textContent=instruction;
      list.append(row);
    }
  }
  for(const [i,point] of [points[0],points.at(-1)].entries()){
    const [x,y]=project(point);
    draw("circle",{cx:x,cy:y,r:19,fill:i?"#a13d29":"#14544b"});
    draw("text",{x,y:y+7,"text-anchor":"middle","font-size":21,fill:"white"}).textContent=i?"终":"起";
  }
  const sheet=document.createElement("div");
  sheet.className="route-trace";
  sheet.append(svg,list);
  holder.append(sheet);
}

// Only the selected leg enters the isolated map frame. Clear it on navigation
// or session expiry, including any unsaved coordinates.
export function routePreview(root,save,queryDrive) {
  const sheet=root.querySelector(".return-map"),status=sheet.querySelector("[role=status]");
  const holder=sheet.querySelector(".return-map-box"),box=sheet.querySelector(".return-calibration");
  const actions=sheet.querySelector(".return-map-actions");
  const detail=sheet.querySelector(".drive-note");
  let trigger,timeout,events;
  function stop() {
    clearTimeout(timeout);
    events?.abort();
  }
  function close() {
    stop();
    trigger?.setAttribute("aria-expanded","false");
    trigger=null;
    holder.replaceChildren();
    holder.hidden=false;
    actions.replaceChildren();
    box.replaceChildren();
    status.textContent="";
    detail.hidden=true;
    detail.open=false;
    detail.querySelector("p").textContent="";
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
    const update=leg.train ? null : calibrate(box,leg,save);
    const mode=leg.mode||"car";
    const title=mode==="metro"?"地铁与步行":mode==="ride"?"电动车":"驾车";
    status.textContent=leg.train?"正在展开高铁站序…":"正在查询高德"+title+"路线…";
    const frame=document.createElement("iframe");
    frame.title=leg.train?"参考站序":"高德"+title+"路线与分段指引";
    frame.referrerPolicy="no-referrer";
    frame.sandbox="allow-scripts allow-same-origin";
    frame.src=mapSite+"/route-preview.html";
    events=new AbortController();
    const {signal}=events;
    const ends=[leg.from,leg.to];
    const plan=leg.train ? {rail:ends.map(p=>p.code)} : {
      road:ends.map(({name,city})=>({keyword:name,city})),
      mode,commute:Boolean(leg.mode),pins:ends.map(p=>p.point ?? null),fixed:ends.map(p=>!!p.code),via:leg.via ?? []
    };
    const planning=(async()=>{
      if(leg.train || !queryDrive || !plan.pins.every(validPoint))return;
      try{
        const answer=await queryDrive(plan.pins,signal,mode);
        if(answer?.route)plan.serverRoute=answer.route;
        else if(Object.hasOwn(issues,answer?.issue))plan.serverIssue=answer.issue;
      }catch{plan.serverIssue="network"}
    })();
    const fail=code=>{
      stop();
      holder.replaceChildren();
      const message=Object.hasOwn(errors,code)?errors[code]:errors.map;
      if(plan.serverRoute){
        const route=plan.serverRoute;
        update(plan.pins,null,true);
        const minutes=route.time?" · 约 "+Math.ceil(route.time/60)+" 分钟":"";
        status.textContent="高德"+title+" · "+(route.distance/1000).toFixed(1)+" 公里"+minutes+" · 底图未加载，显示路线轨迹";
        showTrace(holder,route);
      } else if (leg.train) status.textContent=message+" 请在 12306 查看车次与经停站。";
      else {
        const ready=update(null,null,true);
        status.textContent=message+(ready?" 可直接打开高德规划路线。":" 已保留家庭地址。");
      }
    };
    timeout=setTimeout(()=>fail("frame"),12000);
    let sent=false;
    window.addEventListener("message",async e=>{
      if (e.origin!==mapSite || e.source!==frame.contentWindow || !e.data) return;
      if (e.data.type==="ready" && !sent) {
        sent=true;
        clearTimeout(timeout);
        // Allow the frame's own SDK, lookup and route timers to offer the map picker first.
        timeout=setTimeout(()=>fail("network"),queryDrive?74000:62000);
        await planning;
        if(signal.aborted)return;
        frame.contentWindow.postMessage(plan,mapSite);
      }
      if (e.data.type==="points") update?.(e.data.points);
      if (e.data.type==="picker" && update) {
        clearTimeout(timeout);
        const reason=Object.hasOwn(errors,e.data.code)?errors[e.data.code]:errors.route;
        update(null,null,true);
        status.textContent=reason+" 已保留家庭地址。";
        const details=box.querySelector("details");
        holder.hidden=!details.open;
        details.ontoggle=()=>{holder.hidden=!details.open;};
        sheet.scrollIntoView({block:"nearest"});
      }
      if (e.data.type==="picked" && update && [0,1].includes(e.data.index) && validPoint(e.data.point)) {
        const ready=update({[e.data.index]:e.data.point},e.data.index);
        if (ready) {
          status.textContent="起终点已选好，可打开高德或加密保存。";
          box.querySelector("details").open=true;
          sheet.scrollIntoView({block:"start"});
        }
      }
      if (e.data.type==="error") return fail(e.data.code);
      if (e.data.type!=="result" || typeof e.data.caption!=="string") return;
      stop();
      status.textContent=e.data.caption;
      if (leg.mode && (e.data.pinsOnly || e.data.overview)) {
        if(e.data.overview)holder.replaceChildren();
        const reason=Object.hasOwn(errors,e.data.code)?errors[e.data.code]:errors.route;
        status.textContent=reason+(e.data.pinsOnly?" 当前仅显示起终点。":"")+" 可在高德查看实际路线。";
        detail.hidden=false;
        detail.querySelector("p").textContent=queryDrive?"请检查高德服务权限或稍后重试。":"请展开上方「高德连接」，启用站内路线规划。";
      } else if (e.data.overview && update) {
        detail.hidden=false;
        const reason=Object.hasOwn(errors,e.data.code)?errors[e.data.code]:errors.route;
        detail.querySelector("p").textContent=reason+" 地图仍可缩放、查看地点和播放行程，高德网页版可查看实际道路和路况。";
      }
      if (update && !update(e.data.points,null,true)) status.textContent+=" · 高德暂未返回两端坐标。";
      sheet.scrollIntoView({block:"nearest"});
    },{signal});
    holder.append(frame);
    sheet.scrollIntoView({block:"nearest"});
  }};
}
