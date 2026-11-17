// Gallery Home against mocked public Tizen APIs only; never connects to a TV.
import assert from 'node:assert/strict';
import {openPreview} from './browser.mjs';
const p=await openPreview({publicFonts:true});
const state=page=>page.evaluate(()=>FrameCinema.state());
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:8000,polling:50});
try {
 const page=await p.browser.newPage();
 await page.addInitScript(()=>{
  window.calls=[];window.pending=null;
  window.tizen={application:{launch:(id,ok,fail)=>{calls.push(id);window.pending={ok,fail};}},
   systeminfo:{getPropertyValue:(_key,ok)=>ok({connected:[{type:'HDMI',number:2}],disconnected:[]})},
   tvwindow:{setSource:(src,ok)=>{calls.push(src.number);ok(src);}}};
 });
 await page.goto(p.baseURL+'/home/?gallery=tv');
 await wait(page,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
 assert.equal((await state(page)).mode,'rest');
 // Rest: the first arrow only wakes; the selection does not move.
 const before=(await state(page)).selected;
 await page.keyboard.press('ArrowRight');
 assert.equal((await state(page)).mode,'awake');
 assert.equal((await state(page)).selected,before);
 // Browsing changes the selection; the painting follows after the dwell.
 await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');
 await wait(page,()=>FrameCinema.state().selected==='xbox');
 // Xbox: HDMI 2 then the viewer; the loader stays up after success until Home is hidden.
 await page.keyboard.press('Enter');
 assert.deepEqual(await page.evaluate(()=>calls),[2,'org.tizen.tv-viewer']);
 assert.equal((await state(page)).active,true);
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>calls.length),2,'duplicate OK is ignored while opening');
 await page.evaluate(()=>pending.ok());
 assert.equal((await state(page)).active,true,'success keeps the opening screen');
 // Back returns to the wall.
 await page.keyboard.press('Escape');
 await wait(page,()=>!FrameCinema.state().active);
 await wait(page,()=>FrameCinema.state().mode==='awake');
 // A failed launch is reported on the opening screen, not as a separate message view.
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>calls.at(-1)),'com.samsung.tv.airplay-app-2');
 await page.evaluate(()=>pending.fail({message:'Synthetic denied launch'}));
 assert.equal((await state(page)).active,true);
 assert.match(await page.locator('.g-lv').textContent(),/Couldn/);
 assert.notEqual(await page.evaluate(()=>ShoreQA.state().view),'message');
 await wait(page,()=>!FrameCinema.state().active);
 // The packaged file entry point activates the gallery without a URL flag.
 await page.goto('file://'+process.cwd()+'/app/index.html');
 await wait(page,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
 console.log('Live gallery: packaged entry, rest/wake, HDMI 2/viewer, duplicate suppression, stay-until-hidden, Back, inline error passed.');
} finally {await p.close();}
