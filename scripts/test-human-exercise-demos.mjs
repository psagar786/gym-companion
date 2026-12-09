import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await chromium.launch();
try {
 const page=await browser.newPage({viewport:{width:320,height:740}});
 const base=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
 const requests=[];page.on('request',r=>requests.push(r.url()));page.setDefaultTimeout(8000);
 await page.goto(base);await page.locator('[data-day="0"]').click();
 assert.equal(requests.filter(x=>x.includes('.mp4')).length,0);
 for(const [name,file,angle] of [['Incline Dumbbell Bench Press (30°)','incline-dumbbell-press.mp4','Incline bench · 30° in this workout'],['Flat Dumbbell Bench Press','flat-dumbbell-press.mp4','Flat bench · 0°']]){
  await page.getByRole('button',{name:'View details for '+name,exact:true}).click();
  const video=page.locator('[data-human-demo] video');
  assert.equal(await page.locator('[data-human-credits]').count(),0);
  assert.equal(await page.getByText(/Watch the movement|Watch at source|Video from|No verified video/i).count(),0);
  assert.equal(await page.getByRole('button',{name:'Open 3D demo'}).count(),0);
  assert.equal(await page.getByText(angle,{exact:true}).count(),0);
  await page.waitForFunction(()=>{const v=document.querySelector('[data-human-demo] video');return v?.videoWidth===720&&v.videoHeight===282&&v.currentTime>.1&&v.duration>=11&&v.muted;});
  assert.ok(requests.some(x=>x.endsWith(file)));
  await page.getByRole('button',{name:'Press and lower',exact:true}).click();
  await page.waitForFunction(()=>document.querySelector('[data-human-demo] video').currentTime>=2);
  assert.equal(await page.getByRole('button',{name:'Setup',exact:true}).count(),0);
  assert.equal(await page.locator('#exercise-setup').count(),0);
  assert.ok(await page.locator('#exercise-movement [data-detail-poses] img').first().isVisible());
  assert.equal(await video.evaluate(v=>v.paused),false);
  for(const width of [320,390,430,1280]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   assert.ok((await video.boundingBox()).width<=width);
  }
  await page.locator('[data-close-detail]').click();
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.getByRole('button',{name:'View details for Incline Dumbbell Bench Press (30°)',exact:true}).click();
 assert.equal(await page.locator('[data-human-demo] video').evaluate(v=>v.paused),true);
 await page.locator('[data-close-detail]').click();
 await page.locator('[data-screen="home"]').first().click();
 const credits=page.locator('.site-credit-footer [data-human-credits]');
 assert.equal(await credits.count(),1);
 await credits.click();
 assert.ok(await page.getByRole('dialog').isVisible());
 assert.equal(await page.getByRole('link',{name:'Original footage'}).count(),2);
 await page.keyboard.press('Escape');
 assert.equal(await page.getByRole('dialog').isVisible(),false);
 assert.equal(requests.filter(x=>!x.startsWith(new URL(base).origin+'/')).length,0);
 console.log('PASS: both synchronized side-by-side clips autoplay muted on entry, chapters and site-level media credits work, 320–1280 fits, reduced motion prevents autoplay.');
}finally{await browser.close();}
