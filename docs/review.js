function balanceDialog(){
 modal('Saddle fore/aft',`<p>Ride seated on the trainer at your usual effort. Keep both hands on the hoods. Notice where you settle after five minutes.</p>
 <label>What do you notice?${selectBox('balance',balanceOptions,fit.balance||'unknown')}</label>
 <p class="fine">Footage cannot measure pressure at your hands or saddle.</p>
 <div class="actions">${btn('report','Cancel','','secondary')}${btn('saveBalance','Review balance','check','primary')}</div>`)
 $('[data-do=saveBalance]').onclick=()=>{fit.balance=$('#balance').value;save();render();report()}
}
function reportAdvice(s){
 const live=s.id!=='sample',g=fitScore(s)
 return `${scoreReport(s,g)}<section class="reviewFirst"><h3>Fit details</h3>${live?'':'<p class="note">Example readings only. Start a personal fit before changing your bike.</p>'}
 ${(g.stop?[]:suggestions(s)).map(a=>`<article class="advice"><span>${a.area}</span><strong>${a.heading}</strong><p>${escapeText(a.detail)}</p>
 ${a.step&&Number.isFinite(s.values.height)?`<b>Trial · ${s.values.height} → ${rounded(s.values.height+a.step)} mm</b>`:''}
 ${live&&a.area==='Saddle fore/aft'&&!a.blocked?btn('balance',s.balance?'Update balance check':'Check my balance','','link'):''}
 ${a.area==='Cleats'?shoeCards(s):''}</article>`).join('')}</section>
 ${live?`<section class="recordings"><h3>Your footage</h3>${Object.keys(views).map(k=>{
 const c=s.captures[k],issue=c?.summary&&isSide(k)?sideIssue(c,k):''
 return `<div class="recording"><div><strong>${views[k]}</strong><small>${c?qualityText(c):'No recording'}${issue?' · '+issue:''}</small></div>${c?.video?btn('retry:'+k,'Reanalyze','','secondary'):btn('capture-view:'+k,c?'Add clip':'Add','','secondary')}</div>`
 }).join('')}</section>`:''}`
}
function shoeCards(s){
 return `<div class="shoeCards">${legs.map(k=>{
  const pic=s.shoes?.[k],n=slotPercent(pic?.marks)
  return `<button class="shoeCard" data-do="shoes:${k}">${pic?`<img src="${pic.still}" alt="${k} sole">`:icon('image',23)}
  <span>${pic?sideName(k)+' cleat':'Add '+k+' photo'}<small>${n!=null?'Bolt at '+rounded(n)+'%':pic?'Review photo':'Shoe sole'}</small></span></button>`
 }).join('')}</div>`
}
function shoePanel(){
 return `<section class="panel setup"><div class="setupHead"><h2>Cleat photos</h2>${btn('group:shoes','Measurements','ruler','bare')}</div>${shoeCards(fit)}</section>`
}
function readImage(blob){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(blob),img=new Image()
  img.onload=()=>{try{
   const pic=snapshot(img,1800)
   if(!pic.still.startsWith('data:image/jpeg;base64,'))throw Error()
   resolve(pic)
  }catch(e){reject(e)}finally{URL.revokeObjectURL(url)}}
  img.onerror=()=>{URL.revokeObjectURL(url);reject(Error('Image unavailable'))}
  img.src=url
 })
}
async function photoData(file){
 if(!file.size||file.size>45*1024*1024)throw Error('Choose a photo under 45 MB.')
 if(/^video\//.test(file.type)||/\.(mov|mp4|webm)$/i.test(file.name))throw Error('Choose a still photo of one shoe sole.')
 try{return await readImage(file)}catch{
  if(/heic|heif/i.test(file.type)||/\.hei[cf]$/i.test(file.name)){
   try{
    const {heicTo}=await import('https://cdn.jsdelivr.net/npm/heic-to@1.6.7/dist/heic-to.min.js')
    return await readImage(await heicTo({blob:file,type:'image/jpeg',quality:.94}))
   }catch{}
  }
  throw Error('Could not decode this image. Try a JPEG, PNG or WebP, or take a screenshot of the photo and select it.')
 }
}
function shoeDialog(k){
 const pic=fit.shoes?.[k],other=k==='left'?'right':'left'
 const canSwap=fit.shoes?.left&&fit.shoes?.right&&!Object.keys(fit.values).some(key=>/^(left|right)(setback|rotation|heel|lateral|sole)$/.test(key)&&Number.isFinite(fit.values[key]))
 const input=(native,label)=>`<label class="btn uploader ${native?'secondary':'primary'}">${icon(native?'camera':'upload')}${label}<input type="file" aria-label="${label} for ${k} cleat" accept="image/*" ${native?'capture="environment"':''}></label>`
 const estimates=Object.keys(fit.sources).filter(x=>x.startsWith(k)&&fit.sources[x]==='photo')
 modal(sideName(k)+' cleat',`<div class="dropzone">
 ${pic?`<img class="shoeLarge" alt="${k} cleat" src="${pic.still}">`:`<p>Choose a sole photo or drop it here. You can save it without a ruler.</p>`}
 <div class="actions">${input(false,pic?'Replace photo':'Choose photo')}${input(true,'Take photo')}</div>
 <p class="fine" role="status" id="shoeStatus">JPEG, PNG, WebP or HEIC · Processed on this device</p></div>
 ${estimates.length?'<p class="fine">Replacing the photo clears its previous photo measurements and associated targets. Hand-entered values stay.</p>':''}
 ${pic?`<p>${escapeText(cleatAdvice(fit).detail)}</p>
 <button class="option" data-do="slots:${k}">${icon('scan-line',23)}<span><strong>Quick check</strong><small>Compare bolt position in three taps. No ruler needed.</small></span>${icon('chevron-right')}</button>
 <button class="option" data-do="markshoe:${k}">${icon('ruler',23)}<span><strong>Measure in millimeters</strong><small>Use a full sole, a ruler and your ball-of-foot mark.</small></span>${icon('chevron-right')}</button>`:
 '<p class="fine">Use the same angle for both shoes. Include the whole cleat for a quick check. For distances, mark the ball of your foot at the shoe edge while wearing it, then photograph the full sole square on with a ruler next to it.</p>'}
 ${canSwap?btn('swapShoes','Swap left and right labels','switch-camera','link'):''}
 <div class="actions">${btn('shoes:'+other,sideName(other)+' cleat','footprints','secondary')}${btn('report','View report','file-text','dark')}</div>`)
 if(canSwap)$('[data-do=swapShoes]').onclick=()=>{
  const {left,right}=fit.shoes
  fit.shoes={left:right,right:left};save();render();shoeDialog(k)
 }
 let active=true,busy=false
 const zone=$('.dropzone'),status=$('#shoeStatus')
 cleanup=()=>{active=false}
 async function choose(file){
  if(!active||!file||busy)return
  busy=true;status.textContent='Opening photo…'
  try{
   const data=await photoData(file)
   if(!active)return
   if(estimates.length&&!window.confirm('Replace this photo and clear the old photo measurements for this shoe?')){status.textContent='Original measurements kept.';return}
   ensureReal()
   for(const key of estimates){delete fit.sources[key];delete fit.values[key];delete fit.projected[key]}
   fit.shoes[k]=data
   save();render();shoeDialog(k)
   $('#shoeStatus').textContent='Photo added to this fit. Use Quick check or add the other shoe.'
  }catch(e){if(active)status.textContent=e.message}
  finally{busy=false}
 }
 for(const el of $$('input[type=file]',zone))el.onchange=()=>{const file=el.files[0];el.value='';choose(file)}
 zone.ondragover=e=>{e.preventDefault();zone.classList.add('drag')}
 zone.ondragleave=()=>zone.classList.remove('drag')
 zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drag');choose(e.dataTransfer.files[0])}
}
function slotEditor(k){
 const c=fit.shoes[k],pts=structuredClone(c.marks||[])
 let index=0
 const names=['Cleat nose','Rear edge','Front bolt']
 modal('Quick check · '+k,`<p>Use the same cleat model on each shoe. Mark the cleat itself, excluding the shoe. Drag any point to correct it.</p>
 <div class="annotation" style="--img-ratio:${c.w/c.h};aspect-ratio:${c.w}/${c.h}"><img src="${c.still}" alt="${k} sole"><div id="sketch"></div></div>
 <div class="pointNames"></div><p id="step"></p><p class="note" id="result"></p>
 <div class="actions">${btn('shoes:'+k,'Cancel','','secondary')}${btn('saveMarks','Save check','check','primary')}</div>`,'wide')
 const redraw=()=>{
  $('.pointNames').innerHTML=names.map((n,i)=>`<button class="chip ${index===i?'on':''}" data-index="${i}">${i+1} ${n}</button>`).join('')
  $('#sketch').innerHTML=(pts[0]&&pts[1]?`<svg class="pose" viewBox="0 0 ${c.w} ${c.h}"><line x1="${pts[0][0]}" y1="${pts[0][1]}" x2="${pts[1][0]}" y2="${pts[1][1]}" stroke="#c1f84b" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`:'')+pts.map((p,i)=>p?dotHTML(p,i,c.w,c.h,index):'').join('')
  $('#step').textContent=['Tap the middle of the cleat’s front tip.','Tap the middle of the rear edge of the cleat.','Tap the center of the single bolt nearest the toe.'][index]
  const n=pts.filter(Boolean).length===3?slotPercent(pts):null
  $('#result').textContent=n==null?pts.filter(Boolean).length===3?'Check the point order and bolt position.':'Three-bolt road cleats only. You can use any photo orientation.':'Front bolt is '+rounded(n)+'% of the way from cleat nose to rear. This compares hardware placement only.'
  $('[data-do=saveMarks]').disabled=n==null
 }
 $('.pointNames').onclick=e=>{if(e.target.dataset.index!=null){index=+e.target.dataset.index;redraw()}}
 bindPoints($('.annotation'),c,pts,()=>index,(i,next)=>{index=next?Math.min(2,i+1):i;redraw()})
 $('[data-do=saveMarks]').onclick=()=>{c.marks=pts;save();render();shoeDialog(k)}
 redraw()
}
