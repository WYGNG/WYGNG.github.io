// Run on the owner's own computer. This listener is never deployed.
import {randomBytes} from 'node:crypto';
import {createServer} from 'node:http';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const folder = join(homedir(), '.yugang-family');
const file = join(folder, 'secrets.json');
const key = () => randomBytes(32).toString('base64');

export function originFor(subdomain) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain || ''))
    throw Error('只填个人 workers.dev 子域名前缀。');
  return 'https://yugang-family.' + subdomain + '.workers.dev';
}

export async function register(origin, destination, exchange = fetch) {
  const state = randomBytes(32).toString('hex');
  let host, used = false;
  const server = createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, {
        'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store',
        'Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'none'; form-action https://github.com; frame-ancestors 'none'"
      });
      res.end('<!doctype html><meta charset="utf-8"><title>灯火可亲</title><h1>灯火可亲</h1>' + body);
    };
    if (used || req.method !== 'GET' || req.headers.host !== host || !req.url.startsWith('/'))
      return send(403,'请求已失效。');
    const url = new URL('http://' + host + req.url);
    if (url.pathname === '/' + state) {
      const manifest = {
        name:'Yugang-Family-' + state.slice(0,8), url:origin, public:false,
        redirect_url:'http://' + host + '/callback', callback_urls:[origin + '/auth/callback'],
        hook_attributes:{url:origin+'/webhook',active:false}, default_permissions:{contents:'write'}, default_events:[]
      };
      return send(200,'<p>请用 WYGNG 账号创建私人 GitHub App。安装时仅选择 WYGNG-private。</p>' +
        '<form method="post" action="https://github.com/settings/apps/new?state=' + state + '">' +
        '<input type="hidden" name="manifest" value=\'' + JSON.stringify(manifest) + '\'>' +
        '<button>前往 GitHub 确认创建</button></form>');
    }
    const code = url.searchParams.get('code');
    if (url.pathname !== '/callback' || url.searchParams.get('state') !== state ||
        !code || !/^[\w-]+$/.test(code)) return send(403,'无效请求。');
    used = true;
    server.close();
    try {
      const response = await exchange('https://api.github.com/app-manifests/' + code + '/conversions', {
        method:'POST', redirect:'error', headers:{Accept:'application/vnd.github+json','User-Agent':'yugang-family-setup'},
        signal:AbortSignal.timeout(30000)
      });
      if (!response.ok) throw Error();
      const app = await response.json();
      if (app.owner?.id !== 36793022 || !app.client_id || !app.client_secret ||
          app.slug !== 'yugang-family-' + state.slice(0,8)) throw Error();
      await writeFile(destination, JSON.stringify({
        ORIGIN:origin, CLIENT_ID:app.client_id, CLIENT_SECRET:app.client_secret,
        SESSION_KEY:key(), DATA_KEY:key()
      }), {mode:0o600,flag:'wx'});
      send(200,'<p>配置已保存到本机。请仅勾选 WYGNG-private，安装后回到终端。</p>' +
        '<a href="https://github.com/apps/' + app.slug + '/installations/new">安装到指定私库</a>');
    } catch {
      process.exitCode = 1;
      send(500,'配置未完成。请检查 GitHub 账号、网络及本机配置文件。已有配置不会被覆盖。');
    }
  });
  await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
  host = '127.0.0.1:' + server.address().port;
  const timer = setTimeout(()=>server.close(), 600000);
  server.once('close',()=>clearTimeout(timer));
  return {server, url:'http://' + host + '/' + state};
}

async function main() {
  if (process.argv[2] === '--deploy') {
    const config = JSON.parse(await readFile(file,'utf8'));
    if (originFor(config.ORIGIN.split('.')[1]) !== config.ORIGIN ||
        !config.CLIENT_ID || !config.CLIENT_SECRET || config.SESSION_KEY === config.DATA_KEY ||
        ![config.SESSION_KEY,config.DATA_KEY].every(s=>Buffer.from(s,'base64').length===32))
      throw Error('配置不完整。');
    await import('./build.mjs');
    const result = spawnSync('npx',['--yes','wrangler@4.173.1','deploy','--secrets-file',process.platform==='win32' ? '"'+file+'"' : file],
      {stdio:'inherit',shell:process.platform==='win32'});
    if (result.status !== 0) throw Error('部署失败，请检查 Wrangler 授权。');
    console.log('请核对部署地址并测试登录',config.ORIGIN);
    return;
  }
  const origin = originFor(process.argv[2]);
  await mkdir(folder,{recursive:true,mode:0o700});
  if (existsSync(file)) throw Error('本机已有配置，已停止重新注册。');
  const {url} = await register(origin,file);
  console.log('十分钟内在本机浏览器打开，仅限本人使用',url);
  console.log('完成安装后，请将此文件离线安全备份，切勿上传或发送',file);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(()=>{ console.error('操作未完成。请检查子域名、已有配置和账号授权，勿删除密钥。'); process.exitCode=1; });
