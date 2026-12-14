const views={side:'Side',front:'Front',rear:'Rear'}
const positionTypes={road:'Road',endurance:'Endurance',tri:'Triathlon / TT',gravel:'Gravel',mtb:'Mountain'}
const examples={
 side:[[643,302],[736,515],[726,774],[824,837],[872,160],[948,296],[1086,394],[704,808]],
 front:[[338,175],[498,172],[367,306],[478,302],[370,512],[478,344],[360,738],[479,515]],
 rear:[[349,165],[490,168],[366,318],[478,330],[359,388],[480,514],[358,531],[494,747]]
}
const pointNames=['Hip','Knee','Ankle','Toe','Shoulder','Elbow','Wrist','Heel']
const axialPoints=['Shoulder 1','Shoulder 2','Hip 1','Hip 2','Knee 1','Knee 2','Ankle 1','Ankle 2']
const fields={
 frame:['Frame size','cm',56,'Use the manufacturer’s marked size.'],
 stack:['Frame stack','mm',565,'Vertical distance from bottom bracket center to the center of the top of the head tube.','vertical'],
 reach:['Frame reach','mm',394,'Horizontal distance from bottom bracket center to the center of the top of the head tube.','horizontal'],
 tube:['Effective top tube','mm',560,'Horizontal distance between the seatpost axis and head tube axis at the top of the head tube.','horizontal'],
 wheelbase:['Wheelbase','mm',994,'Rear axle center to front axle center.','length'],
 crank:['Crank length','mm',172.5,'Bottom bracket center to pedal spindle center. Check the stamp on the crank.','length'],
 height:['Saddle height','mm',752,'Bottom bracket center to saddle top along the seat tube axis. Mark the same spot for repeat fits.','length'],
 setback:['Saddle setback','mm',62,'Bottom bracket center, then saddle nose. Positive when the nose is behind the bracket. Bike must face right.','setback'],
 tilt:['Saddle tilt','°',-1,'Rear contact surface, then front contact surface. Positive means nose up.','slope'],
 width:['Saddle width','mm',143,'Maximum saddle width across the rear. Measure from above with a ruler.'],
 stem:['Stem length','mm',100,'Steerer clamp center to handlebar clamp center.','length'],
 stemAngle:['Stem angle','°',-6,'Manufacturer’s marked rise relative to perpendicular to the steerer.'],
 bars:['Handlebar width','mm',420,'Center to center at the hoods. Measure directly across the front.'],
 barReach:['Handlebar reach','mm',78,'Horizontal distance from bar clamp center to the foremost curve of the drop.','horizontal'],
 spacers:['Spacers under stem','mm',15,'Stack of spacers along the steerer below the stem.','length'],
 drop:['Saddle to bar drop','mm',87,'Top of saddle, then top of handlebar by the stem. Positive means the bar is lower.','drop'],
 cockpit:['Saddle to hoods','mm',635,'Horizontal distance from saddle nose to center of hand contact on hood.','horizontal'],
 padStack:['Arm pad stack','mm',null,'Vertical distance from bottom bracket to top of arm pad.','vertical'],
 padReach:['Arm pad reach','mm',null,'Horizontal distance from bottom bracket to center of pad.','horizontal'],
 padWidth:['Arm pad spacing','mm',null,'Center to center across the two arm pads.'],
 extension:['Extension length','mm',null,'Arm pad center to extension grip center.','length'],
 stance:['Pedal stance width','mm',null,'Distance between pedal centers, measured across the bike.'],
}
for(const side of ['left','right']){
 const label=side==='left'?'Left':'Right'
 for(const [key,name,unit,demo,hint] of [
 ['heel','cleat position','mm',181,'Heel to cleat center projected onto the shoe axis.'],
 ['lateral','lateral offset','mm',0,'With the sole facing you and toe up, positive is toward image right.'],
 ['rotation','cleat rotation','°',0,'Angle of the forward cleat axis relative to the sole axis. Clockwise is positive.'],
 ['setback','ball setback','mm',7,'Cleat center behind the marked ball of the foot. Positive means toward the heel.'],
 ['sole','sole length','mm',280,'Heel to toe along the sole centerline.'],
 ['float','pedal float','°',6,'Total rotational play allowed by the cleat and pedal system. Check the manufacturer specification.']
 ])fields[side+key]=[label+' '+name,unit,demo,hint]
}
const groups={
 frame:['Frame & drivetrain','bike',['frame','stack','reach','tube','wheelbase','crank']],
 saddle:['Saddle','move',['height','setback','tilt','width']],
 bars:['Cockpit','settings-2',['stem','stemAngle','bars','barReach','spacers','drop','cockpit']],
 aero:['Aero bars','gauge',['padStack','padReach','padWidth','extension']],
 shoes:['Shoes & cleats','footprints',['stance',...Object.keys(fields).filter(k=>/^left|^right/.test(k))]]
}
const lockedDefault=['frame','stack','reach','tube','wheelbase','crank','width','stem','stemAngle','bars','barReach','stance','leftsole','rightsole','leftfloat','rightfloat']
const bio={stature:['Height','cm'],inseam:['Inseam','cm'],arms:['Arm span','cm'],shoulders:['Shoulder width','mm'],footL:['Left foot','mm'],footR:['Right foot','mm'],power:['Power','W'],effort:['Effort','/ 10']}
const metrics={
 knee:['Knee flexion','Hip, knee and ankle. Zero is straight. Video uses the median of the minimum bend in each complete pedal stroke.'],
 torso:['Torso angle','Angle of the hip-to-shoulder line above horizontal. Video uses the median.'],
 hip:['Hip angle','Included angle from shoulder to hip to knee. Video uses the typical most closed angle near the top of the stroke.'],
 shoulder:['Shoulder angle','Included angle between the torso and upper arm. Video uses the median.'],
 elbow:['Elbow flexion','Bend at the elbow, where a straight arm is zero. Video uses the median.'],
 ankle:['Ankle angle','Angle at the ankle from knee to toe. Shoes and crank occlusion can make this estimate especially uncertain.'],
 foot:['Foot angle','Absolute heel-to-toe slope relative to horizontal.'],
 peak:['Peak knee flexion','Typical maximum flexion per stroke.'],
 cadence:['Cadence','Revolutions per minute from the median period of accepted pedal strokes.',' rpm'],
 ankleRange:['Ankle excursion','Span from the 10th to 90th percentile of ankle angle.'],
 footRange:['Foot excursion','Span from the 10th to 90th percentile of foot angle.'],
 hipTilt:['Pelvic tilt','Angle of the line between the two hip points. A still uses image-right down as positive.'],
 shoulderTilt:['Shoulder tilt','Angle between shoulder centers relative to horizontal. A still uses image-right down as positive.'],
 leftKnee:['Left knee offset','Horizontal knee position relative to its ankle as a percentage of shoulder span. Positive is image right in a still.','%'],
 rightKnee:['Right knee offset','Horizontal knee position relative to its ankle as a percentage of shoulder span. Positive is image right in a still.','%'],
 center:['Hip offset','Horizontal difference between the hip midpoint and ankle midpoint, as a percentage of shoulder span.','%']
}
function ranges(type){
 const [torso,elbow,hip]=({road:[[30,45],[15,30],[42,60]],tri:[[8,25],[65,100],[38,58]],endurance:[[38,50],[12,35],[46,65]],gravel:[[35,50],[12,35],[45,65]],mtb:[[40,62],[10,35],[48,72]]})[type]
 return {knee:[30,40],torso,elbow,hip,shoulder:type==='road'?[75,95]:null}
}
const titleOf=(k,dynamic=false)=>dynamic&&['leftKnee','rightKnee','center','hipTilt','shoulderTilt'].includes(k)?({leftKnee:'Left knee travel',rightKnee:'Right knee travel',center:'Hip sway',hipTilt:'Pelvic rock',shoulderTilt:'Shoulder roll'})[k]:metrics[k][0]
const unit=k=>metrics[k][2]||'°'
function baseline(demo=false){
 return {id:demo?'sample':(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')),date:Date.now(),name:demo?'Sample fit':'Road bike fit',bike:demo?'Road bike':'',type:'road',values:demo?Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[2]])):{},locked:[...lockedDefault],captures:{},bio:{},notes:'',sources:{},projected:{},near:'right'}
}
function freshFrom(old){
 const n=baseline()
 if(old.id!=='sample')Object.assign(n,{type:old.type,bike:old.bike,locked:[...old.locked],values:{...old.values},sources:{...old.sources},near:old.near,bio:{...old.bio,power:null,effort:null}})
 n.name=(n.bike||positionTypes[n.type]+' bike')+' fit'
 return n
}
function sample(){
 const s=baseline(true)
 for(const key in examples){
   const p=structuredClone(examples[key])
   s.captures[key]={p,w:key==='side'?1672:836,h:941,mode:'sample',m:Fit.measure(p,key),sample:key}
 }
 return s
}
function refFor(key,c,s){
 if((c?.sample&&key==='hip')||!c||(!c.sample&&(!c.summary?.quality||c.mode!=='video')))return null
 return ranges(s.type)[key]
}
function suggestions(s){
 let ideas=[],c=s.captures.side,m=c?.m
 if(!c)return [{heading:'Record a side view',detail:'Film steady pedaling on a trainer to check saddle height, reach and upper body position.'}]
 if(!c.sample&&!c.summary?.quality)return [{heading:'Check a full pedal stroke',detail:'A single frame or uncertain tracking cannot establish a fit change. Record a steady side video with the near leg in clear view.'}]
 const r=ranges(s.type),can=k=>!s.locked.includes(k)
 const delta=(k)=>!r[k]||!Number.isFinite(m[k])?0:m[k]<r[k][0]?m[k]-r[k][0]:m[k]>r[k][1]?m[k]-r[k][1]:0
 const knee=delta('knee'),torso=delta('torso'),arm=delta('elbow'),shoulder=delta('shoulder')
 if(Math.abs(knee)>=3){
   if(can('height'))ideas.push({key:'height',heading:knee<0?'Test a lower saddle':'Test a higher saddle',detail:`Knee flexion at maximum extension is ${knee<0?'below':'above'} the reference band. Verify the hip, knee and ankle points. If a repeat clip agrees, try a 2 mm change and film again.`,step:knee<0?-2:2})
   else ideas.push({blocked:true,heading:'Saddle height is fixed',detail:'The knee reading is outside the reference band. Confirm the markers and compare another video. Keep your fixed setting.'})
 }
 if(torso<=-3||arm<=-4||shoulder>=5||(!c.sample&&delta('hip')<=-5)){
   const choice=(s.type==='tri'?['padStack','padReach']:torso<=-3?['spacers','stem','barReach']:['stem','barReach','spacers']).find(can)
   if(choice)ideas.push({heading:'Review '+fields[choice][0].toLowerCase(),key:choice,detail:`Repeat in your usual hand position with relaxed shoulders. If the reading repeats and you feel stretched, ask a fitter to check whether ${['spacers','padStack'].includes(choice)?'a higher hand or arm support':'a shorter effective reach'} is feasible. Check hardware limits before a change.`})
   else ideas.push({blocked:true,heading:'Cockpit is fixed',detail:'Check your hand position and comfort in a repeat video. Your setup excludes relevant cockpit changes.'})
 }
 if(!ideas.length)ideas.push({heading:'Keep your current setup for comparison',detail:'No clear change follows from these readings. Repeat at the same effort and compare comfort before adjusting equipment.'})
 return ideas
}
