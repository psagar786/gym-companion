import { existingPlan, trainerPlans, getTrainerPlan, getTrainerDays, toTrainerWorkout } from './trainer-plans.js';
import { mountThumbnailMotion } from './thumbnail-motion.js';
import { workoutStats, workoutProgressMarkup, workoutSummaryMarkup, workoutRingsMarkup } from './workout-ui.js?v=motion-21';
import { readLocalWorkout, writeLocalWorkout, readWorkoutPlanSelection, writeWorkoutPlanSelection } from './workout-store.js';
import { initHumanDemo, humanDemoMarkup, humanDemoCreditsButton, exerciseIllustrationsMarkup } from './human-exercise-demo.js?v=motion-21';

const routine = window.GYM_COMPANION_ROUTINE || [];
const v5Routine = window.GYM_COMPANION_V5_ROUTINE || [];
const biweekly = window.GYM_COMPANION_BIWEEKLY_ROUTINE || { planVersion:'biweekly-v1', days:[] };
const biweeklyArtwork = window.GYM_COMPANION_BIWEEKLY_REGISTRY || { movements:[] };
const training = window.GYM_COMPANION_TRAINING || { catalog: [], levels: {}, templates: {}, habitDefaults: [] };
const v53Content = window.GYM_COMPANION_V53_CONTENT || { warmup: [], tendon: [] };
const v53Plan = window.GYM_COMPANION_V53_THREEWEEK || window.GYM_COMPANION_V53_PLAN || { key:'threeweek-ppl', planVersion:'threeweek-ppl-v1', rotation:['Primary','Alternative 1','Option 2'], tendon:[], warmup:[] };
const periodized = window.GYM_COMPANION_PERIODIZED_ABC || { key:'periodized-abc', planVersion:'periodized-abc-v1', cadence:['A','B','A','C'], days:[] };
const periodizedArtwork = window.GYM_COMPANION_PERIODIZED_ARTWORK || { movements:{} };
const periodizedV3MondayArtwork = window.GYM_COMPANION_PERIODIZED_V3_MONDAY_ARTWORK || { movements:{} };
const periodizedV3TuesdayArtwork = window.GYM_COMPANION_PERIODIZED_V3_TUESDAY_ARTWORK || { movements:{}, runtimeMap:{} };
const periodizedV3DayArtwork = window.GYM_COMPANION_PERIODIZED_V3_DAY_ARTWORK || { days:{} };
const periodizedV4Overrides = {
  'periodized-lying-pelvic-tilt-leg-raise': {
    stableMovementId: 'periodized-lying-pelvic-tilt-leg-raise-v4',
    imageSet: {
      start: 'assets/exercises/periodized-v4/lying-pelvic-tilt-leg-raise-v4-start.webp',
      movement: 'assets/exercises/periodized-v4/lying-pelvic-tilt-leg-raise-v4-movement.webp'
    },
    assetVersion: 'periodized-abc-art-v4'
  },
  'periodized-hanging-knee-tuck': {
    stableMovementId: 'periodized-hanging-knee-tuck-v4',
    imageSet: {
      start: 'assets/exercises/periodized-v4/hanging-knee-tuck-v4-start.webp',
      movement: 'assets/exercises/periodized-v4/hanging-knee-tuck-v4-movement.webp'
    },
    assetVersion: 'periodized-abc-art-v4'
  }
};
const periodizedV2Pilot = window.GYM_COMPANION_PERIODIZED_V2_PILOT || { movements:{}, targetSets:43, completedSets:0 };
const app = document.querySelector('#app');
const RELEASE_VERSION = '6.0 Motion preview';
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[character]));
function previewImage(item) {
  const set=item?.imageSet||{};
  if(effectiveTemplateKey()==='periodized-abc') return set.movement||set.move||'';
  return set.movement||set.move||set.start||set.setup||set.return||item?.image_path||item?.image||'';
}
function artworkImg(path, alt, priority=false) {
  return `<img src="${escapeHtml(path)}" alt="${escapeHtml(alt)}" width="512" height="512" loading="${priority?'eager':'lazy'}"${priority?' fetchpriority="high"':' decoding="async"'} onload="window.fitness7ImageReady(this)" onerror="window.fitness7ImageError(this)">`;
}
function imageMarkup(item, className='visual', {priority=false,retry=false}={}) {
  // Refresh artwork for the active view only. Saved workout snapshots remain
  // immutable and history continues to render its original record.
  if(state.screen==='workout' && effectiveTemplateKey()==='periodized-abc')item=activeArtworkDisplay(item);
  if(item?.artworkComponents?.length) {
    return `<span class="${className} image-frame compound-artwork" aria-label="${escapeHtml(item.name)}: both movement components">${item.artworkComponents.map((component,index)=>{const path=component.imageSet?.movement||'',alt=component.altMovement||component.name+' working position';return `<span class="compound-artwork-part ${path?'has-image':'no-image'}" data-image-path="${escapeHtml(path)}">${path?artworkImg(path,alt):''}<span class="asset-feedback">${path?'Loading image…':'Artwork pending'}</span><small>${index+1}</small></span>`;}).join('')}</span>`;
  }
  const path=previewImage(item), name=item?.title||item?.name||'Exercise';
  const alt=item?.alt_text||item?.alt||`Fitness 7 illustration: ${name}`;
  const status=path?'Loading image…':item?.artworkStatus==='pending' ? 'Coming soon' : 'Artwork pending';
  return `<span class="${className} image-frame ${path?'has-image':'no-image'}" data-image-path="${escapeHtml(path)}"${retry?'':' role="img" aria-label="'+escapeHtml(alt)+'"'}>${path?artworkImg(path,alt,priority):''}<span class="asset-feedback"${retry?' aria-live="polite"':''}>${status}</span>${retry&&path?'<button type="button" class="asset-retry" data-retry-artwork hidden>Retry image</button>':''}</span>`;
}
function activeArtworkDisplay(item) {
  if(!item || effectiveTemplateKey()!=='periodized-abc')return item;
  const alternative=item.__alternative||/-alt-[12]$/.test(item.id||'');
  const record=window.GYM_COMPANION_ABAC_ARTWORK.resolve({...item,name:item.name||item.title,__alternative:alternative},state.dayIndex);
  const displayed={...item,imageSet:{...(record.imageSet||{})},artworkStatus:record.artworkStatus,mappingStatus:record.mappingStatus,...(alternative?{
    equipment:record.equipment,
    startInstruction:record.startInstruction||'Setup instructions under review for this exercise.',
    movementInstruction:record.movementInstruction||'Movement instructions under review for this exercise.',
    phaseBriefs:record.phaseBriefs,
    safetyCue:record.safetyCue||record.detailContent?.safetyCue||'Stop for sharp pain, dizziness, or unusual breathlessness.'
  }:{})};
  return window.GYM_COMPANION_ABAC_CONTENT.enrich(displayed,state.dayIndex,state.preferences.tier);
}
function detailLinkKey(item) {
  if(effectiveTemplateKey()!=='periodized-abc'&&!getTrainerPlan(state.planId))return slugify(item?.slug||item?.name||item?.title||'');
  state.detailTargets ||= new Map();
  const key='occurrence-'+state.detailTargets.size;
  state.detailTargets.set(key,activeArtworkDisplay(item));
  return key;
}
function openExerciseDetail(button) {
  const item=detailItem(button.dataset.detailKey);
  if(!item){state.message='This exercise detail is unavailable. Return to the workout and try again.';render();return;}
  state.detailVisit=(state.detailVisit||0)+1;
  const anchor=button.closest('article')||button;
  const context={screen:state.screen,dayIndex:state.dayIndex,button,anchor,anchorTop:anchor.getBoundingClientRect().top,width:window.innerWidth,visit:state.detailVisit,x:window.scrollX,y:window.scrollY,
    scrolls:[...app.querySelectorAll('*')].filter(node=>node.scrollTop||node.scrollLeft).map(node=>({node,top:node.scrollTop,left:node.scrollLeft})),
    fragment:document.createDocumentFragment(),token:'fitness7-detail-'+state.detailVisit};
  while(app.firstChild)context.fragment.appendChild(app.firstChild);
  state.detailReturn=context;state.detailItem=item;state.screen='detail';
  history.pushState({...history.state,fitness7Detail:context.token},'',location.href);
  render();window.scrollTo({left:0,top:0,behavior:'instant'});
}
function restoreExerciseOrigin() {
  const context=state.detailReturn;
  if(!context){state.detailItem=null;state.screen='workout';render();return;}
  state.detailReturn=null;state.detailItem=null;state.screen=context.screen;state.dayIndex=context.dayIndex;
  app.replaceChildren(context.fragment);
  const restore=()=>{
    for(const {node,top,left} of context.scrolls){node.scrollTop=top;node.scrollLeft=left;}
    if(context.button.isConnected)context.button.focus({preventScroll:true});
    const top=window.innerWidth===context.width?context.y:Math.max(0,window.scrollY+context.anchor.getBoundingClientRect().top-context.anchorTop);
    window.scrollTo({left:context.x,top,behavior:'instant'});
  };
  restore();requestAnimationFrame(()=>{if(state.screen===context.screen&&state.dayIndex===context.dayIndex&&state.detailVisit===context.visit&&!state.detailReturn)restore();});
}
function closeExerciseDetail() {
  if(state.detailReturn && history.state?.fitness7Detail===state.detailReturn.token)history.back();
  else restoreExerciseOrigin();
}
window.addEventListener('popstate',event=>{
  if(state.screen==='detail' && state.detailReturn && event.state?.fitness7Detail!==state.detailReturn.token)restoreExerciseOrigin();
});
window.fitness7ImageReady = image => {
  const frame=image.parentElement;
  if(!frame?.dataset.imagePath) return;
  frame.classList.remove('asset-missing');
  frame.classList.add('asset-loaded');
  image.hidden=false;
  const action=frame.querySelector('[data-retry-artwork]');
  if(action) action.hidden=true;
};
window.fitness7ImageError = image => {
  const frame=image.parentElement;
  if(!frame?.dataset.imagePath) return;
  frame.classList.remove('asset-loaded');
  frame.classList.add('asset-missing');
  image.hidden=true;
  const feedback=frame.querySelector('.asset-feedback');
  if(feedback) feedback.textContent='Image unavailable';
  const action=frame.querySelector('[data-retry-artwork]');
  if(action) action.hidden=false;
  console.warn('[Fitness 7] Artwork unavailable:', frame.dataset.imagePath);
};
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-retry-artwork]');
  if(!action) return;
  const frame=action.closest('[data-image-path]'), image=frame?.querySelector('img');
  if(!image||!frame.dataset.imagePath) return;
  const url=new URL(frame.dataset.imagePath,document.baseURI);
  if(url.origin!==location.origin) return;
  // Bypass a cached failure only on explicit retry; healthy requests keep their canonical URL.
  url.searchParams.set('retry',Date.now().toString(36));
  frame.classList.remove('asset-missing','asset-loaded');
  action.hidden=true;
  const feedback=frame.querySelector('.asset-feedback');
  if(feedback) feedback.textContent='Loading image…';
  image.loading='eager';
  image.hidden=false;
  image.src=url.href;
});
const logo = '<span class="brand"><img src="assets/fitness7-hero-logo.png" alt="Fitness 7"></span>';
const iso = date => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const scheduledDate = index => { const date = new Date(); date.setHours(0,0,0,0); date.setDate(date.getDate()+((index+1-date.getDay()+7)%7)); return date; };
const initialDayIndex = () => { const weekday=new Date().getDay(); return weekday>=1&&weekday<=6 ? weekday-1 : 0; };
const emptyProgress = () => ({slots:{},choices:{},warmup:{},tendon:{},recovery:{},extras:{}});
const dayGroups = [['back','biceps'],['chest','triceps'],['core'],['legs'],['shoulders','biceps','triceps'],['core','biceps','triceps']];
const state = { planId:readWorkoutPlanSelection(), user:null,profile:null,membership:null,plans:[],sessions:[],library:[],preferences:{template_key:'periodized-abc',tier:'intermediate'},extras:[],guidedExtras:{},habitTemplate:training.habitDefaults,habitLog:{},screen:'home',dayIndex:initialDayIndex(),detailItem:null,showExtras:false,calendarMonth:new Date(new Date().getFullYear(),new Date().getMonth(),1),historyDate:null,message:'',demo:false };
const tierDefaults = {
  beginner: { label:'Beginner', summary:'Build repeatable technique with stable volume.', rir:'3 RIR', tempo:'3–1–2', progression:'Add reps first. Add the smallest load only after every rep is controlled.', extras:'Normally 0–1 optional extra.' },
  intermediate: { label:'Intermediate', summary:'Progress compounds and accessories without sacrificing form.', rir:'1–2 RIR', tempo:'2–1–2', progression:'Use double progression: reach the rep ceiling, then add the smallest practical load.', extras:'Up to 2 optional extras.' },
  expert: { label:'Expert', summary:'Higher loading and volume with deliberate fatigue control.', rir:'1 RIR', tempo:'3–0–1', progression:'Progress one variable at a time; only the final isolation set may reach 0–1 RIR.', extras:'Up to 2 optional extras; never use forced reps by default.' }
};
const dayOutcomes = [
  {name:'Pull A', week:'Establish cleaner vertical pulls and a repeatable back-training baseline.', month:'Better lat engagement, grip tolerance, and control through rows and curls.', quarter:'Measurable rep or load progress with stronger back and biceps control.', half:'More visible back width and arm proportion may develop with consistent recovery and nutrition.'},
  {name:'Push A', week:'Build a stable pressing setup and learn consistent chest and triceps paths.', month:'Improve pressing work capacity and control through chest-focused ranges.', quarter:'Measurable press progression and improved upper-chest and triceps development.', half:'Chest shape and pressing strength may become more apparent with steady adherence.'},
  {name:'Legs A', week:'Establish comfortable squat, hinge, and single-leg movement patterns.', month:'Improve lower-body work capacity, balance, and controlled training depth.', quarter:'Build measurable squat or leg-press progress with stronger quads and hamstrings.', half:'Leg shape, balance, and overall lower-body strength may improve with adequate recovery.'},
  {name:'Pull B', week:'Learn distinct upper-back angles without relying on momentum.', month:'Improve scapular control, rowing endurance, and biceps consistency.', quarter:'Progress row and pulldown performance while improving upper-back density.', half:'Back thickness and arm balance may become more visible when training remains consistent.'},
  {name:'Push B', week:'Establish shoulder-friendly pressing and lateral-raise mechanics.', month:'Improve delt control and triceps endurance without excessive joint stress.', quarter:'Build measurable shoulder-press and accessory progress across multiple angles.', half:'Shoulder cap and upper-body proportion may improve with consistent technique and recovery.'},
  {name:'Legs B + Core', week:'Establish stable posterior-chain and trunk-bracing patterns.', month:'Improve hamstring, glute, calf, and core work capacity.', quarter:'Progress hinge and core-control performance while improving lower-body balance.', half:'Posterior-chain strength, trunk control, and lower-body proportion may become more apparent.'}
];

