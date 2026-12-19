function profile(){
 const f=isSample()?freshFrom(fit):fit
 modal('Rider & bike',`<form id="profile">${isSample()?'<p>Saving creates a personal session without sample data.</p>':''}
 <div class="two"><label>Session name<input id="name" required value="${escapeText(f.name)}" maxlength="55"></label><label>Bike name<input id="bikeName" maxlength="55" value="${escapeText(f.bike)}"></label></div>
 <label>Riding position${selectBox('type',positionTypes,f.type)}</label>
 <h3>Rider measurements and effort</h3><p class="fine">Optional context for comparing sessions. Use the same effort and riding position when you retest.</p><div class="two">${Object.entries(bio).map(([k,[label,u]])=>`<label>${label} (${u})<input id="bio${k}" type="number" step=".1" min="0" max="${k==='effort'?10:3000}" value="${f.bio[k]??''}"></label>`).join('')}</div>
 <label>Comfort, goals and changes<textarea id="notes" rows="3" maxlength="2000" placeholder="Hand position, contact points, ride duration or comfort…">${escapeText(f.notes)}</textarea></label>
 <div class="actions"><button class="btn primary">Save session</button></div></form>`,'wide')
 $('#profile').onsubmit=e=>{e.preventDefault();if(!$('#name').value.trim())return;fit=f;f.name=$('#name').value.trim();f.bike=$('#bikeName').value.trim();f.type=$('#type').value;f.notes=$('#notes').value;for(let k in bio){let v=$('#bio'+k).value;f.bio[k]=v===''?null:+v}save();closeModal();render()}
}
function historyPage(){
 return `<div class="heading"><h1>Fit history</h1><div class="row">${btn('import','Import fit','file-up','secondary')}${btn('new','New fit','plus','primary')}</div></div>
 <div class="panel historyList">${records.length?records.map(r=>`<div class="record"><div class="recordTitle">${icon('bike',26)}<div><h3>${escapeText(r.name)}</h3><small>${dateString(r.date)} · ${escapeText(r.bike||positionTypes[r.type])} · ${r.count} of 4 views${r.rating!=null?` · ${r.rating}/100`:''}</small></div></div><div class="row">${!isSample()&&fit.id!==r.id?btn('compare:'+r.id,'Compare','','secondary'):''}${btn('openfit:'+r.id,'Open','','dark')}${ib('deletefit:'+r.id,'Delete fit','trash','bare')}</div></div>`).join(''):`<div class="blank">${icon('rotate-ccw-clock',36)}<h2>No saved fits yet</h2><p>Your personal fits appear here when you start a session.</p>${btn('new','Start a fit','plus','primary')}</div>`}</div>
 <div class="actions"><span class="fine">Fits are saved in this browser. Open one to compare it with another.</span>${btn('openfit:sample','View sample fit','','link')}</div>`
}
async function openFit(id){
 try{const f=id==='sample'?sample():id===fit.id?fit:await readDB('readonly',s=>s.get(id))
 if(!f)throw Error()
 fit=upgradeViews(f);view=Object.keys(f.captures)[0]||f.near;tab='metrics';remember(id);switchPage('studio')}
 catch{toast('This fit is unavailable in the browser.')}
}
function deleteFit(id){
 const r=records.find(x=>x.id===id)
 modal('Delete this fit?',`<p>Delete ${escapeText(r.name)} and its saved footage from this browser? This cannot be undone.</p><div class="actions">${btn('close','Cancel','','secondary')}${btn('erase','Delete fit','trash','danger')}</div>`)
 $('[data-do=erase]').onclick=async()=>{try{await readDB('readwrite',s=>s.delete(id));records=records.filter(x=>x.id!==id);if(fit.id===id){fit=sample();remember('sample')}closeModal();render()}catch{toast('Could not delete this fit.')}}
}
const stat=(name,x,desc='')=>`<div class="stat"><span>${escapeText(name)}${desc?`<small>${escapeText(desc)}</small>`:''}</span><strong>${escapeText(x)}</strong></div>`
function reportHTML(s){
 const personal=s.id!=='sample'
 let html=`<h2>${escapeText(s.name)}</h2><p>${escapeText(s.bike||positionTypes[s.type])} · ${positionTypes[s.type]} · ${personal?dateString(s.date):'Illustrative measurements only'}</p>`
 html+=reportAdvice(s)
 if(!Object.keys(s.captures).length)html+='<div class="note">Add footage to measure your riding position.</div>'
 for(let k in s.captures){
   const c=s.captures[k]
   html+=`<section><h3>${views[k]} view</h3><p class="fine">${qualityText(c)}${c.summary&&!isSide(k)?' · 10th–90th percentile motion span':''}</p>${trace(c,k,isSide(k)?'knee':k==='front'?'leftKnee':'hipTilt')}${k==='front'?trace(c,k,'rightKnee'):''}${Object.entries(c.m).map(([key,x])=>{const ref=refFor(key,c,s);return stat(titleOf(key,!!c.summary),Number.isFinite(x)?val(x)+unit(key):'Unavailable',ref?ref.join('–')+'° reference':'')}).join('')}</section>`
 }

 if(!fitScore(s).stop)html+=planSummary(s)
 for(let g in groups){
   let keys=groups[g][2].filter(k=>Number.isFinite(s.values[k]))
   if(keys.length)html+=`<section><h3>${groups[g][0]}</h3>${keys.map(k=>stat(fields[k][0],val(s.values[k])+' '+fields[k][1],(s.locked.includes(k)?'Fixed':'Adjustable')+(s.sources[k]?' · Photo estimate':''))).join('')}</section>`
 }
 if(personal)html+='<section><h3>Session notes</h3>'+Object.keys(bio).filter(k=>Number.isFinite(s.bio[k])).map(k=>stat(bio[k][0],s.bio[k]+' '+bio[k][1])).join('')+`<p>${escapeText(s.notes||'No notes added.')}</p></section>`
 return html+'<p class="fine">2D video and photo estimates depend on perspective and marker placement. Verify distances, hardware limits and comfort before making any changes. If pain or numbness occurs, stop and seek professional advice.</p>'
}
function report(){
 modal('Fit report',`<div class="row reportActions">${btn('print','Print / PDF','printer','secondary')}${isSample()?'':btn('export','Export fit','share-2','dark')}</div><div class="report">${reportHTML(fit)}</div><div class="actions">${btn('method','Methods & limits','','link')}${btn('close','Done','check','primary')}</div>`,'wide')
}
function printFit(){
 $('#print').innerHTML='<h2>Velometric / Fit report</h2>'+reportHTML(fit)
 closeModal();window.print();$('#print').innerHTML=''
}
async function compare(id){
 let s
 try{s=upgradeViews(await readDB('readonly',db=>db.get(id)))}catch{toast('Cannot load that fit.');return}
 const cmp=(title,items,A,B,config)=>{let rows=items.filter(k=>Number.isFinite(A[k])&&Number.isFinite(B[k])).map(k=>{
 const [name,u]=config(k),d=B[k]-A[k]
 return `<tr><td>${name}</td><td>${val(A[k])}${u}</td><td>${val(B[k])}${u}</td><td>${d>0?'+':''}${val(d)}${u}</td></tr>`}).join('')
 return rows?`<h3>${title}</h3><table><thead><tr><th>Measure</th><th>Other</th><th>Open fit</th><th>Change</th></tr></thead><tbody>${rows}</tbody></table>`:''}
 let output=compareScores(s,fit)
 for(const k of Object.keys(views)){
  const a=s.captures[k],b=fit.captures[k]
  if(a&&b&&!!a.summary===!!b.summary&&a.near===b.near)output+=cmp(views[k]+' view',Object.keys(a.m),a.m,b.m,key=>[titleOf(key,!!a.summary),unit(key)])
 }
 output+=cmp('Bike and cleats',Object.keys(fields),s.values,fit.values,k=>[fields[k][0],' '+fields[k][1]])
 modal('Compare fits',`<p>Other fit · ${escapeText(s.name)} (${dateString(s.date)})<br>Open fit · ${escapeText(fit.name)} (${dateString(fit.date)})</p><p class="fine">Only shared measurements and matching views are shown. Compare similar riding conditions and confirm tracking before interpreting small changes.</p>${output||'<p>No matching measurements yet.</p>'}`,'wide')
}
function exportFit(){
 const clean={...fit,captures:Object.fromEntries(Object.entries(fit.captures).map(([k,{video,frames,...data}])=>[k,{...data,frames:frames||undefined}]))}
 const file=new File([JSON.stringify({version:2,fit:clean})],'Velometric-'+new Date().toISOString().slice(0,10)+'.json',{type:'application/json'})
 const share=!!navigator.canShare?.({files:[file]})
 modal('Export fit',`<p>Includes ride check answers, cleat photos, key-frame photos, joint coordinates, bike settings, rider measurements and notes. Original video stays on this device. Anyone with the file can see these details.</p><p>On another device, open Fit history and select Import fit.</p>
 <div class="actions">${share?btn('share','Share fit','share-2','secondary'):''}${btn('download','Save file','download','primary')}</div>`)
 if(share)$('[data-do=share]').onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')toast('Use Save file to export instead.')}}
 $('[data-do=download]').onclick=()=>{const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
}
function parseFit(data){
 const s=data.fit,n=baseline(),check=v=>{if(!v)throw Error('Invalid fit')}
 check([1,2].includes(data.version)&&s&&typeof s.name==='string'&&typeof s.type==='string'&&Object.hasOwn(positionTypes,s.type)&&Number.isFinite(s.date))
 upgradeViews(s)
 n.ride=validRide(s.ride)
 if(typeof s.trialArea==='string'&&Object.hasOwn(trialLabels,s.trialArea))n.trialArea=s.trialArea
 if(typeof s.balance==='string'&&Object.hasOwn(balanceOptions,s.balance))n.balance=s.balance
 const imageOK=c=>typeof c.still==='string'&&/^data:image\/(?:jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(c.still)&&[c.w,c.h].every(x=>Number.isInteger(x)&&x>0&&x<=4000)
 const point=pt=>Array.isArray(pt)&&pt.length===2&&pt.every(Number.isFinite)
 for(const k of legs){
  const c=s.shoes[k]
  if(!c)continue
  check(imageOK(c))
  n.shoes[k]={still:c.still,w:c.w,h:c.h}
  if(c.marks){
   check(Array.isArray(c.marks)&&c.marks.length===3&&c.marks.every(p=>point(p)&&p[0]>=0&&p[1]>=0&&p[0]<=c.w&&p[1]<=c.h)&&slotPercent(c.marks)!=null)
   n.shoes[k].marks=c.marks
  }
 }
 n.name=s.name.slice(0,55);n.type=s.type;n.date=s.date;n.notes=String(s.notes||'').slice(0,2000);n.bike=String(s.bike||'').slice(0,55)
 n.locked=s.locked.filter(k=>typeof k==='string'&&Object.hasOwn(fields,k));n.near=s.near==='left'?'left':'right'
 for(const k of Object.keys(fields))if(Number.isFinite(s.values[k])){n.values[k]=s.values[k];if(s.sources?.[k])n.sources[k]='photo'}
 for(const k of Object.keys(fields))if(!n.locked.includes(k)&&Number.isFinite(s.projected?.[k]))n.projected[k]=s.projected[k]
 for(const k of Object.keys(bio))if(Number.isFinite(s.bio[k]))n.bio[k]=s.bio[k]
 for(let k of Object.keys(views)){
  let c=s.captures[k];if(!c)continue
  check(imageOK(c))
  const valid=p=>Array.isArray(p)&&(p.length===8||(isSide(k)&&p.length===3))&&p.every(point)
  check(valid(c.p))
  let v={p:c.p,w:c.w,h:c.h,near:isSide(k)?k:null,still:c.still,mode:'manual',m:Fit.measure(c.p,k)}
  if(c.frames){
    check(Array.isArray(c.frames)&&c.frames.length>0&&c.frames.length<3000&&c.frames.every(f=>Number.isFinite(f.t)&&valid(f.p)))
    check(Number.isInteger(c.summary.total)&&c.summary.total>=c.frames.length)
    v.frames=c.frames.map(({t,p})=>({t,p}));v.t=Number(c.t)||0;v.mode='video';v.summary=Fit.summarize(v.frames,k,c.summary.total);v.m=v.summary.m
  }
  n.captures[k]=v
 }
 return n
}
function importFit(){
 pickFile('.json,application/json',false,async file=>{
 try{if(file.size>50000000)throw Error();let n=parseFit(JSON.parse(await file.text()));fit=n;view=Object.keys(n.captures)[0]||n.near;tab='metrics';save();closeModal();switchPage('studio');toast('Imported as a separate fit.')}catch{toast('Select a Velometric JSON export under 50 MB.')}
 })
}
