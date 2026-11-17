// Gallery Home against mocked public Tizen APIs only; never connects to a TV.
import assert from 'node:assert/strict';
import {openPreview} from './browser.mjs';
const p=await openPreview({publicFonts:true});
const state=page=>page.evaluate(()=>FrameCinema.state());
const wait=(page,fn,arg)=>page.waitForFunction(fn,arg,{timeout:8000,polling:50});
const mocks=()=>{
  window.calls=[];window.pending=null;
  window.tizen={application:{launch:(id,ok,fail)=>{calls.push(id);window.pending={ok,fail};},
   getAppsInfo:ok=>setTimeout(()=>ok([{id:'AbCdEfGhIj.Crunchyroll',name:'Crunchyroll',show:true,iconPath:''}]),10)},
   systeminfo:{getPropertyValue:(_key,ok)=>ok({connected:[{type:'HDMI',number:2}],disconnected:[]})},
   tvwindow:{setSource:(src,ok)=>{calls.push(src.number);ok(src);}}};
};
const view=page=>page.evaluate(()=>ShoreQA.state().view);
async function fresh(clock,seed){
 const page=await p.browser.newPage();
 page.on('pageerror',e=>{throw e;});
 if(clock) await page.clock.install();
 await page.addInitScript(mocks);
 if(seed) await page.addInitScript(v=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('cleanframe.home.v1',v);sessionStorage.setItem('seeded','1');}},JSON.stringify(seed));
 await page.goto(p.baseURL+'/home/?gallery=tv');
 await wait(page,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
 return page;
}
try {
 const page=await fresh();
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
 // Covered: All apps open longer than the idle time; Back still closes it and the wall is awake again.
 {
  const pg=await fresh(true);
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  assert.equal(await view(pg),'apps');
  await pg.clock.fastForward(13000);
  await pg.keyboard.press('Escape');
  assert.equal(await view(pg),'home','Back closes All apps after the idle time');
  assert.equal((await state(pg)).mode,'awake','the wall wakes when uncovered');
  await pg.close();
 }
 // Samsung Home sits on the top bar (third), and the Home editor has no stale "Then scroll" break.
 {
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');
  assert.deepEqual(await pg.$$eval('.g-ut',e=>e.map(x=>x.textContent)),['Art Mode','All apps','Samsung Home','Settings']);
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  assert.equal(await pg.evaluate(()=>calls.at(-1)),'com.samsung.tv.csfs','Samsung Home launches csfs');
  await pg.evaluate(()=>{pending&&pending.ok();});
  await pg.evaluate(()=>ShoreQA.scene('editor'));
  assert.equal(await pg.evaluate(()=>ShoreQA.state().view),'editor');
  assert.equal(await pg.locator('.ed-order-break').evaluate(e=>e.classList.contains('is-on')),false,'no scroll break on the gallery');
  const ys=await pg.$$eval('.ed-home .er',rows=>rows.map(r=>new DOMMatrixReadOnly(getComputedStyle(r).transform).m42));
  assert.ok(ys.length>=6); assert.equal(ys[5]-ys[4],60,'row 6 sits directly under row 5 (gallery row pitch)');
  await pg.close();
 }
 // Paintings swap only once decoded; rapid browsing lands on the last selection's painting.
 {
  const ART={xbox:'xbox','com.samsung.tv.airplay-app-2':'airplay',netflix:'netflix',primevideo:'prime',appletv:'appletv','rJeHak5zRg.Spotify':'spotify',youtube:'youtube','EUKHUxrGQA.SonyLIV':'sonyliv','fiZNCxMH9Y.Hotstar':'hotstar'};
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');
  await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>typeof FrameCinema.state().swapMs==='number' && FrameCinema.state().art.shown===FrameCinema.state().art.requested && FrameCinema.state().art.requests>1);
  // Slow images: each selection's painting is requested while the previous one is still loading.
  // The first requested painting is the slowest, so it arrives after the newer ones and must not win.
  let n=0;
  await pg.route('**/assets/gallery/*.jpg',async r=>{const d=n++===0?2500:100;await new Promise(f=>setTimeout(f,d));await r.continue();});
  const before=(await state(pg)).art.requests;
  for(let i=0;i<3;i++){await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(320);}
  assert.equal((await state(pg)).art.requests,before+3,'each dwell asked for a painting');
  await wait(pg,()=>{const a=FrameCinema.state().art;return a.shown===a.requested;});
  await pg.waitForTimeout(3000);
  const sel=await pg.evaluate(()=>ShoreQA.state().selected), art=await pg.evaluate(()=>FrameCinema.state().art);
  assert.ok(art.shown.indexOf('/'+ART[sel]+'-')>=0,'the last selection is on the wall: '+sel+' '+art.shown);
  const top=await pg.$$eval('.g-art.is-on',els=>{const i=els.sort((a,b)=>b.style.zIndex-a.style.zIndex)[0].querySelector('img');return i?i.getAttribute('src'):'';});
  assert.ok(top.indexOf('/'+ART[sel]+'-')>=0,'top painting layer matches: '+top);
  await pg.close();
 }
 // The breathing mat: an even mat at rest (window 120..1800 x 120..960), today's window when awake.
 {
  const pg=await fresh();
  const geo=()=>pg.evaluate(()=>{const m=e=>new DOMMatrixReadOnly(getComputedStyle(e).transform);
   const art=[...document.querySelectorAll('.g-art.is-on')].sort((a,b)=>b.style.zIndex-a.style.zIndex)[0];
   return {scale:m(art).a,artY:m(art).m42,top:m(document.querySelector('.g-matc .s-t')).m42,left:m(document.querySelector('.g-matc .s-l')).m41,depthX:m(document.querySelector('.g-depth')).a};});
  await pg.waitForTimeout(800);
  let g=await geo();
  assert.ok(Math.abs(g.scale-.875)<.002 && Math.abs(g.artY)<.5,'rest art fills the even window: '+JSON.stringify(g));
  assert.equal(g.top,40,'top mat ends at 120 at rest'); assert.equal(g.left,-72,'left mat ends at 120 at rest');
  assert.ok(Math.abs(g.depthX-1680/1536)<.002,'shadowbox follows the rest window');
  await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(800);
  g=await geo();
  assert.ok(Math.abs(g.scale-.8)<.002 && Math.abs(g.artY+28)<.5,'awake art in today\'s window: '+JSON.stringify(g));
  assert.equal(g.top,0); assert.equal(g.left,0); assert.ok(Math.abs(g.depthX-1)<.002);
  await pg.close();
 }
 // Gallery settings: Clock, Mat and Depth are saved, survive a reload, and old or odd saves fall back to today's look.
 {
  const cls=pg=>pg.evaluate(()=>document.querySelector('.gallery').className);
  const pg=await fresh();
  assert.match(await cls(pg),/\bc-small\b/); assert.match(await cls(pg),/\bm-(warm|charcoal)\b/); assert.match(await cls(pg),/\bd-shadowbox\b/);
  await wait(pg,()=>ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.scene('settings'));
  assert.equal(await pg.evaluate(()=>ShoreQA.state().focusAction),'settings.group.clock','Clock is the first Settings row');
  assert.deepEqual(await pg.evaluate(()=>ShoreQA.actions().filter(a=>/^(settings\.(group\.|editor)|samsung\.)/.test(a))),['settings.group.clock','settings.group.mat','settings.group.depth','settings.editor','samsung.home','samsung.settings','samsung.inputs'],'the wall\'s own choices, Apps on Home, then the TV; no dock-era rows');
  for(const [g,a] of [['clock','choice.clock.gallery'],['mat','choice.mat.charcoal'],['depth','choice.depth.deep']]){
   await pg.evaluate(g=>ShoreQA.activate('settings.group.'+g),g);
   assert.equal(await pg.evaluate(()=>ShoreQA.state().settingsGroup),g);
   assert.ok(await pg.evaluate(a=>ShoreQA.activate(a),a),a);
   await pg.evaluate(()=>ShoreQA.activate('settings.back'));
  }
  assert.match(await pg.locator('.settings-group[data-id="mat"] .sg-v').textContent(),/Charcoal/);
  const look=await pg.evaluate(()=>JSON.parse(localStorage.getItem('cleanframe.home.v1')).look);
  assert.equal(look.clock,'gallery'); assert.equal(look.mat,'charcoal'); assert.equal(look.depth,'deep');
  await pg.reload(); await wait(pg,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
  const c=await cls(pg); assert.match(c,/\bc-gallery\b/); assert.match(c,/\bm-charcoal\b/); assert.match(c,/\bd-deep\b/);
  assert.match(await pg.locator('.g-gclock').textContent(),/\d{1,2}:\d{2} · (Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday) \d{1,2} [A-Z][a-z]+/);
  await pg.evaluate(()=>{localStorage.setItem('cleanframe.home.v1',JSON.stringify({version:2,look:{bg:'photo',mat:'neon',clock:7}}));});
  await pg.reload(); await wait(pg,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
  const d=await cls(pg); assert.match(d,/\bc-small\b/); assert.match(d,/\bd-shadowbox\b/);
  assert.equal(await pg.evaluate(()=>ShoreQA.state().look.mat),'warm','unknown mat falls back to warm');
  await pg.close();
 }
 // Themes match by app name; an app without paintings gets a calm generated stand-in, even if its icon is missing.
 {
  const errors=[];
  const pg=await fresh(false,{version:2,look:{bg:'photo'},dock:['xbox','Q.Flix','Y.Plain','X.Crunchy','Q1w2e3r4t5.CrunchyrollTV'],appRecords:[
   {id:'Q.Flix',appId:'Q.Flix',name:'Netflix',icon:''},{id:'X.Crunchy',appId:'X.Crunchy',name:'Crunchyroll: Anime & Drama',icon:''},{id:'Q1w2e3r4t5.CrunchyrollTV',appId:'Q1w2e3r4t5.CrunchyrollTV',name:'CR',icon:''},{id:'Y.Plain',appId:'Y.Plain',name:'Plain',icon:'/missing/plain-icon.png'}]});
  pg.on('pageerror',e=>errors.push(e));
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>FrameCinema.state().selected==='Q.Flix' && FrameCinema.state().art.shown);
  assert.match((await state(pg)).art.shown,/\/netflix-/,'an unknown id named Netflix gets the Netflix paintings');
  assert.equal((await state(pg)).standIn,false);
  await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>FrameCinema.state().selected==='Y.Plain' && FrameCinema.state().art.shown===null && FrameCinema.state().art.requests>2);
  assert.equal((await state(pg)).standIn,true);
  assert.equal(await pg.evaluate(()=>[...document.querySelectorAll('.g-art.is-on')].sort((a,b)=>b.style.zIndex-a.style.zIndex)[0].querySelectorAll('canvas').length),1,'stand-in canvas on the wall');
  await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>FrameCinema.state().selected==='X.Crunchy' && FrameCinema.state().art.shown);
  assert.match((await state(pg)).art.shown,/\/crunchyroll-(watercolour|gouache|impressionist|japanese)\.jpg$/,'Crunchyroll finds its paintings by name');
  assert.equal(await pg.evaluate(u=>fetch(u).then(r=>r.status),(await state(pg)).art.shown),200,'the painting ships with the app');
  await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>FrameCinema.state().selected==='Q1w2e3r4t5.CrunchyrollTV' && FrameCinema.state().art.shown);
  assert.match((await state(pg)).art.shown,/\/crunchyroll-/,'an app whose TV ID names Crunchyroll also finds the paintings');
  await pg.waitForTimeout(500);
  assert.deepEqual(errors,[]);
  await pg.close();
 }
 // Review fixes: the selected icon stays legible on charcoal; Settings > Gallery previews the wall; launching from All apps shows the opening screen.
 {
  const pg=await fresh(false,{version:2,look:{bg:'photo',mat:'charcoal'}});
  for(let i=0;i<5;i++) await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>FrameCinema.state().selected==='appletv');
  const lum=await pg.evaluate(()=>{const c=getComputedStyle(document.querySelector('.g-cell.is-sel .g-br')).backgroundColor.match(/\d+/g).map(Number);return (0.2126*c[0]+0.7152*c[1]+0.0722*c[2])/255;});
  assert.ok(lum>0.6,'selected icon is light on charcoal: '+lum);
  await wait(pg,()=>ShoreQA.ready());
  await pg.evaluate(()=>{ShoreQA.scene('settings');ShoreQA.activate('settings.group.mat');});
  assert.equal(await pg.evaluate(()=>document.querySelector('.home').classList.contains('cinematic')),true,'the Settings preview shows the wall, not the dock');
  assert.match(await pg.evaluate(()=>document.querySelector('.gallery').className),/\bis-rest\b/,'the preview shows the wall at rest (where the gallery clock lives)');
  await pg.evaluate(()=>ShoreQA.activate('choice.mat.warm'));
  await wait(pg,()=>/\bm-warm\b/.test(document.querySelector('.gallery').className));
  await pg.close();
 }
 {
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  await wait(pg,()=>ShoreQA.state().view==='apps' && ShoreQA.state().catalog.loaded);
  await pg.evaluate(()=>ShoreQA.activate(ShoreQA.actions().find(a=>/Crunchyroll/.test(a))));
  assert.equal(await view(pg),'home','launching from All apps returns to the wall');
  assert.equal((await state(pg)).active,true,'the opening screen is showing');
  assert.equal(await pg.evaluate(()=>calls.at(-1)),'AbCdEfGhIj.Crunchyroll');
  await pg.keyboard.press('Escape');
  await wait(pg,()=>!FrameCinema.state().active);
  await pg.close();
 }
 // The painting always stays under the mat, however many times it has been changed (the rest window crops it under the mat).
 {
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');
  for(let i=0;i<8;i++){await pg.keyboard.press(i<4?'ArrowRight':'ArrowLeft');await wait(pg,n=>FrameCinema.state().art.requests>n,i+1);}
  await pg.waitForTimeout(1200);
  const z=await pg.evaluate(()=>({mat:+getComputedStyle(document.querySelector('.g-mat')).zIndex,arts:[...document.querySelectorAll('.g-art')].map(a=>+getComputedStyle(a).zIndex)}));
  assert.ok(z.arts.every(a=>a<z.mat),'paintings stay below the mat: '+JSON.stringify(z));
  await pg.close();
 }
 // Going to rest: the icons and text leave quickly first, then the mat breathes out.
 {
  const pg=await fresh();
  const t=await pg.evaluate(()=>{const cs=s=>getComputedStyle(document.querySelector(s));
   const secs=v=>v.split(',').map(x=>parseFloat(x)*(x.trim().endsWith('ms')?0.001:1));
   return {idxDur:Math.max(...secs(cs('.g-idx').transitionDuration)),idxDelay:Math.max(...secs(cs('.g-idx').transitionDelay)),plDur:Math.max(...secs(cs('.g-plac').transitionDuration)),plDelay:Math.max(...secs(cs('.g-plac').transitionDelay)),
    slab:Math.min(...secs(cs('.g-slab').transitionDelay)),depth:Math.min(...secs(cs('.g-depth').transitionDelay))};});
  assert.ok(t.idxDur<=0.25 && t.idxDelay===0 && t.plDur<=0.25 && t.plDelay===0,'UI leaves within 250 ms, no delay: '+JSON.stringify(t));
  assert.ok(t.slab>=0.2 && t.depth>=0.2,'the mat waits until the UI has gone: '+JSON.stringify(t));
  await pg.keyboard.press('ArrowRight');
  assert.equal(await pg.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.g-slab')).transitionDelay)),0,'waking is immediate');
  await pg.close();
 }
 // Speed: the wall shows the prepared (decoded) image element itself, and quick presses start no image work until the pause.
 {
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>{const a=FrameCinema.state().art;return a.requests>1 && a.shown===a.requested;});
  const img=await pg.evaluate(()=>{const l=[...document.querySelectorAll('.g-art.is-on')].sort((a,b)=>b.style.zIndex-a.style.zIndex)[0].querySelector('img');return l?{done:l.complete,w:l.naturalWidth,src:l.getAttribute('src')}:null;});
  assert.ok(img && img.done && img.w===1920,'a decoded 1920px image is on the wall at swap time: '+JSON.stringify(img));
  await pg.waitForTimeout(1500);
  const count=()=>pg.evaluate(()=>performance.getEntriesByType('resource').filter(e=>/assets\/gallery\//.test(e.name)).length);
  const before=await count();
  for(let i=0;i<3;i++){await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(60);}
  assert.equal(await count(),before,'no paintings are fetched while the owner is still pressing');
  await pg.close();
 }
 // TV speed: no live CSS gradients over the wall. The picture light is drawn once on a canvas; night and veil are switched off while transparent.
 {
  const pg=await fresh();
  const l=await pg.evaluate(()=>{const cs=s=>getComputedStyle(document.querySelector(s));
   return {lightBg:cs('.g-light').backgroundImage,canvas:!!document.querySelector('.g-light canvas'),veil:cs('.g-lveil').visibility,night:cs('.g-night').visibility,nightOp:cs('.g-night').opacity};});
  assert.equal(l.lightBg,'none','no CSS gradient on the light layer'); assert.ok(l.canvas,'light drawn on a canvas');
  assert.equal(l.veil,'hidden','veil off at rest');
  if(+l.nightOp===0) assert.equal(l.night,'hidden','night off while transparent');
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');
  await pg.waitForTimeout(100);
  assert.equal(await pg.evaluate(()=>document.querySelector('.g-light').className.indexOf('is-dip')),-1,'no light dip on a painting change');
  await pg.close();
 }
 // A quick look at a neighbour whose painting hasn't arrived, then straight back: the wall keeps the painting it shows.
 {
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');
  await wait(pg,()=>{const a=FrameCinema.state().art;return a.requests>1 && a.shown===a.requested;});
  await pg.waitForTimeout(1500);
  await pg.route('**/assets/gallery/*.jpg',()=>{}); // new paintings never arrive
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowRight');await pg.waitForTimeout(400); // two over: past the prepared neighbours
  const before=await state(pg);
  assert.notEqual(before.art.requested,before.art.shown,'the neighbour\'s painting is still on its way');
  await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');await pg.waitForTimeout(1600);
  const after=await state(pg);
  assert.equal(after.art.shown,before.art.shown,'the shown painting stays');
  assert.equal(after.art.requests,before.art.requests,'no new style is requested for the app already on the wall');
  await pg.close();
 }
 // Mat colour changes fade: charcoal belongs to one of the two cross-fading mats, never switched in place.
 {
  const mats=pg=>pg.evaluate(()=>[...document.querySelectorAll('.g-matc')].map(m=>({on:m.style.opacity!=='0',charcoal:m.classList.contains('is-charcoal')})));
  const pg=await fresh(false,{version:2,look:{bg:'photo',mat:'charcoal'}});
  assert.deepEqual((await mats(pg)).filter(m=>m.on).map(m=>m.charcoal),[true],'a charcoal start shows a charcoal mat at once');
  await pg.close();
  const p2=await fresh();
  await wait(p2,()=>ShoreQA.ready());
  const before=await mats(p2);
  await p2.evaluate(()=>{ShoreQA.scene('settings');ShoreQA.activate('settings.group.mat');ShoreQA.activate('choice.mat.charcoal');});
  await wait(p2,()=>/\bm-charcoal\b/.test(document.querySelector('.gallery').className));
  const after=await mats(p2);
  assert.deepEqual(after.filter(m=>m.on).map(m=>m.charcoal),[true],'the charcoal mat fades in');
  assert.deepEqual(after.filter(m=>!m.on).map(m=>m.charcoal),[false],'the warm mat fades out');
  assert.notDeepEqual(after.map(m=>m.on),before.map(m=>m.on),'the two mats swapped');
  await p2.close();
 }
 // Phase 2 — the paper: sheets under the gallery sit on the wall's mat colour with gallery type; messages are a centred card.
 {
  const bg=pg=>pg.evaluate(()=>getComputedStyle(document.querySelector('.sheet')).backgroundColor);
  const pg=await fresh();
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  await wait(pg,()=>ShoreQA.state().view==='apps');
  assert.equal(await bg(pg),'rgb(228, 222, 210)','warm paper');
  assert.deepEqual(await pg.evaluate(()=>['.sheet-bg','.sheet-veil'].map(s=>getComputedStyle(document.querySelector(s)).visibility)),['hidden','hidden']);
  assert.match(await pg.evaluate(()=>getComputedStyle(document.querySelector('.s-title')).fontFamily),/GalleryDisplay/);
  assert.equal(await pg.locator('.s-kicker').textContent(),'The collection');
  await wait(pg,()=>ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.look({mat:'charcoal'}));
  await wait(pg,()=>getComputedStyle(document.querySelector('.sheet')).backgroundColor==='rgb(46, 43, 40)');
  await pg.evaluate(()=>ShoreQA.look({mat:'warm'}));
  await wait(pg,()=>getComputedStyle(document.querySelector('.sheet')).backgroundColor==='rgb(228, 222, 210)');
  await pg.keyboard.press('Escape');
  await wait(pg,()=>ShoreQA.state().view==='home');
  await pg.keyboard.press('ArrowUp');await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('Enter');
  await wait(pg,()=>ShoreQA.state().view==='message');
  const m=await pg.evaluate(()=>{const t=document.querySelector('.msg-title'),c=t.parentElement.getBoundingClientRect(),st=document.querySelector('.stage').getBoundingClientRect(),k=st.width/1920;
   return {font:getComputedStyle(t).fontFamily,cx:(c.left+c.width/2-st.left)/k,cy:(c.top+c.height/2-st.top)/k};});
  assert.match(m.font,/GalleryDisplay/); assert.ok(Math.abs(m.cx-960)<=2 && Math.abs(m.cy-540)<=2,'message card centred: '+JSON.stringify(m));
  await pg.close();
 }
 // At night the wall's night layer must not dim screens drawn over Home (All apps, Settings, messages).
 {
  const pg=await p.browser.newPage();
  await pg.clock.install({time:new Date('2026-11-17T23:10:00')});
  await pg.addInitScript(mocks);
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.querySelector('.g-night')).visibility),'visible','night layer on over the wall at 23:10');
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  await wait(pg,()=>ShoreQA.state().view==='apps');
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.querySelector('.g-night')).visibility),'hidden','night layer hidden under All apps');
  await pg.close();
 }
 // Phase 2 — art lookups for other screens: a small fixed thumbnail per app, or a small stand-in canvas.
 {
  const pg=await fresh();
  const r=await pg.evaluate(async()=>{const a=FrameCinema.artFor({id:'netflix',name:'Netflix'}),b=FrameCinema.artFor({id:'netflix',name:'Netflix'}),none=FrameCinema.artFor({id:'Z.None',name:'Zzz'});
   const c=FrameCinema.standInThumb({id:'Z.None',name:'Zzz',icon:''});
   return {thumb:a.thumb,same:a.thumb===b.thumb,kind:a.kind,status:a.thumb?(await fetch(a.thumb)).status:0,none:none.thumb,noneKind:none.kind,canvas:c.tagName,w:c.width,h:c.height,cached:c===FrameCinema.standInThumb({id:'Z.None',name:'Zzz',icon:''})};});
  assert.match(r.thumb,/thumbs\/netflix-(watercolour|gouache|impressionist|japanese)\.jpg$/); assert.equal(r.status,200); assert.ok(r.same,'deterministic');
  assert.equal(r.none,null); assert.equal(r.noneKind,'your apps');
  assert.deepEqual([r.canvas,r.w,r.h,r.cached],['CANVAS',256,134,true]);
  await pg.close();
 }
 // Phase 2 — All apps as the collection: wall apps first in wall order, a rule, then the rest A–Z; flat framed paintings.
 {
  const CAT=[['org.tizen.netflix-app','Netflix'],['org.tizen.primevideo','Prime Video'],['com.samsung.tv.aria-video','Apple TV'],['9Ur5IzDKqV.TizenYouTube','YouTube'],
   ['rJeHak5zRg.Spotify','Spotify'],['EUKHUxrGQA.SonyLIV','SonyLIV'],['fiZNCxMH9Y.Hotstar','JioHotstar'],['AbCdEfGhIj.Crunchyroll','Crunchyroll'],['QwErTyUiOp.Plex','Plex'],
   ['ZxCvBnMaSd.SpotifyMusic','Spotify - Music and Podcasts and a very long name']];
  const pg=await p.browser.newPage();
  await pg.addInitScript(mocks);
  await pg.addInitScript(cat=>{window.CAT=cat;tizen.application.getAppsInfo=ok=>setTimeout(()=>ok(window.CAT.map(([id,name])=>({id,name,show:true,iconPath:''}))),10);},CAT);
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
  await pg.keyboard.press('ArrowRight');await pg.keyboard.press('ArrowUp');await pg.keyboard.press('ArrowRight');await pg.keyboard.press('Enter');
  await wait(pg,()=>ShoreQA.state().view==='apps' && ShoreQA.state().catalog.loaded);
  await pg.waitForTimeout(200);
  const labels=await pg.$$eval('.gt',ts=>ts.map(t=>({name:t.querySelector('.label').textContent,x:+t.style.transform.match(/\(([-\d.]+)px/)[1],y:+t.style.transform.match(/,\s*([-\d.]+)px/)[1]})).sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.name));
  assert.deepEqual(labels.slice(0,9),['Xbox','AirPlay','Netflix','Prime Video','Apple TV','Spotify','YouTube','SonyLIV','JioHotstar'],'wall apps first, in wall order');
  assert.deepEqual(labels.slice(9),['Crunchyroll','Plex','Spotify - Music and Podcasts and a very long name'],'then the collection A–Z');
  assert.equal((await pg.locator('.gt-sep').textContent()).trim(),'In the collection');
  assert.match(await pg.locator('.s-sub').textContent(),/^12 apps · 9 hang on the wall$/);
  const tile=await pg.evaluate(()=>{const t=[...document.querySelectorAll('.gt')].find(x=>x.querySelector('.label').textContent==='Netflix'),m=t.querySelector('.gt-mat'),cs=getComputedStyle(m);
   const c=[...document.querySelectorAll('.gt')].find(x=>x.querySelector('.label').textContent==='Plex');
   return {img:!!t.querySelector('img[src*="/thumbs/"]'),cred:t.querySelector('.gt-cred').textContent,dot:!!t.querySelector('.gt-dot'),bg:cs.backgroundColor,shadow:cs.boxShadow,outline:cs.outlineStyle,
    plexDot:!!c.querySelector('.gt-dot'),plexCanvas:!!c.querySelector('.gt-win canvas'),plexCred:c.querySelector('.gt-cred').textContent};});
  assert.ok(tile.img && tile.dot && /^On Home · /.test(tile.cred),'wall tile: thumbnail, dot, On Home: '+JSON.stringify(tile));
  assert.equal(tile.bg,'rgb(239, 233, 221)'); assert.equal(tile.shadow,'none'); assert.equal(tile.outline,'none');
  assert.ok(!tile.plexDot && tile.plexCanvas && tile.plexCred==='your apps','collection tile: no dot, stand-in: '+JSON.stringify(tile));
  const long=await pg.evaluate(()=>{const ts=[...document.querySelectorAll('.gt')],t=ts.find(x=>/very long/.test(x.querySelector('.label').textContent)),l=t.querySelector('.label');return {over:l.scrollWidth>l.clientWidth,right:l.getBoundingClientRect().right,tileRight:t.getBoundingClientRect().right};});
  assert.ok(long.over && long.right<=long.tileRight+0.5,'long name ellipsised within its tile: '+JSON.stringify(long));
  const fu=await pg.evaluate(()=>{const t=document.querySelector('.gt'),had=t.classList.contains('is-focus');t.classList.add('is-focus');const cs=getComputedStyle(t.querySelector('.label')),r=cs.borderBottomColor+' '+cs.borderBottomWidth+' '+cs.textDecorationLine;if(!had)t.classList.remove('is-focus');return r;});
  assert.equal(fu,'rgb(168, 138, 85) 2px none','tile focus underline is a brass border');
  // Navigation across the rule by column: wall rows are slots 0-4 and 5-8; the collection starts on row 3 (slot 10).
  const focus=()=>pg.evaluate(()=>{const f=document.querySelector('.gt.is-focus');return f?f.querySelector('.label').textContent:null;});
  if(await focus()===null) await pg.keyboard.press('ArrowDown'); // opened while the catalogue loaded: focus starts on the header
  assert.equal(await focus(),'Xbox','first tile');
  for(let i=0;i<3;i++) await pg.keyboard.press('ArrowRight');
  await pg.keyboard.press('ArrowDown');
  assert.equal(await focus(),'JioHotstar','row 2, column 4');
  await pg.keyboard.press('ArrowDown');
  assert.equal(await focus(),'Spotify - Music and Podcasts and a very long name','down across the rule: nearest in a shorter row (column 3)');
  await pg.keyboard.press('ArrowUp');
  assert.equal(await focus(),'SonyLIV','up across the rule: same column (3)');
  await pg.keyboard.press('ArrowDown');await pg.keyboard.press('ArrowLeft');
  assert.equal(await focus(),'Plex');
  // A catalogue refresh keeps focus on the same app.
  await pg.evaluate(()=>{window.CAT.push(['AaAaAaAaAa.Aardvark','Aardvark TV']);});
  await pg.evaluate(()=>ShoreQA.scene('apps'));
  await wait(pg,()=>[...document.querySelectorAll('.gt .label')].some(l=>l.textContent==='Aardvark TV'));
  assert.equal(await focus(),'Plex','focus stays on Plex after a refresh');
  await pg.close();
 }
 // Phase 2 — Settings as the gallery guide: three sections, TV actions in the list, a live preview, swatches and honest Inputs.
 {
  const pg=await p.browser.newPage();
  await pg.addInitScript(mocks);
  await pg.addInitScript(()=>{tizen.systeminfo.getPropertyValue=(k,ok)=>ok({connected:[{type:'HDMI',number:2}],disconnected:[{type:'HDMI',number:1}]});});
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.scene('settings'));
  const g=await pg.evaluate(()=>({secs:[...document.querySelectorAll('.sg-sec')].map(e=>e.textContent),
   keys:[...document.querySelectorAll('.settings-group .sg-k')].map(e=>e.textContent),vals:[...document.querySelectorAll('.settings-group .sg-v')].map(e=>e.textContent)}));
  assert.deepEqual(g.secs,['The wall','Home','The TV']);
  assert.deepEqual(g.keys,['Clock','Mat','Depth','Apps on Home','Samsung Home','TV settings','Inputs']);
  assert.deepEqual(g.vals.slice(3),['9 of 9','opens Samsung’s launcher','picture, sound, network','HDMI']);
  // Focus underline as a 2px brass border: text-decoration-thickness/underline-offset need Chromium 87+, the TV has 85.
  const focusStyle=await pg.evaluate(()=>{const f=document.querySelector('.settings-group.is-focus'),k=f.querySelector('.sg-k'),cs=getComputedStyle(k);return {deco:cs.borderBottomColor+' '+cs.borderBottomWidth+' '+cs.textDecorationLine,bg:getComputedStyle(f).backgroundColor};});
  assert.equal(focusStyle.deco,'rgb(168, 138, 85) 2px none'); assert.match(focusStyle.bg,/rgba\(0, 0, 0, 0\)|transparent/);
  const prev=await pg.evaluate(()=>{const r=document.querySelector('.scene').getBoundingClientRect(),st=document.querySelector('.stage').getBoundingClientRect(),k=st.width/1920;
   return {x:(r.left-st.left)/k,y:(r.top-st.top)/k,w:r.width/k,h:r.height/k,wall:document.querySelector('.home').classList.contains('cinematic'),vis:getComputedStyle(document.querySelector('.home')).visibility};});
  assert.ok(Math.abs(prev.x-1000)<=4&&Math.abs(prev.y-300)<=4&&Math.abs(prev.w-728)<=4&&Math.abs(prev.h-410)<=4&&prev.wall&&prev.vis==='visible','live wall preview card: '+JSON.stringify(prev));
  await pg.evaluate(()=>ShoreQA.activate('samsung.home'));
  assert.equal(await pg.evaluate(()=>calls.at(-1)),'com.samsung.tv.csfs');
  await pg.evaluate(()=>{pending&&pending.ok();});
  await wait(pg,()=>ShoreQA.state().view==='settings');
  await pg.evaluate(()=>ShoreQA.activate('settings.group.mat'));
  assert.equal(await pg.evaluate(()=>document.querySelector('.setting-choice.is-focus .setting-name').textContent),'Warm white');
  assert.deepEqual(await pg.$$eval('.setting-choice .sw',e=>e.map(x=>x.className.replace('sw ',''))),['sw-warm','sw-charcoal','sw-auto']);
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.querySelector('.sw-warm')).backgroundColor),'rgb(228, 222, 210)');
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.querySelector('.sw-charcoal')).backgroundColor),'rgb(46, 43, 40)');
  assert.equal(await pg.evaluate(()=>getComputedStyle(document.querySelector('.setting-choice.is-applied .setting-tick')).color),'rgb(168, 138, 85)');
  assert.ok(await pg.evaluate(()=>document.querySelector('.setting-reason').getBoundingClientRect().height>0));
  await pg.keyboard.press('ArrowUp');
  assert.match(await pg.evaluate(()=>document.querySelector('.setting-back.is-focus').textContent),/^‹ Settings/);
  await pg.keyboard.press('Escape');
  await wait(pg,()=>ShoreQA.state().view==='settings');
  await pg.evaluate(()=>ShoreQA.activate('samsung.inputs'));
  await wait(pg,()=>[...document.querySelectorAll('.setting-description')].some(e=>/Disconnected/.test(e.textContent)));
  assert.ok(await pg.evaluate(()=>[...document.querySelectorAll('.setting-description')].some(e=>e.textContent==='Disconnected · may be asleep')));
  await pg.close();
 }
 // Phase 2 — Apps on Home as the hanging plan: the wall strip, "On the wall", "In the collection", Take down behind ▶.
 {
  const pg=await p.browser.newPage();
  await pg.addInitScript(mocks);
  await pg.addInitScript(()=>{tizen.application.getAppsInfo=ok=>setTimeout(()=>ok([['org.tizen.netflix-app','Netflix'],['org.tizen.primevideo','Prime Video'],['com.samsung.tv.aria-video','Apple TV'],['9Ur5IzDKqV.TizenYouTube','YouTube'],['rJeHak5zRg.Spotify','Spotify'],['EUKHUxrGQA.SonyLIV','SonyLIV'],['fiZNCxMH9Y.Hotstar','JioHotstar'],['AbCdEfGhIj.Crunchyroll','Crunchyroll'],['QwErTyUiOp.Plex','Plex']].map(([id,name])=>({id,name,show:true,iconPath:''}))),10);});
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.scene('editor'));
  await wait(pg,()=>ShoreQA.state().catalog.loaded);
  const txt=s=>pg.evaluate(s=>{const e=document.querySelector(s);return e?e.textContent:null;},s);
  assert.equal(await pg.$$eval('.ed-strip .ed-mk',e=>e.length),9,'the strip shows the nine marks');
  assert.equal(await pg.$$eval('.ed-strip .ed-slot',e=>e.length),0,'no empty slot at 9 of 9');
  assert.equal(await txt('.s-label.z-home'),'On the wall · 9 of 9');
  assert.equal(await txt('.s-label.z-other'),'In the collection');
  const fit=await pg.evaluate(()=>{const st=document.querySelector('.stage').getBoundingClientRect(),k=st.width/1920;return Math.max(...[...document.querySelectorAll('.ed-home .er')].map(r=>(r.getBoundingClientRect().bottom-st.top)/k));});
  assert.ok(fit<=1036,'nine rows fit above the hint: '+fit);
  // Full wall: the collection says so, and OK changes nothing.
  for(let i=0;i<2;i++) await pg.keyboard.press('ArrowRight');
  assert.equal(await txt('.eo.is-focus .verb'),'Take one down first');
  await pg.keyboard.press('Enter');
  assert.equal(await pg.evaluate(()=>ShoreQA.state().home.length),9);
  // Take down sits behind ▶ and needs OK; it reads "Take down".
  await pg.keyboard.press('ArrowLeft');await pg.keyboard.press('ArrowLeft');
  assert.equal(await txt('.er.is-active .er-rm'),'Take down');
  await pg.keyboard.press('ArrowRight');
  assert.ok(await pg.evaluate(()=>document.querySelector('.er.is-active .er-rm').classList.contains('is-focus')),'▶ focuses Take down');
  assert.equal(await pg.evaluate(()=>ShoreQA.state().home.length),9,'▶ alone takes nothing down');
  await pg.keyboard.press('Enter');
  assert.equal(await pg.evaluate(()=>ShoreQA.state().home.length),8);
  assert.match(await txt('.s-sub'),/ is in Just taken down\. OK hangs it again\./);
  assert.equal(await pg.$$eval('.ed-strip .ed-slot',e=>e.length),1,'an empty slot appears at 8 of 9');
  assert.ok(await pg.evaluate(()=>[...document.querySelectorAll('.eo-sep')].some(e=>e.textContent==='Just taken down')));
  assert.equal(await txt('.s-label.z-home'),'On the wall · 8 of 9');
  await pg.close();
 }
 // Review fix: a missing thumbnail falls back to the stand-in, never a broken image.
 {
  const pg=await p.browser.newPage();
  await pg.addInitScript(mocks);
  await pg.route('**/assets/gallery/thumbs/**',r=>r.fulfill({status:404,body:''}));
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.scene('apps'));
  await wait(pg,()=>ShoreQA.state().catalog.loaded && document.querySelector('.gt'));
  await wait(pg,()=>{const t=[...document.querySelectorAll('.gt')].find(x=>x.querySelector('.label').textContent==='Xbox');return t && t.querySelector('.gt-win canvas');});
  assert.equal(await pg.evaluate(()=>[...document.querySelectorAll('.gt-win img')].filter(i=>i.complete&&!i.naturalWidth&&getComputedStyle(i).display!=='none').length),0,'no broken images');
  await pg.close();
 }
 // Review fix: after taking down the app the wall shows, the wall hangs the newly selected app.
 {
  const pg=await fresh();
  await wait(pg,()=>ShoreQA.ready() && FrameCinema.state().art.shown);
  assert.equal((await state(pg)).selected,'xbox');
  await pg.evaluate(()=>ShoreQA.scene('editor'));
  await pg.evaluate(()=>ShoreQA.activate('editor.remove.xbox'));
  assert.equal(await pg.evaluate(()=>ShoreQA.state().home[0]),'com.samsung.tv.airplay-app-2');
  await pg.evaluate(()=>ShoreQA.scene('home'));
  await wait(pg,()=>FrameCinema.state().selected==='com.samsung.tv.airplay-app-2' && /\/airplay-/.test(FrameCinema.state().art.shown||''));
  await pg.close();
 }
 // Review fix: when All apps scrolls, a quiet cue shows there is more below.
 {
  const pg=await p.browser.newPage();
  await pg.addInitScript(mocks);
  await pg.addInitScript(()=>{tizen.application.getAppsInfo=ok=>setTimeout(()=>ok(Array.from({length:20},(_,i)=>({id:'Abcdefgh'+String(i).padStart(2,'0')+'.App'+i,name:'App '+String(i).padStart(2,'0'),show:true,iconPath:''}))),10);});
  await pg.goto(p.baseURL+'/home/?gallery=tv');
  await wait(pg,()=>window.FrameCinema && ShoreQA.ready());
  await pg.evaluate(()=>ShoreQA.scene('apps'));
  await wait(pg,()=>ShoreQA.state().catalog.loaded && document.querySelectorAll('.gt').length>20);
  const cue=await pg.evaluate(()=>{const c=document.querySelector('.grid-after'),cs=getComputedStyle(c),r=c.getBoundingClientRect(),st=document.querySelector('.stage').getBoundingClientRect(),k=st.width/1920;
   return {on:c.classList.contains('is-on'),display:cs.display,bottom:(r.bottom-st.top)/k,color:cs.color};});
  assert.ok(cue.on && cue.display!=='none' && cue.bottom<=1080,'more-below cue visible: '+JSON.stringify(cue));
  await pg.close();
 }
 // The packaged file entry point activates the gallery without a URL flag.
 await page.goto('file://'+process.cwd()+'/app/index.html');
 await wait(page,()=>window.FrameCinema && document.querySelector('.gallery .g-cell'));
 console.log('Live gallery: packaged entry, rest/wake, HDMI 2/viewer, duplicate suppression, stay-until-hidden, Back, inline error passed.');
} finally {await p.close();}
