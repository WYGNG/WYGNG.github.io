"use strict";
const el = id => document.getElementById(id);
const tell = text => { el("message").textContent = text; };
const limit = 20 * 1024 * 1024;
let db, record, key, pending, plans = [], timer, generation = 0, dirty = false, busy = false;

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
function store(bytes, revision, device = record?.device) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction("vault", "readwrite");
    const vault = tx.objectStore("vault");
    const check = vault.get(1);
    check.onsuccess = () => {
      if (check.result?.revision !== revision) return tx.abort();
      vault.put({bytes, device, revision: (revision || 0) + 1}, 1);
    };
    tx.onabort = reject;
    tx.oncomplete = () => resolve({bytes, device, revision: (revision || 0) + 1});
  });
}

// .shj v1: 16-byte salt, 12-byte nonce, authenticated ciphertext including tag.
async function derive(password, salt, extractable = false) {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(password),
    "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", iterations:600000, salt},
    raw, {name:"AES-GCM", length:256}, extractable, ["encrypt", "decrypt"]);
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

function lock() {
  generation++;
  clearTimeout(timer);
  key = pending = null;
  plans = [];
  dirty = false;
  el("desk").hidden = el("restore").hidden = true;
  el("plans").replaceChildren();
  for (const id of ["files","title","notes","first","second","factors","backup","archivePass"]) el(id).value = "";
  el("gate").hidden = false;
  tell("");
}

function activity() {
  clearTimeout(timer);
  if (key || pending) timer = setTimeout(lock, 300000);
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

// The product is public. Only the ordered pair derives the device wrapping key.
const product = el("product").textContent;
function fillPair(text) {
  const parts = text.trim().split(/\s+/);
  if (parts.length !== 2 || !parts.every(n => /^[1-9]\d{99}$/.test(n))) return false;
  [el("first").value, el("second").value] = parts;
  tell("");
  return true;
}

for (const id of ["first", "second"]) {
  el(id).onpaste = event => {
    if (fillPair(event.clipboardData.getData("text"))) event.preventDefault();
  };
}
el("factors").onchange = event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  el("first").value = el("second").value = "";
  run(async current => {
    if (file.size > 1024) throw Error();
    const text = await file.text();
    if (current() && !fillPair(text)) throw Error();
  }, "请选择包含两个 100 位质数的文本文件。");
};

async function wrappingKey(answer, salt) {
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(answer),
    "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", hash:"SHA-256", iterations:600000, salt},
    raw, {name:"AES-KW", length:256}, false, ["wrapKey","unwrapKey"]);
}

async function decrypt(bytes, secret) {
  return crypto.subtle.decrypt({name:"AES-GCM", iv:bytes.slice(16,28)},
    secret, bytes.subarray(28));
}

async function openArchive(bytes, secret, current, device) {
  const plain = await decrypt(bytes, secret);
  if (!current()) return;
  const data = JSON.parse(new TextDecoder().decode(plain));
  if (typeof data.title !== "string" || typeof data.notes !== "string" ||
      !data.plans.every(p => typeof p.name === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(p.src))) throw Error();
  if (device) record = await store(bytes, record?.revision, device);
  if (!current()) return;
  key = secret;
  plans = data.plans;
  el("title").value = data.title;
  el("notes").value = data.notes;
  el("gate").hidden = el("restore").hidden = true;
  el("desk").hidden = false;
  draw();
  activity();
  tell("");
}

el("gate").onsubmit = event => {
  event.preventDefault();
  const pair = [el("first").value, el("second").value].sort();
  el("first").value = el("second").value = "";
  if (!pair.every(n => /^[1-9]\d{99}$/.test(n)) ||
      BigInt(pair[0]) * BigInt(pair[1]) !== BigInt(product)) {
    return tell("质数不匹配，请重试。");
  }
  run(async current => {
    tell("正在验证…");
    // Old bindings must be renewed with the archive password. Keep the ciphertext.
    const device = record?.device?.product === product ? record.device : null;
    const salt = device?.salt || crypto.getRandomValues(new Uint8Array(16));
    const wrapper = await wrappingKey(pair.join(":"), salt);
    if (!current()) return;
    if (device) {
      const secret = await crypto.subtle.unwrapKey("raw", device.wrapped, wrapper,
        "AES-KW", "AES-GCM", false, ["encrypt","decrypt"]);
      return openArchive(record.bytes, secret, current);
    }
    pending = {salt, wrapper};
    el("gate").hidden = true;
    el("restore").hidden = false;
    el("pick").hidden = !!record;
    el("backup").required = !record;
    activity();
    tell("");
  }, "验证失败，请重试。");
};

el("cancel").onclick = lock;
el("restore").onsubmit = event => {
  event.preventDefault();
  const password = el("archivePass").value;
  el("archivePass").value = "";
  const file = el("backup").files[0];
  if (!pending) return;
  run(async current => {
    if (file && file.size > 32 * 1024 * 1024) throw Error();
    const bytes = record?.bytes || new Uint8Array(await file.arrayBuffer());
    const secret = await derive(password, bytes.slice(0,16), true);
    if (!current()) return;
    const {salt, wrapper} = pending;
    const wrapped = await crypto.subtle.wrapKey("raw", secret, wrapper, "AES-KW");
    if (!current()) return;
    await openArchive(bytes, secret, current, {salt, wrapped, product});
    pending = null;
    el("backup").value = "";
  }, "无法绑定，请核对备份和原档案密码。");
};

el("forget").onclick = () => {
  if (dirty) return tell("请先保存修改。");
  if (!confirm("解除后仍保留本机档案，下次需要原档案密码。确认解除？")) return;
  run(async () => {
    record = await store(record.bytes, record.revision, null);
    lock();
  }, "解除失败，请刷新后重试。");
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
