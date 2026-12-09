// Trainer content goes here. Keep the plan ID, dayIndex and exercise ID stable.
export const trainerPlans = [
 {id:'trainer-1',label:'Gym plan 1',days:[]},
 {id:'trainer-2',label:'Gym plan 2',days:[]},
];
export const existingPlan={id:'existing',label:'Existing plan'};
export function getTrainerPlan(id){return trainerPlans.find(plan=>plan.id===id);}
export function getTrainerDays(id){
 return (getTrainerPlan(id)?.days||[]).filter(day=>Number.isInteger(day.dayIndex)&&day.dayIndex>=0&&day.dayIndex<=6&&Array.isArray(day.exercises)&&day.exercises.length>0);
}
const imagePath=value=>/^assets\/exercises\/trainer\/[\w-]+\.(webp|png|jpe?g)$/i.test(value||'')?value:'';
const records=day=>[...(day.exercises||[]),...(day.warmup||[]),...(day.tendon||[]),...(day.recovery||[])];
export function trainerArtworkPaths(){
 return [...new Set(trainerPlans.flatMap(plan=>getTrainerDays(plan.id)).flatMap(day=>records(day)).flatMap(item=>[imagePath(item.imageSet?.start),imagePath(item.imageSet?.movement)]).filter(Boolean))];
}
export function toTrainerWorkout(id,index){
 const plan=getTrainerPlan(id),day=getTrainerDays(id).find(entry=>entry.dayIndex===index);
 if(!plan||!day)return null;
 function exercise(raw){
  const name=String(raw.name||'').trim();
  const start=imagePath(raw.imageSet?.start),movement=imagePath(raw.imageSet?.movement);
  return {...raw,id:String(raw.id||name),name,title:name,imageSet:{start,movement},image_path:movement,
   workoutRole:'trainer',artworkStatus:movement?(start?'complete':'still'):'pending',
   movementInstruction:raw.movementInstruction||raw.cue||'Follow the movement your trainer prescribed.',
   alt_text:raw.alt||name+' movement position'};
 }
 const guided=key=>(day[key]||[]).map(exercise);
 return {id:id+'-day-'+index,day_index:index,focus:day.focus||day.label||plan.label,
  member_plan_slots:day.exercises.map((raw,position)=>{const item=exercise(raw);return {id:id+'-'+index+'-'+item.id,position,exercise:item};}),
  warmup:guided('warmup'),tendon:guided('tendon'),recovery:guided('recovery')};
}
