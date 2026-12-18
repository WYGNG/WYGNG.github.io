import {beijing,lunarDate,lunarLabel,reminders} from "./family-calendar.js";

const weekday=day=>"周"+"日一二三四五六"[new Date(day).getUTCDay()];
function dateText(day) {
  const [y,m,d]=day.split("-").map(Number);
  return y+"年"+m+"月"+d+"日 "+weekday(day);
}
function add(parent,tag,text,cls) {
  const el=document.createElement(tag);
  if (cls) el.className=cls;
  if (text) el.textContent=text;
  parent.append(el);
  return el;
}
function countdown(parent,days) {
  if (days===0) add(parent,"strong","今天");
  else if (days===1) add(parent,"strong","明天");
  else {
    add(parent,"strong",String(days));
    parent.append(" 天后");
  }
}
function renderRow(list,event) {
  const row=add(list,"li","",event.until<=7?"soon":"");
  const date=add(row,"time");
  date.dateTime=event.next;
  add(date,"b",event.next.slice(5).replace("-","月")+"日");
  add(date,"span",event.next.slice(0,4)+" · "+weekday(event.next));
  const info=add(row,"div","","reminder-info");
  const title=add(info,"h3",event.title);
  if (event.group!=="纪念日") add(title,"span",event.relation || event.group);
  add(info,"small",event.original);
  if(event.birthday && event.days>=0){
    row.classList.add("with-lifetime");
    date.setAttribute("aria-label",dateText(event.next));
    const lived=add(row,"div","","life-days");
    add(lived,"small","已走过");
    add(lived,"strong",event.days.toLocaleString("zh-CN"));
    lived.append(" 天");
  }
  const right=add(row,"div","","reminder-count");
  countdown(right,event.until);
  if (event.birthday) add(right,"small",event.until?"将满 "+(event.age+1)+" 岁":"满 "+event.age+" 岁");
  if (event.group==="纪念日" && event.days>=0)
    add(right,"small",(event.age+Number(event.until>0))+" 周年");
}

export function mountReminders(host,items,birthdays=false) {
  const filters=["全部","生日","节日","纪念日"];
  let filter=birthdays?"生日":"全部",timer;
  const root=document.createElement("div");
  root.innerHTML=`
    <div class="reminder-cover">
      <div class="reminder-nav">
        <a href="#shelf">‹　灯火可亲</a>
        <div><time></time> <span></span></div>
      </div>
      <h2>岁时有约<small class="date-seal">提醒</small></h2>
      <div class="reminder-next" aria-live="polite"></div>
    </div>
    <div class="paper">
      <div class="reminder-filters" role="group" aria-label="按类别筛选"></div>
      <ol class="reminder-list" aria-label="下一次到来日期"></ol>
      <p class="reminder-note">按北京时间显示下一次公历日期。人生天数从出生当天的 0 天算起，农历生日按出生当年的非闰月换算。</p>
    </div>`;
  const menu=root.querySelector(".reminder-filters");
  const list=root.querySelector("ol");
  const next=root.querySelector(".reminder-next");
  const buttons=filters.map(name=>{
    const button=add(menu,"button",name);
    button.type="button";
    add(button,"span");
    button.onclick=()=>{ filter=name; render(); };
    return button;
  });
  function render() {
    const {today,untilMidnight}=beijing();
    const all=reminders(items,today);
    const choose=name=>name==="全部"?all:all.filter(e=>e.group===name);
    const shown=choose(filter);
    const current=root.querySelector(".reminder-nav time");
    current.dateTime=today;
    current.textContent=dateText(today);
    root.querySelector(".reminder-nav span").textContent="农历"+lunarLabel(lunarDate(today));
    buttons.forEach((button,i)=>{
      button.setAttribute("aria-pressed",String(filters[i]===filter));
      button.querySelector("span").textContent=choose(filters[i]).length;
    });
    next.replaceChildren();
    const first=shown[0];
    if (first) {
      const titles=shown.filter(e=>e.next===first.next).map(e=>e.birthday?e.title+"的生日":e.title);
      const label=add(next,"div");
      add(label,"small",first.until?(filter==="生日"?"下一位寿星":"最近的日子"):"就在今天");
      add(label,"h3",titles.join(" · "));
      add(label,"time",dateText(first.next)).dateTime=first.next;
      countdown(add(next,"div","","next-number"),first.until);
    }
    list.replaceChildren();
    for (const event of shown) renderRow(list,event);
    clearTimeout(timer);
    timer=setTimeout(render,untilMidnight+100);
  }
  function resume() { if (!document.hidden) render(); }
  render();
  host.replaceChildren(root);
  document.addEventListener("visibilitychange",resume);
  return ()=>{
    clearTimeout(timer);
    document.removeEventListener("visibilitychange",resume);
  };
}
