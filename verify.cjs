// Run with Node and jsdom 26. This exercises the document tree without using a camera.
const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict')
const html=fs.readFileSync(process.argv[2]||'docs/index.html','utf8')
const dom=new JSDOM(html,{runScripts:'outside-only',url:'https://example.github.io/velometric/'})
const w=dom.window,doc=w.document,$=s=>doc.querySelector(s), click=a=>{const el=$((doc.querySelector('dialog[open] [data-do="'+a+'"]')?'dialog ':'')+'[data-do="'+a+'"]');assert(el,a);el.click()}
w.structuredClone=structuredClone;w.scrollTo=()=>{};w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false}
let errs=[]
w.addEventListener('error',e=>{errs.push(e.error)})
let src=Array.from(doc.scripts).map(p=>p.src?fs.readFileSync('docs/'+p.getAttribute('src'),'utf8'):p.textContent).join('\n;\n')
w.eval(src+';window.vm={getFit:()=>fit,parseFit,sample,saveCapture,calibration,baseline,openFit,method,render,draw}')
setImmediate(()=>{ 
assert.equal(doc.querySelectorAll('.viewCard').length,3)
assert.equal(doc.querySelectorAll('#drawing circle').length,8)
assert.match($('#app').textContent,/26°/)
click('ideas');assert.match($('#metrics').textContent,/lower saddle/)
click('metrics');click('metric:torso');assert.match($('#dialog').textContent,/above horizontal/);click('close')
click('view:front');assert.match($('#metrics').textContent,/knee offset/i);click('view:rear');click('view:side')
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
assert.equal($('[data-do=apply]').disabled,false);click('apply');assert.equal(w.vm.getFit().values.leftheel,180)
click('profile');$('#notes').value='Test rider';$('#profile').dispatchEvent(new w.Event('submit',{cancelable:true}))
assert.equal(w.vm.getFit().notes,'Test rider')
click('studio');click('view:side')
let c=w.vm.sample().captures.side
delete c.sample;w.vm.saveCapture({...c,mode:'manual',still:picture.still})
const result=w.vm.parseFit({version:1,fit:w.vm.getFit()})
assert(result.captures.side.m.knee>25&&result.captures.side.m.knee<27);assert(result.id!==w.vm.getFit().id)
click('report');click('export');assert($('[data-do=download]'));click('close')
click('ideas');click('plan');assert(!$('#target-stem'));assert($('#target-height'))
$('#target-height').value=748;$('#plan').dispatchEvent(new w.Event('submit',{cancelable:true}))
assert.match($('#metrics').textContent,/750 to 748/);const old=w.vm.getFit();click('trial');click('confirmTrial')
assert.equal(w.vm.getFit().values.height,748);assert.equal(old.values.height,750);assert.equal(Object.keys(w.vm.getFit().captures).length,0);click('close')
click('bike');click('group:saddle');click('lock:height');click('plan');assert(!$('#target-height'));click('close')

if(errs.length)throw errs[0]
console.log('Passed document checks for sample, overlays, tabs, guide, QR, locks, session creation, calibration, profile, report and portable fit data.')
setImmediate(()=>dom.window.close())
})
