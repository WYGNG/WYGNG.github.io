import test from "node:test";
import assert from "node:assert/strict";
import {setImmediate as rendered} from "node:timers/promises";
import {mountWiki} from "../family-feishu.js";

// The directory must be usable before the user grants access to document bodies.
class Element {
  children=[];
  value="";
  constructor(tag){this.tag=tag}
  append(el){this.children.push(el)}
  replaceChildren(){this.children=[]}
  setAttribute(){}
  scrollIntoView(){}
  all(cls){return [this,...this.children.flatMap(el=>el.all(cls))].filter(el=>el.className===cls)}
}

for(const type of ["docx","sheet"])test(type+" titles stay on site and resume using the newly authorized Life path",async t=>{
  const root=new Element("div");
  globalThis.document={createElement:tag=>new Element(tag)};
  globalThis.scrollY=0;
  t.after(()=>{delete globalThis.document;delete globalThis.scrollY});
  const calls=[];
  const parent={type:"docx",title:"Folder",url:"https://my.feishu.cn/wiki/folder"};
  const children=["first","second"].map(id=>({type,title:"Same title",url:"https://my.feishu.cn/wiki/"+id}));
  t.mock.method(globalThis,"fetch",async(url,{body})=>{
    const {action,branch,ticket}=JSON.parse(body);
    calls.push([url,action,branch||ticket]);
    if(action==="read")return Response.json({issue:"busy"});
    if(action==="enableReader")return Response.json({reader:true,items:[{...parent,branch:"fresh"}]});
    if(!branch)return Response.json({reader:false,items:[{...parent,branch:"old"}]});
    return Response.json({reader:branch==="fresh",items:children.map((row,i)=>({...row,ticket:branch==="fresh"?"read"+i:null}))});
  });
  const dispose=mountWiki(root,()=>true,assert.fail);
  t.after(dispose);
  await rendered();
  root.all("wiki-row")[0].children.find(el=>el.textContent==="子目录 ›").onclick();
  await rendered();
  const row=root.all("wiki-row")[1];
  const title=row.all("wiki-title")[0];
  assert.equal(title.tag,"button");
  assert.equal(title.href,undefined);
  assert.equal(row.all("wiki-source")[0].href,children[1].url);
  assert.equal(calls.length,2);
  title.onclick();
  await rendered();
  assert.deepEqual(calls,[
    ["/api/feishu","open",undefined],["/api/feishu","open","old"],
    ["/api/feishu","enableReader",undefined],["/api/feishu","open","fresh"],
    ["/api/feishu","read","read1"]
  ]);
});