const abacDayOutcomes = [{"name":"Chest + back","week":"Practise controlled pressing, rowing and pulldown technique.","month":"Build repeatable chest and back training with steady recovery.","quarter":"Track rep or load improvements in the scheduled presses and pulls.","half":"Review chest and back strength trends alongside recovery and nutrition."},{"name":"Core","week":"Practise controlled rotation, abdominal draw-in and trunk stability.","month":"Build consistency across the scheduled core movements.","quarter":"Track controlled repetitions and holds without losing position.","half":"Review core control and exercise tolerance over time."},{"name":"Legs + glutes","week":"Practise controlled hinges, leg presses and single-leg work.","month":"Build repeatable lower-body training and balance.","quarter":"Track rep or load improvements in the scheduled leg movements.","half":"Review lower-body strength and recovery trends."},{"name":"Upper body","week":"Practise the scheduled shoulder presses, chest work, rows and curls.","month":"Build balanced upper-body training with controlled joint paths.","quarter":"Track rep or load improvements across the scheduled upper-body movements.","half":"Review upper-body strength and exercise tolerance over time."},{"name":"Core","week":"Practise pelvic control, rotation and stable plank positions.","month":"Build repeatable core work without rushing the movement.","quarter":"Track controlled repetitions and hold duration in the scheduled core work.","half":"Review core control and exercise tolerance over time."},{"name":"Glutes + hamstrings + back","week":"Practise hip extension, hinge technique and controlled pulling.","month":"Build consistent posterior-chain and back training.","quarter":"Track rep or load improvements in the scheduled bridges, hinges and rows.","half":"Review posterior-chain strength alongside recovery."}];

function notice() { return state.message ? `<p class="notice">${escapeHtml(state.message)}</p>` : ''; }
function banner() { return ''; }
function header() {
 const options=[existingPlan,...trainerPlans].map(({id,label})=>`<option value="${id}"${state.planId===id?' selected':''}>${escapeHtml(label)}</option>`).join('');
 return `<header class="workout-header"><div class="topbar">${logo}<span class="version-badge">V${RELEASE_VERSION}</span><div class="topbar-actions"><button class="avatar" data-screen="profile" aria-label="Open progress">◷</button></div></div><label class="workout-plan-switch"><span>Workout plan</span><select data-workout-plan>${options}</select></label></header>`;
}

