const trialLabels={height:'Saddle height',balance:'Saddle fore/aft',feet:'Cleat placement',repeat:'Same setup'}
const scoreDisplay=g=>g.stop?'—':g.score!=null?g.score:g.available?g.earned:'—'
const scoreOutOf=g=>g.stop?'':g.score!=null?'/100':g.available?'/'+g.available:''
function scoreStrip(s){
 const g=fitScore(s)
 return `<div class="gradeStrip panel"><div class="miniGrade"><b>${scoreDisplay(g)}<small>${scoreOutOf(g)}</small></b><div><strong>${g.demo?'Sample · ':''}${g.title}</strong><span>${g.demo?'Illustrative fit score':g.confidence+' confidence'}</span></div></div>
 <div class="shortAction"><small>${g.stop?'Safety':'First step'}</small>${g.stop?g.note:g.ranked[0].title}</div>
 <div class="gradeButtons">${!g.demo&&!g.answered?btn('ride','Ride check','','secondary'):''}${btn('report','Fit report','file-text','dark')}</div></div>`
}
function rideDialog(){
 if(isSample())return newFit()
 const r=validRide(fit.ride)
 const comfortLabels=Object.fromEntries(Array.from({length:11},(_,n)=>[n,n===0?'0 · Unbearable':n===5?'5 · Tolerable':n===10?'10 · Completely comfortable':String(n)]))
 modal('Ride check',`<p>Think of a recent ride in this position at your normal effort. Use similar conditions when you retest.</p>
 <form id="rideForm">
 <label>Did you have any of these issues?${selectBox('rideSafety',safetyOptions,r.safety||'unknown')}</label>
 <div id="rideWarning" class="note warn" hidden>Stop riding. Get symptoms assessed or equipment inspected before trying a change.</div>
 <div class="two"><label>Overall comfort<select id="rideComfort"><option value="">Choose 0–10</option>${Object.entries(comfortLabels).map(([n,label])=>`<option value="${n}" ${String(r.comfort)===n?'selected':''}>${label}</option>`).join('')}</select></label>
 <label>Ride length (minutes)<input id="rideLength" type="number" min="1" max="1440" step="1" placeholder="Optional" value="${r.minutes||''}"></label></div>
 <label>Where do you settle on the saddle?${selectBox('rideBalance',balanceOptions,fit.balance||'unknown')}</label>
 <label>How do your feet feel?${selectBox('rideFeet',footOptions,r.feet||'unknown')}</label>
 <label>Have you reached a physical adjustment limit?${selectBox('rideLimit',limitOptions,r.limit||'unknown')}</label>
 <p class="fine">Leave unknown items blank. They will stay unscored.</p>
 <div class="actions">${btn('report','Cancel','','secondary')}<button class="btn primary">Save &amp; view score</button></div></form>`)
 const warn=()=>{$('#rideWarning').hidden=['clear','unknown'].includes($('#rideSafety').value)}
 $('#rideSafety').onchange=warn;warn()
 $('#rideForm').onsubmit=e=>{
  e.preventDefault()
  const number=id=>$(id).value===''?undefined:Number($(id).value)
  fit.ride=validRide({comfort:number('#rideComfort'),minutes:number('#rideLength'),safety:$('#rideSafety').value,feet:$('#rideFeet').value,limit:$('#rideLimit').value})
  fit.balance=$('#rideBalance').value
  save();render();report()
 }
}
function scoreReport(s,g){
 const fill=g.stop||!g.available?0:g.score??g.earned
 const color=g.stop?'danger':g.score==null?'partial':g.score<70?'improve':'good'
 const label=g.stop?'Safety check':g.demo?'Sample fit score':g.score!=null?'Fit score':g.available?'Points assessed':'Fit score'
 const explanation=g.demo?'Example only. The sample combines a still and simulated ride answers.':g.stop?'Score paused until the concern is resolved.':g.score==null?'Only assessed areas count. No points lost for missing footage or answers.':
  g.available<100?'Scaled from '+g.earned+'/'+g.available+' available points. Upper body unscored.':
  g.confidence==='High'?'Both sides tracked consistently and your ride lasted at least 30 minutes.':'For higher confidence, check both sides at the same effort and report a ride of at least 30 minutes.'
 return `<div class="scoreBox ${color}"><div class="scoreMain">
 <div class="gradeDial"><svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="49"/><circle cx="56" cy="56" r="49" pathLength="100" stroke-dasharray="${fill} 100" transform="rotate(-90 56 56)"/></svg>
 <b>${scoreDisplay(g)}<small>${scoreOutOf(g)}</small></b></div>
 <div><span class="scoreLabel">${label} · ${g.demo?'Illustration':g.confidence+' confidence'}</span><strong>${g.title}</strong><p>${g.note}</p></div></div>
 <div class="scoreBottom"><small>${explanation}</small>${!g.demo?btn('ride',g.answered||g.stop?'Edit ride check':'Start ride check','activity','primary'):btn('new','New fit','plus','primary')}</div></div>
 ${g.stop?'':`<div class="bikeVerdict">${icon('bike',24)}<div><strong>${g.ride.limit==='verified'||g.ride.limit==='limit'?'Check adjustment limits':'Do you need a new bike?'}</strong><p>${g.frame}</p></div></div>`}
 ${g.stop?'':`<section class="priority"><h3>What to do next</h3>
 <div class="actionList">${g.ranked.map((a,i)=>actionCard(s,g,a,i)).join('')}</div>
 <p class="fine">Point gains show one possible result at a time. They overlap. Only a retest can show what changed.</p></section>`}
 ${g.stop?'':`<section class="areaScores"><h3>Where the points come from</h3>${g.areas.map(a=>`<div class="areaRow"><div><strong>${a.label}</strong><small>${escapeText(a.detail)}</small></div><div class="areaTrack"><i style="width:${100*(a.points||0)/a.max}%"></i></div><b>${a.points??'—'}<small> / ${a.max}</small></b></div>`).join('')}</section>`}
 ${scoreMethod()}
 ${strokeReport(s,g)}
 ${g.stop||g.demo?'':trialControls(s,g)}`
}
function actionCard(s,g,a,i){
 const n=a.lift??a.gain
 const captions={ride:'Ride check',group:'Check setting',retry:'Reanalyze',shoes:'See shoes',balance:'Check balance',profile:'Check position','capture-view':'Add footage'}
 const action=a.action?btn(a.action,captions[a.action.split(':')[0]],'','link'):''
 return `<article class="rankItem"><div class="order">${i+1}</div><div><div class="rankHead"><b>${a.title}</b><small>${a.cost}</small></div><p>${escapeText(a.why)}</p>
 <div class="whatIf">${n>0?`<b>${a.lift!=null?g.score+' → '+(g.score+a.lift)+' · ':''}+${n} ${n===1?'point':'points'}</b> `:''}${a.goal}${n===0?' · No score change':''}</div>
 ${g.demo?'':action}</div></article>`
}
function scoreMethod(){
 return `<details class="scoreMethod"><summary>Score bands and calculation</summary>
 <p>Velometric uses a coaching rubric. Its scores and thresholds have no clinical validation. Even a 100 only means the available checks met these targets.</p>
 <div class="bandList">${gradeBands.map(([value,name],i)=>`<div><b>${value}–${i?gradeBands[i-1][0]-1:100}</b> ${name}</div>`).join('')}</div>
 <p>Leg extension starts at 30 points. Subtract 2 per degree outside 30–40° at maximum extension. Upper body starts at 15. Subtract ½ per degree outside the torso and elbow guides for your position. Each area stops at zero. The app averages usable sides and rounds each area.</p>
 <p>Overall comfort earns 2.5 points per rating step. Balance earns 15 for steady, 8 for heavy hands or 6 for sliding. Feet earn 15 for comfortable, 9 for pressure or 3 for a forced angle. A specific concern can override the band label. The app flags serious comfort issues separately. Pain, numbness or insecure engagement pause the score.</p>
 <p>A full rating needs reliable side tracking and a completed ride check. Without upper-body tracking, the app scales 85 available points to 100. High confidence needs both sides, full measurements, six strokes per side, 85% coverage, at most 5° of variation per side and a 30-minute ride. Tracking consistency cannot verify marker accuracy.</p>
 <p>Priorities reflect symptoms, strength of evidence, practical checks and what you can change. A lock limits advice without raising your score. Cleat photos and front or rear motion support inspection. There is no penalty for asymmetry alone. See Methods &amp; limits for sources.</p></details>`
}
function strokeReport(s,g){
 const clips=legs.filter(k=>s.captures[k]?.summary)
 if(!clips.length)return ''
 const rows=clips.map(k=>{
  const c=s.captures[k],q=c.summary,valid=g.usable.includes(k),data=q.extensions|| (c.frames?.length?Fit.summarize(c.frames,k,q.total).extensions:[])
  const count=data.filter(x=>x>=30&&x<=40).length
  const points=data.map((n,i)=>`<circle cx="${data.length===1?150:8+284*i/(data.length-1)}" cy="${Math.min(55,Math.max(5,30+(35-n)*1.25))}" r="3" fill="${n>=30&&n<=40?'#548204':'#995311'}"><title>Stroke ${i+1} · ${rounded(n)}°</title></circle>`).join('')
  return `<div class="strokeRow"><div><strong>${sideName(k)} leg</strong><small>${q.count}/${q.total} frames · ${q.cycles} strokes</small></div>
  ${valid&&data.length?`<svg viewBox="0 0 300 60" role="img" aria-label="${count} of ${data.length} strokes in the guide"><rect x="0" y="23.75" width="300" height="12.5" fill="#e1f4b6" rx="3"/>${points}</svg>
  <div><b>${count} of ${data.length} in range</b><small>${val(q.spread)}° variation · ${val(c.m.cadence,0)} rpm</small></div>`:`<p>${escapeText(sideIssue(c,k)||'Insufficient stroke data')}</p>`}</div>`
 }).join('')
 return `<section class="strokeData"><h3>How consistent are your strokes?</h3>${g.delta!=null?`<p>Side difference at maximum extension · <b>${rounded(g.delta)}°</b>. ${g.conflict?'Verify marker placement before adjusting.':'Compare recordings made at the same effort.'}</p>`:''}${rows}
 <p class="fine">${g.usable.length?'Each dot shows one stroke at maximum extension. The green band is 30–40°. A higher dot means more knee bend. Variation covers the middle 80% of strokes.':'Only reliable strokes count toward the score. Check the side and visibility of the hip, knee and ankle before reanalyzing.'}</p></section>`
}
function trialControls(s,g){
 const options={repeat:trialLabels.repeat}
 if(!s.locked.includes('height'))options.height=trialLabels.height
 if(!s.locked.includes('setback'))options.balance=trialLabels.balance
 if(!cleatAdvice(s).blocked)options.feet=trialLabels.feet
 return `<details class="scoreMethod retest"><summary>Retest without bike dimensions</summary><p>Start a separate fit after making one change. Leave this baseline intact and repeat the same riding position and effort.</p>
 <label>What did you change?${selectBox('trialArea',options,'repeat')}</label>
 <div class="actions">${btn('follow','Start retest','video','dark')}</div></details>
 ${s.parentFit&&records.some(r=>r.id===s.parentFit)?btn('compare:'+s.parentFit,'Compare with baseline','','link'):''}`
}
function followUp(){
 const id=$('#trialArea')?.value
 if(!Object.hasOwn(trialLabels,id)||fitScore(fit).stop)return
 const n=freshFrom(fit)
 n.name=(trialLabels[id]+' · Retest').slice(0,55);n.trialArea=id;n.parentFit=fit.id
 // Changed dimensions are unknown until measured again.
 const keys=id==='height'||id==='balance'?['height','setback','drop','cockpit']:id==='feet'?groups.shoes[2].filter(k=>!/sole|float/.test(k)):[]
 for(const k of keys){delete n.values[k];delete n.sources[k]}
 fit=n;save();view=n.near;tab='metrics';switchPage('studio');capture()
}
function compareScores(before,after){
 const {a,b,delta}=scoreChange(before,after)
 const signed=d=>(d>0?'+':'')+d
 const changes=a.areas.map((x,i)=>[x,b.areas[i]]).filter(([x,y])=>x.points!=null&&y.points!=null)
 const title=after.parentFit===before.id&&after.trialArea?trialLabels[after.trialArea]+' retest':'Fit comparison'
 return `<h3>${title}</h3><div class="note">${delta==null?'Compare matching measurements below. Both scores need the same riding position, usable sides and scored areas.':`<b>${a.score} → ${b.score} / 100 · ${signed(delta)} points</b><p>Other fit to open fit. Compare similar efforts and ride lengths. This difference does not prove which change caused it.</p>`}</div>
 ${a.stop||b.stop?'':changes.map(([x,y])=>stat(x.label,signed(y.points-x.points)+' pts',x.points+' → '+y.points)).join('')}`
}
