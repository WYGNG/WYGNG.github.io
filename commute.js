import {issues} from "./amap-status.js";
import {routePreview,directLink} from "./family-directions.js?v=5";
import {validPoint,isShare} from "./place-points.js";

// Only map-safe names and validated pins may leave the private address book.
export function commuteLeg(places,office,mode,reverse=false) {
  if(!["mine","partner"].includes(office) || !["ride","metro","car"].includes(mode))throw Error("未知路线");
  const [from,to]=(reverse?[office,"start"]:["start",office]).map(id=>{
    const {name,city,point,share,sharePoint}=places[id];
    const stop={name,city,id};
    if(validPoint(point))stop.point=point;
    else {
      if(isShare(share))stop.share=share;
      if(validPoint(sharePoint))stop.point=sharePoint;
    }
    return stop;
  });
  return {from,to,mode};
}

const journeys={
  ride:["电动车","骑行出发","抵达车棚"],
  metro:["地铁＋步行","步行进站","乘坐地铁","出站步行"],
  car:["汽车","驾车出发","停车到达"]
};
const vehicles={
  ride:'<circle cx="-20" cy="-8" r="8"/><circle cx="20" cy="-8" r="8"/><path d="M-29-15h24l5 7h9l7-16h-7m7 0 4 16M-25-16l3-7h14l5 7" fill="#a6432d"/><circle cx="-10" cy="-39" r="6"/><path d="M-17-40q2-12 13-4l2 4h-15" fill="#aa412a"/><path d="m-10-31-5 9 11 1 4 10m-8-18 6 5h12" stroke-width="5" fill="none"/>',
  car:'<path d="M-32-6v-11l10-3 9-12h22l12 12 12 4v10z" fill="#a4432e"/><path d="m-16-20 6-9h8v9zm18 0v-9h6l9 9z"/><circle cx="-19" cy="-6" r="6"/><circle cx="19" cy="-6" r="6"/><path d="M26-13h6"/>',
  metro:'<path d="M-47-5v-28h79q7 0 10 9l6 14q1 5-7 5z"/><path fill="#b94e34" d="M-47-13h93l-1-5h-92z"/><path d="M-38-26h10m6 0h10m6 0H4m6 0h10m10 0h10M-33-2h10m41 0h10" stroke-width="5"/>',
  walk:'<circle cy="-34" r="5"/><path d="M0-26v13" stroke-width="7"/><g stroke-width="4"><path class="stride" d="M0-24l-10 9M0-13l9 12"/><path class="stride" d="m0-24 9 7M0-13l-8 12"/></g>'
};

