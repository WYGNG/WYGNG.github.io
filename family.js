"use strict";
const el = id => document.getElementById(id);
const tell = text => { el("message").textContent = text; };
const limit = 20 * 1024 * 1024;
let db, record, key, plans = [], timer, generation = 0, dirty = false, busy = false;

function readVault() {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("family-v1", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("vault");
    open.onerror = reject;
    open.onsuccess = () => {
      db = open.result;
      const get = db.transaction("vault").objectStore("vault").get(1);
      get.onerror = reject;
      get.onsuccess = () => resolve(get.result);
    };
  });
}

// Check the revision inside the write transaction so a stale tab can't overwrite edits.
function store(bytes, revision) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("vault", "readwrite");
    const vault = tx.objectStore("vault");
    const check = vault.get(1);
    check.onsuccess = () => {
      if (check.result?.revision !== revision) return tx.abort();
      vault.put({bytes, revision: (revision || 0) + 1}, 1);
    };
    tx.onabort = reject;
    tx.oncomplete = () => resolve({bytes, revision: (revision || 0) + 1});
  });
}

// .shj v1: 16-byte salt, 12-byte nonce, authenticated ciphertext including tag.
async function derive(password, salt) {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(password),
    "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", iterations:600000, salt},
    raw, {name:"AES-GCM", length:256}, false, ["encrypt", "decrypt"]);
}

async function seal(data, secret, salt) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new TextEncoder().encode(JSON.stringify(data));
  const cipher = await crypto.subtle.encrypt({name:"AES-GCM", iv}, secret, body);
  const bytes = new Uint8Array(28 + cipher.byteLength);
  bytes.set(salt);
  bytes.set(iv, 16);
  bytes.set(new Uint8Array(cipher), 28);
  return bytes;
}

function gate() {
  const creating = !record && !el("backup").files.length;
  el("heading").textContent = creating ? "初次使用 · 新建本机档案" : record ? "档案已锁定" : "恢复加密备份";
  el("enter").textContent = creating ? "创建并进入" : record ? "解锁进入" : "解密并恢复到本机";
  el("restore").hidden = !!record;
  el("repeat").hidden = !creating;
  el("confirm").required = creating;
  el("password").autocomplete = creating ? "new-password" : "current-password";
  el("password").placeholder = creating ? "至少 12 位，请使用独立长密码" : "输入原密码";
  el("gate").hidden = false;
}

function lock() {
  generation++;
  clearTimeout(timer);
  key = null;
  plans = [];
  dirty = false;
  el("desk").hidden = true;
  document.querySelector("details").open = false;
  clearPasswords();
  el("plans").replaceChildren();
  for (const id of ["files","title","notes","password","confirm","backup"]) el(id).value = "";
  gate();
  tell("");
}

function activity() {
  clearTimeout(timer);
  if (key) timer = setTimeout(lock, 300000);
}

function changed() {
  dirty = true;
  tell("有未保存的修改，请点击「加密保存」。");
}

function draw() {
  const list = el("plans");
  list.replaceChildren();
  if (!plans.length) list.textContent = "还没有图纸，请从本机添加。";
  plans.forEach(({name, src}, i) => {
    const figure = document.createElement("figure");
    const frame = document.createElement("div");
    const img = new Image();
    img.alt = name;
    img.src = src;
    img.onclick = () => img.classList.toggle("large");
    const bar = document.createElement("div");
    bar.className = "bar";
    bar.textContent = name + " · 点击图纸缩放";
    const remove = document.createElement("button");
    remove.textContent = "移除";
    remove.onclick = () => {
      if (!busy && confirm("移除这张图纸？加密保存后生效。")) {
        plans.splice(i, 1);
        changed();
        draw();
      }
    };
    frame.append(img);
    bar.append(remove);
    figure.append(frame, bar);
    list.append(figure);
  });
}

async function run(task, error) {
  if (busy) return;
  busy = true;
  const token = generation;
  const controls = document.querySelectorAll("input,textarea,button:not(#lock)");
  controls.forEach(item => item.disabled = true);
  try {
    await task(() => token === generation);
  } catch {
    if (token === generation) tell(error);
  } finally {
    busy = false;
    controls.forEach(item => item.disabled = false);
  }
}

