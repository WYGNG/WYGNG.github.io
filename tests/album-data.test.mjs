import test from "node:test";
import assert from "node:assert/strict";
import {validAlbumDate,validAlbumIndex,selectAlbums,editAlbum} from "../album-data.js";

const sample={day:"2004",category:"示例",title:"试拍",tags:"胶片",note:""};
function makeIndex() {
  return {preface:"source metadata",entries:[
    {id:"L0001",...sample},
    {id:"L0002",...sample,day:"2010-04",category:"风景",title:"山景"},
    {id:"L0003",...sample,day:"2010-04-21"},
    {id:"L0004",...sample,day:"2010-04-21"}
  ],stories:[{title:"示例专题",body:"一段话",ids:["L0001","L0004"]}]};
}
test("Album dates preserve the given precision; never fabricate dates or normalize invalid dates",()=>{
  for (const d of ["2024","2024-02","2024-02-29"]) assert.equal(validAlbumDate(d),true);
  for (const d of [null,2001,"200","2030-00","2030-13","2010-1","2023-02-29","2030-03-00","2030-02-31","2030-02-03Z"])
    assert.equal(validAlbumDate(d),false);
});
test("Filters can combine topics, images, year, original names, notes and keywords without deduplication",()=>{
  const index=makeIndex();
  assert.ok(validAlbumIndex(index));
  assert.deepEqual(selectAlbums(index).map(x=>x.id),["L0002","L0003","L0004","L0001"]);
  const matching=selectAlbums(index,{story:index.stories[0],photos:new Set(["L0001","L0004"]),year:"2010",category:"示例",query:"胶片  L00"});
  assert.deepEqual(matching,[index.entries[3]]);
  assert.deepEqual(selectAlbums(index,{photos:new Set()}),[]);
  assert.equal(editAlbum(index,"L0001",{...sample,title:"初稿"}),"L0001");
  assert.equal(editAlbum(index,"L0001",{...sample,title:"新名",note:"旧时光"}),"L0001");
  assert.deepEqual(selectAlbums(index,{query:"旧时光 试拍"}),[index.entries[0]]);
  assert.equal(index.entries[0].folder,sample.title);
  assert.equal(editAlbum(index,null,sample),"L0005");
  assert.deepEqual(index.stories,makeIndex().stories);
  assert.equal(index.preface,makeIndex().preface);
  assert.ok(validAlbumIndex(index));
});
test("Reject orphan references, forbidden changes and duplicate IDs",()=>{
  const index=makeIndex();
  for (const patch of [{title:" "},{note:"x".repeat(5001)},{day:"2020-04-31"},{id:"L0001"},{folder:"malicious"},{category:""}])
    assert.equal(editAlbum(index,null,{...sample,...patch}),null);
  assert.equal(editAlbum(index,"L0987",sample),null);
  assert.deepEqual(index,makeIndex());
  index.entries[2].id=index.entries[1].id;
  assert.ok(!validAlbumIndex(index));
  index.entries[2].id="L9999";
  assert.equal(editAlbum(index,null,sample),null);
  index.stories[0].ids.push("L0003");
  assert.ok(!validAlbumIndex(index));
});

test("按卷筛选支持同年交接、仅记得年份和同一天多册",()=>{
  const index=makeIndex();
  assert.deepEqual(selectAlbums(index,{period:[2004,2009]}).map(x=>x.id),["L0001"]);
  assert.equal(selectAlbums(index,{period:[2009,2010]}).length,3);
  assert.equal(selectAlbums(index,{period:[2010,2012],category:"示例"}).length,2);
  assert.equal(selectAlbums(index,{period:[2010,2012],year:"2004"}).length,0);
  assert.equal(index.entries[0].day,"2004");
});