function biweeklyReadiness() {
  const movements=biweeklyArtwork.movements||[];
  const approved=movements.filter(item=>item.artworkStatus==='complete'&&item.visualReviewStatus==='approved'&&item.coachReviewStatus==='approved');
  return { ready: movements.length>0&&approved.length===movements.length, approved:approved.length, total:movements.length };
}
function biweeklyPreviewMode() { return effectiveTemplateKey()==='periodized-abc'&&!biweeklyReadiness().ready; }
// The active member experience is intentionally ABAC-only.  Historical
// snapshots keep their original source_version, but the live selector and
// renderer always resolve to the periodized A–B–A–C plan.
function effectiveTemplateKey() { return getTrainerPlan(state.planId)?.id||'periodized-abc'; }
function currentTemplate() { const trainer=getTrainerPlan(state.planId);if(trainer)return {name:trainer.label,days:getTrainerDays(trainer.id)};return effectiveTemplateKey()==='periodized-abc' ? { name:'3-Phase Progression Plan', days:periodized.days.filter(day=>day.weekKey==='A'&&day.dayIndex<6) } : effectiveTemplateKey()==='threeweek-ppl' ? { name:v53Plan.name||v53Plan.label||'3-Week PPL Rotation', days:v5Routine } : effectiveTemplateKey()==='biweekly' ? { name:'Bi-Weekly Activity', days:[] } : (training.templates[effectiveTemplateKey()] || training.templates.v5ppl); }
function activeSourceVersion() { if(getTrainerPlan(state.planId))return state.planId+'-v1';return effectiveTemplateKey()==='periodized-abc' ? periodized.planVersion : effectiveTemplateKey()==='threeweek-ppl' ? v53Plan.planVersion : effectiveTemplateKey()==='biweekly' ? 'biweekly-v1' : 'v5'; }
function mondayIso(date=new Date()) { const value=new Date(date); value.setHours(0,0,0,0); value.setDate(value.getDate()-((value.getDay()+6)%7)); return iso(value); }
function rotationWeek(date=new Date(), anchorIso=state.preferences.rotation_anchor_date||mondayIso(new Date())) {
  const anchor=new Date(`${anchorIso}T00:00:00`);
  const monday=new Date(date); monday.setHours(0,0,0,0); monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
  const diff=Math.floor((monday-anchor)/86400000/7);
  return ((diff%3)+3)%3+1;
}
function threeWeekPlan(dayIndex, date=scheduledDate(dayIndex)) {
  const week=rotationWeek(date), tier=state.preferences.tier||'intermediate';
  const resolved=v53Plan.resolveDay ? v53Plan.resolveDay(dayIndex,{weekIndex:week,tier}) : null;
  if(!resolved)return null;
  const sourceWarmup=resolved.warmup||v5Routine[dayIndex]?.warmup?.steps||[];
  const warmup=[...sourceWarmup,...(v53Plan.warmup?.[dayIndex]||v53Content.warmup?.[dayIndex]||[])];
  const tendon=v53Content.tendon?.[dayIndex]||[];
  const slots=(resolved.coreSlots||[]).map((slot,position)=>({id:slot.id,position,exercise:routineExercise(slot.primary),alternative:routineExercise(slot.alternative),third:routineExercise(slot.third)}));
  return {id:`threeweek-plan-${dayIndex}`,day_index:dayIndex,focus:resolved.focus,weekKey:`Week ${week}`,rotationWeek:week,defaultChoice:week-1,warmup,tendon,recovery:resolved.recovery||v5Routine[dayIndex]?.finish?.steps||[],member_plan_slots:slots,extras:(resolved.optionalSlots||[]).map(item=>routineExercise(item))};
}
function biweeklyWeekKey(date=new Date()) {
  const anchor=new Date(`${biweekly.anchorDate||'2026-08-24'}T00:00:00`);
  const monday=new Date(date); monday.setHours(0,0,0,0); monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
  const diff=Math.floor((monday-anchor)/86400000/7);
  return ((diff%2)+2)%2===0?'A':'B';
}
function biweeklyDay(dayIndex, date=scheduledDate(dayIndex)) { return biweekly.days.find(day=>day.weekKey===biweeklyWeekKey(date)&&day.dayIndex===dayIndex) || biweekly.days.find(day=>day.weekKey==='A'&&day.dayIndex===dayIndex); }
const tuesdayQaWeek = (() => {
  const params = new URLSearchParams(window.location.search);
  return params.get('qa')==='tuesday-v3' && ['A','B','C'].includes(params.get('week')) ? params.get('week') : null;
})();
function periodizedWeekKey(date=new Date()) {
  const anchor=new Date(`${periodized.anchorDate||mondayIso(new Date())}T00:00:00`);
  const monday=new Date(date); monday.setHours(0,0,0,0); monday.setDate(monday.getDate()-((monday.getDay()+6)%7));
  const diff=Math.floor((monday-anchor)/86400000/7);
  const index=((diff%periodized.cadence.length)+periodized.cadence.length)%periodized.cadence.length;
  return periodized.cadence[index]||'A';
}
function periodizedDay(dayIndex, date=scheduledDate(dayIndex)) { const key=dayIndex===1&&tuesdayQaWeek ? tuesdayQaWeek : periodizedWeekKey(date); return periodized.days.find(day=>day.weekKey===key&&day.dayIndex===dayIndex) || periodized.days.find(day=>day.weekKey==='A'&&day.dayIndex===dayIndex); }
function v2ArtworkRecord(item) {
  if (!item) return null;
  const name=item.name||item.title||'';
  const nameSlug=slugify(name);
  const runtimeId=item.__alternative ? `periodized-${nameSlug}` : (item.stableMovementId||`periodized-${nameSlug}`);
  return Object.values(periodizedV2Pilot.movements||{}).find(record => record.stableMovementId===runtimeId || (record.runtimeIds||[]).includes(runtimeId) || slugify(record.name)===nameSlug) || null;
}
function rawBiweeklyRegistryRecord(item) {
  // Legacy-only lookup. Active ABAC artwork is resolved exclusively by the
  // explicit shared registry; old snapshot records are never rewritten.
  const name=item?.name||item?.title||'', slug=slugify(name);
  const v2=v2ArtworkRecord(item);
  if(v2)return v2;
  const staged=Object.values(periodizedArtwork.movements||{}).find(record=>record.stableMovementId===slug||record.name===name||(record.aliases||[]).includes(name));
  if(staged)return staged;
  return (biweeklyArtwork.movements||[]).find(record=>record.stableMovementId===slug||record.name===name||(record.aliases||[]).includes(name));
}
function biweeklyRegistryRecord(item) {
  if(effectiveTemplateKey()==='periodized-abc') return window.GYM_COMPANION_ABAC_ARTWORK.resolve(item,Number.isInteger(item?.dayIndex)?item.dayIndex:state.dayIndex);
  return rawBiweeklyRegistryRecord(item);
}
function biweeklyItem(item) {
  if(!item)return null;
  let registry=biweeklyRegistryRecord(item);
  // A day-aware registry record is authoritative. In particular, an explicit
  // pending record must not fall through to a legacy image from the source
  // row, which could show another movement's artwork.
  const hasRegistry=Boolean(registry);
  const imageSet=hasRegistry?(registry.imageSet||{}):(item.imageSet||{});
  const exercise={
    id:item.id,
    stableMovementId:registry?.stableMovementId||item.stableMovementId||slugify(item.name),
    slug:slugify(item.name),
    name:item.name,
    image_path:imageSet.movement||imageSet.move||imageSet.start||imageSet.setup||(hasRegistry?null:item.image),
    imageSet,
    alt_text:registry?.altStart||registry?.alt||item.alt_text||`Fitness 7 illustration: ${item.name}`,
    target_muscles:(item.targetGroups||registry?.targetGroups||[]).join(' + ')||'',
    targetGroups:item.targetGroups||registry?.targetGroups||[],
    primaryTargets:item.primaryTargets||registry?.primaryTargets||item.targetGroups||registry?.targetGroups||[],
    secondaryTargets:item.secondaryTargets||registry?.secondaryTargets||[],
    __alternative:Boolean(item.__alternative),
    equipment:item.__alternative?registry?.equipment:(item.equipment||registry?.equipment),
    equipmentStatus:item.__alternative?(registry?.equipmentStatus||'Execution details under review'):(item.equipmentStatus||registry?.equipmentStatus),
    artworkStatus:registry?.artworkStatus||'pending',
    reviewOnly:Boolean(registry?.reviewOnly),
    mappingStatus:registry?.mappingStatus,
    canonicalMovementId:registry?.canonicalMovementId||registry?.stableMovementId,
    description:item.__alternative?(registry?.description||registry?.cardDescription):(item.description||item.cardDescription||registry?.description||registry?.cardDescription),
    cardDescription:item.__alternative?(registry?.cardDescription||registry?.description):(item.cardDescription||item.description||registry?.cardDescription||registry?.description),
    scheme:item.prescriptions?.[state.preferences.tier]||item.scheme||item.duration||'',
    prescriptions:item.prescriptions,
    levelEligibility:item.levelEligibility,
    cue:item.__alternative?registry?.movementInstruction:item.cue,
    why:item.__alternative?registry?.detailContent?.why:(item.detailContent?.why||item.why),
    commonMistake:item.__alternative?registry?.detailContent?.commonMistake:(item.detailContent?.commonMistake||item.commonMistake),
    safetyCue:item.__alternative?(registry?.safetyCue||registry?.detailContent?.safetyCue):(item.safetyCue||item.detailContent?.safetyCue),
    startInstruction:registry?.startInstruction||(item.__alternative?'Setup instructions under review for this exercise.':item.startInstruction),
    movementInstruction:registry?.movementInstruction||(item.__alternative?'Movement instructions under review for this exercise.':item.movementInstruction),
    directionCue:registry?.directionCue||item.directionCue,
    phaseBriefs:registry?.startInstruction ? {
      start:{instruction:registry.startInstruction,directionCue:registry.directionCue||''},
      movement:{instruction:registry.movementInstruction,directionCue:registry.directionCue||''}
    } : (item.__alternative?registry?.phaseBriefs:(item.detailContent?.phaseBriefs||item.phaseBriefs)),
    sourceSheetRow:item.sourceSheetRow,
    sourceSheetRows:item.sourceSheetRows||[item.sourceSheetRow],
    role:item.role,
    phase:item.phase,
    isOptional:item.role==='optional'
  };
  // In review preview, retain the actual alternative record even while its art
  // is being produced. It never borrows the primary movement's image set.
  if(item.__alternative && exercise.artworkStatus!=='complete' && !biweeklyPreviewMode()) return null;
  if(effectiveTemplateKey()==='periodized-abc') {
    Object.assign(exercise, window.GYM_COMPANION_ABAC_CLASSIFICATION.register(exercise));
    exercise.target_muscles=exercise.primaryTargets.join(' + ');
  }
  return normalizeExercise(exercise);
}
function biweeklySourceItemById(id) { for (const day of biweekly.days || []) { const item=[...(day.warmup||[]),...(day.coreSlots||[]),...(day.optionalSlots||[]),...(day.cardio||[]),...(day.recovery||[])].find(candidate=>candidate.id===id); if(item) return item; } return null; }
function periodizedSourceItemById(id) { for (const day of periodized.days || []) { const item=[...(day.warmup||[]),...(day.coreSlots||[]),...(day.optionalSlots||[]),...(day.cardio||[]),...(day.recovery||[])].find(candidate=>candidate.id===id); if(item) return item; } return null; }
function resolveExerciseById(id) { return state.library.map(normalizeExercise).find(item=>item.id===id) || training.catalog.find(item=>item.id===id) || (effectiveTemplateKey()==='periodized-abc' ? biweeklyItem(periodizedSourceItemById(id)) : null); }
function periodizedResolvedItem(item,tier) {
  if (!item) return item;
  const name=String(item.name||'').toLowerCase();
  if (name==='transverse abdominis stomach vacuum' || name==='transverse abdominis stomach vacuums') {
    const plural = name.endsWith('vacuums');
    const target=plural
      ? (tier==='expert'
        ? { id:'periodized-seated-stomach-vacuum', stableMovementId:'periodized-seated-stomach-vacuum', name:'Seated Stomach Vacuum' }
        : tier==='intermediate'
          ? { id:'periodized-standing-stomach-vacuum', stableMovementId:'periodized-standing-stomach-vacuum', name:'Standing Stomach Vacuum' }
          : { id:'periodized-lying-vacuum', stableMovementId:'periodized-lying-vacuum', name:'Lying Stomach Vacuum' })
      : (tier==='expert'
        ? { id:'periodized-standing-stomach-vacuum', stableMovementId:'periodized-standing-stomach-vacuum', name:'Standing Stomach Vacuum' }
        : tier==='intermediate'
          ? { id:'periodized-quadruped-vacuum', stableMovementId:'periodized-quadruped-vacuum', name:'Quadruped Vacuum' }
          : { id:'periodized-lying-vacuum', stableMovementId:'periodized-lying-vacuum', name:'Lying Stomach Vacuum' });
    return {...item,...target};
  }
  if (name==='intervals') {
    const target=tier==='expert'
      ? { id:'periodized-bike-sprint-intervals', stableMovementId:'periodized-bike-sprint-intervals', name:'Stationary Bike Sprint Intervals' }
      : tier==='intermediate'
        ? { id:'biweekly-incline-walk', stableMovementId:'biweekly-15-min-liss-incline-walk-speed-3-8-km-h-incline-9', name:'Incline Treadmill Intervals' }
        : { id:'periodized-elliptical-intervals', stableMovementId:'periodized-elliptical-intervals', name:'Elliptical Intervals' };
    return {...item,...target};
  }
  return item;
}
function biweeklyPlan(dayIndex, date=scheduledDate(dayIndex)) {
  const day=biweeklyDay(dayIndex,date); if(!day)return null;
  const tier=state.preferences.tier||'intermediate';
  const tierPlan=day.tierPlans?.[tier]||{};
  const sourceSlots=tierPlan.coreSlots?.length?tierPlan.coreSlots:(day.coreSlots||[]);
  const slots=sourceSlots.map((item,position)=>({id:item.id,position,exercise:biweeklyItem(item),alternative:item.alternatives?.[0]?biweeklyItem({...item,__alternative:true,id:`${item.id}-alt-1`,name:item.alternatives[0],imageSet:{}}):null,third:item.alternatives?.[1]?biweeklyItem({...item,__alternative:true,id:`${item.id}-alt-2`,name:item.alternatives[1],imageSet:{}}):null}));
  const guided=items=>items.map(item=>{const normalized=biweeklyItem(item);return normalized?({...normalized,title:item.name,duration:item.prescriptions?.[state.preferences.tier]||normalized.scheme||'',image:previewImage(normalized),alt:normalized.alt_text||`Fitness 7 illustration: ${item.name}`,recommended:true}):null;}).filter(Boolean);
  const optionalSource=tierPlan.optionalSlots?.length?tierPlan.optionalSlots:(day.optionalSlots||[]);
  return {id:`biweekly-${day.weekKey}-${day.dayIndex}`,day_index:dayIndex,weekKey:day.weekKey,focus:day.focus,targetGroups:day.targetGroups,warmup:guided(day.warmup),tendon:v53Plan.tendon?.[dayIndex]||v53Content.tendon?.[dayIndex]||[],recovery:guided([...day.cardio,...day.recovery]),member_plan_slots:slots,extras:optionalSource.map(biweeklyItem)};
}
function periodizedPlan(dayIndex, date=scheduledDate(dayIndex)) {
  const day=periodizedDay(dayIndex,date); if(!day)return null;
  const tier=state.preferences.tier||periodized.defaultTier||'intermediate';
  const sourceSlots=day.coreSlots||[];
  const resolveSelectable=(rawItem, extra={})=>{const normalized=biweeklyItem({...rawItem,dayIndex,...extra});return normalized?.reviewOnly?null:normalized;};
  const slots=sourceSlots.map((rawItem,position)=>{const item=periodizedResolvedItem(rawItem,tier);return {id:item.id,position,exercise:resolveSelectable(item),alternative:item.alternatives?.[0]?resolveSelectable(item,{id:`${item.id}-alt-1`,name:item.alternatives[0],__alternative:true,imageSet:{}}):null,third:item.alternatives?.[1]?resolveSelectable(item,{id:`${item.id}-alt-2`,name:item.alternatives[1],__alternative:true,imageSet:{}}):null};}).filter(slot=>slot.exercise);
  const guided=items=>(items||[]).map(rawItem=>{const item=periodizedResolvedItem(rawItem,tier);const normalized=resolveSelectable(item);return normalized?({...normalized,title:item.name,duration:item.prescriptions?.[tier]||normalized.scheme||'',image:previewImage(normalized),alt:normalized.alt_text||`Fitness 7 illustration: ${item.name}`,recommended:true}):null;}).filter(Boolean);
  const optional=(day.optionalSlots||[]).filter(item=>item.levelEligibility?.[tier]!==false).map(item=>resolveSelectable(item)).filter(Boolean);
  const tendonSource=v53Content.tendon?.[dayIndex] ? [v53Content.tendon[dayIndex]] : [];
  const tendon=tendonSource.map(item=>biweeklyItem(item)).filter(Boolean);
  return {id:`periodized-${day.weekKey}-${day.dayIndex}`,day_index:dayIndex,weekKey:day.weekKey,focus:day.focus,targetGroups:day.targetGroups,warmup:guided(day.warmup),tendon,recovery:guided([...(day.cardio||[]),...(day.recovery||[])]),member_plan_slots:slots,extras:optional,rotationWeek:periodized.cadence.indexOf(day.weekKey)+1,defaultChoice:0};
}
const slugify = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'');
function targetGroupsForDay(index) {
  const key=effectiveTemplateKey();
  if(key==='periodized-abc') return [...new Set(planSlots(periodizedPlan(index)).flatMap(slot=>slot.exercise.targetGroups||[]).filter(group=>!['mobility','cardio','status'].includes(group)))];
  if(key==='threeweek-ppl') return v53Plan.days?.[1]?.[index]?.targetGroups || dayGroups[index] || [];
  return key==='biweekly' ? (biweeklyDay(index,scheduledDate(index))?.targetGroups || dayGroups[index] || []) : (currentTemplate()?.days?.[index]?.targetGroups || dayGroups[index] || []);
}
function libraryBySlug(value) { const slug=slugify(value); return normalizeExercise(state.library.find(item => item.slug === value || item.slug === slug) || training.catalog.find(item => item.slug === value || item.slug === slug)); }
function planSlots(plan) { return [...(plan?.member_plan_slots || [])].sort((a,b) => a.position-b.position); }
const memberDayFocusLabels = ['Chest + back','Core','Legs + glutes','Upper body','Core','Glutes + hamstrings + back'];
function memberDayPresentation(dayIndex, plan=displayPlan(dayIndex)) {
  const weekKey=String(plan?.weekKey||'').replace(/^Week\s*/,'');
  const progressionLabel={A:'Progression 1 of 3',B:'Progression 2 of 3',C:'Progression 3 of 3'}[weekKey]||'';
  return {focusLabel:getTrainerPlan(state.planId)?(plan?.focus||'Workout'):memberDayFocusLabels[dayIndex]||'Training session',exerciseCount:planSlots(plan).length,progressionLabel};
}
function memberSnapshotPresentation(session) {
  const dayIndex=Number.isInteger(session?.day_index)?session.day_index:null;
  const isAbac = [session?.source_version,session?.plan_snapshot?.source_version].includes('periodized-abc-v1');
  if(isAbac && dayIndex!==null && dayIndex>=0 && dayIndex<memberDayFocusLabels.length) {
    const weekKey=String(session?.plan_snapshot?.week_key||'').replace(/^Week\s*/,'');
    return {focusLabel:memberDayFocusLabels[dayIndex],progressionLabel:{A:'Progression 1 of 3',B:'Progression 2 of 3',C:'Progression 3 of 3'}[weekKey]||''};
  }
  return {focusLabel:session?.plan_snapshot?.focus||'Workout',progressionLabel:''};
}
function applyMemberPresentation() {
  if (effectiveTemplateKey()!=='periodized-abc') return;
  if (state.screen==='workout') {
    const plan=displayPlan(state.dayIndex), presentation=memberDayPresentation(state.dayIndex,plan), title=document.querySelector('.detail-head h1');
    if (title) title.textContent=presentation.focusLabel;
    document.querySelectorAll('.rotation-badge').forEach(node=>node.remove());
    const detailHead=document.querySelector('.detail-head > div');
    if (detailHead && presentation.progressionLabel && !detailHead.querySelector('.progression-nudge')) {
      const nudge=document.createElement('small'); nudge.className='progression-nudge'; nudge.textContent=presentation.progressionLabel; detailHead.appendChild(nudge);
    }
    const optionalNote=document.querySelector('.optional-picker .muted');
    if (optionalNote) optionalNote.textContent='Only compatible options for this day are shown.';
  }
}
function habitCompleteCount() { return Object.values(state.habitLog || {}).filter(Boolean).length; }
function hasCheckedValue(group) { return Object.values(group || {}).some(Boolean); }
function hasWorkoutActivity(session) { const progress=session?.progress||{}; return ['slots','warmup','tendon','recovery','extras'].some(key=>hasCheckedValue(progress[key])); }
function visibleSessions() { return state.sessions.filter(hasWorkoutActivity); }
function movementClass(item) {
  const text=`${item?.movement_pattern||''} ${item?.name||item?.title||''}`.toLowerCase();
  if (/cardio|walk|bike|interval|stretch|mobility|rehearsal|circle|rotation|rock|march/.test(text)) return 'guided';
  if (/squat|deadlift|rdl|press|pull-up|pulldown|row|lunge|leg press|hip extension/.test(text)) return 'compound';
  if (/plank|pallof|dead bug|crunch|knee raise/.test(text)) return 'core';
  return 'isolation';
}
function prescriptionTierKey(tier) { return tier==='expert' ? 'advanced' : tier; }
function parsePrescriptionText(value) {
  const text=String(value||'').replace(/[×X]/g,'x').replace(/\s+/g,' ').trim();
  if(!text)return null;
  const normalize=value=>value?.replace(/\s*[–-]\s*/g,'–')||null;
  const restPattern=/(?:rest\s*:?\s*(\d+(?:\s*[–-]\s*\d+)?)\s*(seconds?|secs?|s|minutes?|mins?|min|m)\b|(\d+(?:\s*[–-]\s*\d+)?)\s*(seconds?|secs?|s|minutes?|mins?|min|m)\s*rest\b)/ig;
  const restMatch=[...text.matchAll(restPattern)][0];
  const rest=restMatch?`${normalize(restMatch[1]||restMatch[3])} ${/^m/i.test(restMatch[2]||restMatch[4])?'min':'sec'}`:null;
  // Work quantities must come from the authored dose, not rest, Focus/Tempo
  // copy, or a parenthetical pause in an otherwise repetition-based exercise.
  const dose=text.replace(restPattern,'').split(/\s*[|·]\s*/).filter(part=>!/^\s*(?:focus|tempo|cue|rir|rest|intensity)\s*:/i.test(part)).join(' | ').replace(/\([^)]*\)/g,'');
  const setMatch=dose.match(/(\d+(?:\s*[–-]\s*\d+)?)\s*(?:sets?|rounds?)\b/i)||dose.match(/(?:^|\|)\s*(\d+(?:\s*[–-]\s*\d+)?)\s*x\s*\d/i);
  const sets=normalize(setMatch?.[1]);
  const qualifier='(?:\\/\\s*(?:side|leg|direction)|(?:each|per)\\s+(?:side|leg|direction)|total)';
  const repsMatch=dose.match(new RegExp('(\\d+(?:\\s*[–-]\\s*\\d+)?)\\s*(?:slow\\s+|controlled\\s+)?(reps?|repetitions?|steps?|rotations?)\\b\\s*('+qualifier+')?','i'));
  const durationMatch=!repsMatch?dose.match(new RegExp('(\\d+(?:\\s*[–-]\\s*\\d+)?)\\s*(seconds?|secs?|s|minutes?|mins?|min|m)\\b\\s*('+qualifier+')?','i')):null;
  const sideMatch=!repsMatch&&!durationMatch?dose.match(new RegExp('(\\d+(?:\\s*[–-]\\s*\\d+)?)\\s*('+qualifier+')','i')):null;
  const bareReps=!repsMatch&&!durationMatch&&!sideMatch?dose.match(/x\s*(\d+(?:\s*[–-]\s*\d+)?)/i):null;
  const suffix=value=>value?.trim().replace(/^\/\s*/,'per ')||'';
  const reps=repsMatch?`${normalize(repsMatch[1])}${repsMatch[3]?' '+suffix(repsMatch[3]):''}`:sideMatch?`${normalize(sideMatch[1])} ${suffix(sideMatch[2])}`:normalize(bareReps?.[1]);
  const duration=durationMatch?`${normalize(durationMatch[1])} ${/^m/i.test(durationMatch[2])?'min':'sec'}${durationMatch[3]?' '+suffix(durationMatch[3]):''}`:null;
  const repUnit=repsMatch&&/step/i.test(repsMatch[2])?'steps':repsMatch&&/rotation/i.test(repsMatch[2])?'rotations':'reps';
  const trainingMethod=/superset/i.test(dose)?'Superset':/circuit/i.test(dose)?'Circuit':/drop\s*set/i.test(dose)?'Drop set':/tempo\s*set/i.test(dose)?'Tempo set':/interval/i.test(dose)?'Interval':/unilateral alternating set/i.test(dose)?'Unilateral alternating set':duration&&/isometric|hold/i.test(dose)?'Isometric hold':null;
  if(!reps&&!duration)return null;
  return {sets,reps,duration,repUnit,rest,trainingMethod,source:'authored',sourceText:text};
}
function authoredPrescription(item,tier) {
  const key=prescriptionTierKey(tier), source=item?.prescriptions?.[key] ?? item?.prescriptions?.[tier];
  if(source&&typeof source==='object'&&(source.reps!=null||source.duration!=null))return {
    sets:source.sets!=null?String(source.sets):null,reps:source.reps!=null?String(source.reps):null,duration:source.duration!=null?String(source.duration):null,
    rest:source.restSeconds!=null?`${source.restSeconds} sec`:source.rest||null,trainingMethod:source.trainingMethod||null,repUnit:'reps',source:'structured'
  };
  const candidate=typeof source==='string'?source:source?.displayDose||source?.scheme||source?.dose||item?.scheme||item?.duration;
  if(/locked|skipped|unavailable|not scheduled/i.test(String(candidate)))return {status:'unavailable',source:'authored',sourceText:String(candidate)};
  return parsePrescriptionText(candidate);
}
function rolePrescriptionDefault(item,tier) {
  const kind=movementClass(item), unilateral=/single|alternating|lunge|split|\/side|\/leg/i.test(`${item?.name||''} ${item?.scheme||''}`), suffix=unilateral?'/side':'';
  if(kind==='guided') return {sets:'1',reps:'8',duration:null,rest:'20 sec',trainingMethod:/isometric|hold/i.test(`${item?.name||''} ${item?.movement_pattern||''}`)?'Isometric hold':null};
  const values={
    beginner: kind==='compound'?{sets:'2–3',reps:`10–12${suffix}`,rest:'90 sec'}:kind==='core'?{sets:'2',reps:`8–12${suffix}`,rest:'45–60 sec'}:{sets:'2',reps:`12–15${suffix}`,rest:'60 sec'},
    intermediate: kind==='compound'?{sets:'3',reps:`6–10${suffix}`,rest:'90–120 sec'}:kind==='core'?{sets:'3',reps:`10–15${suffix}`,rest:'45–60 sec'}:{sets:'3',reps:`10–15${suffix}`,rest:'60–75 sec'},
    expert: kind==='compound'?{sets:'4',reps:`5–8${suffix}`,rest:'120–150 sec'}:kind==='core'?{sets:'3–4',reps:`10–15${suffix}`,rest:'60 sec'}:{sets:'3–4',reps:`8–15${suffix}`,rest:'60–75 sec'}
  };
  return values[tier]||values.intermediate;
}
function progressionFor(item) {
  if(effectiveTemplateKey()==='periodized-abc') {
    if(item?.artworkComponents?.length)return 'Progress each component separately using its guidance below; retain the existing combined prescription and completion control.';
    if(item?.contentReviewStatus==='tier-execution-conflict')return 'The selected prescription and execution need confirmation before progressing this movement.';
    const content=window.GYM_COMPANION_ABAC_CONTENT.resolve(item,state.dayIndex);
    return window.GYM_COMPANION_ABAC_CONTENT.progression[content?.progressionType]||'Progression guidance is under review for this movement. Keep the prescribed workload until the execution is confirmed.';
  }
  const kind=movementClass(item), text=`${item?.equipment||''} ${item?.name||''}`.toLowerCase();
  if(kind==='guided' && /cardio|walk|bike|treadmill/.test(text)) return 'Increase either duration by two minutes or incline/resistance by one small level; change one variable per week.';
  if(kind==='guided') return 'Progress by improving comfortable range, control, or smoothness. Do not add load to force range.';
  if(/machine|cable|pulldown|leg press/.test(text)) return 'Reach the top of the rep range on every set for two sessions, then move up one small stack increment.';
  if(/curl|raise|fly|extension|kickback/.test(text)) return 'Add controlled reps to the top of the range for two sessions, then use the smallest available load increase.';
  if(/bodyweight|pull.?up|push.?up|plank|crunch|knee raise/.test(text)) return 'Reach the top of the rep or time range with control, then reduce assistance or use a harder leverage.';
  if(/isometric|hold/.test(text)) return 'Add five seconds per hold until 45 seconds is comfortable, then increase resistance slightly.';
  return 'When every set reaches the top of the rep range for two sessions with clean form, add the smallest practical load.';
}
function tierPrescription(item, tier=state.preferences.tier) {
  if(/^no cardio\b/i.test(String(item?.name||item?.title||'').trim()))return {sets:'',reps:null,duration:null,rest:'',displayDose:'No cardio scheduled',displayRest:'',scheme:'No cardio scheduled',progression:'No cardio is scheduled for this day.',source:'authored',status:'non-exercise'};
  const cardio=window.GYM_COMPANION_ABAC_CLASSIFICATION.resolve(item).activityType==='cardio';
  if(effectiveTemplateKey()==='periodized-abc'&&cardio&&!authoredPrescription(item,tier))return {sets:'',reps:null,duration:null,rest:'',displayDose:'Cardio prescription under review',displayRest:'',scheme:'Cardio prescription under review',progression:'Duration and intensity need confirmation before progressing.',source:'needs-review',status:'missing-cardio-prescription'};
  const authored=authoredPrescription(item,tier);
  if(item?.workoutRole==='trainer'&&!authored){const dose=item?.scheme||item?.duration||'As prescribed by your trainer';return {sets:'',reps:null,duration:null,rest:'',displayDose:dose,displayRest:'',scheme:dose,progression:item.progression||'Follow your trainer’s progression.',source:'trainer'};}
  const parsed=authored||rolePrescriptionDefault(item,tier), defaults=tierDefaults[tier]||tierDefaults.intermediate;
  if(parsed.status==='unavailable')return {...parsed,sets:'',reps:null,duration:null,rest:'',level:defaults.label,displayDose:'Not scheduled for this level',displayRest:'',scheme:'Not scheduled for this level',progression:'This movement is not scheduled at the selected level.'};
  const isCardio=movementClass(item)==='guided'&&/cardio|walk|bike|treadmill/i.test(`${item?.name||''} ${item?.title||''} ${item?.equipment||''}`);
  const sets=isCardio&& !parsed.sets ? '' : (parsed.sets||'1'), reps=parsed.reps||null, duration=parsed.duration||null, rest=parsed.rest||'As needed';
  const repDose=reps?reps.replace(/^(\d+(?:–\d+)?)(.*)$/,(match,count,suffix)=>`${count} ${parsed.repUnit||'reps'}${suffix}`):'as prescribed';
  const dose=duration ? (sets ? `${sets} ${sets==='1'?'set':'sets'} × ${duration}` : duration) : `${sets} ${sets==='1'?'set':'sets'} × ${repDose}`;
  return { ...parsed, sets, reps, duration, rest, level:defaults.label, scheme:`${dose} · ${rest}`, displayDose:dose, displayRest:rest==='As needed'?'Rest as needed':`${rest} rest`, rir:defaults.rir, tempo:defaults.tempo, progression:progressionFor(item), intensity:tier==='expert'&&movementClass(item)==='isolation'?'Final isolation set may approach technical fatigue; no forced reps.':'' };
}
function prescribeExercise(item,tier=state.preferences.tier) { if(!item)return item; const prescription=tierPrescription(item,tier); return {...item,scheme:prescription.scheme,tierPrescription:prescription}; }
function prescribePlan(plan,tier=state.preferences.tier) { if(!plan)return plan; return {...plan,member_plan_slots:planSlots(plan).map(slot=>({...slot,exercise:prescribeExercise(slot.exercise,tier),alternative:prescribeExercise(slot.alternative,tier),third:prescribeExercise(slot.third,tier)}))}; }
function inferredGroups(item) {
  if(effectiveTemplateKey()==='periodized-abc') return window.GYM_COMPANION_ABAC_CLASSIFICATION.resolve(item).targetGroups;
  if (Array.isArray(item?.targetGroups) && item.targetGroups.length) return item.targetGroups;
  const text=`${item?.target_muscles||''} ${item?.targets||''} ${item?.movement_pattern||''} ${item?.name||''}`.toLowerCase();
  const groups=new Set();
  if (/chest|pectoral|fly|horizontal press/.test(text)) groups.add('chest');
  if (/triceps|elbow extension/.test(text)) groups.add('triceps');
  if (/lat|back|row|rear delt|pulldown|pullover|shoulder extension/.test(text)) groups.add('back');
  if (/biceps|brachialis|forearm|curl|elbow flexion/.test(text)) groups.add('biceps');
  if (/shoulder|side delt|front delt|lateral|vertical press|abduction/.test(text)) groups.add('shoulders');
  if (/quad|glute|hamstring|calf|squat|lunge|hinge|leg|hip extension|knee flexion|knee extension/.test(text)) groups.add('legs');
  if (/abs|core|oblique|trunk|plank|pallof|dead bug|conditioning|cardio|treadmill|bike/.test(text)) groups.add('core');
  return [...groups];
}
function coachingFor(item) {
  if(effectiveTemplateKey()==='periodized-abc') {
    const content=window.GYM_COMPANION_ABAC_CONTENT.resolve(item,state.dayIndex);
    return {description:content?.movementInstruction||'Execution instructions under review for this exercise.',why:'',commonMistake:'',safetyCue:item.safetyCue||'Exercise-specific safety guidance is under review. Stop if you feel sharp pain.',progression:progressionFor(item)};
  }
  const name=String(item?.name||item?.title||'Exercise'), lower=name.toLowerCase(), target=item?.target_muscles||item?.targets||'the working muscles';
  if(/shoulder circles/.test(lower)) return {description:'Stand tall and make smooth circles from the shoulders, gradually increasing the arc.',why:'Raises shoulder temperature and rehearses pain-free range before pressing or pulling.',commonMistake:'Shrugging the neck or moving only the hands.',safetyCue:'Use a smaller circle if the front of the shoulder pinches.',progression:'Increase the circle size before adding repetitions.'};
  if(/around.the.world/.test(lower)) return {description:'Hold the stick wide and trace a slow circle around the head while keeping ribs stacked.',why:'Prepares overhead shoulder control across the angles used in pressing and pulling.',commonMistake:'Arching the lower back to force the stick overhead.',safetyCue:'Widen the grip and stop before shoulder pain.',progression:'Use a slightly narrower grip only when the full arc is comfortable.'};
  if(/thoracic|trunk rotation|rotation/.test(lower)) return {description:'Keep the pelvis quiet and rotate through the ribcage, then return under control.',why:'Gives the upper back the rotation needed to brace and position the shoulders.',commonMistake:'Twisting from the knees or snapping into the end range.',safetyCue:'Keep the range easy and stop for sharp back pain.',progression:'Add one slow repetition per side while keeping the hips still.'};
  if(/pull.?up|pulldown/.test(lower)) return {description:'Start tall with shoulders set, then drive the elbows down and return without swinging.',why:'Builds vertical pulling strength for back width while keeping the shoulder path controlled.',commonMistake:'Leading with the chin or shrugging toward the ears.',safetyCue:'Use assistance or a lighter load if the shoulders lose position.',progression:'Add one controlled repetition before increasing load.'};
  if(/row/.test(lower)) return {description:'Brace the trunk, reach until the shoulder blades glide, then pull elbows toward the ribs.',why:'Adds upper-back thickness and reinforces stable scapular control.',commonMistake:'Jerking the weight or lifting the chest to finish the rep.',safetyCue:'Stop the pull when the shoulders would roll forward.',progression:'Add load only after every rep pauses cleanly at the squeeze.'};
  if(/curl/.test(lower)) return {description:'Keep elbows near the torso, curl without rocking, and lower until the elbow is comfortably extended.',why:'Trains elbow flexors through a repeatable range without borrowing momentum from the back.',commonMistake:'Swinging the shoulders or letting wrists fold.',safetyCue:'Use a lighter load if the front of the elbow becomes painful.',progression:'Reach the top of the rep range with strict form, then add the smallest load.'};
  if(/press|push-up|fly/.test(lower)) return {description:'Set the shoulder blades, keep wrists stacked, and press or arc through a pain-free range.',why:'Builds pressing strength while distributing work across the chest, shoulders, and triceps.',commonMistake:'Flaring the elbows or losing rib control at the bottom.',safetyCue:'Shorten the range if the shoulder feels pinched.',progression:'Add reps first, then a small load increase when the target range is controlled.'};
  if(/squat|lunge|leg press/.test(lower)) return {description:'Brace before the descent, track knees with the toes, and drive through the whole foot to stand.',why:'Builds useful leg strength while keeping the knee and hip path predictable.',commonMistake:'Letting the knees collapse inward or the hips lift from the support.',safetyCue:'Use a depth that keeps the foot planted and the spine comfortable.',progression:'Add a rep per set before increasing load.'};
  if(/deadlift|rdl|hinge/.test(lower)) return {description:'Push the hips back with a long spine, keep the weight close, then squeeze the glutes to stand.',why:'Loads the hamstrings and glutes without turning the movement into a back bend.',commonMistake:'Rounding the lower back or reaching the weight away from the legs.',safetyCue:'Stop the descent when the spine would lose its neutral shape.',progression:'Increase range before load, then add small weight increments.'};
  if(/plank|pallof|dead bug|crunch|knee raise/.test(lower)) return {description:'Brace the trunk, breathe behind the brace, and move only the limbs or cable path you can control.',why:'Builds trunk stiffness that supports heavier pressing, pulling, and leg work.',commonMistake:'Holding the breath or letting the ribs flare.',safetyCue:'Reduce the lever or load when the low back starts to arch.',progression:'Add time or repetitions while keeping the same breathing pattern.'};
  if(/calf/.test(lower)) return {description:'Use the full ankle range, pause at the top, and lower slowly into the stretch.',why:'Builds calf capacity for walking, squatting, and ankle control.',commonMistake:'Bouncing through the bottom or rolling the ankle outward.',safetyCue:'Use support and stop for sharp Achilles pain.',progression:'Add a pause and then small load increases once the range is steady.'};
  return {description:`Perform ${name.toLowerCase()} with a steady tempo and a controlled return.`,why:`Supports the ${target.toLowerCase()} demand of this training day.`,commonMistake:'Using momentum to move past the strongest part of the range.',safetyCue:'Stop for sharp pain, dizziness, or unusual breathlessness.',progression:'Add a controlled repetition before adding load.'};
}
function normalizeExercise(item) { if(!item)return item; const displayed=effectiveTemplateKey()==='periodized-abc'?window.GYM_COMPANION_ABAC_CONTENT.enrich(item,state.dayIndex,state.preferences.tier):item; const normalized={...displayed,targetGroups:inferredGroups(item)}; normalized.exerciseType ||= isStretchOrMobility(normalized)?'mobility':'strength'; normalized.isOptional ||= false; const copy=coachingFor(normalized); normalized.description ||= copy.description; normalized.cardDescription ||= copy.description; normalized.why ||= copy.why; normalized.commonMistake ||= copy.commonMistake; normalized.safetyCue ||= copy.safetyCue; normalized.progression ||= copy.progression; normalized.cue ||= copy.description; return normalized; }
function isStretchOrMobility(item) {
  const text=`${item?.exerciseType||''} ${item?.movement_pattern||''} ${item?.name||''} ${item?.title||''}`.toLowerCase();
  const groups=inferredGroups(item);
  return groups.includes('mobility') || /stretch|mobility|warm.?up|recovery|cooldown/.test(text);
}
function isGuidedMovement(item, panel) {
  if (!item || isStretchOrMobility(item)) return false;
  const text=`${item.exerciseType||''} ${item.movement_pattern||''} ${item.name||''} ${item.title||''}`.toLowerCase();
  if (panel==='warmup') return /activation|rehearsal|bodyweight|mobility|warm/.test(text) || inferredGroups(item).includes('core');
  return /cardio|bike|treadmill|walk|zone 2|cooldown|recovery/.test(text);
}
function routineExercise(option) {
  if (!option) return null;
  const found=libraryBySlug(option.name);
  if(found) return normalizeExercise(found);
  const explicit=option.imageSet||{}, image=option.image||explicit.move||explicit.movement||explicit.start||explicit.setup;
  return normalizeExercise({...option,id:option.id||`routine-${slugify(option.name)}`,slug:slugify(option.name),name:option.name,image_path:image,image:image,imageSet:{setup:explicit.setup||explicit.start,move:explicit.move||explicit.movement||image,return:explicit.return||explicit.move||explicit.movement||image},alt_text:option.alt||option.alt_text||`Fitness 7 illustration: ${option.name}`,target_muscles:(option.targetGroups||option.primaryTargets||[]).join(' + '),scheme:option.scheme||option.duration||'',cue:option.cue||option.formCue||''});
}
function tierSlotOption(slot,tier){ if(!slot)return null; const explicit=slot.tierVariants?.[tier]||slot.tierOptions?.[tier]; if(explicit)return explicit; if(tier==='expert')return slot.third||slot.primary||slot.alternative; if(tier==='beginner')return slot.primary||slot.alternative; return slot.primary||slot.alternative; }
function routinePlan(dayIndex, source=routine, label='routine') { const day=source[dayIndex]; if (!day) return null; const slots=day.tierPlans?.[state.preferences.tier]?.slots||day.slots||[]; return {id:`${label}-plan-${dayIndex}`,day_index:dayIndex,focus:day.focus,warmup:v53Content.warmup[dayIndex]?.length ? [...(day.warmup?.steps||[]),...v53Content.warmup[dayIndex]] : day.warmup?.steps||[],tendon:v53Content.tendon[dayIndex]||[],recovery:day.finish?.steps||[],member_plan_slots:slots.map((slot,position)=>({id:`${label}-slot-${dayIndex}-${position}`,position,exercise:routineExercise(tierSlotOption(slot,state.preferences.tier)),alternative:routineExercise(slot.alternative),third:routineExercise(slot.third)}))}; }
function displayPlan(dayIndex) { if(getTrainerPlan(state.planId))return prescribePlan(toTrainerWorkout(state.planId,dayIndex)); const key=effectiveTemplateKey(); let plan; if (key==='periodized-abc') plan=periodizedPlan(dayIndex); else if (key==='threeweek-ppl') plan=threeWeekPlan(dayIndex); else if (key==='biweekly') plan=biweeklyPlan(dayIndex); else if (key==='fitness7') plan=routinePlan(dayIndex, routine, 'fitness7'); else if (key==='v5ppl') plan=routinePlan(dayIndex, v5Routine, 'v5'); else plan=state.plans.find(item=>item.day_index===dayIndex) || routinePlan(dayIndex, v5Routine, 'v5'); return prescribePlan(plan); }
function detailItem(key) { if(state.detailTargets?.has(key))return state.detailTargets.get(key); if(effectiveTemplateKey()==='periodized-abc' && state.screen!=='artwork')return null; const plan=displayPlan(state.dayIndex), slots=planSlots(plan); const all=[...slots.flatMap(slot=>[slot.exercise,slot.alternative,slot.third].filter(Boolean)),...plan?.warmup||[],...plan?.tendon||[],...plan?.recovery||[],...state.extras.filter(item=>item.day_index===state.dayIndex).map(item=>item.exercise).filter(Boolean)], registry=(biweeklyArtwork.movements||[]).find(item=>item.stableMovementId===key||slugify(item.name)===key||(item.aliases||[]).some(alias=>slugify(alias)===key)); return all.find(item=>slugify(item.slug||item.name||item.title)===key) || (registry?biweeklyItem({id:`biweekly-review-${registry.stableMovementId}`,name:registry.name,imageSet:registry.imageSet,targetGroups:registry.targetGroups,equipment:registry.equipment,equipmentStatus:registry.equipmentStatus,detailContent:registry.detailContent,phaseBriefs:registry.phaseBriefs,role:(registry.roles||[])[0],image:registry.imageSet?.move}):null) || libraryBySlug(key) || {name:key,image_path:`assets/exercises/${key}.png`,alt_text:`Fitness 7 illustration: ${key}`}; }
function phaseAsset(baseImage, phase) { return String(baseImage).replace(/\.png$/i, `-phase-${phase}.png`); }
function approvedVideoUrl(item) {
  if(!item.videoUrl||item.videoReviewStatus!=='approved')return null;
  try {const url=new URL(item.videoUrl);return url.protocol==='https:'&&!url.username&&!url.password&&['youtube.com','www.youtube.com','youtu.be'].includes(url.hostname)&&(!url.port||url.port==='443')?url.href:null;}catch{return null;}
}
function doseMetricLabel(prescription) { return prescription.duration?(prescription.trainingMethod==='Isometric hold'?'Hold':'Duration'):'Reps'; }
function detailRecord(item) {
  const name=item.name||item.title||'Exercise';
  if(item.artworkComponents?.length)return {...item,name,videoUrl:approvedVideoUrl(item),imageSet:{},detailSteps:item.artworkComponents.flatMap(component=>['start','movement'].map(phase=>({componentName:component.name,phase,label:phase==='start'?'Start':'Movement',image:component.imageSet[phase],alt:phase==='start'?component.altStart:component.altMovement,instruction:phase==='start'?component.startInstruction:component.movementInstruction})))};
  const baseImage=item.image_path||item.image||`assets/exercises/${slugify(name)}.png`;
  const target=item.target_muscles||item.targets||'Targeted movement';
  const cue=item.cue||'Move slowly and keep the range comfortable.';
  const equipment=item.equipment||item.equipment_required||'the available setup';
  const supplied=Array.isArray(item.detailSteps)?item.detailSteps:[];
  const suppliedSet=item.imageSet||{};
  const phaseBriefs=item.phaseBriefs||{};
  const explicitStart=item.imageSet?.start, explicitMove=item.imageSet?.movement;
  const activeAbac=effectiveTemplateKey()==='periodized-abc'||item.workoutRole==='trainer';
  const twoFrame=activeAbac||Boolean(explicitStart||explicitMove);
  const phases=twoFrame ? [
    ['start', 'Start', item.startInstruction||phaseBriefs.start?.instruction||phaseBriefs.setup?.instruction||`Set up ${equipment} with a stable base and your joints stacked.`],
    ['movement', 'Movement', item.movementInstruction||phaseBriefs.movement?.instruction||phaseBriefs.move?.instruction||cue]
  ] : [
    ['setup', 'Set up', item.setupInstruction||phaseBriefs.setup?.instruction||`Set up ${equipment} with a stable base and your joints stacked.`],
    ['move', 'Move', item.executionInstruction||phaseBriefs.move?.instruction||cue],
    ['return', 'Return', item.returnInstruction||phaseBriefs.return?.instruction||'Return slowly to the start and keep tension under control.']
  ];
  const imageSet=twoFrame ? {
    start:suppliedSet.start||explicitStart||suppliedSet.setup||(activeAbac?'':phaseAsset(baseImage,'setup')),
    movement:suppliedSet.movement||explicitMove||suppliedSet.move||(activeAbac?'':phaseAsset(baseImage,'move'))
  } : {setup:suppliedSet.setup||phaseAsset(baseImage,'setup'),move:suppliedSet.move||phaseAsset(baseImage,'move'),return:suppliedSet.return||phaseAsset(baseImage,'return')};
  return {...item,name,videoUrl:approvedVideoUrl(item),image_path:baseImage,alt_text:item.alt_text||item.alt||`Fitness 7 illustration: ${name}`,target_muscles:target,scheme:item.scheme||item.duration||'',why:item.why||`Build control and prepare the ${target.toLowerCase()}.`,safetyCue:item.safetyCue||'Stop for sharp pain, dizziness, or unusual breathlessness.',imageSet,detailSteps:phases.map(([phase,label,instruction],index)=>({...supplied[index],phase,label,image:imageSet[phase],alt:supplied[index]?.alt||`Fitness 7 ${name} ${label.toLowerCase()} position`,instruction,directionCue:supplied[index]?.directionCue||phaseBriefs[phase]?.directionCue||'',gripCue:supplied[index]?.gripCue||phaseBriefs[phase]?.gripCue||''}))};
}
function optionalCandidates() {
  if(effectiveTemplateKey()==='periodized-abc') {
    const selected=new Set(state.extras.filter(item=>item.day_index===state.dayIndex).map(item=>item.exercise_id));
    const day=periodizedDay(state.dayIndex,scheduledDate(state.dayIndex));
    const allowed=new Set(targetGroupsForDay(state.dayIndex));
    return (day?.optionalSlots||[]).filter(item=>item.levelEligibility?.[state.preferences.tier]!==false&&!selected.has(item.id)&&!isStretchOrMobility(item)&&inferredGroups(item).length&&inferredGroups(item).every(group=>allowed.has(group))).map(biweeklyItem).filter(Boolean);
  }
  if(effectiveTemplateKey()==='threeweek-ppl') {
    const selected=new Set(state.extras.filter(item=>item.day_index===state.dayIndex).map(item=>item.exercise_id));
    return (threeWeekPlan(state.dayIndex)?.extras||[]).filter(item=>item && !selected.has(item.id) && !isStretchOrMobility(item) && inferredGroups(item).some(group=>targetGroupsForDay(state.dayIndex).includes(group)));
  }
  if(effectiveTemplateKey()==='biweekly') {
    const selected=new Set(state.extras.filter(item=>item.day_index===state.dayIndex).map(item=>item.exercise_id));
    const day=biweeklyDay(state.dayIndex,scheduledDate(state.dayIndex)), tierPlan=day?.tierPlans?.[state.preferences.tier]||{};
    return (tierPlan.optionalSlots?.length?tierPlan.optionalSlots:(day?.optionalSlots||[])).filter(item=>item.levelEligibility?.[state.preferences.tier]!==false&&!selected.has(item.id)).map(biweeklyItem).filter(item=>item?.artworkStatus==='complete');
  }
  const source=currentTemplate()?.days?.[state.dayIndex]||{}, raw=source?.slots?.flatMap(slot=>[slot.primary,slot.alternative,slot.third].filter(Boolean))||source?.candidates||[];
  const base=new Set(raw.map(item=>slugify(item.name))), selected=new Set(state.extras.filter(item=>item.day_index===state.dayIndex).map(item=>item.exercise_id)), allowed=new Set(targetGroupsForDay(state.dayIndex));
  return state.library.map(normalizeExercise).filter(item=>!base.has(item.slug)&&!selected.has(item.id)&&!isStretchOrMobility(item)&&inferredGroups(item).length>0&&inferredGroups(item).every(group=>allowed.has(group)));
}
function guidedCandidates(panel, plan) {
  const allowed=new Set(targetGroupsForDay(state.dayIndex));
  return state.library.map(normalizeExercise).filter(item=>!isStretchOrMobility(item)&&isGuidedMovement(item,panel)&&inferredGroups(item).some(group=>allowed.has(group))).slice(0,8).map(item=>({...item,guidedPanel:panel}));
}
function optionalCards(items, mode='extra') { return items.length ? `<div class="extra-option-grid">${items.map(raw=>{const item=prescribeExercise(raw);const prescription=item.tierPrescription||tierPrescription(item);return `<article class="extra-option"><button type="button" class="visual-button" data-detail-key="${escapeHtml(detailLinkKey(item))}" aria-label="View details for ${escapeHtml(item.name)}">${imageMarkup(item,'extra-option-visual visual')}</button><span class="extra-option-copy"><b>${escapeHtml(item.name)}</b><small>${escapeHtml(prescription.displayDose)}</small><small>${escapeHtml(prescription.displayRest)}</small><button type="button" class="link-button detail-button" data-detail-key="${escapeHtml(detailLinkKey(item))}">View details →</button><button type="button" class="pill ${mode==='guided'?'guided-add':'extra-add'}" ${mode==='guided'?`data-add-guided-panel="${escapeHtml(item.guidedPanel||'warmup')}" data-add-guided="${escapeHtml(item.id)}"`: `data-add-extra="${escapeHtml(item.id)}"`}>＋ Add</button></span></article>`;}).join('')}</div>` : '<p class="muted">No more approved options are available for this day.</p>'; }
async function addExtra(exerciseId) {
  const dayExtras=state.extras.filter(item=>item.day_index===state.dayIndex);
  if(dayExtras.length>=2) throw new Error('Keep optional extras to two for recovery.');
  const exercise=resolveExerciseById(exerciseId);
  if(!exercise) throw new Error('Choose an approved exercise.');
  if(isStretchOrMobility(exercise) || !inferredGroups(exercise).length || !inferredGroups(exercise).every(group=>targetGroupsForDay(state.dayIndex).includes(group))) throw new Error('That exercise is not compatible with this day.');
  const data=workoutData(); data.personal.extras.push({day_index:state.dayIndex,position:dayExtras.length,exercise_id:exercise.id,exercise}); writeLocalWorkout(data,state.planId); loadLocalWorkout(); return;
}
function sessionForDate(date) { const source=activeSourceVersion(); return state.sessions.find(item=>item.session_date===date && item.source_version===source) || null; }
function calendarSessionForDate(date) { const current=sessionForDate(date); if(hasWorkoutActivity(current))return current; return state.sessions.find(item=>item.session_date===date&&hasWorkoutActivity(item)) || null; }
function zoneCounts(session) {
  const {zones}=workoutStats(session?.plan_snapshot,session?.progress);
  return Object.fromEntries(Object.entries(zones).map(([key,zone])=>[key,[zone.done,zone.total]]));
}
function ringStatus(session) {
  return Object.fromEntries(Object.entries(zoneCounts(session)).map(([key,[done,total]])=>[key,total>0&&done===total]));
}
const sourceLabel = 'FITNESS 7 WORKOUT';
function weeklyProgress() {
  const today=new Date(), monday=new Date(today); monday.setHours(0,0,0,0); monday.setDate(today.getDate()-((today.getDay()+6)%7));
  const sunday=new Date(monday); sunday.setDate(monday.getDate()+6);
  const sessions=visibleSessions().filter(item=>{const date=new Date(`${item.session_date}T00:00:00`);return date>=monday&&date<=sunday;});
  const sum=key=>{let done=0,total=0;sessions.forEach(session=>{const [value,expected]=zoneCounts(session)[key];done+=value;total+=expected;});return total?Math.round(done/total*100):0;};
  return {main:sum('main'),warmup:sum('warmup'),recovery:sum('recovery')};
}
function progressRingsMarkup(stats) { return `<div class="hero-rings" role="img" aria-label="This week: main workout ${stats.main} percent, warm-up ${stats.warmup} percent, recovery ${stats.recovery} percent"><svg viewBox="0 0 128 128" aria-hidden="true"><circle class="ring-track" cx="64" cy="64" r="52"></circle><circle class="hero-ring hero-ring-main" style="--progress:${stats.main}" pathLength="100" cx="64" cy="64" r="52"></circle><circle class="ring-track" cx="64" cy="64" r="40"></circle><circle class="hero-ring hero-ring-warmup" style="--progress:${stats.warmup}" pathLength="100" cx="64" cy="64" r="40"></circle><circle class="ring-track" cx="64" cy="64" r="28"></circle><circle class="hero-ring hero-ring-recovery" style="--progress:${stats.recovery}" pathLength="100" cx="64" cy="64" r="28"></circle></svg><span><b>${stats.main}%</b><small>main</small></span></div>`; }
function monthLabel() { return state.calendarMonth.toLocaleDateString(undefined,{month:'long',year:'numeric'}); }
function calendarMarkup(compact=false) {
  const cursor=state.calendarMonth, year=cursor.getFullYear(), month=cursor.getMonth(), first=new Date(year,month,1), start=(first.getDay()+6)%7, days=new Date(year,month+1,0).getDate();
  const cells=[]; for(let index=0;index<start;index++) cells.push('<span class="calendar-cell empty"></span>');
  for(let day=1;day<=days;day++){ const date=iso(new Date(year,month,day)), session=calendarSessionForDate(date), rings=ringStatus(session), classes=`calendar-cell ${session?'has-session':''}`; cells.push(`<button class="${classes}" data-history-date="${session?date:''}" ${session?'':'disabled'} aria-label="${date}${session?` ${rings.main?'main complete, ':''}${rings.warmup?'warm-up complete, ':''}${rings.recovery?'recovery complete':''}`:' no saved workout'}"><time>${day}</time><span class="rings"><i class="ring ring-main ${rings.main?'complete':''}"></i><i class="ring ring-warmup ${rings.warmup?'complete':''}"></i><i class="ring ring-recovery ${rings.recovery?'complete':''}"></i></span></button>`); }
  return `<section class="calendar-panel ${compact?'calendar-compact':''}"><div class="calendar-head"><div><p class="eyebrow">WORKOUT HISTORY</p><h2>${monthLabel()}</h2></div><div class="calendar-controls"><button class="icon-btn" data-calendar-shift="-1" aria-label="Previous month">←</button><button class="icon-btn" data-calendar-shift="1" aria-label="Next month">→</button>${compact?'<button class="link-button" data-screen="profile">Full view →</button>':''}</div></div><div class="calendar-weekdays"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div><div class="calendar-grid">${cells.join('')}</div><div class="calendar-legend"><span><i class="ring ring-main complete"></i>Main</span><span><i class="ring ring-warmup complete"></i>Warm-up</span><span><i class="ring ring-recovery complete"></i>Recovery</span></div></section>`;
}

