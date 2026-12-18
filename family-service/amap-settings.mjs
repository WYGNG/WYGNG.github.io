import {crypt,reply} from "./vault-tools.mjs";
import {drivingRoute} from "./amap-route.mjs";

const slot="amap-web-v1";
const isKey=key=>typeof key==="string" && /^[a-z0-9]{32}$/i.test(key);
const seal=(env,key)=>crypt(env.DATA_KEY,slot,{key});
const probe=key=>drivingRoute(key,[[121.4737,31.2304],[121.4901,31.2401]]);

// A deployment secret takes precedence. Upgrade the old string setting once
// from the owner's encrypted transfer. A subsequent change or explicit removal
// (including a concurrent one) must always win over a late import.
export async function routeKey(env,readTransfer){
  if(env.AMAP_WEB_SERVICE_KEY)return env.AMAP_WEB_SERVICE_KEY;
  const store=env.DRIVE_STORE;
  if(!store)return null;
  const raw=await store.get(slot);
  const value=raw && await crypt(env.DATA_KEY,slot,raw,true);
  if(value && typeof value==="object")return value.key;
  if(!readTransfer)return value || null;
  const transfer=await readTransfer();
  if(!transfer)return value || null;
  if(!isKey(transfer.key) || transfer.origin!==env.ORIGIN)throw Error("route configuration");
  const encrypted=await seal(env,transfer.key);
  const updated=await store.transaction(async tx=>{
    if(await tx.get(slot)!==raw)return false;
    await tx.put(slot,encrypted);
    return true;
  });
  return updated ? transfer.key : routeKey(env);
}

// Called only after the owner, private repo and same-origin checks.
export async function setRouteKey(req,env,readTransfer){
  if(req.method!=="POST")return reply({},405);
  if(req.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reply({},415);
  if(+req.headers.get("Content-Length")>128)return reply({},413);
  const text=await req.text();
  if(text.length>128)return reply({},413);
  let body;
  try{body=JSON.parse(text)}catch{return reply({},400)}
  if(body?.action==="status")return reply({enabled:!!(await routeKey(env,readTransfer))});
  if(!env.DRIVE_STORE || env.AMAP_WEB_SERVICE_KEY)return reply({},409);
  if(body?.action==="remove"){
    await env.DRIVE_STORE.put(slot,await seal(env,null));
    return reply({enabled:false});
  }
  if(body?.action!=="save" || !isKey(body.key))return reply({issue:"auth-key"});
  const {issue}=await probe(body.key);
  if(issue)return reply({issue});
  await env.DRIVE_STORE.put(slot,await seal(env,body.key));
  return reply({enabled:true});
}
