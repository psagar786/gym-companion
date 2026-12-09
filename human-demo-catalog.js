// Original publisher embeds are streamed, never downloaded. Local copies require verified reuse rights.
const rights='https://www.dvidshub.net/about/copyright';
const credits={creator:'CPT Matthew Holfinger, U.S. Marine Corps / DVIDS',license:'Public domain (DVIDS notice)',licenseUrl:rights,dualAngle:true,changes:'Trimmed, cropped to two synchronized side-by-side camera views, and muted. The appearance of U.S. Department of War (DoW) visual information does not imply or constitute DoW endorsement.'};
const youtube=(name,id,referenceLabel,{note,start=0,end=0,loop=false,short=false,portrait=short}={})=>({
 name,reference:short?'https://www.youtube.com/shorts/'+id:'https://www.youtube.com/watch?v='+id+(start?'&t='+start+'s':''),
 referenceLabel,referenceNote:note,embed:{provider:'youtube',id,start,end,loop,portrait,short},
});
const yt=(name,id,label,note,start=0,loop=false,end=0)=>youtube(name,id,label,{note,start,end,loop});
const short=(name,id,label,options={})=>youtube(name,id,label,{...options,short:true});
export const humanDemoCatalog=[
 {...short('Stick Shoulder Dislocates','hVoCtMhJZBc','Carle Health & Fitness Center',{loop:true}),aliases:['Stick Dislocates']},
 short('Stick Around-the-Worlds','qunyOzF1Vgk','Carle Health & Fitness Center',{loop:true}),
 {name:'Stick Overhead Thoracic Spine Extensions',reference:'https://ca.physitrack.com/home-exercise-video/arom-shoulder-flexion-and-thoracic-spine-extension',referenceLabel:'Physitrack',referenceNote:'Shows the seated version. In-app playback is not available for this source. Follow the illustrated movement here.'},
 yt('Wrist extensor isometric','eN11ojJIVZE','Rehab My Patient'),
 {name:'Incline Dumbbell Bench Press (30°)',aliases:['Incline Dumbbell Bench Press'],file:'incline-dumbbell-press.mp4',bench:'Incline bench · 30° in this workout',setup:'Set your bench to 30°. Plant both feet and bring the dumbbells to shoulder level. The video illustrates the position; it is not a measurement of the bench angle.',repStart:2.3,repEnd:11.5,source:'https://www.dvidshub.net/video/636927/dumbbell-incline-bench-press',...credits},
 yt('Wide-Grip Lat Pulldown','7JnP8dFbS14','PureGym'),
 short('Chest-Supported Incline Dumbbell Row','2ByilQ4NaAs','Andrew Kwong (DeltaBolic)',{start:12}),
 {name:'Flat Dumbbell Bench Press',aliases:['Dumbbell Bench Press'],file:'flat-dumbbell-press.mp4',bench:'Flat bench · 0°',setup:'Use a level bench. Keep both feet planted and start with the dumbbells either side of your chest.',repStart:3.4,repEnd:12.8,source:'https://www.dvidshub.net/video/636920/dumbbell-bench-press',...credits},
 yt('Straight-Arm Cable Pulldown','ev7LG1QG05U','Catalyst Athletics','',7,false,20),
 yt('Incline Dumbbell Hex Press','IV7foDbpVhc','Catalyst Athletics','',7,false,20),
 {...short('15 Min LISS Incline Walk (Speed 3.8 km/h, Incline 9%)','XBOX7qPKrIs','CU Anschutz Health and Wellness Center',{start:17,end:24,portrait:false,note:'Walking form only. Follow your plan for pace, incline and any intervals.'}),aliases:['Incline Walk','Incline Treadmill Intervals']},
 {...yt('Stick Behind-the-Back Chest Opener','eOeATjSljUc','Rehab My Patient','',0,false,15),aliases:['Stick Behind-the-Back Opener']},
 {...yt('Stick Overhead Lat Stretch','uzGsR4Hy9xY','Stick Mobility','Opens at the overhead side-bend section.',50,false,73),aliases:['Stick Lat Stretch','Stick Overhead Side Bends','Stick Standing Overhead Side Stretch','Stick Overhead Lateral Side Bends']},
 short('Doorway Pec Stretch','3OfeaZEGJxE','FM Physiotherapy',{note:'Use the doorway position shown in the movement guide.'}),
 // Existing plan, additional weekdays. Use official players only.
 yt('Quadruped Vacuum','0c5YOu1LNpI','Amanda Hart','',0,true),
 yt('Kneeling Cable Rope Crunch','W-frrCtNmic','Testosterone Nation'),
 yt('Seated Hip Adductor Machine','CjAVezAggkI','PureGym'),
 yt('Seated Hip Abductor Machine','G_8LItOiZ0Q','PureGym'),
 {...yt('Dumbbell Romanian Deadlift (RDL)','V8Hdl1FiNt4','NASM','',0,false,17),aliases:['Dumbbell Romanian Deadlift']},
 yt('45° Incline Leg Press (Mid-Stance)','q4W4_VJbKW0','PureGym','Match the mid-platform stance in your workout.'),
 yt('Lying Leg Curl','SbSNUXPRkc8','PureGym'),
 yt('Seated Dumbbell Overhead Shoulder Press','HzIiNhHhhtA','Renaissance Periodization'),
 yt('Close-Grip V-Bar Lat Pulldown','IjoFCmLX7z0','PureGym'),
 yt('Seated Wide-Grip Cable Row','AEM5A06yV9Q','Trainer Johnny','',11,false,40),
 yt('Cable Fly','QcTcWpkn_bw','PureGym'),
 yt('Incline Dumbbell Curl','aG7CXiKxepw','OPEX Fitness'),
 short('Incline Dumbbell Reverse Fly','Smof_df5Tng','The UltraNurse',{loop:true}),
 yt('Glute Bridge','tqp5XQPpTxY','PureGym','Shows the floor movement. Follow your workout’s prescribed load or hold.'),
 yt('Single-Arm Dumbbell Row','ZRSGpBUVcNw','PureGym','',0,true),
 yt('Conventional Deadlift','GxsLrTzyGUU','PureGym'),
 yt('Dumbbell Stiff-Leg Romanian Deadlift','eRHs54w-_lk','FITTR','Shows the two-dumbbell hinge. Match your prescribed range.'),
 yt('Pigeon Pose','eQm3XLANKuw','Physical Therapy First','',5,false,32),
 yt('Wrist flexor isometric','ZuTTmToqh14','Rehab My Patient','Use the hold and position from your workout.',0,false,20),
 yt('Cable Pallof Press with Iso-Hold','L7S-LE0wo6Q','Live Lean TV Daily Exercises','Shows the position. Use your workout’s hold duration.',4,false,24),
 yt('Dumbbell Walking Lunges','8fZxWTiIJWo','OPEX Fitness'),
 yt('Butterfly Groin Stretch','v4OLkxi5-Q0','NASM'),
 yt('Patellar tendon isometric','KtpD_VaK5lM','BSR Physical Therapy','Shallow wall-sit technique only. Match your workout’s range and hold.',9,false,27),
 yt('Stick Good Mornings','HT4APq7C9Ic','Orillia Sports Medicine','Follow the stick position and range in your workout.',7,false,23),
 yt('Seated Cable Row to Mid-Torso','lJoozxC0Rns','PureGym'),
 yt('Dumbbell Shrugs with 2s Pause','vCw8ZPgmFeU','TrainFTW','Use the two-second pause from your workout.',4,false,24),
 yt('Cat-Cow Mobility','mU1iRLuVpPw','Physiofitness Physical Therapy','',14,false,35),
 yt("Child's Pose",'FpoD3bN1i7A','Anti-Fragile Physical Therapy','',9,false,23),
 yt('Figure-Four Stretch','TZZ7DcP4OLI','Atlanta Falcons Physical Therapy Centers'),
 {name:'Lying Pelvic-Tilt Leg Raise',reference:'https://your-pt.com/exercises/lying-leg-raise/',referenceLabel:'Your PT',referenceType:'guide',referenceNote:'Use the illustrated movement below for the double-leg variation.'},
 {name:'Kas Glute Bridge',reference:'https://vimeo.com/588061292',referenceLabel:'Fit Doc Folu',referenceNote:'Shows a dumbbell across the hips and upper-range repetitions. Follow your prescribed load.'},
 yt('Cobra Pose','n6jrC6WeF84','Yoga With Adriene','',123,false,150),
 yt('Hamstring Stretch','J5yTiqeMk78','Cat at The RunSpace','Seated single-leg stretch.',0,true),
 yt('Stick Standing Trunk Rotations','bYGlbf0D7Lk','Rehab My Patient','',3,false,23),
 yt('Dead Bug','bxn9FBrt4-A','NASM'),
 {name:'Standard Forearm Plank to RKC Hardstyle Plank',reference:'https://www.youtube.com/watch?v=FwEAlLoM0Js',referenceLabel:'StrongFirst',referenceNote:'Demonstrates the RKC phase only, not the full combination.'},
 yt('Cross-Body Stretch','FDkf5SK0rNs','A1Physios','Match your workout’s arm height and hold.',4,false,21)

];