function renderTrainerHome(){
 const trainer=getTrainerPlan(state.planId), days=getTrainerDays(state.planId).slice().sort((a,b)=>scheduledDate(a.dayIndex)-scheduledDate(b.dayIndex));
 const names=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
 app.innerHTML=`<main class="shell">${header()}${notice()}<section class="home-hero home-hero-clean"><p class="eyebrow">TRAINER PLAN</p><h1>${escapeHtml(trainer.label)}</h1></section>${days.length?`<section class="day-grid">${days.map(day=>`<button class="day-card" data-day="${day.dayIndex}" data-screen="workout"><b>${escapeHtml(day.label||names[day.dayIndex])}</b><span>${escapeHtml(day.focus||'Workout')}</span></button>`).join('')}</section>${calendarMarkup(true)}`:`<section class="card trainer-empty" data-trainer-plan-empty><h2>Waiting for your trainer’s list</h2><p>This slot is ready for your exercises. Your existing plan and progress stay separate.</p><button type="button" class="pill" data-existing-plan>Back to existing plan</button></section>`}<footer class="site-credit-footer">${humanDemoCreditsButton()}</footer></main>`;
}
function renderHome() {
  if(getTrainerPlan(state.planId))return renderTrainerHome();
  const dayName = new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'});
  const selectedTemplate=currentTemplate().name;
  const tier=tierDefaults[state.preferences.tier]?.label||'Intermediate';
  const weekday=new Date().getDay(), todayIndex=weekday>=1&&weekday<=6?weekday-1:-1;
  const upcoming=routine.map((fallback,index)=>({fallback,index,date:scheduledDate(index)})).sort((a,b)=>a.date-b.date);
  app.innerHTML = `<main class="shell">${header()}${banner()}${notice()}<section class="home-hero home-hero-clean"><p class="eyebrow">${dayName}</p><h1>Your weekly training</h1><p>${escapeHtml(selectedTemplate)} · ${escapeHtml(tier)}</p></section><section class="section-title"><div><h2>Upcoming workouts</h2></div></section><section class="day-grid">${upcoming.map(({fallback,index,date}) => { const plan=displayPlan(index), presentation=memberDayPresentation(index,plan), isToday=index===todayIndex; return `<button class="day-card ${isToday?'is-today':''}" data-day="${index}" data-screen="workout" ${isToday?'aria-current="date"':''}><span class="day-card-heading"><b>${escapeHtml(fallback.day)}</b><time datetime="${iso(date)}">${date.toLocaleDateString(undefined,{day:'numeric',month:'short'})}</time>${isToday?'<span class="today-badge">Today</span>':''}</span><span>${escapeHtml(presentation.focusLabel)}</span></button>`; }).join('')}</section>${calendarMarkup(true)}<footer class="site-credit-footer">${humanDemoCreditsButton()}</footer></main>`;
}
function renderArtworkReview() {
  const movements=(biweeklyArtwork.movements||[]).filter(item=>item.artworkStatus==='complete').sort((a,b)=>a.name.localeCompare(b.name));
  app.innerHTML=`<main class="shell">${header()}${banner()}<button class="link-button" data-screen="home">‹ Home</button><section class="section-title artwork-heading"><div><p class="eyebrow">BI-WEEKLY · ARTWORK REVIEW</p><h1>Artwork gallery</h1><p>Every completed movement is shown with its actual Setup, Move, and Return files. Select Bi-Weekly Activity in My Training Plan to see these same visuals in the Week A/B exercise cards.</p></div><span class="artwork-count">${movements.length} / ${(biweeklyArtwork.movements||[]).length} sets</span></section><section class="artwork-gallery">${movements.map(item=>`<article class="card artwork-card"><button class="artwork-card-title" data-detail-key="${escapeHtml(item.stableMovementId)}"><span>${imageMarkup({name:item.name,imageSet:item.imageSet,alt:item.alt},'artwork-cover')}</span><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml((item.targetGroups||[]).join(' + '))}</small></span></button><div class="artwork-phase-strip">${['setup','move','return'].map(phase=>`<button class="artwork-phase" data-detail-key="${escapeHtml(item.stableMovementId)}" aria-label="View ${escapeHtml(item.name)} ${phase} details"><img src="${escapeHtml(item.imageSet?.[phase]||'')}" alt="${escapeHtml(item.alt||item.name)} — ${phase}" loading="lazy"><small>${phase}</small></button>`).join('')}</div><button class="link-button detail-button" data-detail-key="${escapeHtml(item.stableMovementId)}">View three-phase details →</button></article>`).join('')}</section></main>`;
}
function renderV2PilotGallery() {
  const movements=Object.values(periodizedV2Pilot.movements||{}).sort((a,b)=>a.name.localeCompare(b.name));
  const complete=movements.filter(item=>item.artworkStatus==='complete').length;
  app.innerHTML=`<main class="shell">${header()}${banner()}<button class="link-button" data-screen="home">‹ Home</button><section class="section-title artwork-heading"><div><p class="eyebrow">V5.4.1 · INTERNAL COMPARISON</p><h1>A–B–A–C V2 Artwork Library</h1><p>All 43 new Start and Movement pairs are available here. Exact runtime mappings are active in workouts; unmatched exercises keep their existing exact artwork.</p></div><span class="artwork-count">${complete} / ${periodizedV2Pilot.targetSets} sets</span></section><aside class="notice"><b>43-set visual pilot · 59 runtime identities mapped</b><br>This is not the complete 291-identity A–B–A–C artwork library. Semantic gym-coach review remains separate.</aside><section class="artwork-gallery">${movements.map((item,index)=>`<article class="card artwork-card"><div class="artwork-card-title"><span class="artwork-cover"><img src="${escapeHtml(item.imageSet.start)}" alt="${escapeHtml(item.altStart)}" loading="${index<2?'eager':'lazy'}"></span><span><b>${escapeHtml(item.name)}</b><small>${escapeHtml(item.equipment)}</small><small>${escapeHtml(item.directionCue)}</small></span></div><div class="artwork-phase-strip"><figure class="artwork-phase"><img src="${escapeHtml(item.imageSet.start)}" alt="${escapeHtml(item.altStart)}" loading="lazy"><figcaption>Start</figcaption></figure><figure class="artwork-phase"><img src="${escapeHtml(item.imageSet.movement)}" alt="${escapeHtml(item.altMovement)}" loading="lazy"><figcaption>Movement</figcaption></figure></div><dl class="pilot-copy"><div><dt>Start</dt><dd>${escapeHtml(item.startInstruction)}</dd></div><div><dt>Movement</dt><dd>${escapeHtml(item.movementInstruction)}</dd></div></dl><p class="muted">Technical: ${escapeHtml(item.artworkStatus)} · Visual review: ${escapeHtml(item.visualReviewStatus)} · Semantic review: ${escapeHtml(item.semanticReviewStatus)}</p></article>`).join('')}</section></main>`;
}
function guided(title, items, checks, key, options=[]) {
  if (!items?.length) return '';
  const isTendon=key==='tendon';
  const cards=list=>list.map((raw,index)=>{
    const name=String(raw.title||raw.name||'');
    if(/^no\s+cardio\b/i.test(name.trim()))return '<p class="guided-rest-note"><b>No cardio scheduled.</b> This does not count toward completion.</p>';
    const item=prescribeExercise({...raw,name:raw.title||raw.name,scheme:raw.scheme||raw.duration,prescriptions:raw.prescriptions});const prescription=item.tierPrescription||tierPrescription(item);const sourceIndex=items.indexOf(raw);return `<article class="exercise workout-exercise-row guided-exercise"><button type="button" class="visual-button" data-detail-key="${escapeHtml(detailLinkKey(item))}" aria-label="View details for ${escapeHtml(item.name||'exercise')}">${imageMarkup(item,'visual')}</button><div class="exercise-copy"><label class="check card-done"><input type="checkbox" data-check="${key}" data-index="${sourceIndex}" ${checks?.[sourceIndex]?'checked':''}><span>${checks?.[sourceIndex]?'✓ Done':'Done'}</span></label><h3>${escapeHtml(item.name)}</h3><p class="exercise-dose">${escapeHtml(prescription.displayDose)}</p><p class="exercise-rest">${escapeHtml(prescription.displayRest)}</p><button class="link-button detail-button" data-detail-key="${escapeHtml(detailLinkKey(item))}">Details →</button></div></article>`;}).join('');
  const body=`<div class="guided-scroll" role="region" aria-label="${escapeHtml(title)} exercises">${cards(items)}</div>`;
  const heading=`<span><h2>${title}</h2>${isTendon?'<small>Optional</small>':''}</span>${isTendon?'<span class="guided-chevron" aria-hidden="true">⌄</span>':''}`;
  return isTendon?`<details class="guided-panel guided-tendon"><summary>${heading}</summary>${body}</details>`:`<section class="guided-panel guided-required"><div class="guided-heading">${heading}</div>${body}</section>`;
}
function snapshot(plan, extras, guidedExtras={}) { return {source_version:activeSourceVersion(),rotation_week:plan.rotationWeek||null,week_key:plan.weekKey||null,focus:plan.focus,slots:planSlots(plan).map(slot=>({id:slot.id,exercise:slot.exercise,alternative:slot.alternative,third:slot.third})),warmup:plan.warmup||[],tendon:plan.tendon||[],recovery:plan.recovery||[],warmupExtras:guidedExtras.warmup||[],recoveryExtras:guidedExtras.recovery||[],extras:extras.map(item=>({id:item.exercise_id,exercise:item.exercise}))}; }
async function addGuidedExtra(panel, exerciseId) {
  const date=iso(scheduledDate(state.dayIndex)), plan=displayPlan(state.dayIndex), existing=sessionForDate(date), dayExtras=state.extras.filter(item=>item.day_index===state.dayIndex);
  const exercise=state.library.map(normalizeExercise).find(item=>item.id===exerciseId)||training.catalog.find(item=>item.id===exerciseId);
  if(!exercise || !isGuidedMovement(exercise,panel)) throw new Error('Choose a relevant guided movement.');
  const current=existing?.plan_snapshot?.[panel==='warmup'?'warmupExtras':'recoveryExtras']||[];
  if(current.some(item=>item.id===exercise.id)) return;
  const guidedExtras={warmup:existing?.plan_snapshot?.warmupExtras||[],recovery:existing?.plan_snapshot?.recoveryExtras||[]};
  guidedExtras[panel].push(exercise);
  const session=existing||{member_id:state.user.id,session_date:date,day_index:state.dayIndex,source_version:activeSourceVersion(),plan_snapshot:snapshot(plan,dayExtras,guidedExtras),progress:emptyProgress()};
  session.plan_snapshot={...session.plan_snapshot,[panel==='warmup'?'warmupExtras':'recoveryExtras']:guidedExtras[panel]};
  state.sessions=[session,...state.sessions.filter(item=>!(item.session_date===date&&item.source_version===activeSourceVersion()))];const data=workoutData();data.sessions=state.sessions;writeLocalWorkout(data,state.planId);render();return;
}
function renderWorkout() {
  state.detailTargets=new Map();
  const plan=displayPlan(state.dayIndex); if(!plan){ app.innerHTML=`<main class="shell">${header()}${banner()}<button class="link-button" data-screen="home">‹ All days</button><section class="card empty-state"><h1>No workout scheduled</h1><p>Choose a day from your workout plan.</p></section></main>`; return; }
  const date=iso(scheduledDate(state.dayIndex)), saved=sessionForDate(date), savedSnapshot=saved?.plan_snapshot;
  const savedUsable=getTrainerPlan(state.planId)?Boolean(savedSnapshot?.slots?.length):Boolean(savedSnapshot?.slots?.length>=planSlots(plan).length);
  // Only scheduled work is visible/counts. Keep historic additions in storage and don't change their indices.
  const snap=savedUsable?{...savedSnapshot,warmup:savedSnapshot.warmup?.length?savedSnapshot.warmup:plan.warmup,tendon:savedSnapshot.tendon?.length?savedSnapshot.tendon:plan.tendon,recovery:savedSnapshot.recovery?.length?savedSnapshot.recovery:plan.recovery}:snapshot(plan,[]);
  const progress=saved?.progress||emptyProgress();
  const stats=workoutStats(snap,progress),today=date===iso(new Date());
  state.visibleWorkout={date,snap};
  const renderExercise=(slot,index,extra=false)=>{ const hasChoice=Object.prototype.hasOwnProperty.call(progress.choices||{},index); const choice=extra?0:(hasChoice?Number(progress.choices[index]):(plan.defaultChoice||0)), raw=choice===2&&slot.third?slot.third:choice===1&&slot.alternative?slot.alternative:slot.exercise, exercise=prescribeExercise(raw), prescription=exercise?.tierPrescription||tierPrescription(exercise); return `<article class="exercise workout-exercise-row"><button type="button" class="visual-button" data-detail-key="${escapeHtml(detailLinkKey(exercise))}" aria-label="View details for ${escapeHtml(exercise?.name||'exercise')}">${imageMarkup(exercise,'visual')}</button><div class="exercise-copy"><label class="check card-done"><input type="checkbox" data-check="${extra?'extras':'slots'}" data-index="${index}" ${extra?progress.extras?.[index]?'checked':'':progress.slots?.[index]?'checked':''}><span>${(extra?progress.extras?.[index]:progress.slots?.[index])?'✓ Done':'Done'}</span></label><h3>${escapeHtml(exercise?.name||'Exercise')}</h3><p class="exercise-dose">${escapeHtml(prescription.displayDose)}</p><p class="exercise-rest">${escapeHtml(prescription.displayRest)}</p>${prescription.trainingMethod?`<span class="technique-badge">${escapeHtml(prescription.trainingMethod)}</span>`:''}<button class="link-button detail-button" data-detail-key="${escapeHtml(detailLinkKey(exercise))}">Details →</button>${!extra&&(slot.alternative||slot.third)?`<div class="choices"><button class="pill choice ${choice===0?'selected':''}" data-choice="${index}" data-choice-index="0" aria-pressed="${choice===0}">Main</button>${slot.alternative?`<button class="pill choice ${choice===1?'selected':''}" data-choice="${index}" data-choice-index="1" aria-pressed="${choice===1}">Alternative</button>`:''}${slot.third?`<button class="pill choice ${choice===2?'selected':''}" data-choice="${index}" data-choice-index="2" aria-pressed="${choice===2}">Option 2</button>`:''}</div>`:''}</div></article>`; };
  const reviewCopy=state.dayIndex===0&&effectiveTemplateKey()==='periodized-abc'
    ? 'Monday’s periodized-v3 Start and Movement artwork is loaded in this local preview. Semantic review remains open before wider rollout.'
    : 'Week cards use only exact approved artwork. Artwork still under review remains outside active rollout; no unrelated image is used.';
  // Keep internal artwork/review context out of the normal member workout. It
  // remains available only when an explicit QA query is present.
  const qaMode=new URLSearchParams(location.search).get('qa');
  const reviewPreview=biweeklyPreviewMode()&&qaMode?`<aside class="preview-banner artwork-preview-notice"><b>Bi-Weekly review preview</b><span>${escapeHtml(plan.weekKey)} · ${reviewCopy}</span></aside>`:'';
  app.innerHTML=`<main class="shell" data-motion-workout>${header()}${banner()}${notice()}${reviewPreview}<div class="workout-top-actions"><button type="button" class="workout-text-action" data-screen="home">‹ All days</button><button type="button" class="workout-text-action" data-clear-session="${date}" ${canUndoClear(date)?'hidden':''}>${today?'Clear today’s checkmarks':'Clear checkmarks'}</button><button type="button" class="workout-text-action" data-undo-clear ${canUndoClear(date)?'':'hidden'}>Undo clear</button><span class="workout-visually-hidden" role="status" data-clear-status></span></div><section class="detail-head"><div><p class="eyebrow">${scheduledDate(state.dayIndex).toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</p><h1>${escapeHtml(snap.focus)}</h1><p>${escapeHtml(tierDefaults[state.preferences.tier]?.label||'Intermediate')}</p></div><button type="button" class="workout-text-action" data-toggle-thumbnail-motion hidden>Pause thumbnails</button></section><div data-workout-progress>${workoutProgressMarkup(stats,{actionMarkup:finishMarkup(stats,today,saved)})}</div><section id="workout-section-warmup">${guided('Warm-up',snap.warmup,progress.warmup,'warmup')}</section>${snap.tendon?.length?guided('Tendon preparation',snap.tendon,progress.tendon,'tendon'):''}<section id="workout-section-main" class="section-title"><div><p class="eyebrow">MAIN WORKOUT</p><h2>Your exercises</h2></div></section><section class="workout-list">${snap.slots.map((slot,index)=>renderExercise(slot,index)).join('')}</section><section id="workout-section-recovery">${guided('Post-workout recovery',snap.recovery,progress.recovery,'recovery')}</section><div data-recent-workout-region>${recentWorkoutMarkup(date)}</div></main>`;
  mountThumbnailMotion(app,state.detailTargets,true);
}
function finishLabel(today,session){
 return session?.completion_dirty?'Save updated result':session?.finalized_at?'Review saved result':today?'Mark today’s workout complete':'Mark this workout complete';
}
function finishNote(stats,session){
 return !stats.done?'Check off at least one exercise to save your session.':session?.completion_dirty?'Your checks are kept in this browser. Save the updated result when ready.':session?.finalized_at?'Your result is saved in this browser.':'You can save a partial workout. Unchecked exercises stay incomplete.';
}
function finishMarkup(stats,today,session){
 return `<section class="workout-finish workout-finish-inline" aria-label="Save workout result"><button type="button" class="button" data-finish-workout ${stats.done?'':'disabled'}>${finishLabel(today,session)}</button><p data-workout-finish-note>${finishNote(stats,session)}</p></section>`;
}
function refreshWorkoutProgress(){
 const view=state.visibleWorkout, host=app.querySelector('[data-workout-progress]');
 if(state.screen!=='workout'||!view||!host)return;
 const saved=sessionForDate(view.date), stats=workoutStats(view.snap,saved?.progress),today=view.date===iso(new Date());
 // Preserve focus, scroll, disclosure state and decoded thumbnails while checking off.
 const percent=host.querySelector('[data-workout-percent]'),count=host.querySelector('[data-workout-count]');
 if(percent)percent.textContent=stats.percent+'%';
 if(count)count.textContent=`${stats.done} of ${stats.total} exercises done`;
 const bar=host.querySelector('[role="progressbar"]');
 bar?.setAttribute('aria-valuenow',stats.percent);
 bar?.setAttribute('aria-valuetext',`${stats.done} of ${stats.total} exercises done`);
 for(const [zone,part] of Object.entries(stats.zones)){
  host.querySelector(`[data-zone-color="${zone}"]`)?.style.setProperty('--workout-fill',part.percent+'%');
  const label=host.querySelector(`[data-workout-zone="${zone}"] .workout-zone-percent`);
  if(label)label.textContent=part.percent+'%';
 }
 const finish=host.querySelector('[data-finish-workout]'), note=host.querySelector('[data-workout-finish-note]');
 if(finish){finish.disabled=!stats.done;finish.textContent=finishLabel(today,saved);}
 if(note)note.textContent=finishNote(stats,saved);
 const recent=app.querySelector('[data-recent-workout-region]');
 if(recent){const fresh=recentWorkoutMarkup(view.date);if(recent.dataset.markup!==fresh){recent.innerHTML=fresh;recent.dataset.markup=fresh;}}
}
function openWorkoutSummary(opener){
 const view=state.visibleWorkout;
 if(state.screen!=='workout'||!view||document.querySelector('dialog[data-workout-summary]'))return;
 const stored=sessionForDate(view.date), stats=workoutStats(view.snap,stored?.progress);
 if(!stored||!stats.done)return;
 if(!stored.finalized_at||stored.completion_dirty)persistSession({...stored,finalized_at:new Date().toISOString(),completion_dirty:false});
 refreshWorkoutProgress();
 const dialog=document.createElement('dialog');
 dialog.className='workout-summary-dialog';
 dialog.setAttribute('data-workout-summary','');
 dialog.setAttribute('aria-labelledby','workout-summary-title');
 dialog.innerHTML=workoutSummaryMarkup(stats,{saved:true,today:view.date===iso(new Date())});
 dialog.querySelector('[data-close-workout-summary]')?.addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
 document.body.append(dialog);
 dialog.showModal();
}

