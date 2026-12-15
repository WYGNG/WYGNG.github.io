"use strict";
const $=id=>document.getElementById(id),main=$("main"),names={life:"人生如梦",notes:"浮生手记",travel:"山河足迹",blog:"技术问道",music:"曲水流觞",game:"弈棋雅阁",gallery:"光影留痕",social:"四海知音"};
names.family="家庭小筑";names.links="万象书签";names.tools="百宝锦囊";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safe=s=>{try{let u=new URL(s);return ["https:","http:"].includes(u.protocol)?u.href:""}catch{return ""}};
let events={};try{events=JSON.parse(localStorage.getItem("yugang-v2-events")||"{}")}catch{};let now=new Date(),year=now.getFullYear(),month=now.getMonth()+1,day=now.getDate(),tracks=[],track=0;
const dateKey=(y,m,d)=>[y,String(m).padStart(2,"0"),String(d).padStart(2,"0")].join("-");
const key=()=>dateKey(year,month,day);
function life(){let offset=(new Date(year,month-1,1).getDay()+6)%7;main.innerHTML='<h2>人生如梦</h2><p>一岁一卷 · 一月一章 · 一日一页</p><div class="toolbar"><label>年份 <select id="year">'+Array.from({length:Math.max(1,now.getFullYear()-1996+11)},(_,i)=>1996+i).map(y=>'<option '+(y===year?'selected':'')+'>'+y+'</option>').join("")+'</select></label></div><div class="grid months">'+Array.from({length:12},(_,i)=>'<button data-month="'+(i+1)+'" class="'+(month===i+1?'selected':'')+'">'+(i+1)+' 月</button>').join("")+'</div><h3>'+year+' 年 '+month+' 月</h3><div class="grid">'+["一","二","三","四","五","六","日"].map(x=>'<span>'+x+'</span>').join("")+'<span></span>'.repeat(offset)+Array.from({length:new Date(year,month,0).getDate()},(_,i)=>'<button data-day="'+(i+1)+'" class="'+(day===i+1?'selected':'')+'">'+(i+1)+'<small>'+esc(lunarDate(new Date(year,month-1,i+1)))+'</small>'+(events[dateKey(year,month,i+1)]?.length?' ·':'')+'</button>').join("")+'</div><h3>'+key()+'</h3>'+ (events[key()]||[]).map((e,i)=>'<article class="event"><b>'+esc(e.title)+'</b><p>'+esc(e.body)+'</p>'+ (e.resources||[]).filter(r=>safe(r.url)).map(r=>'<p><a target="_blank" rel="noopener noreferrer" href="'+esc(safe(r.url))+'">'+esc(r.provider)+'</a></p>').join("")+'<button data-delete="'+i+'">删除本地记录</button></article>').join("")+'<form id="event"><label>标题 <input name="title" required></label><label>记录<textarea name="body"></textarea></label><label>飞书链接 <input name="feishu" type="url"></label><label>OneDrive 链接 <input name="onedrive" type="url"></label><button>保存本地记录</button></form><p>仅保存在当前浏览器，不会同步或公开。请定期导出备份。</p><button id="export">导出 JSON</button>';
renderLifeStages();$("year").onchange=e=>{year=+e.target.value;day=1;life()};main.querySelectorAll("[data-month]").forEach(b=>b.onclick=()=>{month=+b.dataset.month;day=1;life()});main.querySelectorAll("[data-day]").forEach(b=>b.onclick=()=>{day=+b.dataset.day;life()});function save(){try{localStorage.setItem("yugang-v2-events",JSON.stringify(events));life()}catch{alert("保存失败，请导出备份")}}$("event").onsubmit=e=>{e.preventDefault();let f=new FormData(e.target);(events[key()]??=[]).push({title:f.get("title"),body:f.get("body"),resources:["feishu","onedrive"].filter(p=>safe(f.get(p))).map(p=>({provider:p,url:f.get(p)}))});save()};main.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{if(confirm("删除这条本地记录？")){events[key()].splice(+b.dataset.delete,1);save()}});$("export").onclick=()=>{let a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(events,null,2)],{type:"application/json"}));a.download="life-archive.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}}
let playMode="order";try{playMode=localStorage.getItem("music-mode")||"order"}catch{}function play(){if(!tracks.length)return;const t=tracks[track];if(!t.url)t.url=originalMusic(t);$("trackTitle").textContent=t.name;$("audio").src=t.url;$("audio").play().catch(()=>{});if($("playlist"))renderPlaylist()}function advance(){if(!tracks.length)return;if(playMode==="shuffle"&&tracks.length>1)track=(track+1+Math.floor(Math.random()*(tracks.length-1)))%tracks.length;else track=(track+1)%tracks.length;play()}function renderPlaylist(){const el=$("playlist");if(!el)return;el.innerHTML=tracks.map((t,i)=>'<button class="song '+(i===track?'selected':'')+'" data-track="'+i+'"><span>'+esc(t.name)+'</span><small>'+esc(t.style||"本地音乐")+'</small></button>').join("");el.querySelectorAll("[data-track]").forEach(b=>b.onclick=()=>{track=+b.dataset.track;play()})}$("next").onclick=advance;$("audio").onended=()=>{if(playMode==="single"){$("audio").currentTime=0;$("audio").play().catch(()=>{})}else advance()};
function game(){main.innerHTML='<h2>弈棋雅阁 · 五子棋</h2><p id="status">黑棋先行</p><canvas id="board" width="600" height="600"></canvas><p><button id="undo">悔棋</button> <button id="reset">重新开局</button></p><p>本地双人模式；围棋待实现。</p>';let b=Array(225).fill(0),h=[],t=1,w=false,c=$("board"),ctx=c.getContext("2d");function draw(){ctx.clearRect(0,0,600,600);ctx.strokeStyle="#76532d";for(let i=0;i<15;i++){let p=20+i*40;ctx.beginPath();ctx.moveTo(p,20);ctx.lineTo(p,580);ctx.moveTo(20,p);ctx.lineTo(580,p);ctx.stroke()}b.forEach((v,i)=>{if(v){ctx.beginPath();ctx.arc(20+i%15*40,20+Math.floor(i/15)*40,17,0,Math.PI*2);ctx.fillStyle=v===1?"#242824":"#fff6df";ctx.fill();ctx.stroke()}})}c.onclick=e=>{if(w)return;let r=c.getBoundingClientRect(),x=Math.round(((e.clientX-r.left)*600/r.width-20)/40),y=Math.round(((e.clientY-r.top)*600/r.height-20)/40);if(x<0||x>14||y<0||y>14||b[y*15+x])return;b[y*15+x]=t;h.push(y*15+x);for(let [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){let n=1;for(let s of [-1,1])for(let k=1;k<15;k++){let a=x+dx*k*s,z=y+dy*k*s;if(a<0||a>14||z<0||z>14||b[z*15+a]!==t)break;n++}if(n>=5)w=true}$("status").textContent=w?(t===1?"黑棋":"白棋")+"获胜":h.length===225?"和棋":(t===1?"白棋":"黑棋")+"落子";if(!w)t=3-t;draw()};$("undo").onclick=()=>{if(h.length){let i=h.pop();t=b[i];b[i]=0;w=false;$("status").textContent=(t===1?"黑棋":"白棋")+"落子";draw()}};$("reset").onclick=game;draw()}
names.hardware="硬件问道";names.software="软件修研";function page(p){if(document.body.classList.contains("enjoy-scene")) enjoyScene(false);if(p==="family"){location.assign("https://yugang-family.yugang.workers.dev/auth/login");return}if(p==="yearbook")p="life";$("panel").classList.toggle("chronicle",p==="life");$("panel").hidden=false;document.body.classList.add("panel-open");if(p==="life")life();else if(p==="travel")travelPage();else if(p==="homecoming")homecomingPage();else if(p==="lifescroll")lifeScrollPage();else if(p==="hardware"||p==="software")studyPage(p);else if(p==="links"||p==="tools")directoryPage(p);else if(p==="dates")datesPage();else if(p==="weather"||p==="terms")weatherPage();else if(p==="music")music();else if(p==="game")gameHall();else if(p==="blog")main.innerHTML="<h2>技术问道</h2><p>以笔记道，以代码求索。历史文章保留在原平台。</p><div class=\"profile-links\"><a href=\"https://www.zhihu.com/people/driver-explorer\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>知乎</strong><span>历史博客、技术分享与问答</span><small>访问原站 ↗</small></a><a href=\"https://blog.csdn.net/qq_38145502\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>CSDN</strong><span>技术文章与学习笔记</span><small>访问原站 ↗</small></a><a href=\"https://github.com/WYGNG\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>GitHub</strong><span>开源项目与代码</span><small>访问原站 ↗</small></a><a href=\"https://github.com/WYGNG/WYGNG.github.io/tree/backup/legacy/archives\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>鱼缸屋 · 旧站归档</strong><span>旧博客历史存档</span><small>访问原站 ↗</small></a></div>";else if(p==="social")main.innerHTML="<h2>四海知音</h2><p>山河万里，四海相逢。</p><div class=\"profile-links\"><a href=\"https://www.zhihu.com/people/driver-explorer\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>知乎</strong><span>历史博客、技术分享与问答</span><small>访问原站 ↗</small></a><a href=\"https://blog.csdn.net/qq_38145502\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>CSDN</strong><span>技术文章与学习笔记</span><small>访问原站 ↗</small></a><a href=\"https://github.com/WYGNG\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>GitHub</strong><span>开源项目与代码</span><small>访问原站 ↗</small></a><a href=\"https://space.bilibili.com/67069727\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>哔哩哔哩</strong><span>个人视频主页</span><small>访问原站 ↗</small></a><a href=\"https://weibo.com/u/5599347561\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>微博</strong><span>个人动态与生活分享</span><small>访问原站 ↗</small></a></div><h3>联系我</h3><div class=\"profile-links\"><div class=\"contact-card\"><strong>QQ</strong><span>321699849</span><button data-copy-contact=\"321699849\">复制 QQ</button></div><div class=\"contact-card\"><strong>微信</strong><span>wyg__wzy</span><button data-copy-contact=\"wyg__wzy\">复制微信</button></div></div><p id=\"contactStatus\" role=\"status\"></p>";else if(p==="gallery")main.innerHTML="<h2>光影留痕</h2><div class=\"profile-links\"><a href=\"https://space.bilibili.com/67069727\" target=\"_blank\" rel=\"noopener noreferrer\"><strong>哔哩哔哩</strong><span>个人视频主页</span><small>访问原站 ↗</small></a></div><p>相册与视频档案待导入。</p>";else if(p==='memories'){main.innerHTML='<h2>历史上的今天</h2>'+Object.entries(events).filter(([k])=>k.slice(5)===dateKey(now.getFullYear(),now.getMonth()+1,now.getDate()).slice(5)).map(([k,items])=>'<h3>'+esc(k)+'</h3>'+items.map(e=>'<article class="event"><b>'+esc(e.title)+'</b><p>'+esc(e.body)+'</p></article>').join('')).join('')+'<p>仅显示本地已保存记录。</p>'}else main.innerHTML='<h2>'+esc(names[p]||({library:'藏书阁',letters:'寄往未来的信',terms:'二十四节气'}[p]))+'</h2><p>此栏目尚未开放，等待后续开发。</p>';main.focus({preventScroll:true});$("panel").scrollTop=0}
for(let [id,keys] of [["left",["life","notes","travel","blog","hardware","links"]],["right",["music","game","gallery","family","software","tools"]]])$(id).innerHTML=keys.map(k=>'<button data-page="'+k+'"><span class="nav-symbol" aria-hidden="true">'+({life:'卷',notes:'書',travel:'山',blog:'筆',music:'琴',game:'弈',gallery:'影',family:'家',links:'集',tools:'器',hardware:'芯',software:'碼'}[k])+'</span><span class="nav-copy">'+names[k]+'<small>'+({life:'编年史 · 人生档案',notes:'随笔 · 感悟',travel:'旅行 · 地图',blog:'技术 · 成长',music:'音乐 · 歌单',game:'五子棋 · 对弈',gallery:'相册 · 视频',family:'户型 · 布局',links:'常用网站 · 导航',tools:'在线工具 · 效率',hardware:'芯片 · CPU · 电路',software:'内核 · APP · 系统'}[k])+'</small></span></button>').join("");document.querySelectorAll("[data-page]").forEach(b=>b.onclick=()=>page(b.dataset.page));
$("closePanel").onclick=()=>{$("panel").hidden=true;document.body.classList.remove("panel-open")};document.addEventListener("keydown",e=>{if(e.key==="Escape")$("closePanel").click()});
const scenes=[
  {file:"spring",label:"春 · 桃花入梦"},
  {file:"summer",label:"夏 · 碧水青山"},
  {file:"autumn",label:"秋 · 万山红遍"},
  {file:"winter",label:"冬 · 千山暮雪"},
  {file:"shanghai",label:"上海 · 黄浦江",key:"c",focus:.33},
  {file:"jiuhua",label:"九华 · 天台峰",key:"j",focus:.65},
  {file:"seaside",label:"海滨 · 未来城",key:"s",focus:.48},
  {file:"wolonggang",label:"南阳 · 卧龙岗",key:"w",focus:.72}
];
const seasonCount=4;
const motionPreference=matchMedia("(prefers-reduced-motion: reduce)");
let sceneIndex=0,requestedScene=0,layer=0,auto=true,moving=!motionPreference.matches,request=0;
const sceneButtons=document.querySelectorAll("[data-season],[data-vista]");
const sceneNumber=b=>Number(b.dataset.season ?? b.dataset.vista);

function rotationState() {
  const pinned=!!scenes[sceneIndex].key;
  $("autoScene").textContent=pinned?"返回四季":auto?"暂停轮播":"自动轮播";
  $("autoScene").setAttribute("aria-pressed",String(!pinned && auto));
}
function sceneChange(i) {
  const n=(i+scenes.length)%scenes.length;
  const scene=scenes[n],token=++request,img=new Image();
  requestedScene=n;
  img.onload=()=>{
    if (token!==request) return;
    const next=$(layer?"bgA":"bgB"),old=$(layer?"bgB":"bgA");
    next.style.backgroundImage='url("'+img.src+'")';
    next.style.backgroundPositionX=((scene.focus ?? .5)*100)+"%";
    next.replaceChildren();
    if (!scene.key) paintLakeside(next,n);
    else if (typeof animateLandscape==="function") animateLandscape(next,n,scene);
    next.classList.add("visible");
    old.classList.remove("visible");
    layer=1-layer;
    sceneIndex=n;
    sceneButtons.forEach(b=>b.setAttribute("aria-pressed",String(sceneNumber(b)===n)));
    $("sceneLabel").textContent=scene.label;
    $("sceneLabel").title=scene.key?"AI 创作 · "+scene.label:scene.label;
    rotationState();
    if (scene.key) {
      document.body.classList.remove("wx-night","wx-rain","wx-snow","wx-fog","wx-sun");
    }
    try {
      if (scene.key) localStorage.setItem("yugang-vista",scene.key);
      else localStorage.removeItem("yugang-vista");
    } catch {}
  };
  img.onerror=()=>{
    if (token!==request) return;
    requestedScene=sceneIndex;
    $("sceneLabel").textContent="背景加载失败";
    if (!$(layer?"bgB":"bgA").childElementCount && n!==0) sceneChange(0);
  };
  img.src="assets/"+scene.file+".webp";
}
function chooseScene(i) {
  const n=(i+scenes.length)%scenes.length;
  if (!scenes[n].key && typeof setWeatherFollow==="function") setWeatherFollow(false);
  sceneChange(n);
}
$("prevScene").onclick=()=>chooseScene(requestedScene-1);
$("nextScene").onclick=()=>chooseScene(requestedScene+1);
$("autoScene").onclick=()=>{
  if (scenes[requestedScene].key) {
    auto=true;
    if (typeof applyWeather==="function" && wxFollow && wxLatest) applyWeather(wxLatest,true);
    else sceneChange(0);
  } else {
    auto=!auto;
    rotationState();
  }
};
sceneButtons.forEach(b=>b.onclick=()=>chooseScene(sceneNumber(b)));
document.addEventListener("keydown",e=>{
  if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey ||
      !$("panel").hidden || e.target.isContentEditable ||
      e.target.closest?.("input,textarea,select,[role=textbox]")) return;
  const n=scenes.findIndex(scene=>scene.key===e.key.toLowerCase());
  if (n<0) return;
  e.preventDefault();
  if (!e.repeat) chooseScene(n);
});
function motionState() {
  document.body.classList.toggle("motion-off",!moving);
  $("motion").textContent=moving?"关闭动效":"开启动效";
  $("motion").setAttribute("aria-pressed",String(moving));
}
$("motion").onclick=()=>{moving=!moving;motionState()};
motionState();
setInterval(()=>{
  if (auto && moving && !scenes[requestedScene].key && !document.hidden && !document.body.classList.contains("weather-follow"))
    sceneChange((sceneIndex+1)%seasonCount);
},18000);

