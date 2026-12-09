import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const origin='http://127.0.0.1:4198';
const server=spawn(process.execPath,['scripts/local-v53-server.mjs'],{env:{...process.env,PORT:'4198'},stdio:['ignore','pipe','pipe']});
await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);server.once('exit',code=>reject(new Error('server exited: '+code)));});
const browser=await chromium.launch();
try{
 for(const reducedMotion of ['no-preference','reduce']){
  const page=await browser.newPage({viewport:{width:320,height:800},reducedMotion});
  const errors=[],remote=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin+'/'))remote.push(r.url());});
  await page.route('**/qa-detail-polish',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link href="/styles.css" rel="stylesheet"><link href="/detail-polish.css" rel="stylesheet"><div id="app"></div><script type="module">
  import {humanDemoMarkup as v,exerciseIllustrationsMarkup as m,initHumanDemo as init} from '/human-exercise-demo.js';
  const press='assets/exercises/periodized-v3/biweekly-incline-dumbbell-bench-press-30-v3-';
  const start=press+'start.webp', end=press+'movement.webp';
  document.querySelector('#app').innerHTML='<main class="shell exercise-detail-screen"><section id="exercise-movement">'+m([
   {phase:'start',image:start,instruction:'Start with your feet planted.'},
   {phase:'movement',image:end,instruction:'Press and lower under control.'}
  ],{name:'Press'})+'<section id="missing">'+v('No verified media',{override:{reference:'https://example.org/guide',referenceType:'guide',referenceLabel:'Should not surface'}})+m([{phase:'start',image:'https://example.org/wrong.png',instruction:'Use the existing cue.'}],{name:'Unknown'})+'</section></section><div style="height:1400px" aria-hidden="true"></div></main>';
  init();
  </script>`}));
  await page.goto(origin+'/qa-detail-polish');
  const figure=page.locator('[data-detail-poses]');
  await figure.waitFor();
  await page.waitForFunction(()=>document.querySelector('[data-detail-poses]')?.hasAttribute('data-pose-ready'));
  const control=figure.locator('button');
  const names=await page.locator('#missing').innerText();
  assert.ok(names.includes('Use the existing cue.'));
  assert.equal(await page.locator('#missing img,#missing iframe,#missing a').count(),0);
  assert.doesNotMatch(await page.locator('main').innerText(),/No verified|Watch at source|How to progress|Video from/);
  if(reducedMotion==='reduce'){
   await control.waitFor();
   assert.equal(await control.innerText(),'Show end pose');
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).animationName),'none');
   await control.click();
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).opacity),'1');
   await control.click();
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).opacity),'0');
  }else{
   await page.waitForFunction(()=>document.querySelector('[data-detail-poses]')?.hasAttribute('data-pose-visible'));
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).animationPlayState),'running');
   assert.equal(await control.isVisible(),false);
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).animationIterationCount),'infinite');
   await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   await page.waitForFunction(()=>!document.querySelector('[data-detail-poses]')?.hasAttribute('data-pose-visible'));
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).animationPlayState),'paused');
   await page.evaluate(()=>scrollTo(0,0));
   await page.waitForFunction(()=>document.querySelector('[data-detail-poses]')?.hasAttribute('data-pose-visible'));
   assert.equal(await figure.locator('[data-detail-pose-end]').evaluate(e=>getComputedStyle(e).animationPlayState),'running');
  }
  assert.equal(await page.evaluate(()=>innerWidth===document.documentElement.scrollWidth),true);
  assert.deepEqual(remote,[]);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 console.log('PASS: genuine approved pair loads, illustration loops visibly and suspends offscreen, reduced motion manual stepping, missing source falls back to cues without false figures or external links, 320px no overflow.');
}finally{await browser.close();server.kill();}