function renderDetail() {
 const item=detailRecord(prescribeExercise(state.detailItem||{})), prescription=item.tierPrescription||tierPrescription(item);
 const review=item.equipmentStatus==='Review before use';
 const movement=exerciseIllustrationsMarkup(item.detailSteps,{name:item.name,allowImages:!review&&item.artworkStatus!=='pending'});
 app.innerHTML=`<main class="shell exercise-detail-screen"><button class="link-button" data-close-detail>‹ Back to workout</button><section class="detail-hero"><p class="eyebrow">EXERCISE GUIDE · ${escapeHtml(tierDefaults[state.preferences.tier]?.label||'Intermediate')}</p><h1>${escapeHtml(item.name)}</h1>${review?'<span class="equipment-review">Review before use</span>':''}</section>
 <section class="dose-card"><span><b>${escapeHtml(prescription.sets||'—')}</b><small>Sets</small></span><span><b>${escapeHtml(prescription.duration||prescription.reps||'—')}</b><small>${doseMetricLabel(prescription)}</small></span><span><b>${escapeHtml(prescription.rest||'As needed')}</b><small>Rest</small></span></section>
 <section id="exercise-movement" aria-label="Movement">
 ${humanDemoMarkup(item.name,{override:item.workoutRole==='trainer'?item.media:null})}
 ${movement}
 <p class="safety-line detail-safety"><b>Safety</b><br>${escapeHtml(item.safetyCue||'Stop for sharp pain, dizziness, or unusual breathlessness.')}</p>
 </section></main>`;
}

