import {chromium} from 'playwright';
import {readdir} from 'node:fs/promises';
import path from 'node:path';
const browser=await chromium.launch();
try {const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
 for(const file of await readdir('app/assets/cinema')) {
  if(!file.endsWith('.svg') || file.includes('-icon')) continue;
  await page.goto('file://'+path.resolve('app/assets/cinema',file));
  await page.screenshot({path:path.resolve('app/assets/cinema',file.replace('.svg','.jpg')),type:'jpeg',quality:91});
 }
} finally {await browser.close();}
