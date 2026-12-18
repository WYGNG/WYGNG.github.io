"use strict";

// Keep shared learning material in its home category. The AI shelf also exposes
// the tools and model documentation that already have their own entry points.
const shelfTitles = {
  links:"常用网站", tools:"百宝锦囊", ai:"人工智能", books:"技术藏经阁",
  hardware:"硬件问道", software:"软件修研"
};
const resourceIndex = (() => {
  const sections = {...directoryGroups, ...studyCatalog};
  sections.ai = [
    directoryGroups.tools.find(([title])=>title==="AI 助手"),
    ...directoryGroups.ai,
    studyCatalog.software.find(([title])=>title==="人工智能与大模型")
  ];
  return Object.entries(sections).flatMap(([area,groups])=>
    groups.flatMap(group=>group.at(-1).map(([name,url])=>({
      area, topic:group[0], name, url, host:new URL(url).hostname.replace(/^www\./,""),
      text:[shelfTitles[area],group[0],name,url].join(" ").toLowerCase()
    })))
  );
})();

function findResources(area,topic,query,stars) {
  const terms = query.trim().toLowerCase().split(/\s+/);
  const seen = new Set();
  return resourceIndex.filter(item=>{
    if (area==="stars" ? !stars.has(item.url) : area!=="all" && item.area!==area) return false;
    if (topic && item.topic!==topic) return false;
    if (seen.has(item.url) || !terms.every(term=>item.text.includes(term))) return false;
    seen.add(item.url);
    return true;
  });
}

const shelfStorage = "directory-stars-v1";
const shelfStars = new Set();
try {
  const stored = JSON.parse(localStorage.getItem(shelfStorage) || "[]");
  if (Array.isArray(stored)) {
    const saved = new Set(stored);
    for (const {url} of resourceIndex) if (saved.has(url)) shelfStars.add(url);
  }
} catch {}

