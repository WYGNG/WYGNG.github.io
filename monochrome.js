// Load in the head so a remembered preference applies before the first paint.
(() => {
  const key = "shanhai-mono";
  const root = document.documentElement;
  const theme = document.querySelector('meta[name="theme-color"]');
  const color = theme?.content;
  const url = new URL(location.href);
  const incoming = url.searchParams.get("mono");
  const valid = value => value === "1" || value === "0";

  function apply(value, remember = false) {
    if (valid(value)) root.dataset.mono = value;
    else delete root.dataset.mono;
    if (remember) {
      try { localStorage.setItem(key, value); } catch {}
    }
    const on = value === "1";
    if (theme) theme.content = on ? "#333333" : color;
    for (const button of document.querySelectorAll("[data-mono-switch]")) {
      button.textContent = on ? "彩色" : "黑白";
      button.title = (on ? "恢复彩色" : "切换黑白") + "（B）";
      button.setAttribute("aria-pressed", String(on));
    }
    const back = document.getElementById("returnHome");
    if (back) back.href = withDisplayMode(back.href);
  }

  // Pages and the family site have separate browser storage.
  function withDisplayMode(href) {
    const next = new URL(href, location.href);
    if (valid(root.dataset.mono)) next.searchParams.set("mono", root.dataset.mono);
    else next.searchParams.delete("mono");
    return next.href;
  }
  window.withDisplayMode = withDisplayMode;
  function restore() {
    try { apply(localStorage.getItem(key)); } catch {}
  }
  if (valid(incoming)) {
    apply(incoming,true);
    url.searchParams.delete("mono");
    history.replaceState(history.state,"",url);
  } else restore();

  const toggle = () => apply(root.dataset.mono === "1" ? "0" : "1",true);
  document.addEventListener("DOMContentLoaded",()=>{
    apply(root.dataset.mono);
    for (const button of document.querySelectorAll("[data-mono-switch]")) {
      button.addEventListener("click",toggle);
    }
  });
  document.addEventListener("keydown",e=>{
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        (e.key!=="b" && e.key!=="B") || e.target.isContentEditable ||
        e.target.closest?.("input, textarea, select, [role=textbox]")) return;
    e.preventDefault();
    if (!e.repeat) toggle();
  });
  window.addEventListener("storage",e=>{ if (e.key===key || e.key===null) restore(); });
  window.addEventListener("pageshow",e=>{ if (e.persisted) restore(); });
})();
