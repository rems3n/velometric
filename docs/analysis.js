// Draw traces only where adjacent frames passed the visibility threshold.
function trace(c,key,angleKey){
 if(!c?.frames||c.frames.length<3)return ''
 const frames=c.frames,ts=frames.map(f=>f.t),vals=frames.map(f=>Fit.measure(f.p,key)[angleKey])
 const ok=vals.filter(Number.isFinite)
 if(ok.length<3)return ''
 const min=Math.min(...ok),max=Math.max(...ok),dur=ts.at(-1)-ts[0]
 if(dur<=0)return ''
 const x=t=>10+580*(t-ts[0])/dur,y=n=>12+97*(1-(n-min)/Math.max(.5,max-min))
 const d=vals.map((n,i)=>Number.isFinite(n)?(i===0||ts[i]-ts[i-1]>.1||!Number.isFinite(vals[i-1])?'M':'L')+x(ts[i]).toFixed(1)+' '+y(n).toFixed(1):'').join(' ')
 return `<div class="trace"><div class="row"><strong>${metrics[angleKey][0]}</strong><span>${val(min)} to ${val(max)}${unit(angleKey)}</span></div>
 <svg viewBox="0 0 600 120" role="img" aria-label="${metrics[angleKey][0]} over time"><path stroke="#fff2" d="M10 12H590 M10 60H590 M10 109H590"/><path fill="none" stroke="#c1f84b" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.6" d="${d}"/></svg>
 <div class="row"><span>${val(ts[0])}s</span><span>${val(ts.at(-1))}s</span></div></div>`
}
function targets(s){
 return Object.entries(s.projected||{}).filter(([k,n])=>Object.hasOwn(fields,k)&&!s.locked.includes(k)&&Number.isFinite(n)&&Number.isFinite(s.values[k])&&n!==s.values[k])
}
function planSummary(s){
 const changes=targets(s)
 return !changes.length?'':`<section><h3>Your planned changes</h3>${changes.map(([k,x])=>{let delta=x-s.values[k],unit=fields[k][1];return stat(fields[k][0],(delta>0?'+':'')+val(delta)+' '+unit,val(s.values[k])+' to '+val(x)+' '+unit)}).join('')}</section>`
}
function plan(){
 const ks=Object.keys(fields).filter(k=>!fit.locked.includes(k)&&Number.isFinite(fit.values[k]))
 if(!ks.length)return modal('Plan a change','<p>Enter a current value for at least one adjustable part in Bike setup. Fixed measurements are excluded.</p>'+btn('bike','Bike setup','bike','primary'))
 modal('Plan a change',`<p>Enter a target for a part you can change. Leave other targets blank. Your current measurements stay in this session.</p>
 <form id="plan">${ks.map(k=>`<div class="stat"><label for="target-${k}">${fields[k][0]}<small>Current · ${fit.values[k]} ${fields[k][1]}</small></label><label class="inlineField"><input type="number" data-key="${k}" id="target-${k}" step=".1" aria-label="${fields[k][0]} target" min="${minField(k)}" max="${fields[k][1]==='°'?180:4000}" value="${fit.projected[k]??''}" placeholder="Target">${fields[k][1]}</label></div>`).join('')}
 <div class="actions">${btn('close','Cancel','','secondary')}<button class="btn primary">Save plan</button></div></form>`)
 $('#plan').onsubmit=e=>{e.preventDefault();fit.projected={};for(const el of $$('[data-key]',dialog))if(el.value!==''&&!fit.locked.includes(el.dataset.key))fit.projected[el.dataset.key]=Number(el.value);save();closeModal();tab='ideas';switchPage('studio')}
}
function recordTrial(){
 if(!targets(fit).length||isSample())return
 const count=targets(fit).length
 modal('Record a follow-up',`<p>Confirm you made the change and verified the actual measurement. The original session will stay in Fit history.</p>${planSummary(fit)}${count>1?'<div class="note">For a clearer comparison, test one change per session.</div>':''}<div class="actions">${btn('plan','Edit plan','','secondary')}${btn('confirmTrial','I made these changes','check','primary')}</div>`)
 $('[data-do=confirmTrial]').onclick=()=>{
  const f=freshFrom(fit);f.name=(fit.name+' · Retest').slice(0,55);f.parentFit=fit.id
  for(let [k,v] of targets(fit)){f.values[k]=v;delete f.sources[k]}
  fit=f;save();view=fit.near;tab='metrics';render();capture()
 }
}