el("backup").onchange = () => { gate(); tell(""); };
el("gate").onsubmit = event => {
  event.preventDefault();
  const file = el("backup").files[0];
  const password = el("password").value;
  if (!record && !file && (password.trim().length < 12 || password !== el("confirm").value)) {
    tell("请设置至少 12 位密码，并确保两次输入一致。");
    return;
  }
  el("password").value = el("confirm").value = "";
  run(async current => {
    tell("正在处理本机档案…");
    if (file && file.size > 32 * 1024 * 1024) throw Error();
    let bytes = record?.bytes || (file && new Uint8Array(await file.arrayBuffer()));
    const salt = bytes ? bytes.slice(0,16) : crypto.getRandomValues(new Uint8Array(16));
    const secret = await derive(password, salt);
    let data = {title:"", notes:"", plans:[]};
    if (bytes) {
      const plain = await crypto.subtle.decrypt({name:"AES-GCM", iv:bytes.slice(16,28)},
        secret, bytes.subarray(28));
      data = JSON.parse(new TextDecoder().decode(plain));
      if (typeof data.title !== "string" || typeof data.notes !== "string" ||
          !data.plans.every(p => typeof p.name === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(p.src))) throw Error();
    } else {
      bytes = await seal(data, secret, salt);
    }
    if (!current()) return;
    if (!record) record = await store(bytes);
    if (!current()) { gate(); return; }
    key = secret;
    plans = data.plans;
    el("title").value = data.title;
    el("notes").value = data.notes;
    el("backup").value = "";
    el("gate").hidden = true;
    el("desk").hidden = false;
    draw();
    activity();
    tell("");
  }, "无法打开档案，请检查密码、备份文件或浏览器存储权限。");
};

el("files").onchange = event => {
  const files = Array.from(event.target.files);
  event.target.value = "";
  if (!files.length) return;
  const size = [...plans,...files].reduce((total, item) => total + item.size, 0);
  if (size > limit) return tell("图纸合计不能超过 20 MB。");
  run(async current => {
    const added = [];
    for (const file of files) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw Error();
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = src;
      await image.decode();
      if (!current()) return;
      added.push({name:file.name, size:file.size, src});
    }
    plans.push(...added);
    draw();
    changed();
  }, "无法读取图纸，请选择有效的 PNG、JPEG 或 WebP 图片。");
};

el("save").onclick = () => run(async current => {
  tell("正在加密…");
  const data = {title:el("title").value, notes:el("notes").value, plans};
  const bytes = await seal(data, key, record.bytes.slice(0,16));
  if (!current()) return;
  record = await store(bytes, record.revision);
  if (!current()) return;
  dirty = false;
  tell("已加密保存到当前浏览器。");
}, "保存失败。请检查可用空间或其他标签页的修改。");

el("export").onclick = () => {
  if (dirty) return tell("请先保存修改，再导出备份。");
  const link = document.createElement("a");
  link.download = "家庭小筑.shj";
  link.href = URL.createObjectURL(new Blob([record.bytes]));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
};
el("title").oninput = el("notes").oninput = changed;
el("lock").onclick = () => {
  if (!dirty || confirm("锁定会丢弃未保存的修改，继续吗？")) lock();
};
for (const event of ["pointerdown","keydown","scroll","input"]) {
  document.addEventListener(event, activity, {capture:true, passive:true});
}
window.addEventListener("pagehide", lock);
window.addEventListener("beforeunload", event => {
  if (dirty) { event.preventDefault(); event.returnValue = ""; }
});
async function start() {
  try {
    if (!crypto.subtle) throw Error();
    record = await readVault();
    lock();
  } catch {
    tell("无法使用本机加密存储，请通过 HTTPS 打开并允许网站存储数据。");
  }
}
start();

function clearPasswords() {
  for (const id of ["oldPass", "newPass", "repeatPass"]) el(id).value = "";
}

el("change").onclick = () => {
  if (dirty) return tell("请先保存修改，再更新密码。");
  const next = el("newPass").value;
  if (next.trim().length < 12 || next !== el("repeatPass").value) {
    return tell("请设置至少 12 位新密码，两次输入需一致。");
  }
  const previous = el("oldPass").value;
  clearPasswords();
  run(async current => {
    const {bytes, revision} = record;
    const oldKey = await derive(previous, bytes.slice(0,16));
    const plain = await crypto.subtle.decrypt({name:"AES-GCM", iv:bytes.slice(16,28)},
      oldKey, bytes.subarray(28));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const secret = await derive(next, salt);
    const encrypted = await seal(JSON.parse(new TextDecoder().decode(plain)), secret, salt);
    if (!current()) return;
    record = await store(encrypted, revision);
    if (!current()) return;
    key = secret;
    document.querySelector("details").open = false;
    tell("密码已更新，请重新导出备份。");
  }, "密码更新失败，请核对当前密码及浏览器存储。");
};