function tierPreviewMarkup(tier) { const level=tierDefaults[tier]||tierDefaults.intermediate, examples={beginner:['2–3 sets','10–15 reps','3 RIR','60–90 sec rest'],intermediate:['3 sets','6–15 reps','1–2 RIR','60–120 sec rest'],expert:['3–4 sets','5–15 reps','~1 RIR','60–150 sec rest']}[tier]||[]; return `<div class="tier-preview"><p class="eyebrow">${escapeHtml(level.label)} PRESCRIPTION</p><h3>${escapeHtml(level.summary)}</h3><div class="tier-metrics">${examples.map(value=>`<span>${escapeHtml(value)}</span>`).join('')}</div><p><b>Tempo:</b> ${escapeHtml(level.tempo)} · <b>Progression:</b> ${escapeHtml(level.progression)}</p></div>`; }
function futurePlanPreviewMarkup(templateKey,tier){
  const template=training.templates[templateKey]||training.templates.v5ppl;
  const days=templateKey==='periodized-abc'?(periodized.days||[]).filter(day=>day.weekKey==='A'&&day.dayIndex<6):templateKey==='biweekly'?(biweekly.days||[]).filter(day=>day.weekKey==='A'&&day.dayIndex<6):templateKey==='threeweek-ppl'?(v53Plan.days?.[1]||[]):(template.days||[]);
  return `<div class="future-plan-preview"><p class="eyebrow">FUTURE WORKOUT PREVIEW</p>${days.slice(0,6).map((day,index)=>{
    const slots=templateKey==='periodized-abc'?(day.coreSlots||[]):templateKey==='biweekly'?(day.tierPlans?.[tier]?.coreSlots||day.coreSlots||[]):templateKey==='threeweek-ppl'?(day.coreSlots||[]):(day.tierPlans?.[tier]?.slots||day.slots||[]);
    return `<div><b>${escapeHtml(day.dayName||day.day||['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][index])}</b><small>${escapeHtml(slots.map(slot=>slot.name||slot.primary?.name||tierSlotOption(slot,tier)?.name||'Exercise').join(' · '))}</small></div>`;
  }).join('')}</div>`;
}
function renderPlan() {
 if(getTrainerPlan(state.planId))return renderTrainerHome();
 const tier=state.preferences.tier;
 app.innerHTML=`<main class="shell secondary-screen plan-screen">${header()}${notice()}<button class="link-button" data-screen="home">‹ Home</button><section class="section-title"><div><h1>Training plan</h1><p>3-Phase Progression Plan</p></div></section><section class="card"><form id="training-preferences" class="stack"><input name="template_key" type="hidden" value="periodized-abc"><label class="field">Training level<select name="tier" data-tier-select>${Object.entries(training.levels).map(([itemKey,value])=>`<option value="${itemKey}" ${tier===itemKey?'selected':''}>${escapeHtml(value.label)}</option>`).join('')}</select></label><div data-tier-preview>${tierPreviewMarkup(tier)}</div><button class="button">Apply my future plan</button><p class="muted plan-save-note">Applies to future workouts. Your history stays unchanged.</p><details class="plan-preview-disclosure"><summary>Preview future workouts <span aria-hidden="true">⌄</span></summary><div data-future-plan-preview>${futurePlanPreviewMarkup('periodized-abc',tier)}</div></details></form></section></main>`;
}
function renderHabits(){
 const weekday=new Date().getDay(), weekend=weekday===0||weekday===6;
 app.innerHTML=`<main class="shell secondary-screen habits-screen">${header()}${notice()}<button class="link-button" data-screen="profile">‹ Progress</button><section class="section-title"><div><h1>Today’s habits</h1><p>Check off what you did today.</p></div></section><section class="card habit-list">${state.habitTemplate.map(item=>{
  const active=item.id!=='weekend-portions'||weekend;
  return `<label class="habit-row"><span>${escapeHtml(item.id==='weekend-portions'?item.label.replace(/\s*\(weekend\)$/i,''):item.label)}${item.id==='weekend-portions'?'<small>Weekend only</small>':''}</span><input type="checkbox" data-habit="${escapeHtml(item.id)}" ${state.habitLog?.[item.id]?'checked':''} ${active?'':'disabled'}></label>`;
 }).join('')}</section></main>`;
}
const prettyDate=(value,options={weekday:'short',month:'short',day:'numeric'})=>new Date(value+'T00:00:00').toLocaleDateString(undefined,options);
function renderHistory(){
 const session=calendarSessionForDate(state.historyDate);
 if(!session){state.screen='profile';render();return;}
 const snap=session.plan_snapshot||{}, progress=session.progress||emptyProgress(), stats=workoutStats(snap,progress);
 const selected=(slot,index)=>{const choice=progress.choices?.[index]||0;return choice===2&&slot.third?slot.third:choice===1&&slot.alternative?slot.alternative:slot.exercise;};
 const group=(title,rows,checks)=>rows.length?`<section class="history-record-group"><h2>${title}</h2><ul class="history-record-list">${rows.map((item,index)=>{
  const name=item?.title||item?.name||'Exercise';
  return /^no\s+cardio\b/i.test(name.trim())?'':`<li><span>${escapeHtml(name)}</span><small class="${checks?.[index]?'record-done':''}">${checks?.[index]?'Done':'Not done'}</small></li>`;
 }).join('')}</ul></section>`:'';
 app.innerHTML=`<main class="shell secondary-screen history-screen">${header()}${notice()}<button class="link-button" data-screen="profile">‹ Progress</button><section class="section-title"><div><p class="eyebrow"><time datetime="${state.historyDate}">${prettyDate(state.historyDate,{weekday:'long',month:'short',day:'numeric',year:'numeric'})}</time></p><h1>${escapeHtml(memberSnapshotPresentation(session).focusLabel)}</h1></div></section>${workoutProgressMarkup(stats)}${group('Main exercises',(snap.slots||[]).map(selected),progress.slots)}${group('Warm-up',snap.warmup||[],progress.warmup)}${group('Recovery',snap.recovery||[],progress.recovery)}</main>`;
}
function daysBefore(value,offset){
 const d=new Date(value+'T12:00:00');
 d.setDate(d.getDate()-offset);
 return iso(d);
}
function datedWorkout(date){
 const session=calendarSessionForDate(date);
 return session&&workoutStats(session.plan_snapshot,session.progress).done>0?session:null;
}
function workoutHistoryCard(session,{rings=true}={}){
 const date=session.session_date, stats=workoutStats(session.plan_snapshot,session.progress);
 const label=memberSnapshotPresentation(session).focusLabel;
 const status=session.completion_dirty?'Edited · save again':session.finalized_at?'Saved':'In progress';
 return `<article class="workout-history-card"><button type="button" class="workout-history-open" data-history-date="${escapeHtml(date)}"><span class="workout-history-meta"><span><b>${escapeHtml(label)}</b><small><time datetime="${escapeHtml(date)}">${prettyDate(date)}</time> · ${status}</small></span><strong>${stats.percent}% <span aria-hidden="true">›</span></strong></span></button>${rings?workoutRingsMarkup(stats):''}</article>`;
}
function recentWorkoutMarkup(date){
 const today=iso(new Date());
 const end=date>today?today:date;
 const sessions=Array.from({length:3},(_,i)=>datedWorkout(daysBefore(end,i))).filter(session=>session&&(session.session_date!==date||session.finalized_at));
 return `<section class="workout-recent" data-recent-workouts aria-label="Three-day workout summary"><h2>Three-day workout summary</h2>${sessions.length?`<div class="workout-history-list">${sessions.map(session=>workoutHistoryCard(session)).join('')}</div>`:'<p class="workout-recent-empty">No workouts logged in this three-day window.</p>'}</section>`;
}
function lastWeekMarkup(){
 const monday=mondayIso(), start=daysBefore(monday,7), end=daysBefore(monday,1);
 const sessions=Array.from({length:7},(_,i)=>datedWorkout(daysBefore(monday,7-i))).filter(Boolean);
 const range=`${prettyDate(start,{month:'short',day:'numeric'})} to ${prettyDate(end,{month:'short',day:'numeric'})}`;
 return `<section class="workout-weekly-history" data-last-week-workouts aria-label="Last week day by day"><h2>Last week, day by day</h2><p class="muted">${range}</p>${sessions.length?`<div class="workout-history-list">${sessions.map(session=>workoutHistoryCard(session)).join('')}</div>`:'<p class="workout-weekly-empty">No workouts were logged for this plan last week.</p>'}</section>`;
}
function renderProfile(){
 const today=iso(new Date()), thisWeek=mondayIso();
 const current=Array.from({length:7},(_,i)=>daysBefore(today,i)).filter(date=>date>=thisWeek).map(datedWorkout).filter(Boolean);
 app.innerHTML=`<main class="shell secondary-screen profile-screen">${header()}${notice()}<button class="link-button" data-screen="home">‹ Home</button><section class="section-title"><div><h1>Your progress</h1><p>Saved in this browser.</p></div></section><section class="workout-weekly-history" data-this-week-workouts aria-label="This week"><h2>This week</h2>${current.length?`<div class="workout-history-list">${current.map(session=>workoutHistoryCard(session)).join('')}</div>`:'<p class="workout-weekly-empty">No workouts logged this week yet.</p>'}</section>${lastWeekMarkup()}${calendarMarkup(false)}</main>`;
}
function decoratePlan(){ /* Template labels are rendered with live artwork coverage. */ }
function render(){ try { if(state.screen!=='detail')state.detailReturn=null; if(new URLSearchParams(location.search).get('qa')==='art-v2') return renderV2PilotGallery(); if(state.screen==='detail') return renderDetail(); if(state.screen==='history'){renderHistory();applyMemberPresentation();return;} if(state.screen==='workout'){renderWorkout();applyMemberPresentation();return;} if(state.screen==='plan'){renderPlan();decoratePlan();applyMemberPresentation();return;} if(state.screen==='artwork') return renderArtworkReview(); if(state.screen==='habits') return renderHabits(); if(state.screen==='profile'){renderProfile();applyMemberPresentation();return;} renderHome();applyMemberPresentation(); } catch(error) { console.error('[Fitness 7] Render error', error); app.innerHTML=`<main class="shell"><div class="notice">Unable to render this screen. Return home and try again.</div><button class="button" data-screen="home">Return home</button></main>`; } }

function workoutData(){ const data=readLocalWorkout(state.planId); data.personal ||= {preferences:{template_key:'periodized-abc',tier:'intermediate'},extras:[],habitTemplate:training.habitDefaults,habitLog:{}}; data.personal.preferences ||= {template_key:'periodized-abc',tier:'intermediate'}; return data; }
function routineLocalPlans(){ return v5Routine.map((day,day_index)=>{const plan=routinePlan(day_index,v5Routine,'v5');return {id:`demo-plan-${state.user.id}-${day_index}`,member_id:state.user.id,day_index,focus:plan.focus,warmup:plan.warmup,recovery:plan.recovery,member_plan_slots:plan.member_plan_slots.map(slot=>({...slot,exercise_id:slot.exercise?.id,alternative_exercise_id:slot.alternative?.id||null,third_exercise_id:slot.third?.id||null}))};}); }
function loadLocalWorkout(){ const data=workoutData(); state.user={id:'local-workout'}; state.sessions=(data.sessions||[]).map(session=>({...session,source_version:session.source_version||'v5'})); state.library=training.catalog.map((item,index)=>normalizeExercise({...item,id:`demo-library-${item.slug||index}`})); const storedPreferences=data.personal.preferences||{}; const needsPeriodizedMigration=!storedPreferences.template_key; state.preferences={...storedPreferences,template_key:needsPeriodizedMigration?'periodized-abc':(storedPreferences.template_key||'periodized-abc')}; state.preferences.rotation_anchor_date ||= periodized.anchorDate||mondayIso(new Date()); if(!getTrainerPlan(state.planId)&&!data.plans?.length){data.plans=routineLocalPlans();} if(!getTrainerPlan(state.planId)&&(needsPeriodizedMigration || !storedPreferences.rotation_anchor_date)){data.personal.preferences={...state.preferences};data.personal.planVersion=54;data.personal.periodizedExtrasReset=true;writeLocalWorkout(data,state.planId);} state.plans=data.plans; state.extras=(data.personal.extras||[]).map(item=>({...item,exercise:item.exercise||resolveExerciseById(item.exercise_id)})); state.habitTemplate=data.personal.habitTemplate||training.habitDefaults; state.habitLog=data.personal.habitsByDate?.[iso(new Date())]||{}; render(); }
function persistSession(session){
 const sessions=[session,...state.sessions.filter(item=>!(item.session_date===session.session_date&&item.source_version===session.source_version))];
 const data=workoutData();data.sessions=sessions;
 writeLocalWorkout(data,state.planId);
 state.sessions=sessions;
}
async function saveProgress(group,index,value){
 const date=iso(scheduledDate(state.dayIndex)), existing=sessionForDate(date);
 const base=existing||{member_id:state.user.id,session_date:date,day_index:state.dayIndex,source_version:activeSourceVersion(),plan_snapshot:snapshot(displayPlan(state.dayIndex),state.extras.filter(item=>item.day_index===state.dayIndex)),progress:emptyProgress()};
 const progress={...emptyProgress(),...(base.progress||{})};
 progress[group]={...(progress[group]||{}),[index]:value};
 const changed=(base.progress?.[group]?.[index]!==value);
 persistSession({...base,progress,completion_dirty:Boolean(base.completion_dirty||(base.finalized_at&&changed))});
 if(canUndoClear(date)){state.resetUndo=null;renderClearButtons(date);}
}
function canUndoClear(date){
 const record=state.resetUndo;
 return Boolean(record&&record.planId===state.planId&&record.session.session_date===date&&record.session.source_version===activeSourceVersion());
}
function syncWorkoutChecks(progress){
 for(const checkbox of app.querySelectorAll('input[data-check]')){
  checkbox.checked=Boolean(progress?.[checkbox.dataset.check]?.[checkbox.dataset.index]);
  if(checkbox.nextElementSibling)checkbox.nextElementSibling.textContent=checkbox.checked?'✓ Done':'Done';
 }
 refreshWorkoutProgress();
}
function renderClearButtons(date,message='',focus=false){
 const clear=app.querySelector('[data-clear-session]'),undo=app.querySelector('[data-undo-clear]');
 if(!clear||!undo||clear.dataset.clearSession!==date)return;
 const available=canUndoClear(date);
 clear.hidden=available;undo.hidden=!available;
 const status=app.querySelector('[data-clear-status]');
 if(status)status.textContent=message;
 if(focus)(available?undo:clear).focus({preventScroll:true});
}
function clearWorkoutCheckmarks(date){
 if(state.screen!=='workout'||state.visibleWorkout?.date!==date)return;
 const session=sessionForDate(date);
 if(!session||!Object.entries(session.progress||{}).some(([key,values])=>key!=='choices'&&hasCheckedValue(values)))return;
 const reset={...session,finalized_at:null,completion_dirty:false,progress:{...emptyProgress(),choices:session.progress?.choices||{}}};
 persistSession(reset);
 state.resetUndo={planId:state.planId,session};
 syncWorkoutChecks(reset.progress);
 renderClearButtons(date,'Checkmarks cleared. Undo is available.',true);
}
function undoClearWorkout(){
 const view=state.visibleWorkout;
 if(state.screen!=='workout'||!view||!canUndoClear(view.date))return;
 const previous=state.resetUndo.session;
 persistSession(previous);
 state.resetUndo=null;
 syncWorkoutChecks(previous.progress);
 renderClearButtons(view.date,'Checkmarks restored.',true);
}
async function saveHabit(id,value){ state.habitLog[id]=value; const data=workoutData();(data.personal.habitsByDate ||= {})[iso(new Date())]=state.habitLog;writeLocalWorkout(data,state.planId);return; }
async function applyPlan(values){
  if(values.template_key==='periodized-abc'){
    const anchor=state.preferences.rotation_anchor_date||periodized.anchorDate||mondayIso(new Date());
    const data=workoutData();data.personal.preferences={template_key:'periodized-abc',tier:values.tier,rotation_anchor_date:anchor};data.personal.planVersion=54;writeLocalWorkout(data,state.planId);loadLocalWorkout();return;
  }
  if(values.template_key==='threeweek-ppl'){
    const anchor=state.preferences.rotation_anchor_date||mondayIso(new Date());
    const data=workoutData();data.personal.preferences={template_key:'threeweek-ppl',tier:values.tier,rotation_anchor_date:anchor};data.personal.planVersion=54;writeLocalWorkout(data,state.planId);loadLocalWorkout();return;
  }
  if(values.template_key==='biweekly'){
    const data=workoutData();data.personal.preferences={template_key:'biweekly',tier:values.tier};data.personal.planVersion=54;writeLocalWorkout(data,state.planId);loadLocalWorkout();return;
  }
  const template=training.templates[values.template_key], tier=values.tier, limit=template.fixedSlots||training.levels[tier].slots, plans=[]; for(let index=0;index<6;index++){const source=template.days[index], candidates=(source.candidates||[]).map(item=>libraryBySlug(item.slug||item.name)).filter(Boolean).filter(item=>!item.levels||item.levels.includes(tier)); const sourceSlots=source.tierPlans?.[tier]?.slots||source.slots||[]; const selected=(values.template_key==='fitness7'||values.template_key==='v5ppl') ? sourceSlots.map(slot=>libraryBySlug(tierSlotOption(slot,tier)?.slug||tierSlotOption(slot,tier)?.name)).filter(Boolean) : candidates.slice(0,limit); if(selected.length<(values.template_key==='fitness7'?sourceSlots.length:limit)||selected.some(item=>!item?.id)) throw new Error(`Not enough approved ${training.levels[tier].label} exercises for ${source.day||routine[index].day}.`); plans.push({day_index:index,focus:source.focus,warmup:source.warmup?.steps||source.warmup||[],recovery:source.finish?.steps||source.recovery||[],slots:selected.map((exercise,position)=>({position,exercise_id:exercise.id,alternative_exercise_id:libraryBySlug(sourceSlots?.[position]?.alternative?.slug||sourceSlots?.[position]?.alternative?.name)?.id||null}))}); } const data=workoutData();data.personal.preferences={template_key:values.template_key,tier};data.plans=plans.map(plan=>({id:`demo-plan-${state.user.id}-${plan.day_index}`,member_id:state.user.id,...plan,member_plan_slots:plan.slots.map(slot=>({...slot,id:`demo-slot-${plan.day_index}-${slot.position}`,exercise:state.library.find(item=>item.id===slot.exercise_id),alternative:state.library.find(item=>item.id===slot.alternative_exercise_id)}))}));data.personal.planVersion=54;writeLocalWorkout(data,state.planId);loadLocalWorkout();return; }

function selectWorkoutPlan(id){
 if(id!=='existing'&&!getTrainerPlan(id))return;
 // Clear only UI state. Existing workout storage is never migrated or overwritten by switching.
 if(state.detailReturn?.token&&history.state?.fitness7Detail===state.detailReturn.token){
  const previous={...history.state};delete previous.fitness7Detail;history.replaceState(previous,'',location.href);
 }
 state.resetUndo=null;state.planId=id;writeWorkoutPlanSelection(id);
 state.screen='home';state.detailReturn=null;state.detailItem=null;state.historyDate=null;state.dayIndex=initialDayIndex();state.showExtras=false;state.message='';
 loadLocalWorkout();
 app.querySelector('[data-workout-plan]')?.focus({preventScroll:true});
 window.scrollTo(0,0);
}
if(!getTrainerPlan(state.planId))state.planId='existing';
document.addEventListener('click',async event=>{const button=event.target.closest('button');if(!button)return;try{state.message='';if(button.dataset.undoClear!==undefined){undoClearWorkout();return;}if(button.dataset.finishWorkout!==undefined){openWorkoutSummary(button);return;}if(button.dataset.existingPlan!==undefined){selectWorkoutPlan('existing');return;}if(button.dataset.detailKey){openExerciseDetail(button);return;}if(button.dataset.closeDetail!==undefined){closeExerciseDetail();return;}if(button.dataset.openExtras!==undefined){state.showExtras=true;render();return;}if(button.dataset.closeExtras!==undefined){state.showExtras=false;render();return;}if(button.dataset.calendarShift){const shift=Number(button.dataset.calendarShift);state.calendarMonth=new Date(state.calendarMonth.getFullYear(),state.calendarMonth.getMonth()+shift,1);render();return;}if(button.dataset.historyDate){state.historyDate=button.dataset.historyDate;state.screen='history';render();return;}if(button.dataset.addExtra){await addExtra(button.dataset.addExtra);return;}if(button.dataset.day!==undefined){state.dayIndex=Number(button.dataset.day);state.screen='workout';state.showExtras=false;render();return;}if(button.dataset.planDay!==undefined){state.dayIndex=Number(button.dataset.planDay);render();return;}if(button.dataset.screen){state.screen=button.dataset.screen;state.showExtras=false;render();return;}if(button.dataset.choice!==undefined){await saveProgress('choices',button.dataset.choice,Number(button.dataset.choiceIndex));render();return;}if(button.dataset.removeExtra!==undefined){const extras=state.extras.filter(item=>item.day_index===state.dayIndex);const target=extras[Number(button.dataset.removeExtra)];if(!target)return;const data=workoutData();data.personal.extras=data.personal.extras.filter(item=>!(item.day_index===state.dayIndex&&item.exercise_id===target.exercise_id));writeLocalWorkout(data,state.planId);loadLocalWorkout();return;}if(button.dataset.clearSession){clearWorkoutCheckmarks(button.dataset.clearSession);return;}}catch(error){state.message=error.message;render();}});
document.addEventListener('click',async event=>{const button=event.target.closest('button[data-add-guided]');if(!button)return;try{await addGuidedExtra(button.dataset.addGuidedPanel||'warmup',button.dataset.addGuided);}catch(error){state.message=error.message;render();}});
document.addEventListener('change',async event=>{try{if(event.target.matches('select[data-workout-plan]')){selectWorkoutPlan(event.target.value);return;}if(event.target.dataset.tierSelect!==undefined){const preview=document.querySelector('[data-tier-preview]');if(preview)preview.innerHTML=tierPreviewMarkup(event.target.value);const future=document.querySelector('[data-future-plan-preview]');if(future)future.innerHTML=futurePlanPreviewMarkup(document.querySelector('#training-preferences select[name="template_key"]')?.value||state.preferences.template_key,event.target.value);return;}if(event.target.dataset.check!==undefined){await saveProgress(event.target.dataset.check,event.target.dataset.index,event.target.checked);if(event.target.nextElementSibling)event.target.nextElementSibling.textContent=event.target.checked?'✓ Done':'Done';refreshWorkoutProgress();}if(event.target.dataset.habit!==undefined){await saveHabit(event.target.dataset.habit,event.target.checked);}}catch(error){state.message=error.message;render();}});
document.addEventListener('submit',async event=>{
 if(!['training-preferences','extra-form'].includes(event.target.id))return;
 event.preventDefault();const values=Object.fromEntries(new FormData(event.target));
 try{
  if(event.target.id==='training-preferences'){await applyPlan(values);state.message='Your future training plan is ready.';state.screen='home';render();return;}
  state.showExtras=false;await addExtra(values.exercise_id);
 }catch(error){state.message=error.message;render();}
});
initHumanDemo();
loadLocalWorkout();

// Home program cards use the same future-plan persistence as the full selector.
document.addEventListener('click', async event => {
  const button = event.target.closest('button[data-template-choice]');
  if (!button) return;
  try {
    state.message = '';
    await applyPlan({template_key: button.dataset.templateChoice, tier: state.preferences.tier});
    state.message = 'Bi-weekly activity is now your future workout category.';
    state.screen = 'home';
    render();
  } catch (error) {
    state.message = error.message;
    render();
  }
});
