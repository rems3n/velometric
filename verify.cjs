// Run with Node and jsdom 26. This exercises the document tree without using a camera.
const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.argv[2]||'docs/index.html','utf8')
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.github.io/velometric/'})
const w=dom.window,doc=w.document,$=s=>doc.querySelector(s), click=a=>{const el=$((doc.querySelector('dialog[open] [data-do="'+a+'"]')?'dialog ':'')+'[data-do="'+a+'"]');assert(el,a);el.click()}
w.structuredClone=structuredClone;w.scrollTo=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}
let errs=[]
w.addEventListener('error',e=>{errs.push(e.error)})
let src=Array.from(doc.scripts).map(p=>p.src?fs.readFileSync('docs/'+p.getAttribute('src').split('?')[0],'utf8'):p.textContent).join('\n;\n')
w.eval(src+';window.vm={getFit:()=>fit,parseFit,sample,saveCapture,calibration,baseline,openFit,method,render,draw,reportHTML,photoData,Fit,loadSession:s=>{fit=s;view="right";render()}}')
setImmediate(async()=>{ 
assert.equal(doc.querySelectorAll('.viewCard').length,4)
assert.equal(doc.querySelectorAll('#drawing circle').length,8)
assert.match($('#app').textContent,/26°/)
click('ideas');assert.match($('#metrics').textContent,/lower saddle/)
click('metrics');click('metric:torso');assert.match($('#dialog').textContent,/above horizontal/);click('close')
click('view:front');assert.match($('#metrics').textContent,/knee offset/i);click('view:rear');click('view:right')
click('overlay');assert($('#drawing').hidden);click('overlay');assert(!$('#drawing').hidden)
click('expand');assert($('.expanded'));click('expand')
click('edit');assert.equal(doc.querySelectorAll('.pin').length,8);click('apply')
click('phone');assert($('.qr svg path').getAttribute('d').length>50);click('close')
click('guide');click('method');click('close')
click('report');assert($('#dialog').textContent.includes('Cleat')||$('#dialog').textContent.includes('cleat'));click('close')
click('group:saddle');click('lock:height');click('studio');click('ideas');assert.match($('#metrics').textContent,/Saddle height is fixed/)
click('history');click('new');$('#type').value='tri';$('#type').dispatchEvent(new w.Event('change'));$('#start').dispatchEvent(new w.Event('submit',{cancelable:true}))
assert.equal(w.vm.getFit().type,'tri');assert(!Object.keys(w.vm.getFit().captures).length);assert($('#dialog').textContent.includes("Choose video or photo"))
click('capture-view:rear');click('close');click('bike');click('group:shoes')
click('measure:left');click('close')
click('group:saddle');let height=$('input[data-field=height]');height.value=760;height.dispatchEvent(new w.Event('change',{bubbles:true}));assert.equal(w.vm.getFit().values.height,760)
const picture={w:800,h:500,still:'data:image/jpeg;base64,/9j/'}
w.vm.calibration(picture,'bike')
let annotation=$('.annotation');annotation.getBoundingClientRect=()=>({width:800,height:500,left:0,top:0});annotation.setPointerCapture=()=>{}
function place(x,y){const e={pointerId:3,clientX:x,clientY:y,button:0,target:annotation};annotation.onpointerdown(e);annotation.onpointerup(e)}
place(20,40);place(220,40);place(240,440);place(240,140)
assert($('#answers').textContent.includes('750'));click('apply');assert.equal(w.vm.getFit().values.height,750)
w.vm.calibration(picture,'left');annotation=$('.annotation');annotation.getBoundingClientRect=()=>({width:800,height:500,left:0,top:0});annotation.setPointerCapture=()=>{}
for(const [x,y] of [[30,100],[30,200],[120,410],[120,130],[120,230],[120,212],[140,220]])place(x,y)
assert.equal($('[data-do=apply]').disabled,false);click('apply');assert.equal(w.vm.getFit().values.leftheel,180);click('close')
click('profile');$('#notes').value='Test rider';$('#profile').dispatchEvent(new w.Event('submit',{cancelable:true}))
assert.equal(w.vm.getFit().notes,'Test rider')
click('studio');click('view:right')
let c=w.vm.sample().captures.right
delete c.sample;w.vm.saveCapture({...c,mode:'manual',still:picture.still})
const result=w.vm.parseFit({version:2,fit:w.vm.getFit()})
assert(result.captures.right.m.knee>25&&result.captures.right.m.knee<27);assert(result.id!==w.vm.getFit().id)
click('report');click('export');assert($('[data-do=download]'));click('close')
click('ideas');click('plan');assert(!$('#target-stem'));assert($('#target-height'))
$('#target-height').value=748;$('#plan').dispatchEvent(new w.Event('submit',{cancelable:true}))
assert.match($('#metrics').textContent,/750 to 748/);const old=w.vm.getFit();click('trial');click('confirmTrial')
assert.equal(w.vm.getFit().values.height,748);assert.equal(old.values.height,750);assert.equal(Object.keys(w.vm.getFit().captures).length,0);click('close')
click('bike');click('group:saddle');click('lock:height');click('plan');assert(!$('#target-height'));click('close')

// Simulate file input selection, decode failure, both shoe views, swapping and export.
w.confirm=()=>true
w.URL.createObjectURL=()=> 'blob:mock'
w.URL.revokeObjectURL=()=>{}
w.Image=class{set src(v){this.naturalWidth=800;this.naturalHeight=500;queueMicrotask(()=>this.onload())}}
w.HTMLCanvasElement.prototype.getContext=()=>({drawImage(){}})
w.HTMLCanvasElement.prototype.toDataURL=()=>picture.still
w.HTMLMediaElement.prototype.pause=()=>{}
const selectFile=async(file)=>{
 const el=$('dialog input[type=file]:not([capture])')
 assert.equal(el.accept,'image/*')
 Object.defineProperty(el,'files',{configurable:true,value:[file]})
 el.dispatchEvent(new w.Event('change',{bubbles:true}))
 await new Promise(resolve=>setImmediate(resolve))
}
click('studio');click('report')
assert.equal($('.report section h3').textContent,'What to do next')
assert.equal(doc.querySelectorAll('.advice').length,3)
click('shoes:left')
assert($('dialog input[capture=environment]'))
await selectFile(new w.File(['mov'],'movie.mov',{type:'video/quicktime'}))
assert.match($('#shoeStatus').textContent,/still photo/)
await selectFile(new w.File(['webp'],'shoe.webp',{type:'image/webp'}))
assert.equal(w.vm.getFit().shoes.left.still,picture.still)
click('slots:left')
annotation=$('.annotation');annotation.getBoundingClientRect=()=>({width:800,height:500,left:0,top:0});annotation.setPointerCapture=()=>{}
place(100,200);place(600,200);place(230,200)
assert.match($('#result').textContent,/26%/)
click('saveMarks');click('shoes:right')
await selectFile(new w.File(['jpg'],'shoe.jpg',{type:'image/jpeg'}))
click('slots:right')
annotation=$('.annotation');annotation.getBoundingClientRect=()=>({width:800,height:500,left:0,top:0});annotation.setPointerCapture=()=>{}
place(220,40);place(220,440);place(220,180)
click('saveMarks');click('report')
assert.match($('.report').textContent,/right mount/)
assert.equal(doc.querySelectorAll('.report .shoeCard img').length,2)
click('shoes:left');click('swapShoes');click('report')
assert.match($('.report').textContent,/left mount/)
click('shoes:right');click('swapShoes');click('report')
click('balance');$('#balance').value='forward';click('saveBalance')
assert.match($('.report').textContent,/sliding toward the nose/);click('close')
const f=w.vm.getFit(),legacy={...f,captures:{side:{...c,still:picture.still,near:'left'}}}
delete legacy.shoes
const migrated=w.vm.parseFit({version:1,fit:legacy})
assert(migrated.captures.left);assert(!migrated.captures.right)
for(const k of ['right','left','front','rear']){
 click('view:'+k)
 const p=w.vm.sample().captures[k==='left'?'right':k].p,side=['right','left'].includes(k)
 const cap={...picture,p,m:w.vm.Fit.measure(p,k),mode:'manual',near:side?k:null}
 if(side){cap.video=new w.Blob(['mock'],{type:'video/mp4'});cap.duration=12}
 w.vm.saveCapture(cap)
}
assert.equal(Object.keys(f.captures).length,4)
assert.notEqual(f.captures.left.video,f.captures.right.video)
const left=f.captures.left
click('report');click('retry:left')
assert.match($('#dialog').textContent,/Tracking the left leg/)
click('opposite');assert.match($('#dialog').textContent,/Tracking the right leg/)
click('close');assert.equal(f.captures.left,left)
const converted=w.vm.parseFit({version:2,fit:structuredClone(f)})
assert.equal(converted.shoes.left.marks.length,3)
assert.equal(Object.keys(converted.captures).length,4)
assert(!converted.captures.right.video)
const bad=structuredClone(converted)
bad.shoes.right.still='javascript:bad'
assert.throws(()=>w.vm.parseFit({version:2,fit:bad}))
const partial=converted.captures.right
partial.p=partial.p.slice(0,3)
partial.m=w.vm.Fit.measure(partial.p,'right')
w.vm.loadSession(converted)
assert.equal(doc.querySelectorAll('#drawing circle').length,3)
assert.equal(doc.querySelectorAll('#drawing .tag').length,1)
click('report')
assert.match($('.report').textContent,/Saddle height is fixed/)
assert.match($('.report').textContent,/Single frame/)
click('close')
console.log('Passed file input, both cleat checks, report, balance, four views, reanalysis, legacy import and limited-leg checks.')


const graded=w.vm.baseline()
const cap={...picture,p:c.p,m:{knee:46,torso:35,elbow:20},near:'right',mode:'video',summary:{count:180,total:200,coverage:.90,cycles:6,spread:2,quality:true,extensions:[45,47,46,45,46,46]}}
graded.captures.right=cap
w.vm.loadSession(graded)
assert.match($('.gradeStrip').textContent,/Partial score/)
click('ride')
$('#rideComfort').value='9';$('#rideBalance').value='steady';$('#rideFeet').value='free';$('#rideLength').value='45';$('#rideSafety').value='clear'
const submitRide=()=>$('#rideForm').dispatchEvent(new w.Event('submit',{cancelable:true}))
submitRide()
assert.match($('.scoreMain').textContent,/86\/100/)
assert.match($('.rankItem').textContent,/\+4 points/)
assert.equal(doc.querySelectorAll('.strokeRow circle').length,6)
assert.match($('.bikeVerdict').textContent,/Keep your bike/)
const portable=w.vm.parseFit({version:2,fit:structuredClone(graded)})
assert.equal(portable.ride.comfort,9);assert.equal(portable.balance,'steady')
click('ride');$('#rideSafety').value='pain';submitRide()
assert.match($('.scoreBox').textContent,/Pause riding/)
assert(!$('.rankItem'));assert(!$('#trialArea'))
click('ride');$('#rideSafety').value='clear';submitRide()
$('#trialArea').value='height';click('follow')
assert.equal(w.vm.getFit().parentFit,graded.id)
assert.equal(w.vm.getFit().trialArea,'height')
assert(!w.vm.getFit().ride)
assert.equal(graded.captures.right.m.knee,46)
click('close')
console.log('Passed score, points preview, ride check, equipment decision, safety pause and no-dimensions retest.')


if(errs.length)throw errs[0]
console.log('Passed document checks for sample, overlays, tabs, guide, QR, locks, session creation, calibration, profile, report and portable fit data.')
setImmediate(()=>dom.window.close())
})
