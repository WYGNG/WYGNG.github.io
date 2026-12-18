import test from "node:test";
import assert from "node:assert/strict";
import {directoryInfo,matchDirectories,filterDirectories,folderLabel} from "../drive-index.js";
const dir=(...names)=>directoryInfo(names.map(name=>({name})));
test("match dates with titles, keep original names, reject partial dates, different titles and ambiguous candidates",()=>{
  const rows=[dir("2024_0229 湖 畔"),dir("2024-02-29山间"),dir("旧名"),dir("甲","同名"),dir("乙","同名"),dir("2024_0301 春天")];
  const records=["湖畔","山间","新名","同名","缺题","春天"].map((title,id)=>({id,title,day:id===5?"2024":"2024-02-29"}));
  records[2].folder="旧名";
  const matches=matchDirectories(records,rows);
  assert.equal(matches.size,3);
  for(const n of [0,1,2])assert.equal(matches.get(n),rows[n]);
  assert.equal(matchDirectories([...records,records[0]],rows).has(0),false);
  assert.equal(matchDirectories(records,[...rows,dir("甲","20240229 湖畔")]).has(0),false);
  assert.equal(folderLabel("2023_0229春").day,"");
});
test("nested folders inherit year, match across paths and filter video without mutation",()=>{
  const rows=[dir("2023_1001秋","湖","桥"),dir("2024_0101冬"),dir("未分类")];
  rows[0].videos=1;
  assert.deepEqual(filterDirectories(rows,{type:"video",query:"桥 秋",year:"2023"}),[rows[0]]);
  assert.equal(filterDirectories(rows,{query:"2024-01-01"})[0],rows[1]);
  assert.equal(filterDirectories(rows,{year:"other"})[0],rows[2]);
  assert.equal(filterDirectories(rows)[0],rows[1]);
});
