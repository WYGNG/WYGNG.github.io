import {tracks as catalog, groups, playlistFor, matchesTrack, lyricAt, nextIndex} from "./music-library.js?v=4";

let group = groups[0], tracks = catalog;

const audio = $("audio");
let current = 0, mode = "order", auto = true, pending = false;
try {
  const saved = localStorage.getItem("music-mode");
  if (["order","shuffle","single"].includes(saved)) mode = saved;
  auto = localStorage.getItem("music-auto") !== "0";
} catch {}

function clock(seconds) {
  const n = Math.floor(seconds);
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2,"0");
}

function setAuto(on) {
  auto = on;
  if (!on) pending = false;
  $("musicAuto").textContent = "自动音乐：" + (on ? "开" : "关");
  $("musicAuto").setAttribute("aria-pressed", String(on));
  try { localStorage.setItem("music-auto", on ? "1" : "0"); } catch {}
}

function showTime() {
  if (!$("musicSeek")) return;
  const seek = $("musicSeek");
  const duration = Number.isFinite(audio.duration) ? audio.duration : tracks[current].seconds;
  $("musicTime").textContent = clock(audio.currentTime);
  $("musicDuration").textContent = clock(Math.round(duration));
  seek.max = duration;
  seek.value = audio.currentTime;
  seek.disabled = !audio.readyState || !!audio.error;
  seek.setAttribute("aria-valuetext", clock(audio.currentTime) + " / " + clock(Math.round(duration)));
  seek.style.setProperty("--played", audio.currentTime / duration * 100 + "%");
  const line = $("musicLyric");
  if (!line.hidden) {
    const text = lyricAt(tracks[current], audio.currentTime) || "♪";
    if (line.textContent !== text) line.textContent = text;
  }
}

function renderPlayer() {
  const song = tracks[current];
  const playing = !audio.paused && !audio.ended && !audio.error;
  const action = playing ? "暂停" : "播放";
  $("trackTitle").textContent = song.name + (audio.error ? " · 加载失败" : "");
  const disc = $("tinyPlayer").querySelector(".turntable");
  disc.classList.toggle("is-playing", playing);
  disc.setAttribute("aria-label",action+" "+song.name);
  disc.title = action+" · "+song.name;
  $("songCard").querySelector("i").textContent = song===pick && playing ? "Ⅱ" : "▷";
  if (!$("musicHall")) return;
  $("musicHall").classList.toggle("playing", playing);
  $("musicBanner").style.backgroundImage = 'url("assets/' + song.scene + '.webp")';
  $("musicName").textContent = song.name;
  $("musicName").classList.toggle("long-name", song.name.length > 15);
  $("musicInfo").textContent = audio.error ? "加载失败，点击播放重试" : song.style;
  $("musicLyric").hidden = !song.lyrics || !!audio.error;
  $("musicToggle").setAttribute("aria-label", action);
  for (const [i, button] of main.querySelectorAll("[data-track]").entries()) {
    button.setAttribute("aria-current", String(i === current));
    button.setAttribute("aria-label", (i === current ? action : "播放") + " " + tracks[i].name);
  }
  showTime();
}

function selectSong(i) {
  current = i;
  audio.src = "assets/music/" + tracks[i].file;
  renderPlayer();
}

async function playSong() {
  if (audio.error) audio.load();
  try {
    await audio.play();
  } catch (error) {
    // Source changes abort earlier play requests. Only retry an autoplay block.
    if (error.name === "NotAllowedError" && auto) pending = true;
    renderPlayer();
  }
}

function changeSong(i) {
  selectSong(i);
  playSong();
}
function toggleSong() {
  if (audio.paused || audio.error) playSong();
  else audio.pause();
}

