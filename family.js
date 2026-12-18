"use strict";
const $ = id => document.getElementById(id);
const books = {
  home: ["安居图志", "户型图、家具尺寸与装修进度", "添加方案", ["户型图","家具布局","装修记录"], "写下第一份住宅方案，附上图纸，点击图片可放大。"],
  records: ["人生档案", "把重要的日子，按年月收进长卷", "记录经历", ["成长","求学","工作","旅行","纪念"], "从一个值得记住的日子开始，记录会按日期排列。"],
  journal: ["灯下小记", "记下今日所见，留给日后的自己", "写篇日记", ["日常","随笔","心事","读书"], "此卷尚未落笔。今天有什么想记住的事？"],
  couple: ["两心记", "一日三餐，四季相伴", "记一件事", ["日常","约会","旅行","心愿","纪念"], "写下第一件想和对方一起记住的小事。"]
};
const data = new Map();
let volume, editing, dirty = false, saving = false, request = 0, temporary = false;
// Cloud builds replace the mode marker. Pages never sends drafts to another host.
const cloud = false;
const service = "https://yugang-family.yugang.workers.dev";
const show = text => { $("feedback").textContent = text; };
function element(tag, text, parent) {
  const node = document.createElement(tag);
  node.textContent = text;
  parent.append(node);
  return node;
}
const privateViews = [...Object.keys(books),"commute","feishu","days","reminders","homecoming","albums"];
let calendar, midnight, disposeStage, disposeReminders, disposeRooms, disposeJourney, disposeAlbums;
let disposeWiki, dayTimer;
function clearMoments() {
  clearTimeout(dayTimer);
  $("myDays").textContent="家人相伴，岁月有迹";
  disposeWiki?.();
  disposeWiki=undefined;
  $("feishu").replaceChildren();
  $("feishu").hidden=true;
  disposeAlbums?.();
  disposeAlbums=undefined;
  $("albums").replaceChildren();
  $("albums").hidden=true;
  disposeJourney?.();
  disposeJourney=undefined;
  $("commute").hidden=true;
  $("commute").replaceChildren();
  $("homecoming").hidden=true;
  $("homecoming").replaceChildren();
  disposeRooms?.();
  disposeRooms=undefined;
  $("residence").replaceChildren();
  $("residence").hidden=true;
  clearTimeout(midnight);
  disposeReminders?.();
  disposeReminders = undefined;
  $("reminders").hidden = true;
  $("reminders").replaceChildren();
  disposeStage?.();
  disposeStage = undefined;
  for (const el of [$("together"),$("moments")]) {
    el.hidden = true;
    el.replaceChildren();
  }
}
function renderMoments() {
  clearMoments();
  if (!authenticated || volume!=="couple" || !data.has(volume)) return;
  const items = data.get(volume).items;
  const {today,untilMidnight} = calendar.beijing();
  const events = ["love","wedding","birthdayLeft","birthdayRight"].map(kind => {
    const item = items.find(row => row.kind===kind);
    return calendar.occasion(item,today);
  });
  const hero = $("together"), panel = $("moments");
  const photo = element("img","",hero);
  photo.src = events[0].image;
  photo.alt = "两人的生肖合影 · AI 创作";
  const soon = events.reduce((a,b)=>a.until<=b.until ? a : b);
  const label = soon.title + (soon.birthday ? "的生日" : "");
  element("p",soon.until ? "距"+label+"还有 "+soon.until+" 天" : "今天是"+label,hero);
  const cards = element("div","",panel);
  cards.className = "moment-grid";
  for (const event of events) {
    const card = element("div","",cards);
    card.className = event.birthday ? "birthday" : "anniversary";
    if (event.birthday) {
      // Both portraits are in a single encrypted diptych.
      const frame = element("div","",card);
      frame.className = "portrait "+event.kind;
      const img = element("img","",frame);
      img.src = events[2].image;
      img.alt = event.body+" · AI 创作";
    }
    const text = element("div","",card);
    const title = element("h3",event.title,text);
    if (event.birthday) element("span",event.body,title);
    if (event.lunar) {
      const label=element("div","",text);
      label.className="lunar-birth";
      const [year,monthDay]=event.original.split("年");
      element("span",year+"年",label);
      element("span",monthDay,label);
    } else {
      const date=element("time",event.birthday ? event.original : event.day.replaceAll("-","."),text);
      date.dateTime=event.day;
    }
    if (event.birthday) {
      if (event.lunar) {
        const next=element("small",event.until?"下次公历 ":"今日公历 ",text);
        element("time",event.next.replaceAll("-","."),next).dateTime=event.next;
      }
      const age=element("p",event.age+" 岁",text);
      element("span",event.until ? "距生日 "+event.until+" 天" : "生日快乐！",age);
    } else {
      const past = event.days>=0;
      const line = element("p",past ? (event.kind==="love" ? "相恋 " : "结婚 ") : "还有 ",text);
      element("b",past ? event.days : event.until,line);
      line.append(" 天");
      const caption = event.until ? (past ? "距下一次还有 "+event.until+" 天" : "期待这一天") : "纪念日快乐！";
      element("small",caption,text);
    }
  }
  element("small","按北京时间计算　｜　生肖图为 AI 创作",panel).className="moment-credit";
  const stage = element("section","",panel);
  stage.className = "sparring";
  stage.setAttribute("aria-label","鼠兔小剧场");
  stage.hidden = true;
  import("./couple-stage.js?v=2").then(({mountStage})=>{
    if (stage.isConnected) disposeStage = mountStage(stage,events[3].title);
  }).catch(()=>{
    // Animation is optional. A failed download must not block the private journal.
    stage.remove();
  });
  element("h3","相伴日记",panel).className="diary-title";
  hero.hidden = panel.hidden = false;
  midnight = setTimeout(renderMoments,untilMidnight+100);
}
function render() {
  const list = $("entries");
  list.replaceChildren();
  const query = $("filter").value.trim().toLowerCase();
  const items = data.get(volume)?.items || [];
  for (const item of items) {
    if (volume==="couple" && item.kind) continue;
    if (![item.title,item.body,item.category,item.day].join(" ").toLowerCase().includes(query)) continue;
    const article = element("article","",list);
    const bar = element("div","",article);
    bar.className = "bar";
    element("small",item.day+"　·　"+item.category,bar);
    element("button","编辑",bar).onclick = () => edit(item);
    element("h3",item.title,article);
    if (item.image) {
      const frame = element("figure","",article);
      const box = element("div","",frame);
      const img = element("img","",box);
      img.alt = item.title;
      img.src = item.image;
      img.onclick = () => img.classList.toggle("large");
    }
    element("p",item.body,article);
  }
  if (!list.childElementCount) element("p",query ? "没有找到符合条件的记录。" : books[volume][4],list).className="empty";
}
function closeEditor() {
  $("editor").reset();
  $("editor").hidden = true;
  editing = null;
  dirty = false;
  $("new").disabled = false;
  show("");
}
function discard() {
  return !saving && (!dirty || confirm("放弃未收录的修改？"));
}
function edit(item) {
  if (!discard()) return;
  closeEditor();
  editing = item;
  $("new").disabled = true;
  $("editor").hidden = false;
  $("subject").value = item?.title || "";
  $("body").value = item?.body || "";
  const now = new Date();
  $("day").value = item?.day || new Date(now - now.getTimezoneOffset()*60000).toISOString().slice(0,10);
  $("category").value = item?.category || books[volume][3][0];
  $("removeLabel").hidden = !item?.image;
  $("subject").focus();
}
function readImage(file) {
  return new Promise((resolve,reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}
async function api(path, options = {}) {
  const response = await fetch("/api/"+path, {cache:"no-store", ...options});
  if (response.status === 401) {
    if (authenticated) lock();
    throw Error("请先用 GitHub 登录。");
  }
  if (response.status === 403 && authenticated) {
    lock();
    throw Error("访问权限已失效。");
  }
  if (response.status === 413 && path.startsWith("albums")) throw Error("内容过大，请减少照片或文字后重试。");
  if (response.status === 428 && path === "home" && !options.method) {
    await api("home",{method:"POST"});
    throw Error("已准备好接收加密档案。迁移完成后请刷新本页。");
  }
  if (response.status === 409) throw Error("另一台设备已更新本卷，请保留草稿并刷新。");
  if (!response.ok) throw Error("暂时无法访问私人档案，请检查登录权限和网络。");
  return response.json();
}
$("editor").onsubmit = async event => {
  event.preventDefault();
  if (saving) return;
  const title = $("subject").value.trim();
  if (!title) return show("请填写标题。");
  const file = $("image").files[0];
  if (file && (file.size > 2*1024*1024 || !/^image\/(png|jpeg|webp)$/.test(file.type))) return show("请选择 2 MB 以内的 PNG、JPEG 或 WebP 图片。");
  const generation = request;
  saving = true;
  const controls = $("editor").querySelectorAll("input,select,textarea,button");
  controls.forEach(n => n.disabled = true);
  try {
    const image = file ? await readImage(file) : $("remove").checked ? "" : editing?.image || "";
    if (file) {
      const check = new Image();
      check.src = image;
      await check.decode();
    }
    if (generation !== request) return;
    const item = {title, day:$("day").value, category:$("category").value, body:$("body").value, image};
    const book = data.get(volume);
    const items = [item,...book.items.filter(row => row!==editing)].sort((a,b)=>b.day.localeCompare(a.day));
    const body = JSON.stringify({items,sha:book.sha});
    if (new Blob([body]).size > 6*1024*1024) return show("本卷已超过 6 MB，请减小附图。");
    const sha = cloud ? (await api(volume,{method:"PUT",headers:{"Content-Type":"application/json"},body})).sha : null;
    if (generation !== request) return;
    data.set(volume,{items,sha});
    temporary = !cloud;
    closeEditor();
    $("filter").value = "";
    render();
    show(cloud ? "已保存至私人档案。" : "已加入本次浏览，刷新后清空。");
  } catch (e) {
    show(e.name==="Error" ? e.message : "收录失败，请检查图片和网络。");
  } finally {
    saving = false;
    controls.forEach(n => n.disabled = false);
  }
};
async function openResidence(token) {
  const host=$("residence");
  host.hidden=false;
  host.textContent="正在展开住宅图…";
  try {
    const [view,book]=await Promise.all([import("./family-rooms.js"),api("rooms")]);
    if (request!==token || !authenticated) return;
    disposeRooms=view.mountResidence(host,book,{
      begin() {
        if (!discard()) return false;
        closeEditor();
        return true;
      },
      discard,
      change(value) { if (token===request) dirty=value; },
      async save(patch) {
        if (token!==request || saving || !authenticated) throw Error("登录已失效。");
        saving=true;
        try {
          const result=await api("rooms",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(patch)});
          if (token!==request) throw Error("已锁定。");
          return result.sha;
        } finally { saving=false; }
      }
    });
  } catch {
    if (request===token) host.textContent="互动户型暂时无法载入，下方原始档案仍可使用。";
  }
}
async function showDays(token) {
  const active=()=>token===request && authenticated;
  try {
    const {days,untilMidnight}=await api("days");
    if (!active()) return;
    if (!Number.isInteger(days) || !(untilMidnight>0)) throw Error();
    $("myDays").textContent="我的人生　·　已走过 "+days.toLocaleString("zh-CN")+" 天";
    dayTimer=setTimeout(()=>showDays(token),untilMidnight+100);
  } catch {
    if (active()) $("myDays").textContent="人生天数暂时无法读取";
  }
}
async function route() {
  const name = location.hash.slice(1);
  if (!discard()) return history.replaceState(null,"","#"+volume);
  const token = ++request;
  closeEditor();
  clearMoments();
  $("entries").replaceChildren();
  $("filter").value = "";
  if (cloud) data.clear();
  const locked = privateViews.includes(name) && !authenticated;
  const standalone = name==="commute" || name==="feishu" || name==="reminders" || name==="homecoming" || name==="albums";
  volume = (Object.hasOwn(books,name) || standalone) && !locked ? name : null;
  $("shelf").hidden = !!volume;
  $("book").hidden = !volume || standalone;
  $("notice").textContent = locked ? "请先用 GitHub 登录。" : "";
  scrollTo(0,0);
  if (!volume) {
    if (authenticated) showDays(token);
    return;
  }
  if (volume==="feishu") {
    const host=$("feishu");
    host.hidden=false;
    const back=element("a","‹　灯火可亲",host);
    back.href="#shelf";
    const active=()=>token===request && authenticated;
    try {
      const {mountWiki}=await import("./family-feishu.js?v=4");
      if (active()) disposeWiki=mountWiki(host,active,lock);
    } catch { if (active()) element("p","界面加载失败，请刷新重试。",host); }
    return;
  }
  if (volume==="albums") {
    const host=$("albums");
    host.hidden=false;
    const back=element("a","‹　灯火可亲",host);
    back.href="#shelf";
    const status=element("p","正在展开相簿…",host);
    status.setAttribute("role","status");
    const active=()=>token===request && authenticated;
    try {
      const [view,book]=await Promise.all([import("./family-albums.js?v=5"),api("albums")]);
      if (!active()) return;
      host.replaceChildren();
      disposeAlbums=view.mountAlbums(host,book,{
        active, discard, lock,
        change(value) { if (active()) dirty=value; },
        photos(id,signal) { return api("albums/"+id+"/photos",{signal}); },
        async save(id,patch) {
          if (!active() || saving) throw Error("请先登录并等待上次保存结束。");
          saving=true;
          try {
            const result=await api(id?"albums/"+id+"/photos":"albums",{
              method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(patch)
            });
            if (!active()) throw Error("已锁定。");
            return result;
          } finally { saving=false; }
        }
      });
    } catch {
      if (active()) {
        host.replaceChildren(back,status);
        status.textContent="暂时无法载入流年相簿，请检查网络后刷新。";
      }
    }
    return;
  }
  if (standalone) {
    const commute=volume==="commute", journey = commute || volume==="homecoming";
    const host = $(volume);
    host.hidden = false;
    const back = element("a","‹　灯火可亲",host);
    back.href = "#shelf";
    const status = element("p",commute ? "正在展开通勤画卷…" : journey ? "正在展开归途画卷…" : "正在整理家人的日子…",host);
    status.setAttribute("role","status");
    try {
      const [view,book] = await Promise.all([commute ? import("./commute.js?v=3") : journey ? import("./homecoming.js?v=9") : import("./family-reminders.js?v=2"),api(volume)]);
      if (token!==request) return;
      if (journey) {
        const root = document.createElement("div");
        root.id = "returnTrip";
        host.append(root);
        const mount=commute ? view.mountCommute : view.mountHomecoming;
        const queryRoute=(points,signal,mode)=>api("homecoming/drive",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({points,mode}),signal
        });
        disposeJourney = mount(root,book.items,async points=>{
          if (token!==request || !authenticated || saving) throw Error("登录已失效。");
          saving=true;
          try {
            const result=await api(commute?"commute/points":"homecoming/points",{
              method:"PUT",headers:{"Content-Type":"application/json"},
              body:JSON.stringify({sha:book.sha,points})
            });
            if (token!==request || !authenticated) throw Error("已锁定。");
            book.sha=result.sha;
          } finally { saving=false; }
        },book.serverDriving ? queryRoute : null,commute ? (office,signal,inspect=false)=>api("commute/locate",{
          method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(inspect?{office,inspect}:{office}),signal
        }) : null,commute && !book.managedKey ? {
          queryRoute,
          save:(body,signal)=>api("commute/service",{
            method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal
          })
        } : null);
        status.remove();
      } else disposeReminders = view.mountReminders(host,book.items);
    } catch {
      if (token===request) {
        if (journey) $("returnTrip")?.remove();
        status.textContent = commute ? "暂时无法载入通勤信息，请刷新重试。" : journey ? "暂时无法载入回家路线，请刷新重试。" : "暂时无法载入家庭提醒，请刷新重试。";
      }
    }
    return;
  }
  const [title,caption,action,categories] = books[volume];
  $("archiveLink").hidden=volume!=="journal";
  $("bookTitle").textContent = title;
  $("subtitle").textContent = cloud ? caption : caption+" · 试用内容仅本页可见，刷新后清空";
  $("new").textContent = action;
  $("submit").textContent = cloud ? "保存到私人档案" : "预览本条记录";
  $("category").replaceChildren(...categories.map(c=>new Option(c,c)));
  const cover = document.querySelector('a[href="#'+volume+'"]').dataset.cover;
  $("book").style.setProperty("--cover",'url("'+cover+'")');
  $("new").disabled = $("filter").disabled = true;
  try {
    if (cloud && !authenticated) return show("请先用 GitHub 登录。");
    const book = cloud ? await api(volume) : data.get(volume) || {items:[],sha:null};
    if (volume==="couple") calendar = await import("./family-calendar.js");
    if (token !== request) return;
    data.set(volume,book);
    if (volume==="couple") renderMoments();
    if (volume==="home" && cloud && authenticated) openResidence(token);
    $("new").disabled = $("filter").disabled = false;
    render();
  } catch (e) { if (token===request) show(e.message); }
}
$("login").onclick = () => {
  const name = location.hash.slice(1);
  const book = privateViews.includes(name) ? name : volume || "shelf";
  location.assign((cloud ? "" : service)+"/auth/login?book="+book);
};
let authenticated = false, expiry, warning, checkId = 0;
function lock() {
  ++request;
  ++checkId;
  authenticated = false;
  document.documentElement.classList.remove("privacy-cover");
  clearTimeout(expiry);
  clearTimeout(warning);
  data.clear();
  clearMoments();
  $("vaultShelf").hidden=true;
  $("vaultCover").hidden=false;
  $("archiveLink").hidden=true;
  if (privateViews.includes(volume)) {
    $("shelf").hidden = false;
    $("book").hidden = true;
    volume = null;
  }
  closeEditor();
  $("filter").value = "";
  $("entries").replaceChildren();
  $("new").disabled = $("filter").disabled = true;
  $("login").hidden = false;
  $("logout").hidden = true;
  $("mode").textContent = "私人档案 · 仅授权账号可读写";
  $("notice").textContent = "已锁定，请重新登录。";
}
async function checkSession() {
  const id = ++checkId;
  const start = performance.now();
  try {
    const result = await api("session");
    if (id !== checkId) return;
    const remaining = result.remaining - (performance.now() - start);
    if (!(remaining > 0)) {
      if (authenticated) lock();
      return;
    }
    authenticated = true;
    if(!document.hidden)document.documentElement.classList.remove("privacy-cover");
    $("vaultShelf").hidden=false;
    $("vaultCover").hidden=true;
    $("login").hidden = true;
    $("logout").hidden = false;
    $("mode").textContent = "已登录 · 登录满 30 分钟自动锁定，请及时保存";
    clearTimeout(expiry);
    clearTimeout(warning);
    warning = setTimeout(() => {
      $("notice").textContent = "登录即将到期，请立即保存。锁定后未保存的内容将清空。";
      $("notice").scrollIntoView({block:"nearest"});
    }, Math.max(0, remaining - 120000));
    expiry = setTimeout(lock, remaining);
  } catch {
    if (id !== checkId) return;
    if (authenticated) lock();
    $("notice").textContent = "无法确认登录状态，请检查网络后刷新。";
  }
}
if (cloud) {
  $("mode").textContent = "私人档案 · 仅授权账号可读写";
  $("login").textContent = "GitHub 登录";
  const tabs=typeof BroadcastChannel==="function" ? new BroadcastChannel("family-lock") : null;
  if(tabs)tabs.onmessage=e=>{if(e.data==="lock")lock()};
  $("logout").onclick = async () => {
    if (!discard()) return;
    lock();
    tabs?.postMessage("lock");
    try { await api("logout",{method:"POST"}); location.replace("/family.html"); }
    catch { $("notice").textContent = "本页已锁定，退出未确认，请检查网络并重试。"; $("logout").hidden = false; }
  };
  document.addEventListener("visibilitychange",()=>{
    if (!authenticated) return;
    if(document.hidden){
      document.documentElement.classList.add("privacy-cover");
      document.querySelectorAll("#albums video").forEach(v=>v.pause());
    }
    if (!document.hidden) checkSession();
  });
  window.addEventListener("pagehide",lock);
}
$("new").onclick = () => edit(null);
$("editor").oninput = () => { dirty=true; };
$("cancel").onclick = () => { if (discard()) closeEditor(); };
$("filter").oninput = render;
window.addEventListener("hashchange",route);
window.addEventListener("beforeunload",e=>{
  if (temporary || dirty || saving) { e.preventDefault(); e.returnValue=""; }
});
window.addEventListener("pageshow",e=>{if (e.persisted && cloud) location.reload();});
if (cloud) checkSession().then(route);
else route();
