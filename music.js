import {tracks as catalog, nextIndex} from "./music-library.js?v=2";

const groups = ["全部", "人声", "律动", "山水", "古典与配乐"];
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
      <div aria-live="polite"><strong id="musicName"></strong><p id="musicInfo"></p></div>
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
      <h3>曲目 <small id="musicCount"></small></h3>
      <select id="playMode" aria-label="播放模式">
        <option value="order">顺序循环</option><option value="shuffle">随机播放</option><option value="single">单曲循环</option>
      </select>
    </div>
    <div class="music-groups" role="group" aria-label="选择歌单">
      ${groups.map(label=>`<button data-group="${label}">${label}</button>`).join("")}
    </div>
    <div id="playlist"></div>
    <details class="music-notes"><summary>音乐署名与授权</summary>
      <p>Josh Woodward《Crazy Glue》和 The Blank Tapes《It's Your Birthday!》采用 CC BY 3.0，Juanitos《Exotica》采用 CC BY 2.0 法国版。上述录音仅调整响度并重新编码，原始来源与许可网址保留在 MP3 标签中。</p>
      <p>Bryan Teoh 的四首作品和 Kevin MacLeod 的《Funkeriffic》由作者献入公有领域。</p>
      <p>《送别》旋律取自 John P. Ordway 的《Dreaming of Home and Mother》，《D大调卡农》原曲为 Johann Pachelbel 所作。山水六曲沿用本站旋律。这八首器乐编配使用 Alexander Holm 的 Salamander Grand Piano 采样（CC BY 3.0），经移调、混音与效果处理。</p>
    </details>
  </section>`;
  $("musicPrev").onclick = $("prevTrack").onclick;
  $("musicNext").onclick = $("next").onclick;
  $("musicToggle").onclick = toggleSong;
  $("musicSeek").oninput = e => { audio.currentTime = e.target.valueAsNumber; };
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
      tracks = group === "全部" ? catalog : catalog.filter(t => t.group === group);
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

function renderList() {
  $("musicCount").textContent = tracks.length + " 首 · MP3";
  for (const button of main.querySelectorAll("[data-group]")) {
    button.setAttribute("aria-pressed", String(button.dataset.group === group));
  }
  $("playlist").innerHTML = tracks.map((song,i)=>`<button data-track="${i}">
      <span class="music-index">${String(i+1).padStart(2,"0")}</span>
      <span>${song.name}<small>${song.style}</small></span>
      <time>${clock(song.seconds)}</time>${playIcon}${pauseIcon}
    </button>`).join("");
  for (const button of main.querySelectorAll("[data-track]")) {
    const i = Number(button.dataset.track);
    button.onclick = () => i === current ? toggleSong() : changeSong(i);
  }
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
