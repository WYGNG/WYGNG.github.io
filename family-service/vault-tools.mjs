const encoder = new TextEncoder();
const decoder = new TextDecoder();
const random = n => crypto.getRandomValues(new Uint8Array(n));
function base64(bytes) {
  if (bytes.toBase64) return bytes.toBase64();
  let s="";
  for(let i=0;i<bytes.length;i+=8192) s+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(s);
}
function unbase(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const raw=atob(s);
  const bytes=new Uint8Array(raw.length);
  for (let i=0;i<raw.length;i++) bytes[i]=raw.charCodeAt(i);
  return bytes;
}
const url64 = b=>base64(b).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
async function crypt(secret, purpose, value, decrypt=false) {
  const key = await crypto.subtle.importKey("raw",unbase(secret),"AES-GCM",false,["encrypt","decrypt"]);
  const bytes = decrypt ? unbase(value) : encoder.encode(JSON.stringify(value));
  const iv = decrypt ? bytes.slice(0,12) : random(12);
  const params = {name:"AES-GCM",iv,additionalData:encoder.encode(purpose)};
  if(decrypt) return JSON.parse(decoder.decode(await crypto.subtle.decrypt(params,key,bytes.subarray(12))));
  const cipher = await crypto.subtle.encrypt(params,key,bytes);
  const result = new Uint8Array(12+cipher.byteLength);
  result.set(iv);result.set(new Uint8Array(cipher),12);
  return base64(result);
}
function cookie(name,value,seconds) {
  return "__Host-"+name+"="+value+"; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age="+seconds;
}
function getCookie(req,name) {
  const prefix="__Host-"+name+"=";
  return req.headers.get("Cookie")?.split(/;\s*/).find(s=>s.startsWith(prefix))?.slice(prefix.length);
}
const headers = {"Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY"};
const reply = (data,status=200)=>Response.json(data,{status,headers});
function redirect(location,...cookies) {
  const res = new Response(null,{status:303,headers:{...headers,location}});
  for(const c of cookies) res.headers.append("Set-Cookie",c);
  return res;
}

export {encoder,decoder,random,base64,unbase,url64,crypt,cookie,getCookie,headers,reply,redirect};
