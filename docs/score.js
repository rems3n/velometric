// A transparent coaching rubric. Frame geometry and hardware cost never earn points.
const gradeBands=[
 [95,'Excellent fit','Keep your setup. Check again after a longer ride or a change of equipment.'],
 [85,'Very good fit','Keep the bike. Work on a small refinement only if you notice a problem.'],
 [70,'Good enough','Your setup looks workable. Try the first low-cost check before spending money.'],
 [50,'Needs work','Review the top concern and change one setting at a time.'],
 [0,'Poor current fit','Reassess your position with a fitter. A low score alone cannot tell you which frame to buy.']
]
const footOptions={unknown:'Choose an answer',free:'Comfortable on both sides',pressure:'Some pressure or a hot spot',forced:'Repeated pressure or forced foot angle'}
const safetyOptions={unknown:'Choose an answer',clear:'None of these',pain:'Pain or numbness',loose:'Loose cleat or unreliable engagement',both:'Both symptoms and equipment trouble'}
const limitOptions={unknown:'I haven’t checked',room:'There is room to adjust',limit:'I’m at a marked hardware limit',verified:'A fitter confirmed my target is out of reach'}
const gradeFor=n=>gradeBands.find(b=>n>=b[0])
const gapFrom=(n,[lo,hi])=>Math.max(0,lo-n,n-hi)
const kneePoints=n=>Math.max(0,30-2*gapFrom(n,[30,40]))
const footPoints={free:15,pressure:9,forced:3}
const balancePoints={steady:15,forward:6,back:6,hands:8}
const validRide=(r={})=>{
 const o={}
 for(const [k,options] of Object.entries({feet:footOptions,limit:limitOptions,safety:safetyOptions})){
  if(typeof r?.[k]==='string'&&Object.hasOwn(options,r[k]))o[k]=r[k]
 }
 if(Number.isInteger(r?.comfort)&&r.comfort>=0&&r.comfort<=10)o.comfort=r.comfort
 if(Number.isInteger(r?.minutes)&&r.minutes>0&&r.minutes<=1440)o.minutes=r.minutes
 return o
}
function fitScore(s){
 const demo=s.id==='sample',ride=demo?{comfort:8,feet:'free',safety:'clear',minutes:45,limit:'room'}:validRide(s.ride)
 const balance=demo?'steady':s.balance||'unknown'
 const stop=['pain','loose','both'].includes(ride.safety)
 const sides=legs.filter(k=>s.captures[k])
 const usable=sides.filter(k=>!sideIssue(s.captures[k],k)&&(!s.captures[k].sample||demo))
 const angles=usable.map(k=>s.captures[k].m.knee)
 const delta=angles.length===2?Math.abs(angles[0]-angles[1]):null
 const conflict=delta>5||angles.some(n=>n<15||n>55)||
  (angles.length===2&&(angles[0]<=27)!==(angles[1]<=27))||
  (angles.length===2&&(angles[0]>=43)!==(angles[1]>=43))
 const valid=usable.length>0&&!conflict
 const partial=usable.length<sides.length
 const guides=ranges(s.type)
 const trunks=usable.map(k=>s.captures[k].m).filter(m=>Number.isFinite(m.torso)&&Number.isFinite(m.elbow))
 const mean=a=>a.reduce((t,x)=>t+x,0)/a.length
 const body=trunks.length?mean(trunks.map(m=>Math.max(0,15-.5*gapFrom(m.torso,guides.torso)-.5*gapFrom(m.elbow,guides.elbow)))):null
 const areas=[]
 const add=(id,label,max,value,detail)=>areas.push({id,label,max,points:Number.isFinite(value)?Math.round(value):null,detail})
 add('height','Leg extension',30,valid?mean(angles.map(kneePoints)):null,conflict?'Verify the side readings before scoring.':angles.length?usable.map((k,i)=>sideName(k)+' '+rounded(angles[i])+'°').join(' · ')+' at maximum extension':'Needs a reliable side clip')
 add('body','Upper body',15,body,trunks.length?'Torso '+rounded(mean(trunks.map(m=>m.torso)))+'° · elbows '+rounded(mean(trunks.map(m=>m.elbow)))+'°':'Needs visible shoulders, elbows and hands')
 add('comfort','Ride comfort',25,ride.comfort*2.5,ride.comfort==null?'Rate your usual ride':ride.comfort+'/10'+(ride.minutes?' after '+ride.minutes+' min':''))
 add('balance','Saddle balance',15,balancePoints[balance],balanceOptions[balance]||balanceOptions.unknown)
 add('feet','Foot comfort',15,footPoints[ride.feet],footOptions[ride.feet]||'Check pressure and foot angle')
 const measured=areas.filter(a=>a.points!=null)
 const available=measured.reduce((n,a)=>n+a.max,0),earned=measured.reduce((n,a)=>n+a.points,0)
 const answered=ride.safety==='clear'&&measured.filter(a=>['comfort','feet','balance'].includes(a.id)).length===3
 const complete=valid&&answered&&!partial&&!stop
 const score=complete?Math.round(100*earned/available):null
 const strong=complete&&usable.length===2&&available===100&&trunks.length===2&&ride.minutes>=30&&
  usable.every(k=>{const q=s.captures[k].summary;return q?.cycles>=6&&q.coverage>=.85&&q.spread<=5})
 const confidence=demo?'Example':strong?'High':complete?'Moderate':'Limited'
 let title=score!=null?gradeFor(score)[1]:available?'Partial score':'Waiting for evidence'
 let note=score!=null?gradeFor(score)[2]:''
 if(stop){
  title='Pause riding'
  note=ride.safety==='loose'?'Have the pedal and cleat inspected before riding again.':ride.safety==='pain'?'Stop if you have pain or numbness. Get a qualified assessment before making fit changes.':'Have the cleats inspected and get a qualified assessment of your symptoms before riding again.'
 }else if(!complete){
  const next=[]
  if(conflict)next.push('Verify knee markers and compare both sides at the same effort.')
  else if(!valid||partial)next.push(sides.some(k=>s.captures[k].video&&!usable.includes(k))?'Reanalyze the flagged video.':'Add a steady side video with the near leg visible.')
  if(!answered)next.push('Complete the ride check for comfort and balance.')
  note=next.join(' ')
 }else if(ride.comfort<=4||ride.feet==='forced'||ride.limit==='verified'){
  title='Needs attention'
  note=ride.comfort<=4?'Low comfort takes priority over angles. Review this position with a fitter.':ride.feet==='forced'?'Check the shoes and cleats before changing the saddle.':'Verify the adjustment limit before buying parts.'
 }else if(score>=85&&(balance!=='steady'||ride.feet!=='free'||areas[0].points<24||ride.comfort<8)){
  title='Refine one area';note='The total looks promising. The first check below matters more than chasing a higher number.'
 }
 let frame='No reason to buy a frame from these readings. Check the adjustable contact points first.'
 if(ride.limit==='verified')frame='Compare the confirmed target with the safe range of compatible parts. Consider another frame only if those options cannot reach it. Size direction is unknown.'
 else if(ride.limit==='limit')frame='Stay within the marked limits. Ask a fitter to check whether another component can reach your target before shopping for a bike.'
 else if(score>=70&&ride.comfort>=7&&ride.feet!=='forced')frame='Keep your bike. These results give no reason to replace it.'
 else if(!valid)frame='Frame size is unconfirmed. Hold off on purchases while you verify the footage and contact points.'
 const slots=legs.map(k=>slotPercent(s.shoes?.[k]?.marks))
 const slotGap=slots.every(Number.isFinite)?Math.abs(slots[0]-slots[1]):null
 const model={demo,ride,balance,stop,usable,delta,conflict,valid,partial,areas,available,earned,answered,score,title,note,confidence,frame,slotGap}
 model.ranked=rankActions(s,model)
 return model
}
function rankActions(s,g){
 if(g.stop)return []
 const [height,balance,feet]=suggestions(s)
 const area=k=>g.areas.find(a=>a.id===k)
 const list=[]
 const add=(id,title,why,priority,action,goal,points,cost='No purchase')=>{
  const a=area(id)
  const gain=a&&a.points!=null&&Number.isFinite(points)?Math.max(0,Math.round(points)-a.points):null
  const lift=gain>0&&g.score!=null?Math.round((g.earned+gain)*100/g.available)-g.score:null
  list.push({id,title,why,priority,action,goal,gain,lift,cost})
 }
 const footIssue=g.ride.feet==='forced'||g.ride.feet==='pressure'
 if(g.slotGap>=3||footIssue){
  const why=(g.slotGap>=3?'The bolt positions differ by '+rounded(g.slotGap)+' percentage points of cleat length. ':'')+
   (feet.blocked?'Keep the mounts fixed. Check shoe fit and secure engagement.':'Verify shoe pressure, engagement and each foot’s axle mark. A visual difference can be intentional.')
  add('feet',feet.blocked?'Inspect the shoes and fixed cleats':'Check cleat placement',why,
   g.ride.feet==='forced'?99:footIssue?89:76,'shoes:left',
   footIssue?'If both feet become comfortable':g.ride.feet==='free'?'Comfort is already at full points. Check hardware only.':'Benefit unknown until you report foot comfort.',footIssue?15:null)
 }
 if(!g.valid||g.partial){
  const failed=legs.find(k=>s.captures[k]&&!g.usable.includes(k))
  const target=failed||g.usable[0]||s.near||'right'
  const why=failed?sideIssue(s.captures[failed],failed):g.conflict?'Knee readings conflict or fall far outside the guide. Verify the near leg and markers.':'No complete side analysis yet. Use the original clip if available.'
  add('tracking',s.captures[target]?.video?'Recheck the '+target+' video':'Check the side footage',why,73,(s.captures[target]?.video?'retry:':'capture-view:')+target,'Improves confidence only. No fit points for recording more video.')
 }else if(height.step){
  const angles=g.usable.map(k=>s.captures[k].m.knee)
  const closer=angles.map(n=>kneePoints(n+Math.sign(35-n)*2))
  const target=closer.reduce((sum,x)=>sum+x,0)/closer.length
  add('height',height.heading,height.detail,g.slotGap>=3?74:80+Math.min(8,30-area('height').points),'group:saddle',
   'If knee bend moves 2° closer to the guide',target)
 }else if(height.blocked&&area('height').points<25){
  add('height','Verify the fixed saddle height','Check the near-leg markers before interpreting the difference. Keep the seatpost fixed.',62,'group:saddle','No adjustment modeled for a fixed part.')
 }
 if(g.balance&&g.balance!=='unknown'&&g.balance!=='steady'){
  add('balance',balance.blocked?'Check support with fixed rails':'Check saddle balance',balance.detail,71,'balance',balance.blocked?'Rails stay fixed. Reassess support.':'If you stay centered with relaxed hands',balance.blocked?null:15)
 }
 if(g.ride.comfort!=null&&g.ride.comfort<8){
  add('comfort','Identify where comfort drops','Note when and where pressure starts. Compare one change on a ride of similar length and effort.',g.ride.comfort<=4?98:61,'ride','If comfort rises from '+g.ride.comfort+' to '+(g.ride.comfort+1)+'/10',(g.ride.comfort+1)*2.5)
 }
 if(area('body').points!=null&&area('body').points<12){
  add('body','Check your riding posture','Confirm the selected riding position, relax your elbows and verify the markers. Avoid forcing a posture to match a guide.',50,'profile','If torso and elbow angles both fall inside the guide',15)
 }
 if(!g.answered)add('ride','Complete the ride check','Tell us how this position feels on a typical ride. The camera cannot measure pressure.',68,'ride','Adds evidence without changing the bike.')
 if(!list.length)add('keep','Leave the setup alone','Keep this position as your baseline. Review it if comfort changes.',15,'','No clear improvement to chase.')
 if(g.ride.limit==='verified'||g.ride.limit==='limit'){
  add('frame','Confirm the adjustment range',g.frame,5,'','No reliable gain estimate for a different frame.','Professional review')
 }
 return list.sort((a,b)=>b.priority-a.priority)
}
function scoreChange(before,after){
 const a=fitScore(before),b=fitScore(after)
 const same=before.type===after.type&&a.usable.join()===b.usable.join()&&a.available===b.available
 return {a,b,delta:same&&a.score!=null&&b.score!=null?b.score-a.score:null}
}
