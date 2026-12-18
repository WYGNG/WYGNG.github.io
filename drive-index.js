// Pure in-memory operations. Never send an archive title to OneDrive.
const normalize=value=>String(value||"").normalize("NFKC").trim().toLowerCase();
const compact=value=>normalize(value).replace(/\s+/gu,"");

export function folderLabel(name) {
  const raw=String(name||"").normalize("NFKC").trim();
  const year=raw.match(/^(?:19|20)\d{2}(?!\d{5})/)?.[0]||"";
  const date=raw.match(/^((?:19|20)\d{2})[_. -]?(\d{2})[_. -]?(\d{2})(?!\d)[\s._-]*(.*)$/u);
  if (date) {
    const day=date.slice(1,4).join("-");
    const stamp=Date.parse(day+"T00:00:00Z");
    if (Number.isFinite(stamp) && new Date(stamp).toISOString().slice(0,10)===day) {
      return {year:date[1],day,title:date[4]||raw};
    }
  }
  return {year,day:"",title:raw};
}

function unique(rows,key) {
  const map=new Map();
  for (const row of rows) {
    const k=key(row);
    if (k) map.set(k,map.has(k)?null:row);
  }
  return map;
}

export function matchDirectories(entries,folders) {
  const matches=new Map(),used=new Set();
  function link(left,right) {
    for (const [key,entry] of left) {
      const folder=right.get(key);
      if (!entry || !folder || matches.has(entry.id) || used.has(folder)) continue;
      matches.set(entry.id,folder);
      used.add(folder);
    }
  }
  const original=e=>e.folder||e.title;
  // A unique literal name still works for pre-existing, undated folders.
  link(unique(entries,e=>normalize(original(e))),unique(folders,f=>normalize(f.name)));
  // No inference from date alone, order, partial dates or substring similarity.
  const key=(day,title)=>day?.length===10 && compact(title) ? day+"|"+compact(title) : "";
  link(unique(entries,e=>key(e.day,original(e))),unique(folders,f=>{
    const {day,title}=folderLabel(f.name);
    return key(day,title);
  }));
  return matches;
}

export function directoryInfo(path,counts={}) {
  const leaf=path.at(-1);
  const label=folderLabel(leaf.name);
  const year=label.year||path.map(f=>folderLabel(f.name).year).find(Boolean)||"";
  return {...leaf,...label,year,path,...counts};
}

export function filterDirectories(rows,{year="",query="",type=""}={}) {
  const terms=normalize(query).split(/\s+/u);
  return rows.filter(f=>{
    if (year && (f.year||"other")!==year) return false;
    if (type==="video" && !f.videos || type==="photo" && !f.photos) return false;
    const text=normalize(f.day+" "+f.path.map(p=>p.name).join(" / "));
    return terms.every(t=>text.includes(t));
  }).sort((a,b)=>(b.day||b.year).localeCompare(a.day||a.year));
}