let savedScene;
try { savedScene=localStorage.getItem("yugang-vista"); } catch {}
sceneChange(Math.max(0,scenes.findIndex(scene=>scene.key===savedScene)));

$("today").textContent=new Intl.DateTimeFormat("zh-CN",{year:"numeric",month:"long",day:"numeric",weekday:"long"}).format(now);$("prevTrack").onclick=()=>{if(tracks.length){track=(track+tracks.length-1)%tracks.length;play()}};

function lunarDate(date,full=false){try{const f=new Intl.DateTimeFormat("zh-CN-u-ca-chinese",{year:"numeric",month:"long",day:"numeric"});const p=f.formatToParts(date);const m=p.find(x=>x.type==="month")?.value||"",d=p.find(x=>x.type==="day")?.value||"",n=Number(d);const digits="一二三四五六七八九十";const day=n>=1&&n<=30?(n<=10?"初"+digits[n-1]:n<20?"十"+digits[n-11]:n===20?"二十":n<30?"廿"+digits[n-21]:"三十"):d;return full?(p.find(x=>x.type==="yearName")?.value||"")+"年 "+m+day:n===1?m:day}catch{return ""}}
const cities=[{name:"上海",lat:31.23,lon:121.47},{name:"池州",lat:30.66,lon:117.49},{name:"南阳",lat:32.99,lon:112.53}];let city=cities[0];try{const saved=JSON.parse(localStorage.getItem("weather-city"));if(saved&&Number.isFinite(saved.lat)&&Number.isFinite(saved.lon))city=saved}catch{}
const weatherName=c=>c===0?"晴":c<=3?"多云":c<=48?"雾":c<=57?"毛毛雨":c<=67?"雨":c<=77?"雪":c<=82?"阵雨":c<=86?"阵雪":"雷雨";
let weatherSeq=0;
async function legacyWeatherPage(){const seq=++weatherSeq;main.innerHTML='<h2>天时历象</h2><p class="weather-date">'+esc(new Date().toLocaleDateString("zh-CN",{dateStyle:"full"}))+' · 农历 '+esc(lunarDate(new Date(),true))+'</p><div class="weather-cities">'+cities.map((c,i)=>'<button data-city="'+i+'" class="'+(city.name===c.name?'selected':'')+'">'+c.name+'</button>').join("")+'</div><form id="citySearch"><input name="city" placeholder="搜索其他城市" required><button>查询</button></form><div id="cityResults"></div><h3>'+esc(city.name)+'</h3><div id="weatherData" role="status">正在读取天气…</div><p class="weather-source">天气数据：Open-Meteo · 当地时区 · 预报可能变化</p>';main.querySelectorAll("[data-city]").forEach(b=>b.onclick=()=>chooseCity(cities[+b.dataset.city]));$("citySearch").onsubmit=async e=>{e.preventDefault();const out=$("cityResults");out.textContent="搜索中…";try{const q=new FormData(e.target).get("city");const res=await fetch("https://geocoding-api.open-meteo.com/v1/search?count=8&language=zh&name="+encodeURIComponent(q));if(!res.ok)throw Error();const data=await res.json();if(!out.isConnected)return;out.replaceChildren();for(const c of data.results||[]){const b=document.createElement("button");b.textContent=[c.name,c.admin1,c.country].filter(Boolean).join(" · ");b.onclick=()=>chooseCity({name:c.name,lat:c.latitude,lon:c.longitude});out.append(b)}if(!out.children.length)out.textContent="没有找到城市"}catch{out.textContent="搜索失败，请稍后重试"}};const out=$("weatherData");try{const u=new URL("https://api.open-meteo.com/v1/forecast");u.search=new URLSearchParams({latitude:city.lat,longitude:city.lon,current:"temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",daily:"weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset",timezone:"auto",forecast_days:7});const res=await fetch(u);if(!res.ok)throw Error();const w=await res.json();if(seq!==weatherSeq||!out.isConnected)return;const c=w.current,d=w.daily;out.innerHTML='<div class="weather-current"><strong>'+esc(c.temperature_2m)+'°C</strong><span>'+weatherName(c.weather_code)+'</span><span>体感 '+esc(c.apparent_temperature)+'°C</span><span>湿度 '+esc(c.relative_humidity_2m)+'%</span><span>风速 '+esc(c.wind_speed_10m)+' km/h</span></div><p>日出 '+esc(d.sunrise[0].slice(11))+' · 日落 '+esc(d.sunset[0].slice(11))+'</p><h3>未来七日</h3><div class="forecast">'+d.time.map((t,i)=>'<div><b>'+esc(t.slice(5))+'</b><span>'+weatherName(d.weather_code[i])+'</span><span>'+esc(d.temperature_2m_min[i])+'° / '+esc(d.temperature_2m_max[i])+'°</span></div>').join("")+'</div>'}catch{if(out.isConnected)out.textContent="天气服务暂时不可用，请稍后重新打开。"}}
function chooseCity(c){city=c;try{localStorage.setItem("weather-city",JSON.stringify(c))}catch{}weatherPage()}
$("today").textContent+=" · 农历 "+lunarDate(new Date(),true);


