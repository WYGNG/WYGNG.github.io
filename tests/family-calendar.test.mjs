import test from "node:test";
import assert from "node:assert/strict";
import {anniversary,beijing,lunarDate,lunarLabel,occasion,reminders} from "../family-calendar.js";

test("北京时间零点与浏览器本地时区无关",()=>{
  assert.deepEqual(beijing(Date.parse("2027-02-05T15:59:59.999Z")),{today:"2027-02-05",untilMidnight:1});
  assert.deepEqual(beijing(Date.parse("2027-02-05T16:00:00Z")),{today:"2027-02-06",untilMidnight:86400000});
  assert.equal(lunarLabel(lunarDate("2027-02-05")),"腊月廿九");
  assert.equal(lunarLabel(lunarDate("2027-02-06")),"正月初一");
});
test("农历生日可跨公历年，生日当天年龄更新，次日推算下次生日",()=>{
  const birthday={kind:"birthday",calendar:"lunar",day:"2001-12-01"};
  const before=occasion(birthday,"2026-12-31");
  assert.equal(before.next,"2027-01-08");
  assert.equal(before.until,8);
  assert.equal(before.age,24);
  const today=occasion(birthday,"2027-01-08");
  assert.equal(today.age,25);
  assert.equal(today.until,0);
  assert.equal(occasion(birthday,"2027-01-09").next,"2027-12-28");
});
test("闰六月不会让农历生日和七夕重复提醒",()=>{
  assert.equal(lunarLabel(lunarDate("2025-07-25")),"闰六月初一");
  assert.equal(anniversary("2000-06-01","2025-06-25",true).until,0);
  assert.equal(anniversary("2000-06-01","2025-06-26",true).next,"2026-07-14");
  assert.equal(reminders([],"2025-07-25")[0].next,"2025-08-29");
});
test("两心记的生日分别走公历和农历，恋爱与结婚仍按公历",()=>{
  const day="2000-07-07", today="2026-08-19";
  const rows=["birthdayRight","birthdayLeft","love","wedding"].map(kind=>({kind,day}));
  const events=reminders(rows,today);
  assert.deepEqual(events.filter(e=>e.until===0).map(e=>e.group),["生日","节日"]);
  assert.equal(events[0].original,"农历 2000年七月初七");
  for (const row of rows.slice(1)) assert.equal(occasion(row,today).next,"2027-07-07");
  assert.equal(anniversary("2024-02-28","2024-03-01").days,2);
  assert.equal(anniversary("2027-01-01","2025-01-01").until,730);
});
test("父亲节、母亲节按星期日顺序计算，七夕取非闰月",()=>{
  for (const [year,expected] of [
    [2026,["2026-05-10","2026-06-21","2026-08-19"]],
    [2027,["2027-05-09","2027-06-20","2027-08-08"]]
  ]) {
    const days=reminders([],year+"-01-01");
    assert.deepEqual(days.map(e=>e.title),["母亲节","父亲节","七夕"]);
    assert.deepEqual(days.map(e=>e.next),expected);
    for (const day of days) assert.equal(reminders([],day.next)[0].until,0);
  }
});