function directoryPage(source,initial=source) {
  const books = source==="books";
  const root = document.createElement("section");
  root.className = "reference-shelf"+(books?" reading-room":"");
  if (!books) main.replaceChildren();
  main.append(root);
  if (books) {
    const jump=document.createElement("button");
    jump.className="reading-jump";
    jump.textContent="直达技术藏经阁 ↓";
    jump.onclick=()=>{
      root.scrollIntoView({block:"start"});
      $("directorySearch").focus({preventScroll:true});
    };
    main.querySelector("h2").after(jump);
  }
  const title = books ? shelfTitles.books : names[source];
  const heading = books ? "h3" : "h2";
  const caption = books ? "专题文章 · 技术博客 · 开放教材" : "收录 "+new Set(resourceIndex.map(r=>r.url)).size+" 个网站与资源";
  root.innerHTML = `
    <div class="shelf-heading">
      <${heading}>${title}<small aria-hidden="true">${books?"研读":source==="tools"?"实用":"辑录"}</small></${heading}>
      <p>${caption}</p>
    </div>
    <div class="shelf-controls">
      <div class="shelf-search">
        <input id="directorySearch" type="search" autocomplete="off" spellcheck="false">
        <select id="shelfTopic" aria-label="按主题筛选"></select>
      </div>
      <div class="shelf-tabs" role="group" aria-label="资源栏目"></div>
    </div>
    <div class="shelf-meta">
      <span id="shelfCount" role="status"></span>
      <button id="shelfRoute" type="button" hidden></button>
    </div>
    <div id="directoryResults"></div>
    <small id="shelfNotice" role="status">星标仅保存在本机浏览器。</small>`;

  const input=$("directorySearch"), picker=$("shelfTopic"), results=$("directoryResults");
  const tabs=root.querySelector(".shelf-tabs"), route=$("shelfRoute");
  let area=initial;
  let globalSearch=!books && source===initial;
  let baseArea=initial;
  const scopes = books ? {} : {...shelfTitles,stars:"☆ 星标",all:"全部"};
  for (const [id,label] of Object.entries(scopes)) {
    const button=document.createElement("button");
    button.type="button";
    button.dataset.shelf=id;
    button.textContent=label;
    button.onclick=()=>{
      baseArea=id;
      globalSearch=id==="all";
      selectArea(id);
    };
    tabs.append(button);
  }

  function selectArea(id) {
    area=id;
    for (const button of tabs.children) button.setAttribute("aria-pressed",String(button.dataset.shelf===area));
    const topics = new Set(resourceIndex.filter(item=>item.area===area).map(item=>item.topic));
    picker.replaceChildren(new Option("全部主题",""));
    for (const topic of topics) picker.add(new Option(topic,topic));
    picker.hidden=!topics.size;
    const target=books ? "links" : area==="books" ? "blog" : area;
    route.hidden=!books && !["hardware","software","blog"].includes(target);
    route.textContent=books ? "万象书签 →" : target==="blog" ? "格物探微 →" : "进入学习路线 →";
    route.onclick=()=>page(target);
    render();
  }

  function render() {
    const scope=area==="stars" ? "我的星标" : shelfTitles[area];
    input.placeholder=picker.value ? "在当前主题中搜索" : globalSearch ? "全站搜名称或网址" : "搜索"+scope;
    input.setAttribute("aria-label",input.placeholder);
    const items=findResources(area,picker.value,input.value,shelfStars);
    $("shelfCount").textContent=(area==="all"?"全部栏目":scope)+" · "+items.length+" 项";
    const stars=tabs.querySelector('[data-shelf="stars"]');
    if (stars) stars.textContent="☆ 星标 "+shelfStars.size;
    const groups=new Map();
    for (const item of items) {
      const key=(area==="all"||area==="stars" ? shelfTitles[item.area]+" · ":"")+item.topic;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(item);
    }
    // A filter change deep in a long list should expose its first result.
    const controls=root.querySelector(".shelf-controls");
    const shift=controls.getBoundingClientRect().top-root.querySelector(".shelf-heading").getBoundingClientRect().bottom;
    if (shift>1) $("panel").scrollTop-=shift;
    results.replaceChildren();
    if (!items.length) {
      const blank=document.createElement("p");
      blank.className="shelf-empty";
      blank.textContent=area==="stars" && !shelfStars.size ? "点网址旁的 ☆，把常用网站收在这里。" : "没有找到匹配的资源。";
      const reset=document.createElement("button");
      reset.textContent=books?"查看全部文章":"查看全部资源";
      reset.onclick=()=>{input.value="";globalSearch=!books;baseArea="all";selectArea(books?"books":"all");input.focus()};
      blank.append(reset);
      results.append(blank);
      return;
    }
    for (const [topic,entries] of groups) {
      const section=document.createElement("section");
      section.innerHTML='<h4>'+esc(topic)+'<small>'+entries.length+'</small></h4><div class="directory-grid"></div>';
      const grid=section.lastElementChild;
      for (const {name,url,host} of entries) {
        const card=document.createElement("div");
        card.className="shelf-item";
        const star=shelfStars.has(url);
        card.innerHTML=`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(name)}">
          <b>${esc(name)}</b><small>${esc(host)}</small></a>
          <button type="button" aria-label="星标 ${esc(name)}" aria-pressed="${star}" title="${star?"取消星标":"添加星标"}">${star?"★":"☆"}</button>`;
        grid.append(card);
      }
      results.append(section);
    }
  }

  results.addEventListener("click",event=>{
    const button=event.target.closest(".shelf-item button");
    if (!button) return;
    const anchor=button.previousElementSibling, url=anchor.getAttribute("href");
    const enabled=!shelfStars.has(url);
    if (enabled) shelfStars.add(url);
    else shelfStars.delete(url);
    try {
      localStorage.setItem(shelfStorage,JSON.stringify([...shelfStars]));
      $("shelfNotice").textContent="星标仅保存在本机浏览器。";
    } catch {
      $("shelfNotice").textContent="浏览器未允许本机存储，星标仅在本页有效。";
    }
    if (area==="stars") {
      const index=[...results.querySelectorAll(".shelf-item button")].indexOf(button);
      render();
      const buttons=results.querySelectorAll(".shelf-item button");
      (buttons[index]||buttons[index-1]||input).focus({preventScroll:true});
    } else {
      button.setAttribute("aria-pressed",String(enabled));
      button.title=enabled?"取消星标":"添加星标";
      button.textContent=enabled?"★":"☆";
      const stars=tabs.querySelector('[data-shelf="stars"]');
      if (stars) stars.textContent="☆ 星标 "+shelfStars.size;
    }
  });
  picker.onchange=render;
  input.oninput=()=>{
    if (!globalSearch || picker.value) return render();
    const target=input.value.trim()?"all":baseArea;
    if (area!==target) selectArea(target);
    else render();
  };
  selectArea(initial);
}
