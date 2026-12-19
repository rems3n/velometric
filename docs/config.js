const views={right:'Right side',left:'Left side',front:'Front',rear:'Rear'}
const isSide=k=>k==='left'||k==='right'||k==='side'
const legs=['left','right']
// Original sessions and v1 exports had one side slot with a separate near-leg selector.
function upgradeViews(s){
 const old=s.captures.side
 if(old){
  const key=(old.near||s.near)==='left'?'left':'right'
  s.captures[key]??={...old,near:key}
  delete s.captures.side
 }
 s.shoes??={}
 return s
}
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
const lockedDefault=['spacers','padStack','padReach','padWidth','extension','tilt','frame','stack','reach','tube','wheelbase','crank','width','stem','stemAngle','bars','barReach','stance','leftsole','rightsole','leftfloat','rightfloat']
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
 return {id:demo?'sample':(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('')),date:Date.now(),name:demo?'Sample fit':'Road bike fit',bike:demo?'Road bike':'',type:'road',values:demo?Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v[2]])):{},locked:[...lockedDefault],captures:{},shoes:{},bio:{},notes:'',sources:{},projected:{},near:'right'}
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
   s.captures[key==='side'?'right':key]={p,near:key==='side'?'right':null,w:key==='side'?1672:836,h:941,mode:'sample',m:Fit.measure(p,key),sample:key}
 }
 return s
}
function refFor(key,c,s){
 if((c?.sample&&key==='hip')||!c||(!c.sample&&(!c.summary?.quality||c.mode!=='video')))return null
 return ranges(s.type)[key]
}
// Keep numeric decisions independent of the UI, including single-side and older fits.
const rounded=n=>Math.round(n*10)/10
const sideName=k=>k==='left'?'Left':'Right'
const balanceOptions={
 unknown:'I haven’t checked yet',steady:'I stay centered with relaxed hands',
 forward:'I keep sliding toward the nose',back:'I keep moving toward the rear',
 hands:'I feel too much weight on my hands'
}
const setbackAdvice={
 unknown:'On the trainer, ride seated on the hoods for 5 minutes at a steady effort. Keep your hands in contact. Notice whether you slide or repeatedly have to push yourself back.',
 steady:'You reported staying centered with relaxed hands. Keep the current rail position and recheck after any height change.',
 forward:'You report sliding toward the nose. Check saddle slope and whether you reach for the bottom of each stroke first. If you still slide at a comfortable height, have a fitter check support and balance before moving the rails.',
 back:'You report moving toward the rear. Mark the current rail position and check whether you settle there consistently at the same power. Check saddle support and height before testing more setback with a fitter.',
 hands:'Heavy hands can have several causes. Check whether you slide forward and whether you can soften your elbows without shifting on the saddle. Verify height and saddle slope before changing setback.'
}
function sideIssue(c,k){
 if(!c)return 'Missing clip'
 if(c.sample)return ''
 const q=c.summary
 if(!q||c.mode!=='video')return c.video?'Only one frame was marked. Reanalyze the saved video.':'Single frame only. Add a video to measure extension.'
 const problems=[]
 if(q.coverage<.72)problems.push(Math.round(100*q.coverage)+'% tracked (need 72%)')
 if(q.cycles<3)problems.push(q.cycles+' complete strokes (need 3)')
 if(q.spread>10)problems.push(rounded(q.spread)+'° stroke variation (limit 10°)')
 if(q.periodVariation>=.32)problems.push('uneven pedal timing')
 if(!q.quality&&!problems.length)problems.push('inconsistent stroke timing or tracking')
 if(!Number.isFinite(c.m?.knee)&&!problems.length)problems.push('missing knee angle')
 const offsets=(c.frames||[]).filter(f=>f.p.length===8).map(f=>(f.p[4][0]-f.p[0][0])/c.w)
 if(offsets.length>=10&&Fit.quant(offsets)*(k==='left'?-1:1)<-.035)problems.push('rider faces the opposite way. Check the near leg and mirroring')
 return problems.join(' · ')
}
function heightAdvice(s){
 const valid=[],issues=[]
 for(const k of legs){
  const c=s.captures[k]
  if(!c)continue
  const issue=sideIssue(c,k)
  if(issue)issues.push(sideName(k)+' · '+issue)
  else valid.push({k,n:c.m.knee})
 }
 const base=valid.map(({k,n})=>sideName(k)+' '+rounded(n)+'°').join(' · ')
 const evidence=valid.length?base+' at maximum extension. Guide 30–40°. ':''
 const stills=legs.filter(k=>s.captures[k]&&!s.captures[k].summary&&!s.captures[k].sample&&Number.isFinite(s.captures[k].m.knee))
 const single=stills.length?' Single-frame knee bend · '+stills.map(k=>sideName(k)+' '+Math.round(s.captures[k].m.knee)+'°').join(', ')+'. These frames may be at different points in the stroke.':''
 const reason=single+(issues.length&&!stills.length?' '+issues.join(' / '):'')
 const setting=Number.isFinite(s.values.height)?' Recorded height '+s.values.height+' mm.':''
 const make=(heading,detail,extra={})=>({area:'Saddle height',heading,detail:evidence+detail+reason+setting,...extra})
 if(s.locked.includes('height'))return make('Saddle height is fixed','Keep your height setting. Check the markers on each available side.',{blocked:true})
 if(!valid.length)return make('Hold height for now',issues.length?'Check the hip, knee and ankle of the near leg over 10 seconds of steady pedaling.':'Add a seated side video to check your knee at its straightest point. No bike dimensions needed.')
 const directions=valid.map(({n})=>n<=27?-1:n>=43?1:0)
 const diff=valid.length===2?Math.abs(valid[0].n-valid[1].n):0
 if(diff>5||directions[0]!==directions.at(-1))return make('Recheck both sides first','The readings differ by '+rounded(diff)+'°. Verify the near leg and joint centers at the same effort. Check both cleats before adjusting one saddle for two legs.')
 if(issues.length)return make('Verify the second side','Keep this height until both clips track reliably.')
 if(!directions[0])return make('Keep this height',valid.every(x=>x.n>=30&&x.n<=40)?'The measured knee bend is inside the guide. If you sit steadily and pedal comfortably, leave the seatpost where it is.':'The reading is close to the guide. Small differences can come from tracking. Repeat at the same effort before moving the saddle.')
 if(valid.some(x=>x.n<15||x.n>55))return make('Verify the measurements','The knee bend is far outside the guide. Check landmarks and repeat. Have a fitter confirm before changing height.')
 const dir=directions[0],up=dir>0
 return make(up?'Test a higher saddle':'Test a lower saddle',(up?'Your knee stays bent beyond the guide. ':'Your leg extends beyond the guide. ')+'Check the joint markers and repeat'+(valid.length===1?' from the opposite side':' at the same effort')+'. If confirmed, mark the seatpost, '+(up?'raise':'lower')+' it 2 mm within its limits, then film again. Undo the trial if comfort worsens.',{key:'height',step:dir*2})
}
function slotPercent(pts){
 if(!pts||pts.length!==3||!pts[0]||!pts[1]||!pts[2])return null
 const [[x,y],[a,b],[u,v]]=pts,dx=a-x,dy=b-y,d=dx*dx+dy*dy
 if(d<400)return null
 const f=((u-x)*dx+(v-y)*dy)/d
 return f>.03&&f<.55&&Math.abs((u-x)*dy-(v-y)*dx)/d<.25?f*100:null
}
function cleatAdvice(s){
 const photos=legs.filter(k=>s.shoes?.[k])
 const slots=legs.map(k=>slotPercent(s.shoes?.[k]?.marks))
 const values=legs.map(k=>s.values[k+'setback'])
 const fixed=legs.every(k=>['setback','rotation','heel','lateral'].every(f=>s.locked.includes(k+f)))
 let heading='Check both shoes',details=[]
 if(values.some(Number.isFinite)){
  heading='Check the pedal axle marks'
  values.forEach((v,i)=>{if(Number.isFinite(v))details.push(sideName(legs[i])+' axle '+(v===0?'at':Math.abs(v)+' mm '+(v>0?'behind':'ahead of'))+' your ball mark.')})
  if(values.every(Number.isFinite))details.push('Difference '+rounded(Math.abs(values[0]-values[1]))+' mm. Verify each mark individually before treating a difference as intentional or accidental.')
 }
 if(slots.every(Number.isFinite)){
  const diff=slots[0]-slots[1]
  details.push('Front bolt from cleat nose · L '+rounded(slots[0])+'% / R '+rounded(slots[1])+'% of cleat length.')
  if(Math.abs(diff)>=3){
   if(!fixed)heading='Verify the mounting difference'
   details.push('If these cleats match, the '+(diff>0?'left':'right')+' mount looks farther toward the toe relative to its bolt. Check the shoe grids and foot marks. Do not force symmetry.')
  }else details.push('Bolt positions look similar. This cannot confirm foot alignment.')
 }else if(photos.length){
  details.push(photos.length===2?'Use Quick check on both photos to compare the front bolt locations without a ruler.':sideName(photos[0])+' photo saved. Add the other sole and mark both for a comparison.')
 }else if(!values.some(Number.isFinite))details.push('Add one photo per sole. For a quick comparison include the entire cleat. For millimeters include the heel, toe, a ruler and the ball-of-foot mark.')
 details.push('Inspect the edges for damage and check secure engagement before riding. Knee travel alone cannot set cleat rotation.')
 return {area:'Cleats',heading:fixed?'Cleats are fixed':heading,detail:details.join(' '),blocked:fixed}
}
function suggestions(s){
 const fixed=s.locked.includes('setback')
 const position=Number.isFinite(s.values.setback)?'Recorded setback '+s.values.setback+' mm. ':''
 const ideas=[heightAdvice(s),{area:'Saddle fore/aft',heading:fixed?'Setback is fixed':'Keep the rails in place',detail:position+(fixed?'Leave the saddle at its current fore/aft position.':setbackAdvice[s.balance]||setbackAdvice.unknown),blocked:fixed},cleatAdvice(s)]
 for(const k of ['front','rear']){
  const c=s.captures[k]
  if(!c||c.sample)continue
  const m=c.m
  ideas.push({area:views[k]+' view',heading:k==='front'?'Check knee paths':'Check hip stability',detail:!c.summary?.quality?'Use a centered, level clip with both hips, knees and ankles visible. Need at least 3 seconds, 60 tracked frames and 70% coverage.':k==='front'?`Knee travel relative to the ankle · L ${rounded(m.leftKnee)}%, R ${rounded(m.rightKnee)}% of shoulder span. Replay several strokes and verify any difference at the same effort. Avoid forcing the knees straight.`:`Pelvic angle varied ${rounded(m.hipTilt)}° across the middle 80% of readings. If you visibly rock, check the leg markers and saddle height before moving the rails.`})
 }
 return ideas
}