$("prevTrack").onclick = () => changeSong(nextIndex(current, mode, -1, tracks.length));
$("next").onclick = () => changeSong(nextIndex(current, mode, 1, tracks.length));
$("musicAuto").onclick = () => {
  setAuto(!auto);
  if (auto) playSong();
  else audio.pause();
};
audio.addEventListener("play", () => {
  pending = false;
  setAuto(true);
  renderPlayer();
});
audio.addEventListener("pause", () => {
  if (audio.paused && !audio.ended && !audio.seeking && !audio.error && audio.readyState >= 2)
    setAuto(false);
  renderPlayer();
});
audio.addEventListener("ended", () => {
  if (mode === "single") {
    audio.currentTime = 0;
    playSong();
  } else changeSong(nextIndex(current, mode, 1, tracks.length));
});
audio.addEventListener("error", renderPlayer);
audio.addEventListener("timeupdate", showTime);
audio.addEventListener("seeking", showTime);
audio.addEventListener("loadedmetadata", showTime);
function retryAuto(e) {
  if (!pending || !auto || e.defaultPrevented ||
      e.target.closest?.("audio,footer,#tinyPlayer,#songCard,.music-hall,[data-page=music],.season-picker,.scene-tools")) return;
  playSong();
}
document.addEventListener("pointerdown", retryAuto);
document.addEventListener("keydown", retryAuto);

const icon = d => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
const playIcon = icon("M6 3 21 12 6 21Z");
const pauseIcon = icon("M5 4H10V20H5ZM14 4H19V20H14Z");
const nextIcon = icon("M4 4 16 12 4 20ZM17 4H20V20H17Z");

