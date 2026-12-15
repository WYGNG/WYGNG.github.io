// Civil dates prevent the browser's time zone and DST from changing the count.
export function civilDay(label) {
  const ms=Date.parse(label+"T00:00:00Z");
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0,10)!==label) return NaN;
  return ms/86400000;
}

export function daysSince(start,today) {
  const days=civilDay(today)-civilDay(start);
  return days>=0 ? days : null;
}

export function seasonOf(label) {
  return Math.floor(((Number(label.slice(5,7))+9)%12)/3);
}

// Never infer a day for trips recorded only by year, month or season.
export function travelMemories(data,today) {
  const past=data.years.flatMap(year=>year.timeline)
    .filter(row=>row.cities && row.date.length===10 && row.date.slice(0,4)<today.slice(0,4));
  const sameDay=past.filter(row=>row.date.slice(5)===today.slice(5));
  const month=past.filter(row=>row.date.slice(5,7)===today.slice(5,7));
  const choices=sameDay.length ? sameDay : month;
  return {entries:choices.reverse(),exact:!!sameDay.length};
}
