function act(evt){
 const trigger=evt.target.closest('[data-do]');if(!trigger||trigger.disabled)return
 const [a,b]=trigger.dataset.do.split(':')
 const v=$('#viewport video')
 if(v&&!['play','prev','next','overlay','expand'].includes(a))v.pause()
 const actions={
  close:closeModal,guide:guide,method:method,profile:profile,new:newFit,phone:phone,report:report,import:importFit,export:exportFit,print:printFit,
  'about-demo':()=>modal('Sample fit','<p>These are generated stills with manually placed landmarks and example bike dimensions. The bands preview a dynamic analysis. No personal readings are included.</p>'+btn('new','Start your own fit','plus','primary')),
  bike:()=>{closeModal();switchPage('bike')},studio:()=>switchPage('studio'),history:()=>switchPage('history'),
  capture:()=>{ensureReal();render();capture()},
  view:()=>{view=b;tab='metrics';render()},metric:()=>metricDetails(b),metrics:()=>{tab=a;$('#metrics').innerHTML=panel()},ideas:()=>{tab=a;$('#metrics').innerHTML=panel()},
  overlay:()=>{overlay=!overlay;trigger.setAttribute('aria-pressed',overlay);$('#drawing').hidden=!overlay;if(overlay){if(v)v.ontimeupdate();else draw(current().p,current().w,current().h,view,$('#drawing'))}},
  expand:()=>{const x=$('.viewer').classList.toggle('expanded');document.body.classList.toggle('enlarged',x);trigger.innerHTML=icon(x?'minimize':'maximize');trigger.setAttribute('aria-label',x?'Exit expanded view':'Expand view')},
  play:()=>v.paused?v.play():v.pause(),prev:()=>stepVideo(-1),next:()=>stepVideo(1),edit:editPose,
  group:()=>{section=b;closeModal();switchPage('bike')},lock:()=>toggleLock(b),
  ride:rideDialog,follow:()=>followUp(b),shoes:()=>shoeDialog(b),markshoe:()=>calibration(fit.shoes[b],b),retry:()=>retryView(b),balance:balanceDialog,slots:()=>slotEditor(b),
  measure:()=>startMeasure(b),pick:()=>pickMedia(false),native:()=>pickMedia(true),live:openCamera,
  'capture-view':()=>{ensureReal();view=b;tab='metrics';switchPage('studio');capture()},'analyze':()=>analyze(),manual:()=>markCurrent(),
  openfit:()=>openFit(b),deletefit:()=>deleteFit(b),compare:()=>compare(b), 
  
  trial:recordTrial,plan:plan,
 }
 if(actions[a])actions[a]()
}
document.addEventListener('click',act)
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&$('.expanded'))$('[data-do=expand]').click()})
function stepVideo(dir){const v=$('#viewport video');v.pause();v.currentTime=Math.max(0,Math.min(v.duration,v.currentTime+dir*.05))}
function guide(){
 modal('Tripod setup guide',`<div class="guideViews">${['right','front','rear'].map(k=>`<div><span class="thumb">${thumb({sample:isSide(k)?'side':k})}</span>${views[k]} view</div>`).join('')}</div>
 <h3>Prepare the bike</h3><p>Use a secure indoor trainer. Level the bike and keep the phone clear of the wheels. Wear fitted clothing with good contrast. Warm up, then pedal for two minutes at a steady, familiar effort before recording.</p>
 <h3>Position the camera</h3><p>Use the rear 1× lens at hip height. Set the phone level, about 2–4 m away, in landscape. Include your head, hands, hips, shoes and both wheels. Use bright, even lighting and 1080p at 30 or 60 fps. Avoid slow motion and mirrored video.</p>
 ${Object.entries(views).map(([k,l])=>`<p><strong>${l} view</strong> · ${captureTip(k)}</p>`).join('')}
 <h3>Record each angle</h3><p>Use separate left and right slots. Right side shows the drivetrain and the rider facing right in an unmirrored image. Left side shows the rider facing left.</p><p>Keep your hands and effort consistent. Record at least 10 seconds at riding cadence. Use the timer for hands-free capture. For a longer clip the app samples the middle 10 seconds. Check that the markers follow the joints on the visible side.</p>
 <h3>Measure the equipment</h3><p>In Bike setup, use a square-on photo with a ruler in the plane of the part. For each cleat, photograph the underside of the shoe separately with the toe up.</p>
 <div class="actions">${btn('method','Methods & limits','','link')}${btn(isSample()?'new':'capture',isSample()?'New fit':'Add footage','camera','primary')}</div>`,'wide')
}
function method(){
 modal('Methods & limits',`<p>Velometric estimates two-dimensional motion. It cannot measure pressure, joint load, true 3D rotation, tissue flexibility, pedal forces or the cause of pain. A trained fitter can assess these in person with additional tools.</p>
 <h3>Motion tracking</h3><p>MediaPipe Pose Landmarker Full tracks body points in the browser. It downloads its software and weights on demand. Video analysis seeks 20 samples per second for up to 10 seconds, keeps a visible hip, knee and ankle even if the wrist or foot disappears and uses the selected near leg. Occlusion, loose clothing and an angled camera can shift results by several degrees.</p>
 <p>The side view uses a three-sample median filter on knee flexion. Consecutive bend peaks define a cycle. Gaps over 140 ms, small excursions and implausible periods are excluded. Fit advice requires at least three consistent strokes and 72% usable frames. These are software checks, not a validated accuracy guarantee.</p>
 <p>Front and rear view estimates show the central 80% of motion. The shoulder span provides a relative scale. Use these videos to check repeatability. They cannot diagnose alignment or set cleat rotation.</p>
 <h3>Reference bands</h3><p>30–40° knee flexion refers to maximum extension during pedaling, not the six o’clock position. Other bands are practical position guides, not universal targets. A 2 mm trial is a small experiment, not an exact conversion from degrees. Confirm the hardware limits and stop if discomfort develops.</p>
 <p>Single-frame estimates do not trigger adjustments. A calibrated photo assumes a level camera and flat measurement plane. Check measurements with a ruler before moving a part. Fixed parts stay out of adjustment suggestions. The app holds the saddle if side readings disagree by over 5° or suggest different adjustments. This is a conservative software rule. A photo alone records appearance. Slot comparisons use your taps and cannot establish foot position relative to the pedal spindle.</p>
 <h3>Sources</h3><div class="sources">${[['https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker','Google MediaPipe Pose Landmarker'],['https://pubmed.ncbi.nlm.nih.gov/39304615/','Cycling measurements consensus'],['https://pubmed.ncbi.nlm.nih.gov/32022807/','Dynamic knee flexion methods'],['https://pubmed.ncbi.nlm.nih.gov/34706617/','Saddle height systematic review'],['https://pubmed.ncbi.nlm.nih.gov/36975046/','Validity of markerless cycling estimates'],['https://pubmed.ncbi.nlm.nih.gov/39285616/','Position and performance review'],['https://pubmed.ncbi.nlm.nih.gov/34540268/','Rider-reported comfort study'],['https://fitlab.bike/methodology','Practical position guides'],['assets/licenses.txt','Open-source notices']].map(([url,label])=>`<a href="${url}" target="_blank" rel="noopener">${label}</a>`).join('')}</div>`,'wide')
}
function phone(){
 const local=$('meta[name=vm-local]')?.content
 if(!local&&location.protocol!=='https:'){
  modal('Use your iPhone','<h3>Record on your iPhone</h3><p>Use Camera in landscape with a tripod. Record both sides, front and rear. AirDrop the videos to your computer, then select Add footage for each view.</p><h3>Use your iPhone as a Mac camera</h3><p>If Continuity Camera is available, select your iPhone in the Mac browser’s camera menu and use Timed recording.</p><h3>Open the app on both devices</h3><p>Open the HTTPS site on your iPhone or transfer recordings to your computer with AirDrop.</p><div class="actions">'+btn('guide','Setup guide','','link')+btn(isSample()?'new':'capture','Add footage','camera','primary')+'</div>')
  return
 }
 const url=(local||location.origin+location.pathname)+'#phone'
 const code=new QRCode(-1,0);code.addData(url);code.make()
 let path='';for(let i=0;i<code.moduleCount;i++)for(let j=0;j<code.moduleCount;j++)if(code.isDark(i,j))path+=`M${j} ${i}h1v1h-1Z`
 modal('Use your iPhone',`<div class="qr"><svg viewBox="-4 -4 ${code.moduleCount+8} ${code.moduleCount+8}" shape-rendering="crispEdges"><path d="${path}"/></svg></div><h3>Open the studio on your phone</h3><p>${local?'Join the same trusted Wi-Fi network. Scan the code with Camera and keep the launcher open. Use the phone camera or import a clip.':'Scan this code with Camera and open the link in Safari. No account is required.'} On iPhone, tap below to record directly.</p>
 <p>To review on a computer, use Export fit to share a session with its key frames via AirDrop. Import it from Fit history. For full playback, AirDrop the original videos and use Add footage on the computer.</p><p class="fine">This code opens the app. It does not pair devices or send video. A compatible Mac can also select iPhone through Continuity Camera in its browser camera settings.</p>
 <div class="actions">${btn('copyLink','Copy link','copy','secondary')}${btn(isSample()?'new':'capture','Start capture','camera','primary')}</div>`)
 $('[data-do=copyLink]').onclick=async()=>{try{await navigator.clipboard.writeText(url);toast('Link copied')}catch{modal('Studio link',`<input readonly value="${escapeText(url)}">`)}}
}
