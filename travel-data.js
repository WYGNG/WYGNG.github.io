// Dates are calendar labels. Never turn a year, a month or a holiday into a day.
export function period(entry, full=true) {
  const [year,month,day] = entry.date.split("-");
  const detail = entry.season || (month ? Number(month)+"月"+(day ? Number(day)+"日" : "") : "");
  const label = (full ? year+"年" : "")+detail;
  return [label,entry.note].filter(Boolean).join(" · ") || "年内";
}

function yearOf({date,season}) {
  if (!/^\d{4}(-\d{2}(-\d{2})?)?$/.test(date) || (season && date.length!==4))
    throw Error("请检查旅行日期格式");
  const [y,m,d] = date.split("-").map(Number);
  if ((date.length>=7 && (m<1 || m>12)) ||
      (date.length===10 && (d<1 || d>new Date(Date.UTC(y,m,0)).getUTCDate())))
    throw Error("请检查旅行日期");
  return y;
}

// Only complete dates imply a shared day. Keep partial dates in their supplied
// position within the year, and preserve each visit even when a city repeats.
function byDay(visits) {
  const days = new Map(), groups = [];
  for (const visit of visits) {
    const year = yearOf(visit);
    if (!visit.cities?.length) throw Error("旅行记录缺少城市");
    const precise = visit.date.length===10;
    if (precise && days.has(visit.date)) {
      days.get(visit.date).cities.push(...visit.cities);
    } else {
      const entry = {...visit,year,cities:[...visit.cities]};
      groups.push(entry);
      if (precise) days.set(entry.date,entry);
    }
  }
  return groups;
}

// Sort known days without assuming that a holiday or a year starts on Jan 1.
function orderYear(entries) {
  const precise=entries.filter(e=>e.date.length===10).sort((a,b)=>a.date.localeCompare(b.date));
  let i=0;
  return entries.map(e=>e.date.length===10 ? precise[i++] : e);
}

export function buildTravel(records, shapes) {
  const catalogue = new Map(), regions = new Map();
  for (const shape of shapes) {
    if (catalogue.has(shape.name)) throw Error("城市名称重复，请核对地图");
    catalogue.set(shape.name,shape);
    if (!regions.has(shape.region)) regions.set(shape.region,[]);
    regions.get(shape.region).push(shape);
  }
  const visits = byDay(records.visits);
  const homes = records.residences.map(r=>({...r,year:yearOf(r)}));
  const entries = [...visits,...homes];
  if (!entries.length) throw Error("暂无旅行记录");
  const start = Math.min(...entries.map(e=>e.year));
  const end = Math.max(...entries.map(e=>e.year));
  const years = Array.from({length:end-start+1},(_,i)=>({
    year:start+i,timeline:[],cities:new Set(),count:0,added:0,total:0
  }));
  const cities = new Map();
  function record(name,entry,resident) {
    const shape = catalogue.get(name);
    if (!shape) throw Error("未找到城市轮廓 · "+name);
    const row = years[entry.year-start];
    row.cities.add(name);
    if (!cities.has(name)) cities.set(name,{...shape,first:entry,visits:[],homes:[]});
    const city = cities.get(name);
    if (entry.date<city.first.date) city.first=entry;
    if (resident) city.homes.push(entry);
    else {
      city.visits.push(entry);
      row.count++;
    }
  }
  for (const entry of entries) years[entry.year-start].timeline.push(entry);
  for (const row of years) {
    row.timeline=orderYear(row.timeline);
    for (const entry of row.timeline) {
      if (entry.city) record(entry.city,entry,true);
      else for (const name of entry.cities) record(name,entry,false);
    }
  }
  for (const c of cities.values()) years[c.first.year-start].added++;
  let total=0, count=0;
  for (const row of years) {
    total+=row.added;
    row.total=total;
    count+=row.count;
  }
  const provinces = new Set([...cities.values()].map(c=>c.region));
  return {cities,regions,years,start,end,count,homes,provinces,amap:records.amap};
}

export function mapSelection(data, year, cumulative) {
  const row = year ? data.years[year-data.start] : null;
  const visible = [...data.cities.values()].filter(c =>
    !row || (cumulative ? c.first.year<=year : row.cities.has(c.name)));
  const grouped = new Map();
  for (const city of visible) {
    if (!grouped.has(city.region)) grouped.set(city.region,[]);
    grouped.get(city.region).push(city);
  }
  const provinces = Array.from(grouped,([name,cities])=>{
    const total = data.regions.get(name).length;
    return {name,cities,total,percent:cities.length/total*100};
  }).sort((a,b)=>b.cities.length-a.cities.length);
  return {row,visible,grouped,provinces};
}
