// Geometry and room notes come exclusively from the authenticated vault.
// Only drawing primitives are created. Labels and notes never become HTML.
const ns="http://www.w3.org/2000/svg";
function shape(parent,tag,attrs,text) {
  const el=document.createElementNS(ns,tag);
  for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
  if (text!==undefined) el.textContent=text;
  parent.append(el);
  return el;
}
function rect(parent,x,y,width,height,fill,rx=0,stroke="#98744d") {
  return shape(parent,"rect",{x,y,width,height,rx,fill,stroke,"stroke-width":1.2});
}
function fixture(group,[kind,x,y,w,h]) {
  const g=shape(group,"g",{transform:`translate(${x} ${y})`});
  const line=(x1,y1,x2,y2,stroke="#ab8252")=>shape(g,"line",{x1,y1,x2,y2,stroke});
  const circle=(cx,cy,r,fill)=>shape(g,"circle",{cx,cy,r,fill});
  const wood="#e1b879",white="#fffdf3",blue="#6a8889";
  if (kind==="plant") {
    circle(w/2,h/2,w*.4,"#966037");
    for(let i=0;i<9;i++) circle(w*(.5+.3*Math.cos(2.4*i)),h*(.5+.29*Math.sin(2.4*i)),w*.21,i%2?"#49774c":"#92a954");
    return;
  }
  if (kind==="bed") {
    rect(g,0,0,w,h,white,4);
    rect(g,w-27,5,20,h*.42,blue,5);rect(g,w-27,h*.53,20,h*.42,blue,5);
    rect(g,1,2,w*.58,h-4,"#c1b4a2",3);
    rect(g,w*.51,2,12,h-4,"#e4dbca",3);
  } else if (kind==="washer" || kind==="hob") {
    rect(g,0,0,w,h,"#ddd9cb",3);
    for (const y of kind==="hob"?[.25,.75]:[.5]) {
      circle(w/2,h*y,w*.39,"#4b5559");circle(w/2,h*y,w*.28,"#273d44");
    }
  } else if (["counter","sink","fridge","shower","wc"].includes(kind)) {
    rect(g,0,0,w,h,"#e4e9e4",3);
    rect(g,4,4,w-8,h-8,"#cddad5",5,"#6e8380");
    if (kind==="fridge") line(0,h*.4,w,h*.4);
    if (kind==="sink") circle(w/2,h/2,3,blue);
  } else if (kind==="chair" || kind==="sofa") {
    rect(g,0,0,w,h,white,6);
    rect(g,3,4,w*.2,h-8,"#c9b69c",2);
    if (kind==="sofa") for(let i=1;i<3;i++) line(4,h*i/3,w-2,h*i/3);
  } else if (kind==="rug") {
    rect(g,0,0,w,h,"#879795",3);
    rect(g,5,5,w-10,h-10,"none",2,"#efe0be");
  } else {
    rect(g,0,0,w,h,wood,2);
    if (kind==="desk") rect(g,w*.35,h*.33,w*.3,h*.34,"#e4ece3",2);
    if (kind==="shelf"||kind==="cabinet") {
      if (w>h) for(let a=15;a<w;a+=15) line(a,0,a,h);
      else for(let a=15;a<h;a+=15) line(0,a,w,a);
    }
  }
}
const money=n=>n===null?"未填写":(n/100).toLocaleString("zh-CN",{style:"currency",currency:"CNY"});
const statuses=["待确认","已规划","施工中","已完成"];

