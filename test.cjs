const Fit=require('./docs/engine.js'),assert=require('node:assert/strict'),test=require('node:test'),fs=require('fs')
const close=(a,b,d=.1)=>assert(Math.abs(a-b)<d,a+' differs from '+b)
const {sample,suggestions,baseline,slotPercent,upgradeViews}=Function('Fit',fs.readFileSync('docs/config.js','utf8')+';return {sample,suggestions,baseline,slotPercent,upgradeViews}')(Fit)
test('calibrated ruler and signed bicycle offsets',()=>{
 const p=[[0,10],[200,10],[100,135],[40,55]]
 close(Fit.calibrated(p,100,'length'),50);close(Fit.calibrated(p,100,'setback'),30);close(Fit.calibrated(p,100,'drop'),-40)
 close(Fit.calibrated(p,100,'vertical'),40);close(Fit.calibrated(p,100,'horizontal'),30)
 assert.equal(Fit.calibrated([[0,0],[0,0],[50,20],[70,20]],100,'length'),null)
})
test('cleat position with scale, lateral offset, ball reference and rotation',()=>{
 const p=[[0,0],[0,200],[70,610],[70,50],[82,250],[82,200],[110,226]]
 let v=Fit.cleat(p,100)
 close(v.heel,180);close(v.lateral,6);close(v.setback,12);close(v.rotation,0);close(v.sole,280)
 let r=Fit.cleat(p.map(([x,y])=>[y,-x]),100);close(r.heel,v.heel);close(r.lateral,v.lateral)
 p[5]=[132,200];close(Fit.cleat(p,100).rotation,45)
})
test('signed axial offset maps to the anatomical side',()=>{
 const p=[[10,10],[110,10],[25,60],[85,60],[30,100],[80,100],[20,200],[84,200]]
 close(Fit.measure(p,'front').rightKnee,10);close(Fit.measure(p,'rear').rightKnee,-4)
 assert.equal(Fit.summarize(Array.from({length:10},(_,i)=>({p,t:i/20})),'rear').quality,false)
})
function pedal(min=32,rpm=80){
 return Array.from({length:200},(_,i)=>{
 const t=i/20,theta=(min+38*(1-Math.cos(t*rpm*Math.PI/30)))*Math.PI/180
 return {t,p:[[500,200],[500,400],[500-200*Math.sin(theta),400+200*Math.cos(theta)],[550,600],[710,80],[765,165],[840,198],[430,580]]}
 })
}
test('dynamic extension and cadence across realistic periodic signals',()=>{
 for(let rpm of [60,80,90,100]){
 let r=Fit.summarize(pedal(33,rpm),'side')
 assert(r.quality);close(r.m.cadence,rpm,5);close(r.m.knee,33,6);assert(r.cycles>=8)
 }
})
test('no advice for incomplete or low-quality tracking',()=>{
 let s=baseline()
 for(let frames of [pedal().slice(0,20),pedal(25,0),pedal().filter((_,i)=>i%2===0)]){
 const summary=Fit.summarize(frames,'side',200)
 assert(!summary.quality);s.captures.right={m:summary.m,summary,mode:'video'};assert(!suggestions(s).some(v=>v.key))
 }
})
test('fixed saddle, stem, handlebar and aerobar controls',()=>{
 const s=sample(),c=s.captures.right;c.m.knee=21;c.m.elbow=0
 assert(suggestions(s).some(a=>a.key==='height'&&a.step===-2))
 s.locked.push('height','spacers','padStack','padReach')
 for(const type of ['tri','road','mtb','gravel','endurance']){s.type=type;assert.equal(suggestions(s).filter(a=>a.key).length,0)}
 s.locked=s.locked.filter(k=>k!=='height');c.m.knee=49;assert(suggestions(s).some(a=>a.key==='height'&&a.step===2))
})
test('reject hidden and low-confidence landmarks',()=>{
 let raw=new Array(33).fill(0).map(()=>({x:.35,y:.4,visibility:.95}));raw[26].y=.6;raw[28].y=.8;raw[12].y=.2
 assert(Fit.landmarks(raw,'side','right',1280,720));raw[26].visibility=.05;assert(!Fit.landmarks(raw,'side','right',1280,720))
})
test('all client scripts parse',()=>{for(let f of fs.readdirSync('docs').filter(x=>x.endsWith('.js')))new Function(fs.readFileSync('docs/'+f,'utf8'))})

