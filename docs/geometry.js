function setupOverview(){
 const parts=[['frame','Frame size','frame'],['saddle','Saddle height','height'],['bars','Stem length','stem'],['shoes','Cleat position','leftheel']]
 return `<section class="setup panel"><div class="setupHead"><h2>Bike setup</h2>${btn('bike','Edit setup','sliders-horizontal','bare')}</div><div class="parts">${parts.map(([g,label,k])=>{
 const value=fit.values[k],locked=fit.locked.includes(k)
 return `<button data-do="group:${g}"><span class="partIcon">${partIcon(g)}</span><span>${label}<b>${Number.isFinite(value)?val(value)+' '+fields[k][1]+(g==='shoes'?' · L':''):'Add measurement'}</b></span>${icon(locked?'lock-keyhole':'lock-keyhole-open',17)}</button>`}).join('')}</div></section>`
}
function partIcon(g){
 const d={frame:'M5 27L14 11H34L24 27H5ZM14 11L24 27M12 7L15 12M8 7H16M32 6L39 27M32 6H37',saddle:'M3 11Q3 7 10 9Q20 12 36 12Q41 13 39 16L11 16Q5 16 3 11ZM9 16L15 21H24L32 16M18 21L23 30M22 21L27 30',bars:'M5 8H29Q39 8 39 16Q39 24 31 24H27L24 28H31M6 8L10 14H27Q33 14 33 17Q33 20 29 20H22M16 8V14M8 9L5 4H12',shoes:'M3 22L5 10Q13 14 17 8L26 16L38 21Q42 25 36 27H9Q3 27 3 22ZM4 22H37M17 14L20 11M21 17L24 14M23 27V30H31V27'}
 return `<svg width="42" height="35" viewBox="0 0 44 35" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d[g]}"/></svg>`
}
function bikePage(){
 const [name,ico,keys]=groups[section],shoes=section==='shoes'
 return `<div class="heading"><div><h1>Bike setup</h1><p>${escapeText(fit.bike||fit.name)} · ${positionTypes[fit.type]}</p></div>${btn('profile','Rider & bike','square-pen','secondary')}</div>
 ${isSample()?`<div class="note strip">Preview the sample bike, or start your own setup with blank values. ${btn('own','Set up my bike','plus','primary')}</div>`:''}
 <div class="settings"><div><div class="panel groupNav">${Object.entries(groups).map(([k,[label,i]])=>btn('group:'+k,label,i,k===section?'on':'')).join('')}</div><p class="fine pad">${icon('lock-keyhole',15)} Fixed measurements stay out of adjustment suggestions. You can always enter or correct their actual values.</p></div>
 <div class="panel formPanel"><div class="setupHead"><h2>${name}</h2>${btn('lockall',keys.every(k=>fit.locked.includes(k))?'Unlock group':'Fix group','lock-keyhole','secondary')}</div>
 <div class="row photoActions">${shoes?['left','right'].map(s=>btn('measure:'+s,'Measure '+s,'camera','dark')).join(''):btn('measure:bike','Measure from photo','ruler','dark')}</div>
 <p class="fine">${shoes?'Measure each shoe separately. Offset is positive toward image right with the sole facing the camera and toe up.':'Enter a value directly or mark dimensions on a calibrated side photo.'}</p>
 ${keys.map(k=>{const [label,un,,desc]=fields[k],locked=fit.locked.includes(k);return `<div class="settingRow"><div><strong>${label}</strong><small>${desc}</small>${fit.sources[k]?'<small class="from">From calibrated photo</small>':''}</div><label class="inlineField"><input type="number" aria-label="${label}" min="${minField(k)}" max="${un==='°'?180:4000}" placeholder="—" step=".1" value="${fit.values[k]??''}" data-field="${k}">${un}</label>${btn('lock:'+k,locked?'Fixed':'Adjustable',locked?'lock-keyhole':'lock-keyhole-open','lock '+(locked?'locked':''),`aria-pressed="${locked}" aria-label="${label} fixed"`)}</div>`}).join('')}
 <div class="actions">${isSample()?'':btn('plan','Plan a change','settings-2','secondary')}${btn('studio','Return to studio','scan-line','primary')}</div></div></div>`
}
function minField(k){return fields[k][1]==='°'?-180:/lateral|setback|drop/i.test(k)?-1000:.1}
function toggleLock(k){
 delete fit.projected[k];fit.locked=fit.locked.includes(k)?fit.locked.filter(x=>x!==k):[...fit.locked,k];save();render()
}
document.addEventListener('change',e=>{
 const k=e.target.dataset.field
 if(!k)return
 if(!e.target.checkValidity()){e.target.reportValidity();e.target.value=fit.values[k]??'';return}
 fit.values[k]=e.target.value===''?null:Number(e.target.value)
 delete fit.sources[k];e.target.closest('.settingRow').querySelector('.from')?.remove()
 save();if(isSample())toast('This change is in the sample. Select Set up my bike to save personal measurements.')
})
document.addEventListener('click',e=>{
 const act=e.target.closest('button')?.dataset.do
 if(act==='own'){ensureReal();render()}
 if(act==='lockall'){
  const keys=groups[section][2]
  for(let k of keys)delete fit.projected[k];fit.locked=keys.every(k=>fit.locked.includes(k))?fit.locked.filter(k=>!keys.includes(k)):[...new Set([...fit.locked,...keys])]
  save();render()
 }
})
function startMeasure(kind){
 const bike=kind==='bike'
 modal(bike?'Bike dimensions':`${kind==='left'?'Left':'Right'} cleat location`,`<p>${bike?'Photograph the bike from its right side, facing right. Level the camera and keep it perpendicular to the frame. Include a ruler in the plane of the part.':'Mark the ball of your foot on the shoe edge while wearing it. Remove the shoe. Face the sole straight toward the camera, toe up, with a ruler alongside it. Identify the cleat center and its forward centerline.'}</p>
 <div class="note">${bike?'Use a long known distance such as a 500 mm ruler segment. You can measure several dimensions from one photo.':'You’ll mark two points on the ruler, heel, toe, cleat center, cleat front and the ball mark. Measurements describe the current mount.'}</div>
 ${isSample()?'<p>Saving a measurement creates a personal fit with blank equipment values.</p>':''}
 <div class="actions">${btn('photoFile','Choose photo','image','secondary')}${btn('photoCam','Take photo','camera','primary')}</div>${bike&&fit.captures.side?.still?btn('useFrame','Use side-view frame','video','link'):''}`)
 function loadNative(native){pickFile('image/*,.heic',native,file=>{let url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const data=snapshot(img,2000);URL.revokeObjectURL(url);calibration(data,kind)};img.onerror=()=>{URL.revokeObjectURL(url);toast('Cannot read this photo. Try a JPEG.')};img.src=url})}
 $('[data-do=photoFile]').onclick=()=>loadNative(false);$('[data-do=photoCam]').onclick=()=>loadNative(true)
 if($('[data-do=useFrame]'))$('[data-do=useFrame]').onclick=()=>calibration(fit.captures.side,kind)
}
function calibration(c,kind){
 const bike=kind==='bike',keys=Object.keys(fields).filter(k=>fields[k][4])
 let key=groups[section][2].find(k=>keys.includes(k))||'height',index=0,pts=[],output={},saved={}
 const names=bike?['Ruler start','Ruler end','Start point','End point']:['Ruler start','Ruler end','Heel center','Toe center','Cleat center','Cleat front','Ball mark']
 modal(bike?'Measure the bike':'Measure the '+kind+' shoe',`<div class="two"><label>Ruler span (mm)<input type="number" min="1" max="3000" id="scale" value="${bike?500:100}"></label>${bike?`<label>Dimension${selectBox('dimension',Object.fromEntries(keys.map(k=>[k,fields[k][0]])),key)}</label>`:''}</div><p class="fine" id="calHint"></p>
 <div class="annotation" style="--img-ratio:${c.w/c.h};aspect-ratio:${c.w}/${c.h}"><img src="${c.still}" alt="Equipment photo"><div id="sketch"></div></div>
 <div class="pointNames"></div><div id="answers"></div><div id="stored"></div>
 <div class="actions">${btn('undo','Undo','undo-2','bare')}${bike?btn('another','Keep & measure next','','secondary'):''}${btn('apply','Save','check','primary')}</div>`,'wide')
 function redraw(){
  $('#calHint').textContent=`Tap ${index+1} · ${names[index]}. ${index<2?'Mark the ends of the known length.':bike?fields[key][3]:['','','Mark the center of the back edge of the sole.','Mark the center of the toe end.','Use the spindle reference line at cleat center.','Mark the front of the cleat along its centerline.','Select the mark for the ball of your foot.'][index]}`
  $('.pointNames').innerHTML=names.map((s,i)=>`<button data-index="${i}" class="chip ${index===i?'on':''}">${i+1} ${s}</button>`).join('')
  let lines=bike?[[0,1],[2,3]]:[[0,1],[2,3],[4,5],[4,6]]
  $('#sketch').innerHTML=`<svg class="pose" viewBox="0 0 ${c.w} ${c.h}">${lines.map(([a,b])=>pts[a]&&pts[b]?`<polyline points="${pts[a]} ${pts[b]}" stroke="#c5fe42" stroke-width="3" vector-effect="non-scaling-stroke"/>`:'').join('')}</svg>`+pts.map((p,i)=>p?dotHTML(p,i,c.w,c.h,index):'').join('')
  output={}
  const scale=+$('#scale').value
  if(scale>=1&&scale<=3000&&pts.filter(Boolean).length===names.length){
   if(bike){const n=Fit.calibrated(pts,scale,fields[key][4]);if(Number.isFinite(n))output[key]=n}
   else{const m=Fit.cleat(pts,scale);if(m)for(let k in m)output[kind+k]=m[k]}
  }
  let invalid=Object.entries(output).some(([k,v])=>v<minField(k)||v>(fields[k][1]==='°'?180:4000))
  const ok=Object.keys(output).length&&!invalid
  $('#answers').innerHTML=Object.entries(output).map(([k,v])=>`<div class="stat"><span>${fields[k][0]}</span><strong>${val(v)} ${fields[k][1]}</strong></div>`).join('')+(invalid?'<p>Check the ruler and point order.</p>':'')
  $('#stored').textContent=Object.keys(saved).length?'Ready to save · '+Object.keys(saved).map(k=>fields[k][0]).join(', '):''
  $('[data-do=apply]').disabled=!(ok||Object.keys(saved).length)||invalid
  if(bike)$('[data-do=another]').disabled=!ok
 }
 const restart=()=>{key=$('#dimension').value;pts.splice(2);index=pts[0]&&pts[1]?2:0;redraw()}
 if(bike){
  $('#dimension').onchange=restart
  $('[data-do=another]').onclick=()=>{Object.assign(saved,output);$('#dimension').value=keys[(keys.indexOf(key)+1)%keys.length];restart()}
 }
 $('#scale').oninput=redraw
 $('.pointNames').onclick=e=>{if(e.target.dataset.index!=null){index=+e.target.dataset.index;redraw()}}
 bindPoints($('.annotation'),c,pts,()=>index,(i,advance)=>{index=advance?Math.min(names.length-1,i+1):i;redraw()})
 $('[data-do=undo]').onclick=()=>{if(pts.length){pts.pop();index=pts.length;redraw()}}
 $('[data-do=apply]').onclick=()=>{
   ensureReal()
   Object.assign(saved,output)
   for(let [k,v] of Object.entries(saved)){fit.values[k]=+v.toFixed(1);fit.sources[k]='photo'}
   section=Object.keys(groups).find(g=>groups[g][2].includes(Object.keys(saved)[0]))||section
   save();closeModal();switchPage('bike');toast('Photo estimates saved. Verify with a ruler before changing a part.')
 }
 redraw()
}
