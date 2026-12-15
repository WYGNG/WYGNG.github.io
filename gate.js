"use strict";
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const leaf = '<div class="gate-leaf"><div class="gate-lacquer"><div class="gate-landscape"></div><div class="gate-ring"></div></div></div>';
  const gate = document.createElement("div");
  gate.className = "garden-gate";
  gate.setAttribute("aria-hidden","true");
  gate.innerHTML = '<div class="gate-destination">家庭小筑</div><div class="gate-light"></div>' +
    '<div class="gate-passage">' + leaf + leaf + '</div>';
  let exitTimer,cleanupTimer;

  function clearGate() {
    clearTimeout(exitTimer);
    clearTimeout(cleanupTimer);
    gate.remove();
  }

  // Panels render immediately behind the doors. Only the cross-origin login
  // needs a short delay, since it replaces the entire document.
  window.openGardenGate = (enter,leaving=false) => {
    if (gate.isConnected) return;
    if (reduce.matches || document.body.classList.contains("motion-off") || document.hidden) {
      enter?.();
      return;
    }
    gate.classList.toggle("gate-leaving",leaving);
    document.body.append(gate);
    if (getComputedStyle(gate).position!=="fixed") {
      clearGate();
      enter?.();
      return;
    }
    cleanupTimer = setTimeout(clearGate,leaving ? 3000 : 1200);
    if (leaving) exitTimer = setTimeout(enter,635);
    else enter?.();
  };

  gate.addEventListener("animationend",event=>{
    if (event.animationName==="gate-pass" && !gate.classList.contains("gate-leaving")) clearGate();
  });
  window.addEventListener("pagehide",clearGate);
  document.addEventListener("keydown",event=>{
    if (event.key==="Escape") clearGate();
  });
  document.getElementById("closePanel")?.addEventListener("click",clearGate);

  // The family shelf keeps its native hash links, including open-in-new-tab.
  document.getElementById("shelf")?.addEventListener("click",event=>{
    if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target.closest("a.volume,a.reminder-link")) window.openGardenGate();
  });
  if (!reduce.matches) {
    for (const art of ["hills","fret","ring","crane"]) new Image().src="assets/gate-"+art+".svg";
  }
})();
