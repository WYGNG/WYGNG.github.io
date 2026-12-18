// Run in the operator's private environment after an explicit Azure CLI login.
// The only output file is a sealed envelope in the private checkout.
import {execFileSync} from "node:child_process";
import {readFile,writeFile,access} from "node:fs/promises";
import {resolve,join} from "node:path";
import {pathToFileURL} from "node:url";
import {base64,unbase,crypt} from "./vault-tools.mjs";

const origin="https://yugang-family.yugang.workers.dev";
const uuid=/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const registration={
  displayName:"Yugang Family Albums",
  signInAudience:"PersonalMicrosoftAccount",
  api:{requestedAccessTokenVersion:2},
  web:{redirectUris:[origin+"/auth/onedrive/callback"]},
  requiredResourceAccess:[{
    resourceAppId:"00000003-0000-0000-c000-000000000000",
    resourceAccess:[{id:"10465720-29dd-4523-a11a-6a75c743c9d9",type:"Scope"}] // Files.Read
  }]
};

export async function sealApp(receiver,app){
  const algorithm={name:"ECDH",namedCurve:"P-256"};
  const recipient=await crypto.subtle.importKey("raw",unbase(receiver.point),algorithm,false,[]);
  const sender=await crypto.subtle.generateKey(algorithm,true,["deriveBits"]);
  const shared=await crypto.subtle.deriveBits({name:"ECDH",public:recipient},sender.privateKey,256);
  const key=base64(new Uint8Array(await crypto.subtle.digest("SHA-256",shared)));
  const point=base64(new Uint8Array(await crypto.subtle.exportKey("raw",sender.publicKey)));
  const payload=await crypt(key,"onedrive-app-v1",app);
  return ["transfer1",point,receiver.wrapped,payload].join(".");
}

function graph(method,path,body){
  const args=["rest","--method",method,"--url","https://graph.microsoft.com/v1.0/applications"+path,
    "--output","json","--only-show-errors"];
  if(body)args.push("--body",JSON.stringify(body),"--headers","Content-Type=application/json");
  try {
    const result=execFileSync("az",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]});
    return JSON.parse(result);
  }catch{
    // Never propagate CLI output, HTTP bodies or generated credentials.
    throw Error("Microsoft Graph 操作未完成。请确认 Azure CLI 已登录到有应用注册权限的目录。");
  }
}

export async function prepare(dir,existing,call=graph){
  const target=join(dir,"albums","onedrive.enc");
  await access(join(dir,"albums"));
  const config=JSON.parse(await readFile(join(dir,"home","import.pub"),"utf8"));
  if(!config.wrapped || !config.point)throw Error("家庭接收公钥无效。");
  await crypto.subtle.importKey("raw",unbase(config.point),{name:"ECDH",namedCurve:"P-256"},false,[]);
  if(existing && !uuid.test(existing))throw Error("应用对象 ID 应为 UUID。");
  const present=await access(target).then(()=>true,()=>false);
  if(present && !existing)throw Error("已有加密配置。轮换凭据时请指定原应用对象 ID。");
  const app=existing ? call("get","/"+existing) : call("post","",registration);
  if(!uuid.test(app.id) || !uuid.test(app.appId) || app.displayName!==registration.displayName ||
      app.signInAudience!==registration.signInAudience ||
      app.web?.redirectUris?.length!==1 || app.web.redirectUris[0]!==registration.web.redirectUris[0])
    throw Error("请核对注册的应用、个人账号类型和回调地址。");
  const endDateTime=new Date(Date.now()+730*86400000).toISOString();
  const result=call("post","/"+app.id+"/addPassword",{passwordCredential:{displayName:"Family Worker",endDateTime}});
  if(!result.secretText)throw Error("未取得应用凭据，未写入配置。");
  const envelope=await sealApp(config,{origin,clientId:app.appId,clientSecret:result.secretText});
  await writeFile(target,envelope,{flag:existing?"w":"wx",mode:0o600});
  return endDateTime.slice(0,10);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    if(!process.argv[2])throw Error("请指定 WYGNG-private 的现有检出目录。");
    const dir=resolve(process.argv[2]);
    const remote=execFileSync("git",["-C",dir,"remote","get-url","origin"],{encoding:"utf8"}).trim();
    if(!/^https:\/\/github\.com\/WYGNG\/WYGNG-private(?:\.git)?$/i.test(remote))
      throw Error("只允许在指定的私人仓库中生成加密配置。");
    const until=await prepare(dir,process.argv[3]);
    console.log("已生成加密的应用配置，凭据到期日 "+until+"。");
  }catch(error){
    console.error(error.message.startsWith("Command failed")?"请检查本机仓库与登录状态。":error.message);
    process.exitCode=1;
  }
}
