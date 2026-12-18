import {crypt,reply} from "./vault-tools.mjs";
import {drivingRoute} from "./amap-route.mjs";

const slot="amap-web-v1";

// The deployment secret always wins. Never copy a credential into a book.
export async function routeKey(env){
  if(env.AMAP_WEB_SERVICE_KEY)return env.AMAP_WEB_SERVICE_KEY;
  const sealed=await env.DRIVE_STORE?.get(slot);
  return sealed ? crypt(env.DATA_KEY,slot,sealed,true) : null;
}

// Called only after the owner, private repo and same-origin checks.
export async function setRouteKey(req,env){
  if(req.method!=="POST")return reply({},405);
  if(!env.DRIVE_STORE || env.AMAP_WEB_SERVICE_KEY)return reply({},409);
  if(req.headers.get("Content-Type")?.split(";")[0]!=="application/json")return reply({},415);
  if(+req.headers.get("Content-Length")>128)return reply({},413);
  const text=await req.text();
  if(text.length>128)return reply({},413);
  let body;
  try{body=JSON.parse(text)}catch{return reply({},400)}
  if(body?.action==="status")return reply({enabled:!!await routeKey(env)});
  if(body?.action==="remove"){
    await env.DRIVE_STORE.delete(slot);
    return reply({enabled:false});
  }
  if(body?.action!=="save" || typeof body.key!=="string" || !/^[a-z0-9]{32}$/i.test(body.key))
    return reply({issue:"auth-key"});
  // Public landmarks only. Never test a new credential with the owner's address.
  const {issue}=await drivingRoute(body.key,[[121.4737,31.2304],[121.4901,31.2401]]);
  if(issue)return reply({issue});
  await env.DRIVE_STORE.put(slot,await crypt(env.DATA_KEY,slot,body.key));
  return reply({enabled:true});
}
