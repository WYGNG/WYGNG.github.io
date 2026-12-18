import worker from './worker.mjs';

const ORIGIN = 'https://yugang-family.yugang.workers.dev';
const key = () => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
const headers = {
  'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
  'Content-Security-Policy':"default-src 'none'; form-action https://github.com; frame-ancestors 'none'; base-uri 'none'",
  'Referrer-Policy':'no-referrer', 'X-Content-Type-Options':'nosniff'
};
function page(body,status=200,cookie) {
  const response = new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>灯火可亲</title><h1>灯火可亲</h1>'+body,{status,headers});
  if (cookie) response.headers.set('Set-Cookie',cookie);
  return response;
}
function setup() {
  const state = crypto.randomUUID();
  const manifest = {
    name:'Yugang-Family-'+state.slice(0,8), url:ORIGIN, public:false,
    redirect_url:ORIGIN+'/setup/callback', callback_urls:[ORIGIN+'/auth/callback'],
    setup_url:ORIGIN+'/family.html', hook_attributes:{url:ORIGIN+'/webhook',active:false},
    default_permissions:{contents:'write'}, default_events:[]
  };
  return page('<p>仅限 WYGNG 首次配置。确认创建私人 GitHub App 后，安装时只勾选 WYGNG-private。</p>'+
    '<form method="post" action="https://github.com/settings/apps/new?state='+state+'">'+
    '<input type="hidden" name="manifest" value=\''+JSON.stringify(manifest)+'\'>'+
    '<button>在 GitHub 创建私人应用</button></form>',200,
    '__Host-register='+state+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=600');
}
function install(slug) {
  return page('<p>仅在 WYGNG-private 安装一次。已安装可直接登录。</p>'+
    '<p><a href="https://github.com/apps/'+slug+'/installations/new">选择私库并安装</a></p>'+
    '<a href="/auth/login">GitHub 登录</a>',200,
    '__Host-register=; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
}

// Public statistics use a separate object ID. The outer worker constructs a
// fresh request with no visitor headers, URL parameters or family credentials.
const publicSite="https://wygng.github.io";
const counterPath="/site-stats";
async function publicStats(request,env) {
  if(request.headers.get("Origin")!==publicSite || request.headers.has("cookie") ||
     request.headers.has("authorization"))return new Response(null,{status:403});
  const post=request.method==="POST";
  if(!post && request.method!=="GET")return new Response(null,{status:405});
  if(post && (request.headers.get("content-type")?.split(";")[0]!=="text/plain" ||
     request.headers.get("content-length")!=="1"))return new Response(null,{status:400});
  const bit=post?await request.text():"";
  if(post && bit!=="0" && bit!=="1")return new Response(null,{status:400});
  const stub=env.VAULT.get(env.VAULT.idFromName("public-visits-v1"));
  const clean=new Request(ORIGIN+counterPath,post?{method:"POST",body:bit}:undefined);
  return stub.fetch(clean);
}
async function totals(request,storage) {
  const post=request.method==="POST";
  const first=post && (await request.text())==="1";
  const counts=await storage.transaction(async tx=>{
    const data=await tx.get("totals") || {views:0,browsers:0,since:null};
    if(post){
      data.views++;
      if(first)data.browsers++;
      data.since??=new Date(Date.now()+8*3600000).toISOString().slice(0,10);
      await tx.put("totals",data);
    }
    return data;
  });
  return Response.json(counts,{headers:{"Access-Control-Allow-Origin":publicSite,
    "Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Vary":"Origin"}});
}

// Only the family instance can access the persistent configuration.
// Its HTTP interface never returns the stored keys or GitHub credentials.
export class FamilyVault {
  constructor(ctx,env={}) {
    this.storage=ctx.storage;
    this.amapKey=env.AMAP_WEB_SERVICE_KEY;
  }
  async fetch(request) {
    const {pathname,searchParams,origin}=new URL(request.url);
    if (origin!==ORIGIN) return page('地址错误',403);
    if(pathname===counterPath)return totals(request,this.storage);
    const config=await this.storage.get('config');
    if (config) {
      if (pathname==='/setup' || pathname==='/setup/callback') return install(config.slug);
      return worker.fetch(request,{...config,ORIGIN,AMAP_WEB_SERVICE_KEY:this.amapKey,DRIVE_STORE:this.storage});
    }
    if (request.method!=='GET') return page('服务尚未启用',503);
    if (pathname==='/' || pathname==='/setup' || pathname==='/auth/login') return setup();
    if (pathname!=='/setup/callback') return page('服务尚未启用',503);
    const state=searchParams.get('state');
    const code=searchParams.get('code');
    const cookie=request.headers.get('cookie')?.split(/;\s*/).includes('__Host-register='+state);
    if (!cookie || !state || !/^[a-f0-9-]{36}$/.test(state) || !code || !/^[\w-]+$/.test(code))
      return page('授权已失效，请回到首页重试。',403);
    const response=await fetch('https://api.github.com/app-manifests/'+code+'/conversions',{
      method:'POST',redirect:'manual',headers:{Accept:'application/vnd.github+json','User-Agent':'yugang-family'}
    });
    if (!response.ok) return page('GitHub 未完成注册。',403);
    const app=await response.json();
    if (app.owner?.id!==36793022 || app.slug!=='yugang-family-'+state.slice(0,8) ||
        app.external_url!==ORIGIN && app.external_url!==ORIGIN+'/' ||
        !app.client_id || !app.client_secret) return page('应用或账号不匹配。',403);
    const record={slug:app.slug,CLIENT_ID:app.client_id,CLIENT_SECRET:app.client_secret,
      DATA_KEY:key(),SESSION_KEY:key()};
    // Another registration may have finished while GitHub was responding.
    const saved=await this.storage.transaction(async tx=>{
      if (await tx.get('config')) return false;
      await tx.put('config',record);
      return true;
    });
    return saved ? install(app.slug) : page('已完成注册。请返回首页。',409);
  }
}

export default {async fetch(request,env) {
  const {origin,pathname}=new URL(request.url);
  if (origin!==ORIGIN) return page('地址错误',403);
  if(pathname===counterPath)return publicStats(request,env);
  if (pathname==='/' || pathname==='/setup' || pathname==='/setup/callback' ||
      pathname.startsWith('/auth/') || pathname.startsWith('/api/')) {
    try { return await env.VAULT.get(env.VAULT.idFromName('family')).fetch(request); }
    catch { return page('服务暂时不可用。',503); }
  }
  return worker.fetch(request,{ASSETS:env.ASSETS,ORIGIN});
}};
