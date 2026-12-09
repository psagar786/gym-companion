import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {humanDemoCatalog} from '../human-demo-catalog.js';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const live=process.argv.includes('--live');
const b=await chromium.launch();
try{
 const p=await b.newPage({viewport:{width:390,height:844},...(live?{isMobile:true,hasTouch:true}:{})});p.setDefaultTimeout(7500);
 const base=process.env.LOCAL_WORKOUT_URL||'http://127.0.0.1:4178/';
 const origin=new URL(base).origin;
 const thirdParty=[],failures=[];
 p.on('request',r=>{if(!r.url().startsWith(origin+'/'))thirdParty.push(r.url());});
 if(!live)await p.route('https://www.youtube-nocookie.com/embed/**',r=>r.fulfill({contentType:'text/html',body:'<title>Fixture player</title>'}));
 await p.goto(base);await p.locator('[data-day="0"]').click();
 const names=await p.locator('button[data-detail-key][aria-label^="View details for"]').evaluateAll(items=>[...new Set(items.map(x=>x.getAttribute('aria-label')))]);
 const count={local:0,embedded:0,external:0,movement:0};
 assert.equal(thirdParty.length,0,'Do not load external media on the workout list');
 for(const name of names){
  if(/wrist extensor isometric/i.test(name)){
   const tendon=p.locator('.guided-tendon');
   if(await tendon.getAttribute('open')===null)await tendon.locator('summary').click();
  }
  const startingRequests=thirdParty.filter(x=>x.includes('/embed/')).length;
  await p.getByRole('button',{name,exact:true}).first().click();
  assert.equal(await p.locator('[data-press-demo], [data-motion-play]').count(),0);
  const catalog=humanDemoCatalog.find(x=>'View details for '+x.name===name);
  assert.ok(catalog,'No catalog record: '+name);
  const player=p.locator('[data-official-demo] iframe');
  if(catalog.file){
   assert.equal(await p.locator('[data-human-demo] video').count(),1,name);
   count.local++;
  }else if(catalog.embed){
   assert.equal(await p.getByRole('button',{name:'Play here',exact:true}).count(),0);
   await player.waitFor();
   const mediaUrl=new URL(await player.getAttribute('src'));
   assert.ok(mediaUrl.pathname.endsWith('/'+catalog.embed.id));
   assert.equal(mediaUrl.searchParams.get('autoplay'),'1');
   assert.equal(mediaUrl.searchParams.get('mute'),'1');
   assert.equal(mediaUrl.searchParams.get('playsinline'),'1');
   assert.ok((await player.getAttribute('allow')).includes('autoplay'));
   if(!live)for(const width of [320,390,430,1280]){
    await p.setViewportSize({width,height:844});
    const box=await player.boundingBox();
    assert.ok(box.width>=200&&box.width<=width&&box.height>=200,name);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name);
    if(catalog.embed.portrait)assert.ok(box.height>box.width,'Portrait framing '+name);
    if(catalog.embed.short&&!catalog.embed.portrait)assert.ok(Math.abs(box.width-box.height)<2,'Square framing '+name);
   }
   await p.setViewportSize({width:390,height:844});
   assert.equal(await p.getByRole('link',{name:/Watch at source/}).count(),0,name);
   if(live){
    const frame=p.frameLocator('[data-official-demo] iframe');
    try{
     const moving=async()=>{
      const v=frame.locator('video').first();
      let prev=-1;
      for(let i=0;i<32;i++){
       const state=await v.evaluate(el=>({time:el.currentTime,ready:el.readyState,paused:el.paused,width:el.videoWidth}),null,{timeout:3800});
       if(prev>=0&&state.ready>=2&&!state.paused&&state.width>0&&state.time>prev+0.08&&(!catalog.embed.start||state.time>=catalog.embed.start-2))return;
       prev=state.time;
       await new Promise(r=>setTimeout(r,280));
      }
      throw Error('Video time did not advance');
     };
     let manualUsed=false;
     await moving().catch(async original=>{
      // Exercise the publisher's normal manual Play control if autoplay is blocked.
      const manual=frame.locator('.ytp-large-play-button:visible');
      if(!(await manual.count()))throw original;
      await manual.click();
      manualUsed=true;
      await moving();
     });
     console.log((manualUsed?'MANUAL FALLBACK: ':'AUTOPLAYED: ')+name.slice(17));
    }catch(e){failures.push(name+': '+e.message.split('\n')[0]);}
   }
   count.embedded++;
  }else{
   assert.equal(thirdParty.filter(x=>x.includes('/embed/')).length,startingRequests,'Reference-only card must not embed');
   assert.equal(await p.getByRole('link',{name:/Watch at source/}).count(),0,name);
   count.external++;
  }
  assert.equal(await p.locator('#exercise-setup,[data-exercise-mode]').count(),0);
  assert.ok(await p.locator('#exercise-movement').isVisible(),name);
  const illustration=p.locator('#exercise-movement [data-detail-pose-start]').first();
  await illustration.scrollIntoViewIfNeeded();
  try { await illustration.evaluate(img=>img.decode()); } catch(error) { throw new Error(name+' illustration '+await illustration.getAttribute('src')+': '+error.message); }
  assert.ok(await illustration.evaluate(img=>img.naturalWidth>0),name);
  count.movement++;
  await p.locator('[data-close-detail]').click();
  assert.equal(await player.count(),0,'Stop streaming on exercise close');
 }
 assert.equal(count.local,2);
 assert.ok(count.embedded>=11);
 assert.equal(count.local+count.embedded+count.external,14);
 assert.equal(count.movement,14);
 if(!live){
  const trigger=p.getByRole('button',{name:'View details for Stick Shoulder Dislocates',exact:true});
  await p.setViewportSize({width:320,height:568});
  await trigger.click();
  await p.locator('[data-official-demo] iframe').waitFor();
  await p.locator('[data-close-detail]').click();
  await p.setViewportSize({width:390,height:844});
  await p.emulateMedia({reducedMotion:'reduce'});
  await trigger.click();
  const iframe=p.locator('[data-official-demo] iframe');
  assert.ok((await iframe.getAttribute('src')).includes('playsinline=1'));
  assert.equal(new URL(await iframe.getAttribute('src')).searchParams.has('autoplay'),false);
  await p.locator('[data-close-detail]').click();
  await p.emulateMedia({reducedMotion:'no-preference'});
  const style=await p.addStyleTag({content:'.official-player-slot{margin-top:1200px}'});
  await trigger.click();
  await p.waitForTimeout(250);
  assert.equal(await iframe.count(),0,'Do not start off-screen');
  await p.locator('[data-official-slot]').scrollIntoViewIfNeeded();
  await iframe.waitFor();
  assert.equal(new URL(await iframe.getAttribute('src')).searchParams.get('autoplay'),'1');
  await style.evaluate(el=>el.remove());
 }
 assert.deepEqual(failures,[]);
 console.log('PASS: Monday coverage',count, live?'live official playback verified':'intercepted network fixture');
}finally{await b.close();}
