// Only aggregate city outlines are public. This atlas never reads the local travel journal.
const svgNS = "http://www.w3.org/2000/svg";
const overview = [0, 0, 5400, 5000];
// Leader endpoints in the overview leave the dense Yangtze Delta unobscured.
const captions = {
  哈尔滨:[3250,380], 长春:[4480,980], 沈阳:[4110,1520], 北京:[1700,1630],
  西安:[600,2480], 烟台:[3770,2410], 枣庄:[2320,2440], 郑州:[1460,2560], 南阳:[1140,3550],
  合肥:[2050,3730], 上海:[3740,3630], 金华:[3430,4300], 武汉:[1300,3970], 长沙:[1150,4410]
};
function node(tag, attrs, text) {
  const el = document.createElementNS(svgNS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, value);
  if (text) el.textContent = text;
  return el;
}

export async function mountAtlas(root, locate) {
  const response = await fetch("assets/city-shapes.json");
  if (!response.ok) throw Error("城市图未加载");
  const cities = await response.json();
  if (!root.isConnected) return;
  const regions = new Map();
  for (const city of cities) {
    if (!regions.has(city.region)) regions.set(city.region, []);
    regions.get(city.region).push(city);
  }
  const ordered = [...regions].sort((a,b) => b[1].length - a[1].length);
  root.innerHTML = `
    <dl class="atlas-stats">
      <div><dt>点亮城市</dt><dd>${cities.length}<small>座</small></dd></div>
      <div><dt>省级行政区</dt><dd>${regions.size}<small>个</small></dd></div>
      <div><dt>足迹历时</dt><dd>2,331<small>天</small></dd></div>
      <div><dt>约点亮面积</dt><dd>734,568<small>km²</small></dd></div>
    </dl>
    <div class="atlas-spread">
      <div class="atlas-chart">
        <svg class="atlas-compass" aria-hidden="true" viewBox="0 0 68 84">
          <text x="34" y="14" text-anchor="middle" fill="currentColor" font-size="14">北</text>
          <g stroke="currentColor" stroke-width=".9" fill="none">
            <circle cx="34" cy="51" r="22"/><circle cx="34" cy="51" r="26" stroke-dasharray="1 4.44"/>
            <path d="M34 20 39 46 64 51 39 56 34 82 29 56 4 51 29 46Z"/>
            <path fill="currentColor" d="M34 20V51L29 46ZM64 51H34L39 46ZM34 82V51L39 56ZM4 51H34L29 56Z"/>
          </g>
        </svg>
        <button type="button" class="atlas-reset" hidden>‹ 全览</button>
        <svg class="atlas-map" role="img" aria-label="点亮城市轮廓示意图"></svg>
        <div class="atlas-hint" hidden></div>
      </div>
      <section class="atlas-directory" aria-label="足迹名录">
        <div class="atlas-heading"><h3 tabindex="-1">省市名录</h3><button type="button" hidden>全部省市</button></div>
        <input type="search" aria-label="搜索省份或城市" placeholder="搜索省份或城市" autocomplete="off">
        <div class="atlas-list"></div>
        <div class="atlas-detail" aria-live="polite"></div>
      </section>
    </div>
    <p class="atlas-source">足迹统计来自高德地图 · 城市边界参考 DataV.GeoAtlas</p>`;
  const get = s => root.querySelector(s);
  const map = get(".atlas-map"), list = get(".atlas-list"), detail = get(".atlas-detail");
  const search = get("input"), heading = get("h3"), hint = get(".atlas-hint");
  const back = get(".atlas-heading button"), reset = get(".atlas-reset");
  let region = "", selected = null;

  function draw() {
    const visible = region ? regions.get(region) : cities;
    const shapes = node("g", {});
    const titles = node("g", {"pointer-events":"none"});
    map.replaceChildren(shapes,titles);
    hint.hidden = true;
    for (const city of visible) {
      const shape = node("path", {d:city.path, "data-city":city.name});
      shape.onclick = () => choose(city);
      shape.onpointerenter = e => {
        if (e.pointerType !== "mouse") return;
        hint.textContent = city.name;
        hint.hidden = false;
      };
      shape.onpointerleave = () => { hint.hidden = true; };
      shapes.append(shape);
    }
    let box = overview;
    if (region) {
      const {x,y,width,height} = shapes.getBBox();
      const size = Math.max(width/1.08, height)*1.32;
      box = [x+width/2-size*.54,y+height/2-size/2,size*1.08,size];
    }
    map.setAttribute("viewBox",box.join(" "));
    map.setAttribute("aria-label",(region || "全部")+" · "+visible.length+" 城轮廓示意图");
    for (const city of visible) {
      const [x,y] = city.label;
      if (!region && !captions[city.name]) continue;
      const [tx,ty] = region ? [x,y] : captions[city.name];
      if (!region) {
        titles.append(node("path",{d:`M${x},${y} L${tx},${ty}`,stroke:"#ffe1a5","stroke-width":8,fill:"none"}),
          node("circle",{cx:x,cy:y,r:22,fill:"#fff2c1"}));
      }
      const size = region ? box[3]*(visible.length>8 ? .032 : .04) : 178;
      const align = region ? "middle" : tx<x ? "end" : "start";
      titles.append(node("text",{x:tx,y:ty,"text-anchor":align,"dominant-baseline":"central",
        "font-size":size,"stroke-width":size*.25},city.name));
    }
  }

  function item(name, info, action, city) {
    const b = document.createElement("button");
    b.type = "button";
    const small = document.createElement("small");
    small.textContent = info;
    b.append(name,small);
    if (city) {
      b.dataset.city = name;
      b.setAttribute("aria-label",name);
    }
    b.onclick = action;
    list.append(b);
  }

  function directory() {
    const q = search.value.trim().replace(/[市省]$/, "");
    list.replaceChildren();
    detail.replaceChildren();
    heading.textContent = region || (q ? "搜索结果" : "省市名录");
    back.hidden = !region && !q;
    reset.hidden = !region;
    if (!region && !q) {
      for (const [name,entries] of ordered)
        item(name,entries.length+" 城",() => chooseRegion(name));
      detail.textContent = "选择省市放大轮廓，点选城市查看详情。";
    } else {
      const found = region ? regions.get(region) : cities.filter(c => c.name.includes(q) || c.region.includes(q));
      for (const city of found)
        item(city.name,region ? "" : city.region,() => choose(city),city);
      detail.textContent = found.length ? "共 "+found.length+" 城 · 选择城市查看详情" : "没有找到对应的城市。";
    }
  }

  function chooseRegion(name, city = null) {
    region = name;
    selected = city;
    search.value = "";
    draw();
    directory();
    if (city) highlight();
    heading.focus({preventScroll:true});
    if (matchMedia("(max-width: 740px)").matches)
      get(".atlas-chart").scrollIntoView({block:"nearest"});
  }

  function highlight() {
    for (const el of root.querySelectorAll("[data-city]")) {
      const active = el.dataset.city === selected.name;
      el.classList.toggle("is-current", active);
      if (el.tagName === "BUTTON") el.setAttribute("aria-pressed",String(active));
    }
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "高德地图定位 ↓";
    b.onclick = () => locate(selected);
    const label = selected.region === selected.name ? selected.name : selected.region+" · "+selected.name;
    detail.replaceChildren(label,b);
  }

  function choose(city) {
    if (city.region !== region) return chooseRegion(city.region,city);
    selected = city;
    highlight();
  }

  reset.onclick = back.onclick = () => chooseRegion("");
  search.oninput = () => {
    if (region) {
      region = "";
      selected = null;
      draw();
    }
    directory();
  };
  draw();
  directory();
}
