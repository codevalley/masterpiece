// Mock public Tizen APIs only; never connects to a TV.
import assert from 'node:assert/strict';
import {openPreview} from './browser.mjs';
const p=await openPreview({publicFonts:true});
try {
 const page=await p.browser.newPage();
 await page.addInitScript(()=>{
  window.calls=[];window.pending=null;
  window.tizen={application:{launch:(id,ok,fail)=>{calls.push(id);window.pending={ok,fail};}},
   systeminfo:{getPropertyValue:(_key,ok)=>ok({connected:[{type:'HDMI',number:2}],disconnected:[]})},
   tvwindow:{setSource:(src,ok)=>{calls.push(src.number);ok(src);}}};
 });
 await page.goto(p.baseURL+'/home/?cinema=tv');
 await page.waitForFunction(()=>window.FrameCinema && document.querySelector('.c-card'));
 assert.equal(await page.locator('.c-preview').isVisible(),false);
 await page.keyboard.press('Enter');
 assert.deepEqual(await page.evaluate(()=>calls),[2,'org.tizen.tv-viewer']);
 assert.equal(await page.evaluate(()=>FrameCinema.state().active),true);
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>calls.length),2);
 await page.evaluate(()=>pending.ok());
 assert.equal(await page.evaluate(()=>FrameCinema.state().active),false);
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>calls.at(-1)),'com.samsung.tv.airplay-app-2');
 await page.evaluate(()=>pending.fail({message:'Synthetic denied launch'}));
 assert.equal(await page.evaluate(()=>FrameCinema.state().active),false);
 assert.equal(await page.evaluate(()=>ShoreQA.state().view),'message');
 await page.keyboard.press('Escape');
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>calls.at(-1)),'org.tizen.netflix-app');
 await page.waitForFunction(()=>!FrameCinema.state().active,{},{timeout:20000,polling:100});
 assert.equal(await page.evaluate(()=>ShoreQA.state().view),'message');
 // The exact packaged file entry point activates the design without a URL flag.
 await page.goto('file://'+process.cwd()+'/app/index.html');
 await page.waitForFunction(()=>window.FrameCinema && document.querySelector('.c-card'));
 assert.equal(await page.locator('.c-preview').isVisible(),false);
 console.log('Live cinema: packaged entry, HDMI 2/viewer, AirPlay, Netflix, duplicate suppression, success, error and timeout passed.');
} finally {await p.close();}
