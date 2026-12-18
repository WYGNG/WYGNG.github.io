// Calendar labels describe folders. A year or a month must stay at its original precision.
export const albumId=/^L[0-9]{4}$/;
export const photoLimit=12;
export const photoBytes=6*1024*1024;
export const albumFields={title:150,day:10,category:40,tags:200,note:5000};

export function validAlbumDate(day) {
  if (typeof day!=="string" || !/^[1-9]\d{3}(-\d{2}(-\d{2})?)?$/.test(day)) return false;
  if (day.length===4) return true;
  if (day.length===7) return Number(day.slice(5))>=1 && Number(day.slice(5))<=12;
  const value=new Date(day+"T00:00:00Z");
  return Number.isFinite(value.getTime()) && value.toISOString().slice(0,10)===day;
}

export function validEntry(row) {
  return !!row && Object.entries(albumFields).every(([field,max])=>
    typeof row[field]==="string" && row[field].length<=max) &&
    !!row.title.trim() && !!row.category.trim() && validAlbumDate(row.day);
}

export function validAlbumIndex(index) {
  if (!Array.isArray(index?.entries) || !Array.isArray(index.stories)) return false;
  const ids=new Set();
  for (const row of index.entries) {
    if (!validEntry(row) || typeof row.id!=="string" || !albumId.test(row.id) || ids.has(row.id)) return false;
    ids.add(row.id);
  }
  return index.stories.every(story=>typeof story?.title==="string" && typeof story.body==="string" &&
    Array.isArray(story.ids) && story.ids.every(id=>ids.has(id)));
}

// Only editable fields cross the write boundary. Existing IDs, file references,
// original folder names and the imported narratives belong to the server.
export function editAlbum(index,id,changes) {
  if (!validEntry(changes) || !Object.keys(changes).every(k=>Object.hasOwn(albumFields,k))) return null;
  const rows=index.entries;
  let row=rows.find(item=>item.id===id);
  if (id===null) {
    const next=rows.reduce((n,item)=>Math.max(n,Number(item.id.slice(1))),0)+1;
    if (next>9999) return null;
    row={id:"L"+String(next).padStart(4,"0")};
    rows.push(row);
  } else if (!row) return null;
  else if (row.title!==changes.title && !row.folder) row.folder=row.title;
  for (const key of Object.keys(albumFields)) row[key]=changes[key].trim();
  return row.id;
}

export function selectAlbums(index,{year="",category="",query="",story=null,photos=null,period=null}={}) {
  const words=query.trim().toLowerCase().split(/\s+/);
  const ids=story ? new Set(story.ids) : null;
  return index.entries.filter(row=>{
    if (period && (+row.day.slice(0,4)<period[0] || +row.day.slice(0,4)>period[1])) return false;
    if (year && row.day.slice(0,4)!==year) return false;
    if (category && row.category!==category) return false;
    if (ids && !ids.has(row.id)) return false;
    if (photos && !photos.has(row.id)) return false;
    const text=[row.id,row.day,row.title,row.folder,row.category,row.tags,row.note].join(" ").toLowerCase();
    return words.every(word=>text.includes(word));
  }).sort((a,b)=>Number(b.day.slice(0,4))-Number(a.day.slice(0,4)));
}
