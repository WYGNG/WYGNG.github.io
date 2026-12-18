// Run locally so the browser callbacks and the credentials stay on the owner's computer.
import {spawnSync} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createInterface} from 'node:readline/promises';
import {originFor} from './setup.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const subdomain = 'yugang';
const origin = originFor(subdomain);
const config = join(homedir(),'.yugang-family','secrets.json');
function run(program,args) {
  const result = spawnSync(program,args,{stdio:'inherit',
    shell:program==='npx' && process.platform==='win32'});
  if (result.status!==0) throw Error('上一步未成功，请检查终端提示。');
}
async function confirm(message) {
  const input = createInterface({input:process.stdin,output:process.stdout});
  try {
    if ((await input.question(message+' 输入 YES 继续，其他输入取消。\n')).trim()!=='YES')
      throw Error('已取消。');
  } finally { input.close(); }
}
async function start() {
  console.log('灯火可亲 · '+origin);
  run(process.execPath,['--test','setup.test.mjs','worker.test.mjs']);
  if (process.argv.includes('--check')) {
    await import('./build.mjs');
    return;
  }
  if (existsSync(config) && JSON.parse(readFileSync(config,'utf8')).ORIGIN!==origin)
    throw Error('本机已有其他服务的配置，请保留原密钥并检查域名。');
  console.log('请在浏览器授权 Cloudflare，选择拥有 yugang.workers.dev 的账号。');
  run('npx',['--yes','wrangler@4.173.1','login']);
  if (!existsSync(config)) {
    await confirm('请确认是首次部署，账号中没有同名 Worker 或已有加密卷册。如有旧档案，请取消并恢复原密钥。');
    run(process.execPath,['setup.mjs',subdomain]);
    if (!existsSync(config)) throw Error('注册未完成，请重试。');
  }
  console.log('请将此文件加密离线备份，切勿外发',config);
  await confirm('请确认 GitHub App 已仅安装到 WYGNG-private，已备份密钥，并准备部署到 '+origin+'。');
  run(process.execPath,['setup.mjs','--deploy']);
  const response = await fetch(origin+'/api/session',{redirect:'error',signal:AbortSignal.timeout(15000)});
  if (!response.ok || (await response.json()).remaining!==0)
    throw Error('部署命令已完成，尚未确认服务可用。请稍后访问上方地址检查。');
  console.log('服务已响应。请打开 '+origin+' 登录，保存一条测试记录并刷新验证。');
}
start().catch(error=>{
  console.error(error instanceof SyntaxError?'配置格式有误，请检查备份。':error.message);
  process.exitCode=1;
});