export function mountCommute(root,places,savePoints,queryDrive,locate,configure) {
  const find=s=>root.querySelector(s);
  // Every value in this template is a constant. Archive content goes into text nodes.
  root.className="commute-page";
  root.innerHTML=`
    <div class="return-heading">
      <h2>朝暮行<small>通勤</small></h2>
      <div class="return-dest" role="group" aria-label="选择通勤人">
        <button data-office="mine">我的路线</button><button data-office="partner">爱人的路线</button>
      </div>
      <div class="return-mode" role="group" aria-label="通勤方式">
        ${Object.entries(journeys).map(([key,[name]])=>'<button data-mode="'+key+'">'+name+'</button>').join("")}
      </div>
    </div>
    <div class="return-addresses">
      <div><small>出发</small><strong></strong></div>
      <button class="return-flip" aria-label="切换上下班" title="切换上下班">⇄</button>
      <div><small>到达</small><strong></strong></div>
    </div>
    <div class="return-scroll">
      <div class="commute-stage">
        <span class="commute-time"></span>
        <svg viewBox="0 0 900 140" aria-hidden="true">
          <path class="street" d="M-5 122C206 122 235 74 450 74S694 122 905 122" stroke="#113b38" stroke-width="20" fill="none"/>
          <path d="M-5 122C206 122 235 74 450 74S694 122 905 122" stroke="#ffe6aa" stroke-width="2" stroke-dasharray="15 9" fill="none"/>
          <path class="travelled" d="M-5 122C206 122 235 74 450 74S694 122 905 122" stroke="#f8c36f" stroke-width="4" fill="none" pathLength="1"/>
          <g class="commuter" fill="#163c3c" stroke="#ffedbf" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"></g>
        </svg>
        <span class="commute-home">家</span><span class="commute-office">公司</span>
      </div>
      <div class="return-player">
        <button class="return-play"></button><span class="return-now" role="status"></span>
        <input type="range" aria-label="通勤示意进度" min="0" max="1000" value="0">
        <output></output><button class="return-replay" aria-label="重新播放">↺</button>
      </div>
    </div>
    <div class="commute-route">
      <div class="return-mode" role="group" aria-label="通勤方向">
        <button data-way="out">上班</button><button data-way="back">下班</button>
      </div>
      <div class="return-actions"><button class="return-driving" aria-expanded="false" aria-controls="returnMap">高德路线</button></div>
    </div>
    <p class="commute-info"></p><p class="return-saved" role="status"></p>
    <details class="return-pins map-settings">
      <summary>高德连接　<small class="service-state"></small></summary>
      <div class="pin-controls"><button class="check-pins">核对两处位置</button><span>按已保存的高德位置核对，不发送门牌、邮编</span></div>
      <p class="check-result" role="status"></p>
      <div class="key-actions pin-controls">
        <button class="change-key">更换 Key</button>
        <button class="remove-key">移除配置</button>
      </div>
      <div class="key-help">
        <p>站内规划可使用独立的 Web 服务 Key。登录高德控制台，在「应用管理 → 我的应用」中添加 Key，服务平台选「Web 服务」。</p>
        <p><a href="https://console.amap.com/dev/key/app" target="_blank" rel="noopener noreferrer">打开高德控制台 ↗</a>　仅在此处填写。验证通过后加密保存于家庭服务，适用于通勤和归途。</p>
        <div class="pin-fields"><label>Web 服务 Key<input class="web-key" type="password" autocomplete="off" spellcheck="false" maxlength="32"></label></div>
        <div class="pin-controls"><button class="save-key">验证并启用</button><button class="cancel-key">取消</button></div>
      </div>
      <p class="key-result" role="status"></p>
    </details>
    <section id="returnMap" class="return-map" aria-label="高德路线" hidden>
      <div><span role="status"></span><div class="return-map-actions"></div><button>收起地图</button></div>
      <div class="return-calibration"></div>
      <div class="return-map-box"></div>
      <details class="drive-note" hidden><summary>为什么没有路线？</summary><p></p></details>
    </section>
    <div class="return-detail">
      <div class="return-subhead"><h3>往来地址簿</h3><button class="reveal"></button></div>
      <div class="commute-addresses"></div>
      <p class="copy-result" role="status"></p>
      <div class="return-note"><span>门牌和邮编只用于显示与复制。复制后请留意系统剪贴板。</span><a href="#homecoming">故里归途 →</a></div>
    </div>`;
  const notice=find(".return-saved"),mapButton=find(".return-driving"),bar=find(".return-actions");
  const savePatch=async patch=>{
    await savePoints(patch);
    if(!root.isConnected)return;
    for(const [id,point] of Object.entries(patch)){
      if(point)places[id].point=point;
      else {delete places[id].point;delete places[id].sharePoint}
    }
    render();
    notice.textContent="已加密保存通勤位置。";
  };
  let preview=routePreview(root,savePatch,queryDrive);
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const slider=find("input"),play=find(".return-play"),street=find(".street"),traveller=find(".commuter");
  const length=street.getTotalLength();
  const addressList=find(".commute-addresses"),reveal=find(".reveal"),copied=find(".copy-result");
  let office="mine",mode="ride",reverse=false,progress=0,frame=0,last,vehicle,request,visible=false;
  const narrow=matchMedia("(max-width:620px)");
  function paint() {
    const [label,...steps]=journeys[mode];
    const phase=mode==="metro"?(progress<.18?0:progress<.82?1:2):+(progress>=.9);
    const icon=mode==="metro" && phase!==1?"walk":mode;
    if(vehicle!==icon){traveller.innerHTML=vehicles[icon];vehicle=icon}
    const distance=.08+.84*progress;
    const {x,y}=street.getPointAtLength((reverse?1-distance:distance)*length);
    const size=narrow.matches ? 1.35 : 1;
    traveller.setAttribute("transform","translate("+x+","+(y-5)+") scale("+(reverse?-size:size)+" "+size+")");
    traveller.querySelectorAll(".stride").forEach((part,i)=>part.setAttribute("transform","rotate("+((i?1:-1)*Math.sin(progress*236)*35)+" 0 -18)"));
    const trail=find(".travelled");
    trail.setAttribute("stroke-dasharray",distance+" 1");
    trail.setAttribute("transform",reverse?"translate(900 0) scale(-1 1)":"");
    slider.value=Math.round(progress*1000);
    slider.style.setProperty("--done",progress*100+"%");
    find("output").textContent=Math.round(progress*100)+"%";
    const caption=progress===1?(reverse?"到家了":"到达公司"):progress===0?label:steps[phase];
    const now=find(".return-now");
    if(now.textContent!==caption)now.textContent=caption;
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0;last=undefined;
    play.textContent="▶";play.setAttribute("aria-label","播放通勤示意");
  }
  function tick(stamp){
    progress=Math.min(1,progress+(stamp-(last??stamp))/14500);
    last=stamp;paint();
    if(progress===1)stop();else frame=requestAnimationFrame(tick);
  }
  function start(){
    stop();
    if(progress>=1)progress=0;
    play.textContent="Ⅱ";play.setAttribute("aria-label","暂停通勤示意");
    frame=requestAnimationFrame(tick);
  }
  play.onclick=()=>frame?stop():start();
  slider.oninput=()=>{stop();progress=slider.value/1000;paint()};
  find(".return-replay").onclick=()=>{progress=0;start()};
  function addresses(){
    addressList.replaceChildren();
    copied.textContent="";
    reveal.textContent=visible?"隐藏门牌":"显示完整地址";
    reveal.setAttribute("aria-expanded",String(visible));
    for(const [id,label] of [["start","家"],["mine","我的公司"],["partner","爱人的公司"]]){
      const item=places[id];
      const row=document.createElement("div");
      row.innerHTML='<span></span><strong></strong><div></div>';
      row.firstChild.textContent=label;
      const home=id==="start",value=row.children[1],tools=row.lastChild;
      value.textContent=home && !visible?item.name+" · 门牌已隐藏":item.address+(home?"　"+item.zip:"");
      function copy(text,content){
        const button=document.createElement("button");
        button.textContent=text;
        button.setAttribute("aria-label",label+" · "+text);
        button.onclick=async()=>{
          try{
            await navigator.clipboard.writeText(content);
            copied.textContent=label+" · 已复制"+text.replace("复制","");
          }catch{
            if(!row.isConnected)return;
            if(home && !visible){visible=true;addresses()}
            copied.textContent="浏览器未允许剪贴板，请长按或选中地址复制。";
          }
        };
        tools.append(button);
      }
      copy("复制地址",item.address);
      if(home){copy("复制邮编",item.zip);copy("一起复制",item.address+"　邮编 "+item.zip)}
      if(isShare(item.share)){
        const link=document.createElement("a");
        link.href=item.share;link.target="_blank";link.rel="noopener noreferrer";
        link.textContent="高德位置 ↗";tools.append(link);
      }
      addressList.append(row);
    }
  }
  reveal.onclick=()=>{visible=!visible;addresses()};
  function leg(){return commuteLeg(places,office,mode,reverse)}
  function links(){
    bar.querySelector("a")?.remove();
    directLink(bar,leg());
  }
  const settings=find(".map-settings"),secret=find(".web-key"),check=find(".check-pins");
  const keyStatus=find(".key-result"),pinStatus=find(".check-result");
  const settingsSession=new AbortController();
  function keyControls(edit=false){
    find(".service-state").textContent=queryDrive?"站内路线已启用":"当前使用网页地图";
    find(".key-actions").hidden=!configure || !queryDrive || edit;
    find(".cancel-key").hidden=!queryDrive;
    find(".key-help").hidden=!configure || !!queryDrive && !edit;
    keyStatus.textContent=queryDrive && !edit?"高德 Web 服务已配置，无需再次填写。点击「高德路线」即可查询。":"";
  }
  keyControls();
  find(".change-key").onclick=()=>{keyControls(true);secret.focus()};
  find(".cancel-key").onclick=()=>{secret.value="";keyControls()};
  secret.onkeydown=e=>{if(e.key==="Enter")find(".save-key").click()};
  settings.ontoggle=()=>{if(!settings.open)secret.value=""};
  async function settingsChange(button,action) {
    if(action==="remove" && !confirm("移除已保存的高德 Web 服务 Key？仍可使用高德网页版。"))return;
    const key=secret.value.trim();
    secret.value="";
    if(action==="save" && !/^[a-z0-9]{32}$/i.test(key)){
      keyStatus.textContent="请在高德控制台复制 32 位 Web 服务 Key。";
      return;
    }
    button.disabled=find(".cancel-key").disabled=true;
    keyStatus.textContent=action==="save"?"正在用公共地标验证路线权限…":"正在移除…";
    try{
      const result=await configure.save(action==="save"?{action,key}:{action},settingsSession.signal);
      if(settingsSession.signal.aborted)return;
      if(result.issue)keyStatus.textContent=(issues[result.issue]||issues.network)+" 本次未保存。";
      else{
        const stored=await configure.save({action:"status"},settingsSession.signal);
        if(settingsSession.signal.aborted)return;
        if(stored.enabled!==(action==="save"))throw Error();
        preview.close();
        queryDrive=stored.enabled?configure.queryRoute:null;
        preview=routePreview(root,savePatch,queryDrive);
        keyControls();
        keyStatus.textContent=stored.enabled?"验证通过，已加密保存并启用。请点「高德路线」查看实际路线。":"已移除高德服务配置。";
      }
    }catch{keyStatus.textContent="暂时无法确认保存结果。重新打开朝暮行，若显示「站内路线已启用」就无需再填。"}
    finally{button.disabled=find(".cancel-key").disabled=false}
  }
  find(".save-key").onclick=e=>settingsChange(e.currentTarget,"save");
  find(".remove-key").onclick=e=>settingsChange(e.currentTarget,"remove");
  check.onclick=async()=>{
    check.disabled=true;
    const {signal}=settingsSession;
    pinStatus.textContent="正在核对两条路线的地点…";
    try{
      const ids=["mine","partner"];
      const results=await Promise.all(ids.map(id=>locate(id,signal,true)));
      if(signal.aborted)return;
      const home=results.find(r=>validPoint(r.start))?.start;
      const consistent=home && results.every(r=>validPoint(r.start) && r.start.join()===home.join());
      const different=results[0].mine?.join()!==results[1].partner?.join();
      if(consistent)places.start.sharePoint=home;
      const lines=["家 · "+(consistent?"已定位":"待核对")];
      const sources={matched:"地点名称匹配",saved:"采用已保存坐标",position:"坐标已解析，名称待核对"};
      for(const [i,id] of ids.entries()){
        const point=results[i][id],label=i?"爱人的公司":"我的公司";
        let text="未取得位置";
        if(validPoint(point)){
          if(!different || point.join()===home?.join())text="位置重复，请核对";
          else{
            places[id].sharePoint=point;
            text=sources[results[i].source]||sources.position;
          }
        }
        lines.push(label+" · "+text);
      }
      links();
      pinStatus.textContent=lines.join("\n");
    }catch{pinStatus.textContent="暂时未能完成核对，请重试。"}
    finally{check.disabled=false}
  };
  function render(){
    request?.abort();mapButton.disabled=false;preview.close();
    stop();progress=0;paint();
    if(!motion.matches && !document.hidden)start();
    notice.textContent="";
    const route=leg();
    find(".return-addresses strong").textContent=route.from.name;
    find(".return-addresses div:last-child strong").textContent=route.to.name;
    find(".commute-stage").classList.toggle("evening",reverse);
    find(".commute-time").textContent=(reverse?"暮归 · 下班":"晨行 · 上班")+"　行程示意";
    find(".commute-info").textContent=({
      ride:"电动车专线不可用时显示普通骑行参考。请在高德中选择电动车并核对限行。",
      metro:"步行进站 → 地铁 → 步行到达。高德网页版打开公共交通，请选择地铁方案。",
      car:"查看道路、预计用时与分段指引。实际通行请以高德实时路况为准。"
    })[mode];
    for(const b of root.querySelectorAll("[data-office],[data-mode],[data-way]")){
      b.setAttribute("aria-pressed",String(b.dataset.office===office || b.dataset.mode===mode || b.dataset.way===(reverse?"back":"out")));
    }
    links();
  }
  for(const b of root.querySelectorAll("[data-office],[data-mode],[data-way]"))b.onclick=()=>{
    if(b.dataset.office)office=b.dataset.office;
    if(b.dataset.mode)mode=b.dataset.mode;
    if(b.dataset.way)reverse=b.dataset.way==="back";
    render();
  };
  find(".return-flip").onclick=()=>{reverse=!reverse;render()};
  mapButton.onclick=async()=>{
    if(mapButton.getAttribute("aria-expanded")==="true")return preview.close();
    const {signal}=request=new AbortController();
    const {from,to}=leg();
    if(!from.point || !to.point){
      mapButton.disabled=true;notice.textContent="正在核对高德位置…";
      try{
        const result=await locate(office,signal);
        if(signal.aborted)return;
        for(const id of ["start",office])if(validPoint(result[id]))places[id].sharePoint=result[id];
      }catch{
        if(signal.aborted)return;
        notice.textContent="暂时无法核对位置，请稍后重试。";
        mapButton.disabled=false;
        return;
      }
      mapButton.disabled=false;notice.textContent="";links();
    }
    stop();
    preview.open(leg(),mapButton);
  };
  function hide(){
    if(!document.hidden)return;
    secret.value="";stop();visible=false;addresses();
  }
  document.addEventListener("visibilitychange",hide);
  motion.addEventListener("change",stop);
  narrow.addEventListener("change",paint);
  addresses();render();
  return ()=>{
    document.removeEventListener("visibilitychange",hide);
    motion.removeEventListener("change",stop);
    narrow.removeEventListener("change",paint);
    secret.value="";settingsSession.abort();request?.abort();preview.close();stop();root.replaceChildren();
  };
}
