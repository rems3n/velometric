const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s))
const icon=(k,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[k]||icons.info}</svg>`
const escapeText=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const val=(x,n=1)=>Number.isFinite(x)?String(+x.toFixed(n)):'—'
const btn=(act,label,ico,cls='',extra='')=>`<button type="button" data-do="${act}" class="btn ${cls}" ${extra}>${ico?icon(ico):''}${label}</button>`
const ib=(act,label,ico,cls='')=>btn(act,'',ico,'square '+cls,`title="${label}" aria-label="${label}"`)
const selectBox=(name,opts,selected)=>`<select id="${name}">${Object.entries(opts).map(([k,v])=>`<option value="${k}" ${selected===k?'selected':''}>${escapeText(v)}</option>`).join('')}</select>`
const dateString=d=>new Date(d).toLocaleDateString(undefined,{year:'numeric',month:'short',day:'numeric'})
const app=$('#app'),dialog=$('#dialog')
let fit=sample(),view='right',page='studio',section='frame',tab='metrics',overlay=true,db,noticeTimer,cleanup=()=>{},urls=[],records=[],persisted=true
const isSample=()=>fit.id==='sample',current=()=>fit.captures[view]
const mediaURL=blob=>{const u=URL.createObjectURL(blob);urls.push(u);return u}
function toast(msg){const t=$('#toast');(dialog.open?dialog:document.body).append(t);t.textContent=msg;t.classList.add('shown');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>t.classList.remove('shown'),4600)}
function modal(title,content,cls=''){
 cleanup();cleanup=()=>{};document.body.append($('#toast'))
 dialog.className=cls
 dialog.innerHTML=`<div class="dialogHead"><h2 id="dialog-title">${title}</h2>${ib('close','Close','x','bare')}</div><div class="dialogBody">${content}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function closeModal(){cleanup();cleanup=()=>{};document.body.append($('#toast'));dialog.close();dialog.innerHTML=''}
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
dialog.addEventListener('click',e=>{if(e.target===dialog){let r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal()}})
function readDB(mode,fn){
 return new Promise((resolve,reject)=>{
  if(!db)return reject(Error('No storage'))
  const tx=db.transaction('fits',mode),r=fn(tx.objectStore('fits'))
  tx.oncomplete=()=>resolve(r.result)
  tx.onerror=tx.onabort=()=>reject(tx.error||Error('Storage error'))
 })
}
function remember(key){try{localStorage.setItem('vm-selected',key)}catch{}}
const shortRecord=f=>({id:f.id,name:f.name,date:f.date,bike:f.bike,type:f.type,count:Object.keys(f.captures).length,rating:fitScore(upgradeViews(f)).score})
function save(){
 if(isSample())return
 remember(fit.id)
 records=[shortRecord(fit),...records.filter(x=>x.id!==fit.id)].sort((a,b)=>b.date-a.date)
 return readDB('readwrite',s=>s.put(fit)).then(()=>{persisted=true}).catch(()=>{persisted=false;toast('Browser storage is unavailable or full. Export this fit before leaving.')})
}
async function init(){
 try{
  db=await new Promise((yes,no)=>{let r=indexedDB.open('velometric_1',1);r.onupgradeneeded=()=>r.result.createObjectStore('fits',{keyPath:'id'});r.onsuccess=()=>yes(r.result);r.onerror=()=>no(r.error)})
  let selected=localStorage.getItem('vm-selected')
  await new Promise((yes,no)=>{let r=db.transaction('fits').objectStore('fits').openCursor();r.onsuccess=()=>{let c=r.result;if(!c)return yes();records.push(shortRecord(c.value));if(c.value.id===selected)fit=upgradeViews(c.value);c.continue()};r.onerror=no})
  records.sort((a,b)=>b.date-a.date)
 }catch{persisted=false}
 view=Object.keys(fit.captures)[0]||fit.near
 render()
 if(location.hash==='#phone'){history.replaceState(null,'',location.pathname);if(isSample())newFit();else capture()}
}
function switchPage(p){page=p;render();window.scrollTo(0,0)}
function render(){
 for(let u of urls)URL.revokeObjectURL(u)
 urls=[];document.body.classList.remove('enlarged')
 const nav=[['studio','Fit studio','scan-line'],['bike','Bike setup','bike'],['history','Fit history','rotate-ccw-clock']]
 $('#header').innerHTML=`<div class="wrap head"><button class="brand" data-do="studio" aria-label="Velometric home"><svg width="41" height="32" viewBox="0 0 48 35"><path d="M0 3h11l6 17L29 3h12L19 33h-8z" fill="#17191c"/><path d="M17 3h9l-7 10-3-8zM24 33L40 11h8L32 33z" fill="#a2dc20"/></svg>Velometric</button>
 <nav>${nav.map(([id,name,ii])=>`<button data-do="${id}" class="${page===id?'active':''}">${icon(ii)}${name}</button>`).join('')}</nav>
 <div class="headRight">${btn('guide','<span>Setup guide</span>','circle-question-mark','bare','aria-label="Setup guide"')}<span class="divider"></span><button class="avatar" data-do="profile" aria-label="Rider profile">${icon('user',18)}</button></div></div>`
 app.innerHTML=`<div class="wrap content">${!persisted&&!isSample()?'<div class="note warn">Storage unavailable. Export this fit before closing the page.</div>':''}${page==='studio'?studio():page==='bike'?bikePage():historyPage()}</div>`
 if(page==='studio')mountStage()
}
function newFit(){
 const f=freshFrom(fit)
 modal('New fit',`<form id="start"><label>Session name<input id="name" maxlength="55" required value="${escapeText(f.name)}"></label>
 <div class="two"><label>Riding position${selectBox('type',positionTypes,f.type)}</label><label>First side${selectBox('near',{right:'Right · drivetrain',left:'Left'},f.near)}</label></div>
 <label>Bike name <span class="muted">Optional</span><input id="bikeName" maxlength="50" value="${escapeText(f.bike)}" placeholder="e.g. Canyon Speedmax"></label>
 ${isSample()?'<p>Frame, crank and bar dimensions start fixed. You can change any lock in Bike setup.</p>':'<label class="row"><input type="checkbox" id="reuse" checked> Copy this bike’s measurements, locks and rider profile</label>'}
 <div class="actions">${btn('import','Import fit','file-up','bare')}<button class="btn primary" type="submit">${icon('camera')}Start capture</button></div></form>`)
 $('#type').onchange=()=>{if($('#name').value===f.name||Object.values(positionTypes).some(x=>$('#name').value===x+' bike fit'))$('#name').value=positionTypes[$('#type').value]+' bike fit'}
 $('#start').onsubmit=e=>{e.preventDefault();if(!$('#name').value.trim())return;fit=Object.assign($('#reuse')&&!$('#reuse').checked?baseline():f,{type:$('#type').value,near:$('#near').value,bike:$('#bikeName').value.trim(),name:$('#name').value.trim()});view=fit.near;tab='metrics';save();switchPage('studio');capture()}
}
function ensureReal(){if(isSample()){fit=freshFrom(fit);save();tab='metrics'}}
