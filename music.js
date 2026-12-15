"use strict";

// NetEase song IDs, or Apple Music CN album and track IDs, plus optional QQ Music links.
const songbooks = {
  许嵩: [
    ["有何不可",167876,"002mZevo3wHvsc"],
    ["清明雨上",167882],
    ["庐州月",167850],
    ["素颜",167827,"004Gq0xE1YC8xp","何曼婷"],
    ["断桥残雪",27646693],
    ["千百度",167732],
    ["山水之间",28802028],
    ["幻听",167655,"003MUDkf30pS5B"],
    ["如果当时",167870,"003uh6Y81FI4Nv"],
    ["半城烟沙",167744],
    ["雅俗共赏",411214279],
    ["天龙八部之宿敌",167691,"001bLkWD2EYA4P"]
  ],
  周杰伦: [
    ["青花瓷","536030690?i=536030695","002qU5aY3Qu24y"],
    ["晴天","535824731?i=535824738","0039MnYb0qxYhV"],
    ["七里香","536114662?i=536115195","004Z8Ihr0JIu5s"],
    ["兰亭序","1624000713?i=1624001320","00128N3r2SYKMF"],
    ["稻香","1624000713?i=1624001324","003aAYrm3GE0Ac"],
    ["花海","1624000713?i=1624001317","003cI52o4daJJL"],
    ["发如雪","536009641?i=536009644","0027oMO61wWi55"],
    ["红尘客栈","587743633?i=587743642","003xv4w313tZHV"],
    ["枫","536009641?i=536009647","003KtYhg4frNXC"],
    ["一路向北","536009641?i=536009753","001xd0HI0X9GNq"],
    ["告白气球","1118757859?i=1118757877","003OUlho2HcRHC"],
    ["搁浅","536114662?i=536115199","001Bbywq2gicae"]
  ],
  林俊杰: [
    ["江南","1071753622?i=1071753628","004TXEXY2G2c7C"],
    ["一眼万年","1071506928?i=1071506933","000yg6pd41Ysc5"],
    ["修炼爱情","1694849133?i=1694849138","002CxSLT41D5tD"],
    ["美人鱼","1071753622?i=1071753633","002ASCKm3ROw7t"],
    ["背对背拥抱","1071517704?i=1071517710","002E8ebM3TFWmA"],
    ["可惜没如果","1788007687?i=1788007696","004AxZur0wQjFR"]
  ]
};

const songArtists = Object.keys(songbooks);
const singles = Object.entries(songbooks).flatMap(([artist,songs]) =>
  songs.map(([title,id,qq,guest],index) => {
    const netease = typeof id === "number";
    const embed = netease
      ? "https://music.163.com/outchain/player?type=2&id="+id+"&auto=1&height=66"
      : "https://embed.music.apple.com/cn/album/"+encodeURIComponent(title)+"/"+id;
    const link = qq ? "https://y.qq.com/n/ryqq/songDetail/"+qq : "https://music.163.com/song?id="+id;
    return {artist,title,embed,link,index,netease,credit:guest ? artist+" / "+guest : artist,
      service:qq ? "QQ 音乐" : "网易云"};
  })
).sort((a,b)=>a.index-b.index);

// Keep the official player mounted outside the panel so changing pages doesn't restart it.
let streaming, streamQueue, streamDock, resumeRadio = false, singer = "";
function stopStream(resume = true) {
  if (!streaming) return;
  streamDock.remove();
  streaming = null;
  document.body.classList.remove("online-music");
  document.documentElement.style.removeProperty("--stream-space");
  markSingle();
  if (resume && resumeRadio) audio.play().catch(()=>{});
}
function markSingle() {
  for (const button of main.querySelectorAll("[data-single]"))
    button.setAttribute("aria-pressed",String(singles[button.dataset.single]===streaming));
}
function openStream(song,queue) {
  if (!streaming) {
    resumeRadio = !audio.paused;
    document.body.classList.add("online-music");
    audio.pause();
    streamDock = document.createElement("aside");
    streamDock.id = "streamDock";
    streamDock.setAttribute("aria-label","在线音乐");
    streamDock.innerHTML = `
      <div class="stream-bar">
        <button class="fold-player" aria-expanded="true" aria-controls="embedSlot"></button>
        <button aria-label="在线上一首" data-skip="-1">◀</button>
        <button aria-label="在线下一首" data-skip="1">▶</button>
        <button class="open-list">歌单</button>
        <button class="stop-stream" aria-label="关闭在线播放器">✕</button>
      </div>
      <div id="embedSlot"></div>`;
    document.body.append(streamDock);
    streamDock.querySelector(".stop-stream").onclick = () => stopStream();
    streamDock.querySelector(".open-list").onclick = () => page("music");
    streamDock.querySelector(".fold-player").onclick = () => {
      streamDock.classList.toggle("folded");
      fitStream();
    };
    for (const b of streamDock.querySelectorAll("[data-skip]")) b.onclick = () => {
      const n = streamQueue.length;
      openStream(streamQueue[(streamQueue.indexOf(streaming)+Number(b.dataset.skip)+n)%n],streamQueue);
    };
  }
  streamQueue = queue;
  streamDock.classList.remove("folded");
  if (streaming!==song) {
    streaming = song;
    const iframe = document.createElement("iframe");
    iframe.title = song.title+" · "+(song.netease ? "网易云音乐" : "Apple Music");
    iframe.allow = "autoplay; encrypted-media";
    iframe.referrerPolicy = "strict-origin";
    iframe.height = song.netease ? 86 : 175;
    iframe.src = song.embed;
    const link = document.createElement("a");
    link.href = song.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "在"+song.service+"打开 ↗";
    link.onclick = () => stopStream(false);
    $("embedSlot").replaceChildren(iframe,link);
    streamDock.querySelector(".fold-player").textContent = song.title+" · "+song.artist;
    markSingle();
  }
  for (const b of streamDock.querySelectorAll("[data-skip]")) b.disabled = queue.length<2;
  fitStream();
  main.querySelector('[data-single][aria-pressed="true"]')?.scrollIntoView({block:"nearest"});
}
function fitStream() {
  if (!streaming) return;
  const folded = streamDock.classList.contains("folded");
  const button = streamDock.querySelector(".fold-player");
  button.setAttribute("aria-expanded",String(!folded));
  button.title = folded ? "展开播放控件" : "收起播放控件";
  $("embedSlot").inert = folded;
  document.documentElement.style.setProperty("--stream-space",streamDock.offsetHeight+32+"px");
}
window.addEventListener("resize",fitStream);
audio.addEventListener("play",()=>{if (streaming && !audio.paused) stopStream(false)});

