import {mkdir, readFile, writeFile, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await mkdir('site/assets/chapters',{recursive:true});
for(const file of ['family.css','family-feishu.js','family-reader.js','life-stages.js','family-albums.js','family-albums.css','family-onedrive.js','drive-index.js','album-data.js','family-rooms.js','couple-stage.js','couple-art.js','couple-proposal.js','family-calendar.js','lunar-years.js','family-reminders.js',
  'homecoming.css','homecoming.js','commute.js','assets/shanghai.webp','family-directions.js','amap-status.js','home-routes.js','place-points.js','home-scroll.js','carriage.js',
  'assets/home-jiuhua.webp','assets/home-wolong.webp','assets/scroll-away.webp',
  'assets/spring.webp','assets/autumn.webp','assets/summer.webp', ...['01','06','08'].map(id=>'assets/chapters/chapter-'+id+'.webp')])
  await copyFile('../'+file,'site/'+file);
const html=await readFile('../family.html','utf8');
await writeFile('site/family.html',html.replace('href="./"','href="https://wygng.github.io/"'));
const js=await readFile('../family.js','utf8');
if(!js.includes('const cloud = false;')) throw Error('Cloud mode marker missing');
await writeFile('site/family.js',js.replace('const cloud = false;','const cloud = true;'));