test('old sessions keep the actual near leg and each view remains independent',()=>{
 const s=baseline(),old={near:'left',video:'old'},front={other:true}
 s.captures={side:old,front}
 upgradeViews(s)
 assert.equal(s.captures.left.video,'old')
 s.captures.right={near:'right',video:'second'}
 upgradeViews(s)
 assert.equal(s.captures.right.video,'second')
 assert.equal(s.captures.left.video,'old')
 assert.equal(s.captures.front,front)
 assert(!s.captures.side)
})
test('flat and rotated cleats compare in their own length units with no scale',()=>{
 close(slotPercent([[0,0],[250,0],[60,0]]),24)
 close(slotPercent([[50,20],[50,520],[50,140]]),24)
 assert.equal(slotPercent([[0,0],[0,1],[2,2]]),null)
 assert.equal(slotPercent([[0,0],[0,100],[1,200]]),null)
 const s=baseline()
 s.shoes={left:{marks:[[0,0],[250,0],[60,0]]},right:{marks:[[50,20],[50,520],[50,180]]}}
 assert.match(suggestions(s)[2].detail,/right mount/)
 s.values.leftsetback=2;s.values.rightsetback=-1
 assert.match(suggestions(s)[2].detail,/Difference 3 mm/)
})
test('both sides, missing dimensions, locks, borderline angles, weak signals and conflicts',()=>{
 const s=baseline(),side=n=>({mode:'video',m:{knee:n},summary:{quality:true,cycles:8,coverage:.9}})
 assert.deepEqual(suggestions(s).map(a=>a.area),['Saddle height','Saddle fore/aft','Cleats'])
 s.captures.left=side(45)
 assert.equal(suggestions(s)[0].step,2)
 s.captures.right=side(46)
 assert.equal(suggestions(s)[0].step,2)
 s.captures.right=side(36)
 assert.equal(suggestions(s)[0].step,undefined)
 s.captures.right=side(41)
 assert.equal(suggestions(s)[0].step,undefined)
 s.captures.left=side(39)
 assert.equal(suggestions(s)[0].step,undefined)
 s.captures.left=side(24);s.captures.right=side(25)
 assert.equal(suggestions(s)[0].step,-2)
 s.captures.left.summary={quality:false,cycles:1,coverage:.41}
 assert.equal(suggestions(s)[0].step,undefined)
 assert.match(suggestions(s)[0].detail,/41% tracked/)
 s.locked.push('height','setback')
 assert(suggestions(s)[0].blocked&&suggestions(s)[1].blocked)
})
test('hidden arms no longer prevent a near-leg measurement, occluded knees still do',()=>{
 const raw=Array.from({length:33},()=>({x:.4,y:.45,visibility:1}))
 raw[25].y=.6;raw[27].y=.8;raw[15].visibility=.1
 assert.equal(Fit.landmarks(raw,'left','right',1280,720).length,3)
 raw[25].visibility=.1
 assert.equal(Fit.landmarks(raw,'left','right',1280,720),null)
 for(const k of ['left','right']){
  const frames=pedal(34).map(f=>({...f,p:f.p.slice(0,3)}))
  const q=Fit.summarize(frames,k)
  assert(q.quality);assert.equal(q.m.hip,null);assert.equal(q.m.footRange,null);close(q.m.knee,34,5)
 }
})
test('an opposite-facing side clip must be checked before adjustment',()=>{
 const frames=pedal(18),s=baseline(),summary=Fit.summarize(frames,'left')
 s.captures.left={w:1000,frames,mode:'video',m:summary.m,summary}
 assert.match(suggestions(s)[0].detail,/opposite way/)
 assert(!suggestions(s)[0].step)
})