export function mountResidence(host,book,hooks) {
  const data=book.items,rooms=data.rooms;
  host.innerHTML=`
    <div class="dwelling-head"><h3></h3><button type="button" class="dwelling-original">原始档案 ↓</button></div>
    <div class="dwelling-summary"></div>
    <div class="dwelling-grid">
      <div class="dwelling-floor">
        <span aria-hidden="true">↑ 北</span>
        <svg role="group" aria-label="选择房间"></svg>
      </div>
      <div class="dwelling-card">
        <label>选择空间<select></select></label>
        <h4></h4><small></small>
        <dl><dt>布置方案</dt><dd></dd><dt>家具尺寸</dt><dd></dd><dt>预算 / 实付</dt><dd></dd></dl>
        <button type="button" class="dwelling-edit">编辑本间方案</button>
        <p role="status"></p>
      </div>
    </div>
    <p class="dwelling-caption">点击房间或用列表切换。图中家具为布置示意，尺寸以现场复尺为准。</p>
    <dialog aria-labelledby="roomEditing">
      <form autocomplete="off">
        <h3 id="roomEditing"></h3>
        <label>布置方案<textarea name="plan" rows="3" maxlength="4000"></textarea></label>
        <label>家具尺寸<textarea name="dimensions" rows="3" maxlength="4000"></textarea></label>
        <div class="fields">
          <label>预算（元）<input name="budget" type="number" min="0" max="999999999.99" step="0.01" inputmode="decimal"></label>
          <label>实付（元）<input name="spent" type="number" min="0" max="999999999.99" step="0.01" inputmode="decimal"></label>
        </div>
        <label>进度<select name="status"></select></label>
        <p role="alert"></p>
        <div class="bar"><button>保存到私人档案</button><button type="button">取消</button></div>
      </form>
    </dialog>`;
  const get=s=>host.querySelector(s);
  const svg=get("svg"),picker=get(".dwelling-card select"),dialog=get("dialog"),form=get("form");
  const notice=get('[role="status"]'),error=get('[role="alert"]');
  const fields=form.elements;
  let active=0,disposed=false;
  get("h3").textContent=data.title+" · 室内布局";
  svg.setAttribute("viewBox",data.frame.join(" "));
  for(const label of statuses) fields.status.add(new Option(label,label));
  const buttons=rooms.map((room,i)=>{
    picker.add(new Option(room.name,String(i)));
    const g=shape(svg,"g",{role:"button",tabindex:"0","aria-label":room.name,class:"room-area"});
    shape(g,"polygon",{points:room.points,class:"room-floor"});
    for (const furniture of room.furniture) fixture(g,furniture);
    g.onclick=()=>select(i);
    g.onkeydown=e=>{
      if (e.key===" "||e.key==="Enter") {e.preventDefault();select(i);}
    };
    return g;
  });
  const details=shape(svg,"g",{"pointer-events":"none"});
  for(const [x1,y1,x2,y2] of data.windows) {
    for(const [stroke,width] of [["#fbf1d9",11],["#6f9da3",6],["#eefbfc",3]])
      shape(details,"line",{x1,y1,x2,y2,stroke,"stroke-width":width});
  }
  for(const d of data.doors) shape(details,"path",{d,stroke:"#564b36","stroke-width":"2",fill:"none"});
  rooms.forEach(({name,area,pin:[x,y]},i)=>{
    const g=shape(buttons[i],"g",{transform:`translate(${x} ${y})`,class:"room-pin"});
    rect(g,-49,-25,98,50,"#fffbeced",6);
    shape(g,"text",{y:-3},name);
    shape(g,"text",{y:17,class:"room-size"},area.toFixed(2)+" ㎡");
  });
  function select(i) {
    active=i;picker.value=i;
    notice.textContent="";
    const room=rooms[i];
    buttons.forEach((g,n)=>g.setAttribute("aria-pressed",String(i===n)));
    get("h4").textContent=room.name+"　"+room.area.toFixed(2)+" ㎡";
    get(".dwelling-card small").textContent=room.status;
    const lines=[room.plan||"待补充",room.dimensions||"待复尺",money(room.budget)+" / "+money(room.spent)];
    host.querySelectorAll("dd").forEach((dd,n)=>dd.textContent=lines[n]);
    const counts=get(".dwelling-summary");
    counts.replaceChildren();
    const done=rooms.filter(r=>r.status==="已完成").length;
    const total=key=>{
      const rows=rooms.filter(r=>r[key]!==null);
      return rows.length?money(rows.reduce((n,r)=>n+r[key],0)):"未填写";
    };
    for(const [key,value] of [["已完成",done+" / "+rooms.length],["已填预算",total("budget")],["累计实付",total("spent")]]) {
      const label=document.createElement("div"),b=document.createElement("b");
      label.textContent=key;b.textContent=value;label.append(b);counts.append(label);
    }
  }
  picker.onchange=()=>select(Number(picker.value));
  get(".dwelling-original").onclick=()=>document.getElementById("entries").scrollIntoView({block:"start"});
  get(".dwelling-edit").onclick=()=>{
    if(!hooks.begin()) return;
    const room=rooms[active];
    get("#roomEditing").textContent=room.name+" · 编辑方案";
    for(const k of ["plan","dimensions","status"]) fields[k].value=room[k];
    for(const k of ["budget","spent"]) fields[k].value=room[k]===null?"":(room[k]/100).toFixed(2);
    error.textContent="";dialog.showModal();
  };
  function cancel() {
    if (!hooks.discard()) return;
    dialog.close();hooks.change(false);
  }
  form.oninput=()=>hooks.change(true);
  dialog.oncancel=e=>{e.preventDefault();cancel();};
  get('form button[type="button"]').onclick=cancel;
  form.onsubmit=async e=>{
    e.preventDefault();
    const room=rooms[active];
    const changes={};
    for(const k of ["plan","dimensions","status"]) changes[k]=fields[k].value.trim();
    for(const k of ["budget","spent"]) changes[k]=fields[k].value===""?null:Math.round(fields[k].valueAsNumber*100);
    error.textContent="正在保存…";
    for(const f of fields) f.disabled=true;
    try {
      const sha=await hooks.save({id:room.id,changes,sha:book.sha});
      if (disposed) return;
      book.sha=sha;
      Object.assign(room,changes);
      dialog.close();hooks.change(false);select(active);
      notice.textContent="已保存至私人档案。";
    } catch(e) {
      if (!disposed) error.textContent=e.message;
    } finally {
      for(const f of fields) f.disabled=false;
    }
  };
  select(0);
  return ()=>{
    disposed=true;
    if (dialog.open) dialog.close();
    form.reset();
    host.replaceChildren();
  };
}
