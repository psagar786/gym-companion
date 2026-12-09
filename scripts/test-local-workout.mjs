import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const browser=await chromium.launch({headless:true});
try {
 const ctx=await browser.newContext({viewport:{width:390,height:844}}); const page=await ctx.newPage(); page.setDefaultTimeout(7000);
 const base=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
 const api=[],errors=[];page.on('request',r=>{const u=new URL(r.url());if(u.pathname.startsWith('/api/')||u.origin!==new URL(base).origin)api.push(r.url())});page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base);
 await page.getByRole('heading',{name:'Your weekly training'}).waitFor();
 assert.equal(await page.locator('#sign-in').count(),0);
 const home=()=>page.locator('[data-screen="home"]').first().click();
 for(let day=0;day<6;day++){
  await page.locator('[data-day="'+day+'"]').click();
  assert.ok(await page.locator('.workout-list article.exercise.workout-exercise-row:not(.card)').count()>=6);
  assert.ok(await page.locator('#workout-section-warmup .workout-exercise-row:not(.card),.guided-required .workout-exercise-row:not(.card)').count()>0);
  assert.equal(await page.locator('[data-screen="plan"]').count(),0);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await home();
 }
 await page.locator('[data-day="0"]').click();
 assert.equal(await page.locator('[data-rest-timer]').count(),0);
 const meter=page.locator('[data-workout-progress] [data-workout-percent]');
 assert.equal(await meter.textContent(),'0%');
 assert.equal(await page.locator('[data-workout-jump]').count(),0);
 const check=page.locator('input[data-check="slots"]').first();
 await check.locator('..').click();
 assert.equal(await check.isChecked(),true);
 assert.equal(await meter.textContent(),'8%');
 const details=page.locator('.workout-list article.exercise .detail-button').first();
 await details.click();
 assert.equal(await page.getByRole('button',{name:'Play pose preview'}).count(),0);
 assert.ok(await page.locator('[data-human-demo] video').isVisible());
 const phase=page.locator('[data-detail-pose-start]').first();
 const path=await phase.getAttribute('src');
 await page.locator('[data-close-detail]').click();
 const url=new URL(path,page.url()); let failed=false;
 await page.route(u=>u.pathname===url.pathname,async route=>{
  if(!failed&&!new URL(route.request().url()).searchParams.has('retry')){failed=true;await route.fulfill({status:404,body:'QA only'});}else await route.continue();
 });
 await details.click();
 await page.waitForFunction(()=>{const end=document.querySelector('[data-pose-end-only] [data-detail-pose-end]');return end?.complete&&end.naturalWidth>0;});
 assert.equal(failed,true);
 await page.locator('[data-close-detail]').click();
 await page.reload();
 await page.locator('[data-day="0"]').click();
 assert.equal(await check.isChecked(),true);
 for(const width of [320,430,1280]){
  await page.setViewportSize({width,height:844});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 }
 await home();
 await page.getByRole('button',{name:'Open progress'}).click();
 await page.getByRole('heading',{name:'Your progress'}).waitFor();
 assert.equal(await page.locator('[data-sign-out]').count(),0);
 assert.equal(await page.locator('[data-screen="habits"]').count(),0);
 await home();
 await page.getByRole('button',{name:'Media credits'}).click();
 const credits=page.locator('dialog[open]');
 await credits.waitFor();
 assert.match(await credits.innerText(),/DVIDS|Marine Corps/i);
 assert.deepEqual(api,[]); assert.deepEqual(errors,[]);
 console.log('PASS: no login or external requests; six workouts; four viewport sizes; human demo entry, flat workout rows, start-pose fallback, progress persists after refresh, and central media credits.');
} finally {
 await browser.close();
}
