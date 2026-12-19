let pending=null
const captureTip=k=>isSide(k)?(k==='right'?'Drivetrain visible · rider faces right. ':'Non-drive side · rider faces left. ')+'Place the camera perpendicular to the frame, centered on the crank. Keep the near hip, knee and ankle visible.':({front:'Center the lens on the front wheel. Keep both shoulders, knees and shoes in view.',rear:'Line up behind the rear tire with both hips and heels visible. Keep the tripod level.'})[k]
const captureSelect=()=>`<div class="pills">${Object.entries(views).map(([k,l])=>btn('capture-view:'+k,l+(fit.captures[k]?' ✓':''),'',view===k?'on':'')).join('')}</div>`
function capture(){
 const other=current()
 modal('Add footage',`${captureSelect()}<p>${captureTip(view)}</p>
 <div class="options">${[['live','timer','Timed recording','Start after a countdown and stop automatically.'],['native','camera','Record with camera','Use the phone’s built-in video controls.'],['pick','upload','Choose video or photo','Import from Photos or a file on this device.']].filter(([a])=>a!=='live'||(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder)).map(([a,i,t,d])=>`<button data-do="${a}" class="option">${icon(i,24)}<span><strong>${t}</strong><small>${d}</small></span>${icon('chevron-right')}</button>`).join('')}</div>
 <p class="fine">Only a video can provide movement analysis. ${other?'Saving replaces this view only. Other views stay unchanged.':'Record 10–15 seconds of steady pedaling.'}</p><div class="row photoActions">${btn('shoes:left','Left cleat photo','image','secondary')}${btn('shoes:right','Right cleat photo','image','secondary')}</div>${btn('guide','Setup guide','circle-question-mark','link')}`)
}
function pickFile(accept,native,done){
 const input=document.createElement('input');input.type='file';input.accept=accept
 if(native)input.setAttribute('capture','environment')
 input.hidden=true
 ;(dialog.open?dialog:document.body).append(input)
 input.oncancel=()=>input.remove()
 input.onchange=()=>{const f=input.files?.[0];input.remove();if(f)done(f)}
 input.click()
}
function pickMedia(native){pickFile(native?'video/*':'video/*,image/*,.mov,.m4v,.heic',native,file=>reviewMedia(file))}
function captureFail(msg){modal('Camera unavailable',`<p>${escapeText(msg)}</p><div class="actions">${btn('pick','Choose a file','upload','secondary')}${btn('native','Use phone camera','camera','primary')}</div>`)}
async function openCamera(){
 if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return captureFail('Open the secure site in Safari or Chrome, or record using your Camera app.')
 modal('Record '+views[view].toLowerCase()+' view',`<div class="cameraBox"><video id="live" autoplay muted playsinline></video><strong id="counter">Waiting for camera…</strong></div>
 <label hidden id="cameraSelector">Camera<select id="cameraId"></select></label><div class="two"><label>Start delay${selectBox('delay',{5:'5 seconds',15:'15 seconds',30:'30 seconds',60:'60 seconds'},'15')}</label><label>Duration${selectBox('duration',{10:'10 seconds',15:'15 seconds',30:'30 seconds'},'15')}</label></div>
 <p>Keep the screen awake and this page open. No audio is recorded.</p><div class="actions">${btn('flip','Switch camera','switch-camera','secondary')}${btn('record','Start timer','timer','primary','disabled')}</div>`,'wide')
 let stream,active=true,rec,timer,face='environment',wake,selectedDevice,log=$('#counter'),live=$('#live'),start=$('[data-do=record]'),flip=$('[data-do=flip]')
 const stop=()=>{stream?.getTracks().forEach(t=>t.stop());wake?.release().catch(()=>{})}
 cleanup=()=>{active=false;clearInterval(timer);if(rec?.state==='recording')rec.stop();stop()}
 async function connect(){
  stop();start.disabled=flip.disabled=true
  try{
    stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(selectedDevice?{deviceId:{exact:selectedDevice}}:{facingMode:{ideal:face}}),width:{ideal:1920},height:{ideal:1080},frameRate:{ideal:30}}})
    if(!active){stop();return}
    live.srcObject=stream;await live.play()
    log.textContent='Ready';start.disabled=flip.disabled=false
    try{
     const inputs=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId)
     if(active&&inputs.length>1){
      const id=stream.getVideoTracks()[0]?.getSettings().deviceId
      $('#cameraId').replaceChildren(...inputs.map((d,i)=>new Option(d.label||'Camera '+(i+1),d.deviceId,false,id===d.deviceId)))
      $('#cameraSelector').hidden=false
      $('#cameraId').onchange=e=>{selectedDevice=e.target.value;connect()}
     }
    }catch{}
  }catch{if(active)captureFail('Allow camera access for this site, or use the built-in camera and import your recording.')}
 }
 flip.onclick=()=>{selectedDevice=null;face=face==='environment'?'user':'environment';connect()}
 start.onclick=async()=>{
  start.disabled=flip.disabled=true
  const delay=+$('#delay').value,duration=+$('#duration').value
  $('#cameraId').disabled=$('#delay').disabled=$('#duration').disabled=true
  const chunks=[]
  try{
   const mime=['video/mp4','video/webm;codecs=vp8','video/webm'].find(type=>MediaRecorder.isTypeSupported(type))
   rec=new MediaRecorder(stream,mime?{mimeType:mime,videoBitsPerSecond:6000000}:undefined)
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onerror=()=>{if(active)captureFail('Recording stopped. Try a shorter clip using your phone camera.')}
   rec.onstop=()=>{if(active){let file=new Blob(chunks,{type:rec.mimeType||mime||'video/mp4'});if(file.size)reviewMedia(file,duration);else captureFail('No video was recorded. Please try again.')}}
   try{wake=await navigator.wakeLock.request('screen')}catch{}
   if(!active){stop();return}
   let started=performance.now(),recordStart
   const tick=()=>{
     let remain=Math.ceil(delay-(performance.now()-started)/1000)
     if(remain>0){log.textContent='Starts in '+remain;return}
     if(recordStart==null){rec.start();recordStart=performance.now();log.classList.add('recording')}
     let left=Math.ceil(duration-(performance.now()-recordStart)/1000)
     log.textContent='Recording · '+left+'s'
     if(left<=0){clearInterval(timer);if(rec.state==='recording')rec.stop()}
   }
   timer=setInterval(tick,180);tick()
  }catch{captureFail('This browser could not start a timed recording. Try the phone camera instead.')}
 }
 connect()
}
function snapshot(el,max=1440){
 let w=el.videoWidth||el.naturalWidth,h=el.videoHeight||el.naturalHeight
 if(!w||!h)throw Error('Frame unavailable')
 let ratio=Math.min(1,max/Math.max(w,h)),canvas=document.createElement('canvas')
 canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 canvas.getContext('2d').drawImage(el,0,0,canvas.width,canvas.height)
 return {still:canvas.toDataURL('image/jpeg',.91),w:canvas.width,h:canvas.height}
}
function seek(video,time){
 if(Math.abs(video.currentTime-time)<.001&&video.readyState>=2&&!video.seeking)return Promise.resolve()
 return new Promise((resolve,reject)=>{
  const finish=(ok)=>{clearTimeout(timer);video.removeEventListener('seeked',done);ok?resolve():reject(Error('Cannot seek to a video frame. Try Safari or an H.264 clip.'))}
  const done=()=>finish(true),timer=setTimeout(()=>finish(false),5500)
  video.addEventListener('seeked',done,{once:true});video.currentTime=Math.max(0,time)
 })
}
function reviewMedia(file,known=0){
 if(file.size>350*1024*1024){toast('Choose a shorter clip under 350 MB.');return}
 const video=file.type.startsWith('video')||/\.(mp4|mov|m4v|webm)$/i.test(file.name||''),u=URL.createObjectURL(file)
 modal(views[view]+' view',`<div class="review">${video?'<video playsinline controls muted preload="auto" id="source"></video>':'<img alt="Selected view" id="source">'}</div>
 ${isSide(view)?`<p class="note">Tracking the ${view} leg. ${view==='right'?'The chain should be visible.':'The chain should be on the far side.'} ${btn('opposite','Switch to '+(view==='right'?'left':'right')+' side','','link')}</p>`:''}
 ${current()?`<p class="note warn">Saving will replace only this ${views[view].toLowerCase()} view. Close to keep it.</p>`:''}
 <p id="status">Opening footage…</p><progress id="progress" value="0" max="100" hidden></progress>
 <div class="actions">${btn('manual','Mark frame','waypoints','secondary','disabled')}${btn('analyze',video?'Analyze video':'Find joints','scan-line','primary','disabled')}</div>`,'wide')
 if(isSide(view))$('[data-do=opposite]').onclick=()=>{view=view==='right'?'left':'right';render();reviewMedia(file,known)}
 const el=$('#source'),status=$('#status')
 pending={el,video,file,active:true}
 const job=pending
 cleanup=()=>{job.active=false;if(video)el.pause();URL.revokeObjectURL(u)}
 const ready=()=>{
  if(!job.active)return
  job.duration=video?(Number.isFinite(el.duration)?el.duration:known):0
  if(video&&(!job.duration||!Number.isFinite(job.duration))&&!job.fixed){
   job.fixed=true;el.ondurationchange=()=>{if(Number.isFinite(el.duration)){el.ondurationchange=null;el.currentTime=0;ready()}};el.currentTime=1e7
   setTimeout(()=>{if(job.active&&!job.duration)ready()},3000);return
  }
  status.textContent=video?(job.duration?'Automatic tracking uses up to 10 seconds from the middle of this clip. Or pause on a frame to mark it by hand.':'This clip has no readable duration. Pause to mark a frame.'):'Detect landmarks or mark eight points by hand. A photo provides single-frame angles.'
  $('[data-do=manual]').disabled=false;$('[data-do=analyze]').disabled=video&&!job.duration
 }
 el.onerror=()=>{if(job.active){status.textContent='This browser cannot decode the file. Try Safari for iPhone footage or use H.264 MP4 or JPEG.';$('.actions',dialog).innerHTML=btn('pick','Choose another file','upload','secondary')}}
 if(video){el.onloadeddata=ready;el.onloadedmetadata=()=>{if(el.readyState<2)el.currentTime=.01}}
 else el.onload=ready
 el.src=u
}
async function loadPose(video){
 const base='@mediapipe/tasks-vision@0.10.22-rc.20250304'
 let lastError
 for(const url of ['https://cdn.jsdelivr.net/npm/'+base,'https://unpkg.com/'+base]){
  try{
   const {FilesetResolver,PoseLandmarker}=await import(url+'/vision_bundle.mjs')
   const vision=await FilesetResolver.forVisionTasks(url+'/wasm')
   return await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task',delegate:'CPU'},runningMode:video?'VIDEO':'IMAGE',numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.55})
  }catch(err){lastError=err}
 }
 throw lastError
}
const delayMs=ms=>new Promise(r=>setTimeout(r,ms))
async function analyze(){
 const job=pending,{el,video,file,duration}=job,near=isSide(view)?view:null
 const status=$('#status'),progress=$('#progress')
 if(video){el.pause();el.controls=false}
 const controls=$$('button:not([data-do=close]),select',dialog);controls.forEach(e=>e.disabled=true)
 status.textContent='Loading MediaPipe Pose… Keep this page open.'
 let model,errMsg='Tracking could not start. Check your connection, retry, or mark one frame manually.'
 try{
  const promise=loadPose(video)
  let expired=false
  promise.then(m=>{if(expired)m.close()}).catch(()=>{})
  model=await Promise.race([promise,delayMs(45000).then(()=>{expired=true;throw Error('Model timeout')})])
  if(!job.active)return
  errMsg='Unable to read complete landmarks. Check camera angle, visibility and lighting, or mark a frame manually.'
  const start=video?Math.max(.02,(duration-10)/2):0,total=video?Math.min(200,Math.max(1,Math.floor((duration-.05)*20))):1
  const frames=[],canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const size=snapshot(el,1280);canvas.width=size.w;canvas.height=size.h
  progress.hidden=false
  for(let i=0;i<total;i++){
    const t=start+i/20
    if(video)await seek(el,t)
    if(!job.active)return
    ctx.drawImage(el,0,0,size.w,size.h)
    const prediction=video?model.detectForVideo(canvas,Math.round(t*1000)):model.detect(canvas)
    const p=Fit.landmarks(prediction.landmarks?.[0],view,near,size.w,size.h)
    if(p)frames.push({p,t})
    progress.value=(i+1)/total*100
    status.textContent=`Tracking ${i+1} of ${total} frames · ${frames.length} usable`
    if(i%4===0)await delayMs(0)
  }
  if(!frames.length)throw Error('Missing points')
  const summary=video?Fit.summarize(frames,view,total):null
  const {p,t}=frames[summary?.rep||0]
  if(video)await seek(el,t)
  if(!job.active)return
  const shot=snapshot(el,1280)
  const cap={...shot,p,t,mode:video?'video':'photo',near:isSide(view)?near:null,m:summary?.m||Fit.measure(p,view)}
  if(video)Object.assign(cap,{video:file,duration,summary,frames})
  saveCapture(cap)
  if(video&&!summary.quality)toast('Open the full report for tracking details and next steps.')
 }catch(err){
  if(job.active){
   progress.hidden=true;controls.forEach(e=>e.disabled=false)
   if(video)el.controls=true
   status.textContent=err.message.startsWith('Cannot seek')?err.message:errMsg
  }
 }finally{model?.close()}
}
function retryView(k){
 const c=fit.captures[k]
 if(!c?.video)return
 view=k;tab='metrics';switchPage('studio')
 reviewMedia(c.video,c.duration)
}
function saveCapture(cap){
 fit.captures[view]=cap
 if(isSide(view))fit.near=cap.near=view
 save();overlay=true;tab='metrics';closeModal();render()
}
function markCurrent(){
 const {video,el,file,duration}=pending
 if(video)el.pause()
 try{const shot=snapshot(el,1280)
 poseEditor({...shot,near:isSide(view)?view:null,mode:'manual',t:video?el.currentTime:0,...(video&&duration?{video:file,duration}:{})})}catch{toast('Wait for a clear frame and try again.')}
}
function editPose(){
 const c=current(),v=$('#viewport video')
 if(v){
  v.pause()
  const f=frameAt(c,v.currentTime)
  poseEditor({...c,...snapshot(v,1280),p:f?.p,t:f?.t??v.currentTime},f)
 }else poseEditor({...c})
}
function poseEditor(c,oldFrame){
 const names=isSide(view)?pointNames:axialPoints
 let pts=c.p?structuredClone(c.p):[],index=c.p?.length===3?3:0
 modal('Edit joint points',`<p>${isSide(view)?'Mark the joints on the near side.':'Mark each pair from image left to image right.'} Choose a point, then tap its location or drag it.</p>
 <div class="annotation ${c.sample&&!isSide(view)?'axial':''}" style="--img-ratio:${c.w/c.h};aspect-ratio:${c.w}/${c.h}">${thumb(c)}<div id="sketch"></div></div>
 <div class="pointNames"></div><div class="actions">${btn('restart','Reset','rotate-ccw','secondary')}${btn('apply','Save points','check','primary')}</div>`,'wide')
 function redraw(){
  $('.pointNames').innerHTML=names.map((n,i)=>`<button class="chip ${index===i?'on':''}" data-index="${i}">${pts[i]?'✓ ':''}${n}</button>`).join('')
  const sketch=$('#sketch')
  if(pts.filter(Boolean).length===8)draw(pts,c.w,c.h,view,sketch,true);else sketch.innerHTML=''
  sketch.insertAdjacentHTML('beforeend',pts.map((p,i)=>p?dotHTML(p,i,c.w,c.h,index):'').join(''))
  $('[data-do=apply]').disabled=pts.filter(Boolean).length!==8
 }
 $('.pointNames').onclick=e=>{if(e.target.dataset.index!=null){index=+e.target.dataset.index;redraw()}}
 bindPoints($('.annotation'),c,pts,()=>index,(i,next)=>{index=next?Math.min(i+1,7):i;redraw()})
 $('[data-do=restart]').onclick=()=>{pts.splice(0,pts.length);index=0;redraw()}
 $('[data-do=apply]').onclick=()=>{
  const m=Fit.measure(pts,view)
  if(Object.values(m).some(v=>!Number.isFinite(v))||pts.some((p,i)=>pts.some((q,j)=>j!==i&&Fit.dist(p,q)<2)))return toast('Use distinct joint centers.')
  c.p=pts;c.m=m
  if(c.frames){
    if(oldFrame)oldFrame.p=pts
    else if(!c.video){const f=frameAt(c,c.t);if(f)f.p=pts}
    else{c.frames.push({p:pts,t:c.t});c.frames.sort((a,b)=>a.t-b.t)}
    c.summary=Fit.summarize(c.frames,view,Math.max(c.summary.total,c.frames.length));c.m=c.summary.m
  }else if(!c.sample){c.mode='manual';delete c.summary}
  saveCapture(c)
 }
 redraw()
}
function dotHTML(p,i,w,h,index){return `<span class="pin ${i===index?'marked':''}" style="left:${100*p[0]/w}%;top:${100*p[1]/h}%" data-point="${i}">${i+1}</span>`}
function bindPoints(box,c,pts,getIndex,update){
 let drag=null
 const place=(e,end)=>{
  const r=box.getBoundingClientRect(),x=(e.clientX-r.left)*c.w/r.width,y=(e.clientY-r.top)*c.h/r.height
  pts[drag.i]=[Math.max(0,Math.min(x,c.w)),Math.max(0,Math.min(y,c.h))]
  update(drag.i,end&&drag.auto)
 }
 box.onpointerdown=e=>{
  if(drag||e.button!==0)return
  const onDot=e.target.dataset.point!==undefined
  drag={i:onDot?+e.target.dataset.point:getIndex(),auto:!onDot,id:e.pointerId,x:e.clientX,y:e.clientY}
  box.setPointerCapture(e.pointerId);if(!onDot)place(e,false);else update(drag.i,false)
 }
 box.onpointermove=e=>{if(drag&&e.pointerId===drag.id&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>2)place(e,false)}
 box.onpointerup=e=>{if(drag&&e.pointerId===drag.id){if(drag.auto||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>2)place(e,true);drag=null}}
 box.onpointercancel=()=>drag=null
}
