import {humanDemoCatalog} from './human-demo-catalog.js?v=motion-20';

const escape = value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const key = value=>String(value??'').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const safeFile = value=>typeof value==='string'&&/^[a-z0-9][a-z0-9_-]*\.(?:mp4|webm)$/i.test(value);
function https(value) {
 try {const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password?url.href:'';}
 catch {return '';}
}
// Only first-party player URLs constructed from reviewed catalog IDs.
function officialPlayer(item) {
 const {provider,id,start,end,loop,portrait,short}=item?.embed||{};
 if(provider==='youtube'&&/^[A-Za-z0-9_-]{11}$/.test(id??'')){
  const query=new URLSearchParams({playsinline:'1',rel:'0'});
  if(Number.isInteger(start)&&start>0)query.set('start',String(start));
  if(Number.isInteger(end)&&end>start)query.set('end',String(end));
  const repeat=loop?'&loop=1&playlist='+id:'';
  return {url:'https://www.youtube-nocookie.com/embed/'+id+'?'+query,name:'YouTube',portrait:portrait===true,short:short===true,autoplay:'&autoplay=1&mute=1'+repeat};
 }
 return null;
}
function videoReady(item) {
 return !!(safeFile(item?.file)&&item?.creator&&item?.license&&https(item.source)&&https(item.licenseUrl)&&item.verified!==false);
}
function getItem(name) {
 const query=key(name);
 return humanDemoCatalog.find(item=>[item.name,...(item.aliases||[])].some(alias=>key(alias)===query));
}
export function humanDemoCreditsButton() {
 if(!humanDemoCatalog.some(videoReady))return '';
 return '<button type="button" class="link-button" data-human-credits aria-haspopup="dialog">Media credits</button>';
}
export function humanDemoMarkup(name,{showPending=false,override=null}={}) {
 const item=override?{...override,name}:getItem(name);
 const player=showPending?officialPlayer(item):null;
 if(player){
  const label=escape(item.label||item.name), source=https(item.reference);
  return `<section class="card human-demo human-demo-embed${player.portrait?' human-demo-short':player.short?' human-demo-square':''}" data-official-demo data-player="${escape(player.url)}" data-play-options="${escape(player.autoplay)}" data-player-title="${label} exercise video" aria-label="${label} human demonstration">
   <div class="human-demo-heading"><div><p class="eyebrow">${player.short?'REAL-PERSON SHORT':'REAL-PERSON DEMO'}</p><h2>Watch the movement</h2></div></div>
   <div class="official-player-slot" data-official-slot></div>
   <p class="muted">${item.referenceNote?escape(item.referenceNote)+' ':''}Video from ${escape(item.referenceLabel||player.name)}.</p>
   ${source?`<a class="link-button" href="${escape(source)}" target="_blank" rel="noopener noreferrer">Watch at source ↗</a>`:''}
  </section>`;
 }
 if(!videoReady(item)){
  if(!showPending)return '';
  const reference=https(item?.reference);
  if(reference){
   const title=item.referenceLabel ? `<span class="human-source-label">${escape(item.referenceLabel)}</span>` : '';
   const guide=item.referenceType==='guide';
   return `<aside class="human-demo-pending human-demo-source" aria-label="External exercise reference"><div><strong>${guide?'Illustrated source guide.':'Human demo: external video.'}</strong> ${title}<span>${escape(item.referenceNote||'Opens another site. No clip is stored here.')}</span></div><a class="link-button" href="${escape(reference)}" target="_blank" rel="noopener noreferrer">${guide?'View source guide':'Watch at source'} ↗</a></aside>`;
  }
  return '<aside class="human-demo-pending" aria-label="Human video availability"><strong>No verified video yet.</strong> Use the movement guide below.</aside>';
 }
 const label=escape(item.label||item.name);
 return `<section class="card human-demo" data-human-demo data-rep-start="${Number(item.repStart)||0}" data-rep-end="${Number(item.repEnd)||0}" data-video="assets/exercise-demos/${escape(item.file)}" aria-label="${label} human demonstration">
  <div class="human-demo-heading"><div><p class="eyebrow">REAL-PERSON DEMO</p><h2>Watch the movement</h2></div></div>
  ${item.dualAngle?'<div class="human-angle-labels" aria-hidden="true"><span>Front view</span><span>Angled view</span></div>':''}
  <video controls playsinline muted preload="none" aria-label="${label} exercise video. Front view on the left and angled view on the right."></video>
  <div class="human-demo-chapters" aria-label="Video sections">
   <button type="button" class="pill" data-human-chapter="${Number(item.repStart)||0}">Press and lower</button>
   <button type="button" class="pill" data-human-replay hidden>Replay</button>
  </div>
  <p class="muted" data-human-status role="status"></p>
 </section>`;
}

