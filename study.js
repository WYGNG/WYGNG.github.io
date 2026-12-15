"use strict";

const studyReadings=directoryGroups.books.flatMap(([,books])=>books);

function studyPage(p) {
  const data=studyCatalog[p], storage="study-progress-v1-"+p;
  let done={};
  try { done=JSON.parse(localStorage.getItem(storage)||"{}")||{}; } catch {}
  const resourceCount=data.reduce((sum,row)=>sum+row[3].length,0);
  main.innerHTML=`
    <h2>${names[p]}</h2>
    <div class="study-overview">
      <span>${data.length} 个主题 · ${resourceCount} 项学习资源</span>
      <button id="studyIndex">按主题浏览网址 →</button>
    </div>
    <div class="study-toolbar">
      <input id="studyQuery" type="search" aria-label="搜索学习资源" placeholder="搜索知识点、技术、学习资源">
      <span id="studyCount" role="status"></span>
    </div>
    <div id="studyCards"></div>
    <p>学习进度仅保存在本机。部分资源为英文，外部网站可用性可能变化。</p>`;
  $("studyIndex").onclick=()=>page("links",p);
  const cards=$("studyCards");
  function progress() {
    const count=data.filter((_,index)=>done[index]).length;
    $("studyCount").textContent=count+" / "+data.length+" 已完成";
  }
  function render() {
    const q=$("studyQuery").value.trim().toLowerCase();
    cards.innerHTML=data.map(([title,topics,practice,links],i)=>{
      const readings=studyReadings.filter(([, ,chapter])=>chapter===title);
      if (![title,topics,practice,...links.flat(),...readings.flat()].join(" ").toLowerCase().includes(q)) return "";
      return `<details class="study-card" ${q?"open":""}>
        <summary><span class="study-index">${String(i+1).padStart(2,"0")}</span>
          <span><b>${esc(title)}</b><small>${esc(topics)}</small></span>
          <span class="study-state">${done[i]?"已完成":"待学习"}</span>
        </summary>
        <div class="study-body">
          <p><b>实践任务</b>　${esc(practice)}</p>
          <div class="study-links">${links.map(([name,url])=>
            `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(name)} ↗</a>`).join("")}
          </div>
          ${readings.length?`<div class="study-reading">延伸阅读 ${readings.map(([name,url])=>
            `<a target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(name)} ↗</a>`).join("")}</div>`:""}
          <div class="study-actions">
            <label><input type="checkbox" data-study-done="${i}" ${done[i]?"checked":""}> 标记完成</label>
            ${title==="人工智能与大模型"?'<button data-shelf-link="ai">浏览人工智能专栏 →</button>':""}
          </div>
        </div>
      </details>`;
    }).join("")||"<p>未找到相关资源。</p>";
  }
  cards.onchange=event=>{
    const box=event.target.closest("[data-study-done]");
    if (!box) return;
    done[box.dataset.studyDone]=box.checked;
    try { localStorage.setItem(storage,JSON.stringify(done)); } catch {}
    progress();
    box.closest("details").querySelector(".study-state").textContent=box.checked?"已完成":"待学习";
  };
  cards.onclick=event=>{
    if (event.target.closest("[data-shelf-link]")) page("links","ai");
  };
  $("studyQuery").oninput=render;
  progress();
  render();
}
