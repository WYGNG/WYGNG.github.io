import {monthLengths} from "./lunar-years.js";

// All date arithmetic uses whole civil days. Only the instant "now" needs UTC+8.
const dayMs=86400000;
const iso=ms=>new Date(ms).toISOString().slice(0,10);
const yearOf=date=>Number(date.slice(0,4));
export function beijing(now=Date.now()) {
  const local=now+8*3600000;
  return {today:iso(local),untilMidnight:dayMs-local%dayMs};
}

let cursor=Date.parse("1900-01-31");
const months=monthLengths.flatMap((letters,i)=>{
  let month=0;
  return [...letters].map(letter=>{
    const length=letter.toUpperCase()==="L"?30:29;
    const leap=letter===letter.toLowerCase();
    if (!leap) month++;
    const start=cursor;
    cursor+=length*dayMs;
    return {year:i+1900,month,leap,start,end:cursor};
  });
});
export function lunarDate(date) {
  const ms=Date.parse(date);
  const found=months.find(m=>ms>=m.start && ms<m.end);
  if (!found) throw RangeError("日期超出农历表范围");
  const {year,month,leap,start}=found;
  return {year,month,leap,day:1+(ms-start)/dayMs};
}
export function lunarLabel({month,day,leap=false}) {
  const digits="一二三四五六七八九十";
  const d=day===30?"三十":day===20?"二十":["初","十","廿"][Math.floor((day-1)/10)]+digits[(day-1)%10];
  return (leap?"闰":"")+"正二三四五六七八九十冬腊"[month-1]+"月"+d;
}
function lunarTime(year,month,day) {
  const entry=months.find(m=>m.year===year && m.month===month && !m.leap);
  if (!entry || day<1 || day>30) throw RangeError("请核对农历日期");
  // A birthday on the 30th falls on the final day in a short month.
  return Math.min(entry.start+(day-1)*dayMs,entry.end-dayMs);
}
function solarTime(year,month,day) {
  return Math.min(Date.UTC(year,month-1,day),Date.UTC(year,month,0));
}
export function anniversary(day,today,lunar=false) {
  const [year,month,date]=day.split("-").map(Number);
  const now=Date.parse(today);
  const onYear=y=>(lunar?lunarTime:solarTime)(y,month,date);
  const current=lunar?lunarDate(today).year:yearOf(today);
  const start=onYear(year);
  const nextYear=Math.max(year,current+Number(onYear(current)<now));
  const next=onYear(nextYear);
  return {
    days:(now-start)/dayMs,
    age:current-year-Number(onYear(current)>now),
    until:(next-now)/dayMs,
    next:iso(next)
  };
}

export function occasion(item,today) {
  const birthday=item.kind.startsWith("birthday");
  // The two fixed records predate calendar metadata in the encrypted journal.
  const lunar=item.kind==="birthdayRight" || item.calendar==="lunar";
  const [year,month,day]=item.day.split("-").map(Number);
  const original=lunar?"农历 "+year+"年"+lunarLabel({month,day}):"公历 "+item.day.replaceAll("-",".");
  const relation=item.relation || ({birthdayLeft:"本人",birthdayRight:"妻子"})[item.kind];
  return {...item,...anniversary(item.day,today,lunar),original,lunar,relation,birthday,
    group:birthday?"生日":"纪念日"};
}

function sunday(year,month,n) {
  const first=Date.UTC(year,month-1,1);
  const offset=(7-new Date(first).getUTCDay())%7;
  return first+(offset+7*(n-1))*dayMs;
}
export function reminders(items,today) {
  const events=items.map(row=>occasion(row,today));
  const now=Date.parse(today);
  function festival(title,original,year,onYear) {
    const when=onYear(year)<now?onYear(year+1):onYear(year);
    events.push({title,group:"节日",original,next:iso(when),until:(when-now)/dayMs});
  }
  festival("母亲节","每年五月第二个星期日",yearOf(today),y=>sunday(y,5,2));
  festival("父亲节","每年六月第三个星期日",yearOf(today),y=>sunday(y,6,3));
  festival("七夕","农历七月初七",lunarDate(today).year,y=>lunarTime(y,7,7));
  return events.sort((a,b)=>a.until-b.until);
}