function creditsDialog(){
 let dialog=document.querySelector('[data-human-credits-dialog]');
 if(dialog)return dialog;
 dialog=document.createElement('dialog');
 dialog.className='human-credits-dialog';
 dialog.setAttribute('data-human-credits-dialog','');
 dialog.setAttribute('aria-labelledby','human-credits-title');
 dialog.innerHTML=`<header class="human-credits-heading"><h2 id="human-credits-title">Exercise media credits</h2><button type="button" class="pill" data-close-human-credits autofocus>Close</button></header>
  <p>These are the sources and reuse terms for the human exercise clips in Fitness 7 Motion.</p>
  <ul>${humanDemoCatalog.filter(videoReady).map(item=>`<li><h3>${escape(item.label||item.name)}</h3>
  <p><a href="${escape(https(item.source))}" target="_blank" rel="noreferrer">Original footage</a> by ${escape(item.creator)}.
  License: <a href="${escape(https(item.licenseUrl))}" target="_blank" rel="noreferrer">${escape(item.license)}</a>.
  ${item.changes?escape(item.changes):''}</p></li>`).join('')}</ul>`;
 document.body.append(dialog);
 return dialog;
}
const initializedVideos=new WeakSet();
let installed=false, previousFocus=null, activeVideo=null;
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function play(video,panel){
 video.play().catch(()=>{if(!video.error&&video.isConnected&&!panel.closest('[hidden]'))panel.querySelector('[data-human-status]').textContent='Tap Play to start the video.';});
}
function seek(video,t){
 if(video.readyState)video.currentTime=t;
 else video.addEventListener('loadedmetadata',()=>{video.currentTime=t;},{once:true});
}
function primeVideo(panel){
 if(!panel||panel.closest('[hidden]'))return;
 const video=panel.querySelector('video');
 if(video===activeVideo)return;
 activeVideo?.pause();activeVideo=video;
 const start=Number(panel.dataset.repStart), stop=Number(panel.dataset.repEnd);
 if(!initializedVideos.has(video)){
  initializedVideos.add(video);
  const status=panel.querySelector('[data-human-status]');
  video.muted=true;
  video.addEventListener('loadeddata',()=>{panel.querySelector('[data-human-replay]').hidden=false;});
  video.addEventListener('playing',()=>{status.textContent='';});
  video.addEventListener('error',()=>{status.textContent='This video could not load. The illustrated steps below are still available.';});
  video.addEventListener('timeupdate',()=>{
   if(!reduce()&&video===activeVideo&&!video.paused&&stop>start&&stop-start<10&&video.currentTime>=stop)video.currentTime=start;
  });
  video.src=panel.dataset.video;
 }
 if(!reduce()){
  seek(video,start);
  play(video,panel);
 }
}
export function initHumanDemo(){
 if(installed)return;installed=true;
 const root=document.querySelector('#app');
 let officialPanel=null, observer=null;
 function mountOfficial(panel){
  const slot=panel.querySelector('[data-official-slot]');
  if(panel!==officialPanel||!slot||slot.firstChild||!panel.isConnected||panel.closest('[hidden]')||document.hidden)return;
  const player=document.createElement('iframe');
  player.title=panel.dataset.playerTitle;
  player.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';
  player.allowFullscreen=true;
  player.referrerPolicy='strict-origin-when-cross-origin';
  player.src=panel.dataset.player+(reduce()||!observer?'':panel.dataset.playOptions);
  slot.append(player);
  observer?.disconnect();
 }
 function syncOfficial(){
  const next=root?.querySelector('[data-official-demo]');
  const visible=next&&!next.closest('[hidden]')&&!document.hidden?next:null;
  if(visible===officialPanel)return;
  observer?.disconnect();
  observer=null;
  officialPanel?.querySelector('iframe')?.remove();
  officialPanel=visible;
  if(!visible)return;
  if(!('IntersectionObserver' in window)){mountOfficial(visible);return;}
  observer=new IntersectionObserver(entries=>{
   if(entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>0.5))mountOfficial(visible);
  },{threshold:[0.51]});
  observer.observe(visible.querySelector('[data-official-slot]'));
 }
 const onScreen=()=>{
  const panel=root?.querySelector('[data-human-demo]');
  if(panel&&!panel.closest('[hidden]'))primeVideo(panel);else{activeVideo?.pause();activeVideo=null;}
  syncOfficial();
 };
 if(root)new MutationObserver(onScreen).observe(root,{childList:true});
 document.addEventListener('visibilitychange',syncOfficial);
 onScreen();
 document.addEventListener('click',async event=>{
  const creditButton=event.target.closest('[data-human-credits]');
  if(creditButton){
    const dialog=creditsDialog();if(dialog.open)return;previousFocus=creditButton;
    dialog.addEventListener('close',()=>{if(previousFocus?.isConnected)previousFocus.focus();},{once:true});
    if(typeof dialog.showModal==='function')dialog.showModal();
    else {dialog.open=true;dialog.querySelector('[data-close-human-credits]').focus();}
    return;
  }
  const close=event.target.closest('[data-close-human-credits]');
  if(close){
    const dialog=close.closest('dialog');
    if(typeof dialog.close==='function')dialog.close();
    else {dialog.open=false;if(previousFocus?.isConnected)previousFocus.focus();}
    return;
  }
  const action=event.target.closest('[data-human-chapter],[data-human-replay]');
  if(!action)return;
  const panel=action.closest('[data-human-demo]'),video=panel?.querySelector('video');
  if(!video)return;
  primeVideo(panel);
  seek(video,Number(action.dataset.humanChapter??panel.dataset.repStart)||0);
  play(video,panel);
 });
}