const originalTracks=[
{name:"山河入梦",style:"古筝风 · 悠远",tempo:76,voice:0,notes:[62,64,67,69,74,72,69,67,64,62,57,60,62,67,64,62]},
{name:"春水初生",style:"笛声风 · 明快",tempo:92,voice:1,notes:[67,69,72,74,76,74,72,69,67,64,67,69,72,69,64,67]},
{name:"月下听松",style:"古琴风 · 清幽",tempo:60,voice:2,notes:[57,60,62,64,67,64,62,60,55,57,60,62,64,62,60,57]},
{name:"云深不知处",style:"箫声风 · 空灵",tempo:68,voice:1,notes:[62,67,69,72,69,67,64,62,60,62,64,67,69,64,62,60]},
{name:"秋山晚照",style:"古筝风 · 温柔",tempo:72,voice:0,notes:[64,67,69,72,74,72,69,67,62,64,67,69,67,64,62,64]},
{name:"雪落长安",style:"琴音风 · 静谧",tempo:56,voice:2,notes:[60,62,67,69,67,62,60,57,55,60,62,64,67,64,62,60]}
];
function originalMusic(t){const rate=22050,beat=60/t.tempo,seconds=beat*64+3,n=Math.ceil(rate*seconds),mix=new Float32Array(n);function tone(m,start,dur,amp,voice){const f=440*2**((m-69)/12),a=Math.floor(start*rate),len=Math.min(n-a,Math.floor(dur*rate));for(let i=0;i<len;i++){const z=i/rate,p=2*Math.PI*f*z,env=voice===1?Math.min(1,z*8)*Math.min(1,(dur-z)*5):Math.min(1,z*90)*Math.exp(-z*(voice===2?2.2:3.5));const wave=voice===1?Math.sin(p+.12*Math.sin(2*Math.PI*5*z))+.12*Math.sin(2*p):Math.sin(p)+.28*Math.sin(2*p)+.12*Math.sin(3*p);mix[a+i]+=amp*env*wave}}for(let k=0;k<64;k++){const m=t.notes[(k+(k>=32?4:0))%16],start=k*beat;if(k%8!==7)tone(m,start,beat*1.8,.19,t.voice);if(k%4===0){tone(t.notes[0]-12,start,beat*4,.10,2);tone(t.notes[0]-5,start+beat*.5,beat*3,.055,0)}if(k%4===2)tone(m-12,start+beat*.5,beat*2,.045,0)}const buf=new ArrayBuffer(44+n*2),v=new DataView(buf),str=(o,s)=>[...s].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));str(0,"RIFF");v.setUint32(4,36+n*2,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*2,true);for(let i=0;i<n;i++){let a=mix[i]+(i>4000?mix[i-4000]*.18:0)+(i>7900?mix[i-7900]*.09:0);a*=Math.min(1,i/(rate*.2),(n-i)/(rate*1.5));v.setInt16(44+i*2,Math.max(-1,Math.min(1,a))*32767,true)}return URL.createObjectURL(new Blob([buf],{type:"audio/wav"}))}
tracks.push(...originalTracks);tracks[0].url=originalMusic(tracks[0]);$("audio").src=tracks[0].url;$("trackTitle").textContent=tracks[0].name;