window.music = function music() {
  main.innerHTML = `<section id="musicHall" class="music-hall">
    <div id="musicBanner">
      <h2>曲水流觞<span aria-hidden="true">乐</span></h2>
      <div class="music-meta">
        <div aria-live="polite"><strong id="musicName"></strong><p id="musicInfo"></p></div>
        <p id="musicLyric" hidden></p>
      </div>
      <div class="music-controls">
        <button id="musicPrev" aria-label="上一曲">${nextIcon}</button>
        <button id="musicToggle">${playIcon}${pauseIcon}</button>
        <button id="musicNext" aria-label="下一曲">${nextIcon}</button>
        <div class="music-position"><span id="musicTime"></span>
          <input id="musicSeek" type="range" min="0" step="0.1" aria-label="播放进度">
          <span id="musicDuration"></span>
        </div>
      </div>
    </div>
    <div class="music-tools">
      <h3>曲目 <small id="musicCount" role="status"></small></h3>
      <input id="musicSearch" type="search" placeholder="搜歌名、歌手或曲风" aria-label="搜索当前歌单" aria-controls="playlist" autocomplete="off">
      <select id="playMode" aria-label="播放模式">
        <option value="order">顺序循环</option><option value="shuffle">随机播放</option><option value="single">单曲循环</option>
      </select>
    </div>
    <div class="music-groups" role="group" aria-label="选择歌单">
      ${groups.map(label=>`<button data-group="${label}">${label}</button>`).join("")}
    </div>
    <div id="playlist"></div>
    <p id="musicEmpty" hidden>当前歌单没有匹配的曲目。试试其他关键词，或切换歌单。</p>
    <details class="music-notes"><summary>音乐署名与授权</summary>
      <p>本歌单供非商业欣赏。<a href="https://github.com/WYGNG/WYGNG.github.io/blob/master/assets/music/CREDITS.md" rel="noopener noreferrer" target="_blank">逐曲来源与许可</a></p>
      <p><a href="https://github.com/richardlinq/The-Song-of-the-Open-Source-People" rel="noopener noreferrer" target="_blank">《开源人之歌》</a>由庄表伟作词、林旅强作曲演唱、刘建编曲。CC-BY-SA by Richard Lin &amp; Zhuang Biaowei © 2023。提取音轨、调整响度、转码并转换字幕格式，音频及歌词沿用 <a href="https://creativecommons.org/licenses/by-sa/4.0/" rel="noopener noreferrer" target="_blank">CC BY-SA 4.0</a>。</p>
      <p>《寄一张夏天》《站台的风》《借一盏灯》和六首唐诗新编使用 Cubialpha 的 <a href="https://cubialpha.wixsite.com/koomstar/character" rel="noopener noreferrer" target="_blank">Hitsuboku Kumi</a> 虚拟演唱。<a href="https://github.com/oxygen-dioxide/hitsuboku-kumi-chn" rel="noopener noreferrer" target="_blank">中文音源</a>由 oxygen-dioxide 整理，本站对采样进行了时长调整、调音、重合成和混音。</p>
      <p>英文歌曲中，Josh Woodward 的《Crazy Glue》和 The Blank Tapes 的《It's Your Birthday!》采用 <a href="https://creativecommons.org/licenses/by/3.0/" rel="noopener noreferrer" target="_blank">CC BY 3.0</a>，Josh Woodward 的<a href="https://blocsonic.com/releases/track/bscomp0018-disc-1-2-josh-woodward-im-letting-go/" rel="noopener noreferrer" target="_blank">《I'm Letting Go》</a>采用 <a href="https://creativecommons.org/licenses/by-sa/3.0/us/" rel="noopener noreferrer" target="_blank">CC BY-SA 3.0 US</a>，其余 Josh Woodward 曲目采用 <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" target="_blank">CC BY 4.0</a>。Brad Sucks 三曲采用 <a href="https://creativecommons.org/licenses/by-sa/3.0/" rel="noopener noreferrer" target="_blank">CC BY-SA 3.0</a>。</p>
      <p>Sean Fournier 的<a href="https://freemusicarchive.org/music/Sean_Fournier/none_given_1385/Falling_For_You_Piano_Version/" rel="noopener noreferrer" target="_blank">《Falling For You (Piano Version)》</a>采用 <a href="https://creativecommons.org/licenses/by-nc-nd/3.0/" rel="noopener noreferrer" target="_blank">CC BY-NC-ND 3.0</a>，The New Valleys《Rooftop》采用 <a href="https://creativecommons.org/licenses/by-nc-nd/4.0/" rel="noopener noreferrer" target="_blank">CC BY-NC-ND 4.0</a>，Vienna Ditto《Whatever Comes My Way》采用 <a href="https://creativecommons.org/licenses/by-nc-sa/3.0/us/" rel="noopener noreferrer" target="_blank">CC BY-NC-SA 3.0 US</a>。均保留原文件。</p>
      <p>标记为「AI 生成」的七首英文歌来自 <a href="https://huggingface.co/datasets/AngelSoftware/minimax-music-3-dataset" rel="noopener noreferrer" target="_blank">Angelware Research 的 MiniMax Music 3.0 开放曲库</a>，经响度调整和转码，采用 <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener noreferrer" target="_blank">CC BY 4.0</a>。ricedebucat-glitch 的<a href="https://github.com/ricedebucat-glitch/ACEproject/tree/main/moban-last-bus" rel="noopener noreferrer" target="_blank">《末班》</a>为 ACE Studio 人机共创作品，采用 <a href="https://creativecommons.org/licenses/by-nc/4.0/" rel="noopener noreferrer" target="_blank">CC BY-NC 4.0</a>。</p>
      <p>Juanitos《Exotica》采用 <a href="https://creativecommons.org/licenses/by/2.0/fr/" rel="noopener noreferrer" target="_blank">CC BY 2.0 France</a>。Bryan Teoh 和 Kevin MacLeod 的录音来自 FreePD，作者已将作品献入公有领域。《Lucky Break》萨克斯由 Nicklas Waroff 演奏。</p>
      <p>《送别》选自 John P. Ordway 的《Dreaming of Home and Mother》，《D大调卡农》原曲由 Johann Pachelbel 创作。《欢乐颂》《平安夜》《绿袖子》《友谊地久天长》为本站器乐新编。本站编曲使用 Alexander Holm 的 <a href="https://github.com/Tonejs/audio/tree/master/salamander" rel="noopener noreferrer" target="_blank">Salamander Grand Piano</a> 采样（<a href="https://creativecommons.org/licenses/by/3.0/" rel="noopener noreferrer" target="_blank">CC BY 3.0</a>），经移调、混音及效果处理。</p>
    </details>
  </section>`;
  $("musicPrev").onclick = $("prevTrack").onclick;
  $("musicNext").onclick = $("next").onclick;
  $("musicToggle").onclick = toggleSong;
  $("musicSeek").oninput = e => { audio.currentTime = e.target.valueAsNumber; };
  $("musicSearch").oninput = filterList;
  $("musicSearch").onkeydown = e => {
    if (e.key === "Escape" && e.target.value) e.stopPropagation();
  };
  $("playMode").value = mode;
  $("playMode").onchange = e => {
    mode = e.target.value;
    try { localStorage.setItem("music-mode", mode); } catch {}
  };
  for (const button of main.querySelectorAll("[data-group]")) {
    button.onclick = () => {
      if (group === button.dataset.group) return;
      const song = tracks[current];
      const playing = !audio.paused;
      group = button.dataset.group;
      tracks = playlistFor(group);
      // Keep the exact playback position when the current song belongs to both lists.
      const index = tracks.indexOf(song);
      renderList();
      if (index >= 0) {
        current = index;
        renderPlayer();
      } else if (playing) changeSong(0);
      else selectSong(0);
    };
  }
  renderList();
  renderPlayer();
};