function music() {
  main.innerHTML = `<div class="music-hall">
    <div class="music-banner">
      <h2>曲水流觞</h2>
      <p>华语精选 · ${singles.length} 首</p>
      <span aria-hidden="true">乐</span>
    </div>
    <div class="music-tools">
      <div role="group" aria-label="选择歌单">
        <button data-singer="">精选</button>
        ${songArtists.map(name => '<button data-singer="'+name+'">'+name+'</button>').join("")}
        <button data-singer="local">原创与本地</button>
      </div>
      <input id="findSong" type="search" placeholder="搜索歌名或歌手" aria-label="搜索歌名或歌手">
    </div>
    <section id="singles">
      <p>选歌后，在下方的官方播放器中播放。试听时长和完整播放权限由平台决定。</p>
      <div id="singleList"></div>
    </section>
    <section id="radio" hidden>
      <p>原创古风合成曲目 · 本地音乐只在本次打开的页面播放。</p>
      <label>播放模式 <select id="playMode"><option value="order">顺序循环</option><option value="shuffle">随机播放</option><option value="single">单曲循环</option></select></label>
      <input id="files" aria-label="添加本地音乐" type="file" accept="audio/*" multiple>
      <div id="playlist"></div>
    </section>
  </div>`;
  function filter() {
    const local = singer==="local";
    $("singles").hidden = $("findSong").hidden = local;
    $("radio").hidden = !local;
    for (const b of main.querySelectorAll("[data-singer]"))
      b.setAttribute("aria-pressed",String(b.dataset.singer===singer));
    if (local) return;
    const q = $("findSong").value.trim().replace(/\s+/g,"");
    const results = singles.filter(s => (!singer || s.artist===singer) &&
      ((s.artist+s.title).includes(q) || (s.title+s.credit).includes(q) || (s.credit+s.title).includes(q)));
    const list = $("singleList");
    list.innerHTML = results.map((s,i)=>`<div class="single">
      <button data-single="${singles.indexOf(s)}" aria-label="打开播放器 · ${s.title} · ${s.credit}">
        <span class="song-num">${String(i+1).padStart(2,"0")}</span>
        <span>${s.title}<small>${s.credit}</small></span>
        <span class="song-play" aria-hidden="true">▶</span>
      </button>
      <a target="_blank" rel="noopener noreferrer" href="${s.link}" aria-label="${s.service}打开${s.title}">${s.service} ↗</a>
    </div>`).join("") || "<p>没有找到这首歌，试试其他歌名。</p>";
    for (const button of list.querySelectorAll("[data-single]"))
      button.onclick = () => openStream(singles[button.dataset.single],results);
    for (const link of list.querySelectorAll("a")) link.onclick = () => {
      stopStream(false);
      audio.pause();
    };
    markSingle();
  }
  main.querySelectorAll("[data-singer]").forEach(b => b.onclick = () => {
    singer = b.dataset.singer;
    $("findSong").value = "";
    filter();
  });
  $("findSong").oninput = () => {
    if ($("findSong").value.trim()) singer = "";
    filter();
  };
  $("playMode").value = playMode;
  $("playMode").onchange = e => {
    playMode=e.target.value;
    try { localStorage.setItem("music-mode",playMode); } catch {}
  };
  $("files").onchange = e => {
    tracks.push(...Array.from(e.target.files).map(f=>({name:f.name,url:URL.createObjectURL(f)})));
    renderPlaylist();
  };
  $("playlist").addEventListener("click",e=>{
    if (e.target.closest("[data-track]")) stopStream(false);
  },true);
  renderPlaylist();
  filter();
}

function openMusicLink() {
  if (location.hash==="#music") page("music");
}
window.addEventListener("hashchange",openMusicLink);
$("closePanel").addEventListener("click",()=>{
  if (location.hash==="#music") history.replaceState(null,"",location.pathname+location.search);
});
openMusicLink();