const directoryGroups={"links":[["搜索与资讯",[["百度","https://www.baidu.com/"],["Google","https://www.google.com/"],["必应","https://www.bing.com/"],["知乎","https://www.zhihu.com/"],["微博","https://weibo.com/"]]],["学习与开发",[["GitHub","https://github.com/"],["CSDN","https://www.csdn.net/"],["Stack Overflow","https://stackoverflow.com/"],["MDN","https://developer.mozilla.org/zh-CN/"],["掘金","https://juejin.cn/"]]],["影音与阅读",[["哔哩哔哩","https://www.bilibili.com/"],["豆瓣","https://www.douban.com/"],["网易云音乐","https://music.163.com/"],["YouTube","https://www.youtube.com/"]]],["办公与生活",[["飞书","https://www.feishu.cn/"],["OneDrive","https://onedrive.live.com/"],["高德地图","https://www.amap.com/"],["京东","https://www.jd.com/"],["淘宝","https://www.taobao.com/"]]]],"tools":[["AI 助手",[["ChatGPT","https://chatgpt.com/"],["DeepSeek","https://chat.deepseek.com/"],["Claude","https://claude.ai/"],["Gemini","https://gemini.google.com/"]]],["开发工具",[["JSON 格式化","https://jsonformatter.org/"],["正则表达式","https://regex101.com/"],["在线代码","https://codepen.io/"],["Can I Use","https://caniuse.com/"],["时间戳转换","https://www.epochconverter.com/"]]],["效率工具",[["Google 翻译","https://translate.google.com/"],["DeepL","https://www.deepl.com/translator"],["图片压缩","https://squoosh.app/"],["PDF 工具","https://www.ilovepdf.com/"],["流程图","https://app.diagrams.net/"]]]]};function directoryPage(p){const data=directoryGroups[p];main.innerHTML='<h2>'+names[p]+'</h2><p>一处收藏，四海通达。</p><input id="directorySearch" placeholder="搜索网站或工具" aria-label="搜索网站或工具"><div id="directoryResults"></div>';function render(){const q=$("directorySearch").value.trim().toLowerCase();$("directoryResults").innerHTML=data.map(([title,items])=>{const found=items.filter(([n,u])=>(n+" "+u+" "+title).toLowerCase().includes(q));return found.length?'<h3>'+esc(title)+'</h3><div class="directory-grid">'+found.map(([n,u])=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer"><b>'+esc(n)+'</b><small>'+esc(new URL(u).hostname)+'</small></a>').join("")+'</div>':""}).join("")||"<p>未找到匹配网站。</p>"}$("directorySearch").oninput=render;render()}

main.addEventListener("click",async e=>{const b=e.target.closest("[data-copy-contact]");if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copyContact);if($("contactStatus"))$("contactStatus").textContent="已复制"}catch{if($("contactStatus"))$("contactStatus").textContent="复制失败，请手动复制："+b.dataset.copyContact}});

const lifeStages=[[1996,1999,"幼年时光"],[1999,2001,"小太阳幼儿园"],[2001,2003,"童之梦幼儿园"],[2003,2009,"青阳县实验小学"],[2009,2012,"青阳县第三中学"],[2012,2015,"安徽省青阳中学"],[2015,2019,"合肥工业大学"],[2019,2022,"中国科学技术大学"],[2023,2025,"蔚来汽车"],[2025,2026,"字节跳动"]];function renderLifeStages(){const el=document.createElement("section");el.className="life-stages";el.innerHTML='<h3>人生十卷 <small>封面为 AI 创作，非历史照片</small></h3><div class="stage-grid">'+lifeStages.map(([a,b,n],i)=>'<button data-stage="'+i+'" class="chapter-cover" style="--cover:url(assets/chapters/chapter-'+String(i+1).padStart(2,"0")+'.webp);--focus:50%"><span class="chapter-emblem" aria-hidden="true">'+['童','幼','夢','學','少','青','工','研','蔚','字'][i]+'</span><span class="chapter-number">第'+["一","二","三","四","五","六","七","八","九","十"][i]+'卷</span><span class="chapter-caption"><small>'+a+' — '+b+'</small><b>'+esc(n)+'</b></span></button>').join("")+'</div><p id="stageNote">求学阶段以暑假为界，工作月份待补充。</p>';const entry=document.createElement("a");
entry.href="#lifescroll";
entry.textContent="展开人生长卷 →";
entry.className="open-ink";
main.querySelector("h2").append(entry);
main.querySelector("h2").after(el);el.querySelectorAll("[data-stage]").forEach(b=>b.onclick=()=>{const i=+b.dataset.stage;year=lifeStages[i][0];month=i===0?10:i<8?9:1;day=i===0?12:1;life();$("stageNote").textContent=lifeStages[i][2]+" · "+lifeStages[i][0]+"—"+lifeStages[i][1]+(i>=8?"（具体月份待补充）":"");main.querySelectorAll("[data-stage]")[i].classList.add("selected")})}

const bingQuery = $("bingQuery");
bingQuery.form.addEventListener("submit", () => {
  bingQuery.value = bingQuery.value.trim();
});
document.addEventListener("keydown", event => {
  if (document.body.classList.contains("enjoy-scene") || event.key !== "/" || event.isComposing || event.ctrlKey || event.altKey ||
      event.metaKey || event.defaultPrevented || !$("panel").hidden ||
      event.target.matches("input, textarea, select, [contenteditable]")) return;
  event.preventDefault();
  bingQuery.focus();
  bingQuery.select();
});

function enjoyScene(show) {
  if (show) scrollTo(0,0);
  document.body.classList.toggle("enjoy-scene",show);
  $("enjoyScene").textContent=show ? "返回" : "赏景";
  $("enjoyScene").setAttribute("aria-pressed",String(show));
}
$("enjoyScene").onclick=()=>enjoyScene(!document.body.classList.contains("enjoy-scene"));
document.addEventListener("keydown",e=>{
  if (e.key==="Escape" && document.body.classList.contains("enjoy-scene")) enjoyScene(false);
});
motionPreference.addEventListener("change",e=>{
  moving=!e.matches;
  motionState();
});