// Searching changes only the visible rows, leaving the queue and playback position intact.
function filterList() {
  const query = $("musicSearch").value.trim();
  let count = 0;
  for (const button of $("playlist").children) {
    button.hidden = !matchesTrack(tracks[button.dataset.track], query);
    if (!button.hidden) count++;
  }
  $("musicCount").textContent = query ? count + " / " + tracks.length + " 首" : count + " 首 · MP3";
  $("musicEmpty").hidden = count !== 0;
}

function renderList() {
  $("musicSearch").value = "";
  for (const button of main.querySelectorAll("[data-group]")) {
    button.setAttribute("aria-pressed", String(button.dataset.group === group));
  }
  $("playlist").innerHTML = tracks.map((song,i)=>`<button data-track="${i}">
      <span class="music-index">${String(i+1).padStart(2,"0")}</span>
      <span>${esc(song.name)}<small>${esc(song.style)}</small></span>
      <time>${clock(song.seconds)}</time>${playIcon}${pauseIcon}
    </button>`).join("");
  for (const button of main.querySelectorAll("[data-track]")) {
    const i = Number(button.dataset.track);
    button.onclick = () => i === current ? toggleSong() : changeSong(i);
  }
  filterList();
}

// Daily suggestions use the same audio element and playback position as the playlist.
let pick;
export function recommend(day) {
  pick=catalog[day%catalog.length];
  $("pickedSong").textContent=pick.name+" · "+pick.style;
  renderPlayer();
}
$("tinyPlayer").querySelector(".turntable").onclick=toggleSong;
$("songCard").onclick=()=>{
  if (!pick) return;
  if (tracks[current]===pick) return toggleSong();
  if (!tracks.includes(pick)) {
    group=groups[0];
    tracks=catalog;
    if ($("musicHall")) renderList();
  }
  changeSong(tracks.indexOf(pick));
};

audio.volume = .35;
selectSong(0);
setAuto(auto);
if (auto) playSong();

function openMusicLink() {
  if (location.hash === "#music") page("music");
}
window.addEventListener("hashchange", openMusicLink);
$("closePanel").addEventListener("click", () => {
  if (location.hash === "#music") history.replaceState(null, "", location.pathname + location.search);
});
openMusicLink();
