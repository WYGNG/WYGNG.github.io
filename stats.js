"use strict";
(function(){
  const get=id=>document.getElementById(id);
  const view=get("totalViews"),visitors=get("totalBrowsers");
  const counted="shanhai-counted-v1";
  let visits=null,first=false;
  try{
    visits=(Number(localStorage.getItem("shanhai-local-visits"))||0)+1;
    localStorage.setItem("shanhai-local-visits",String(visits));
    first=localStorage.getItem(counted)!=="1";
  }catch{}
  get("localVisits").textContent=visits===null?"不可用":visits;
  function records(){
    get("localRecords").textContent=Object.values(events).reduce((n,a)=>n+(Array.isArray(a)?a.length:0),0);
  }
  records();
  setInterval(records,5000);

  // The public site sends one bit, never a visitor ID, search or local journal.
  const live=location.origin==="https://wygng.github.io";
  const count=live && !navigator.globalPrivacyControl && navigator.doNotTrack!=="1";
  async function load(){
    try{
      if(!live)throw Error();
      const res=await fetch("https://yugang-family.yugang.workers.dev/site-stats",{
        cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",
        signal:AbortSignal.timeout(8000),...(count?{method:"POST",body:first?"1":"0"}:{})
      });
      if(!res.ok)throw Error();
      const {views,browsers,since}=await res.json();
      if(![views,browsers].every(n=>Number.isSafeInteger(n) && n>=0))throw Error();
      if(count && first)try{localStorage.setItem(counted,"1")}catch{}
      view.textContent=views.toLocaleString("zh-CN");
      visitors.textContent=browsers.toLocaleString("zh-CN");
      get("countPeriod").textContent=(since?"自 "+since+" 起 · ":"")+"访客按浏览器估算";
    }catch{
      // Retain the two local figures if the public counter is unreachable.
      for(const el of [view,visitors])el.parentElement.hidden=true;
      get("countPeriod").textContent=live?"全站统计暂未连接":"本地预览";
    }
  }
  load();
})();
