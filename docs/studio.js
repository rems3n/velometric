function studio(){
 let c=current()
 return `<div class="heading"><div class="headingTitle"><h1>${isSample()?'Fit studio':escapeText(fit.name)}</h1>${isSample()?'<button class="badge" data-do="about-demo">Sample fit</button>':ib('profile','Session details','square-pen','bare')}</div>
 <div class="row">${btn('phone','Use iPhone','smartphone','secondary phone','aria-label="Use iPhone"')}${btn('new','New fit','plus','primary')}</div></div>
 ${scoreStrip(fit)}
 <div class="dashboard"><section class="viewer"><div class="stage" id="stage">
 ${c?`<div class="viewport" id="viewport"></div><div class="topTools"><span class="viewLabel">${icon('video',17)}${views[view]} view</span><div class="row"><button class="glass toggle" aria-label="Overlay" aria-pressed="${overlay}" data-do="overlay"><span>Overlay</span><i></i></button>${ib('expand','Expand view','maximize','glass')}</div></div>
 <div class="bottomTools">${btn('edit','Edit points','waypoints','glass')}${btn('capture',isSample()?'Add footage':'Replace','camera','glass')}</div>`:`<div class="emptyStage">${icon('scan-line',50)}<h2>Record your ${views[view].toLowerCase()} view</h2><p>${captureTip(view)}</p>${btn('capture','Add footage','camera','primary')}${btn('guide','Tripod setup guide','','lightText')}</div>`}
 </div>${c?.video?`<div class="playbar">${ib('play','Play or pause','play','bare')}${ib('prev','Previous frame','step-back','bare')}<input type="range" id="time" min="0" step=".01" max="${c.duration}" value="${c.t||0}" aria-label="Video time"><span id="clock">${(c.t||0).toFixed(1)}s</span>${ib('next','Next frame','step-forward','bare')}</div>`:''}
 <div class="views">${Object.keys(views).map(key=>{let a=fit.captures[key];return `<button data-do="view:${key}" aria-pressed="${view===key}" class="viewCard ${view===key?'selected':''}"><span class="thumb">${a?thumb(a):icon('plus')}</span><span>${views[key]}</span><i>${view===key?icon('check',14):''}</i></button>`}).join('')}</div></section>
 <aside id="metrics" class="panel">${panel()}</aside></div>
 ${shoePanel()}
 ${setupOverview()}
 <div class="foot">${icon('lock-keyhole',15)}${isSample()?'Sample measurements shown. Start a new fit to analyze your own footage.':'Saved in this browser. Export to keep a copy or move devices.'} ${btn('method','How it works','','link')}</div>`
}
function thumb(c){
 if(c.sample)return `<img src="assets/${c.sample==='side'?'side':'axial'}.png" alt="" class="sample-${c.sample}">`
 return `<img alt="" src="${c.still}">`
}
function mountStage(){
 const c=current();if(!c)return
 let v=$('#viewport')
 v.classList.toggle('portrait',c.w<c.h);v.style.aspectRatio=c.w+'/'+c.h;v.style.setProperty('--ratio',c.w/c.h)
 v.innerHTML=(c.video?`<video playsinline muted preload="auto" src="${mediaURL(c.video)}"></video>`:thumb(c))+`<div id="drawing" ${overlay?'':'hidden'}></div>`
 draw(c.p,c.w,c.h,view,$('#drawing'))
 const video=$('video',v)
 if(!video)return
 const update=()=>{
   if(!video.isConnected)return;let t=video.currentTime
   $('#time').value=t;$('#clock').textContent=t.toFixed(1)+'s'
   const nearest=frameAt(c,t)
   const d=$('#drawing');d.innerHTML=''
   if(nearest)draw(nearest.p,c.w,c.h,view,d)
 }
 video.onloadedmetadata=()=>{if(video.isConnected)video.currentTime=c.t||0}
 video.ontimeupdate=video.onseeked=update
 video.onplay=()=>{$('[data-do=play]').innerHTML=icon('pause');const step=()=>{if(!video.paused&&video.isConnected){update();requestAnimationFrame(step)}};step()}
 video.onpause=()=>{if(video.isConnected)$('[data-do=play]').innerHTML=icon('play')}
 $('#time').oninput=e=>{video.pause();video.currentTime=+e.target.value}
}
function frameAt(c,t){
 const frames=c.frames||[{t:c.t||0,p:c.p}]
 let a=frames.reduce((a,b)=>Math.abs(b.t-t)<Math.abs(a.t-t)?b:a)
 return Math.abs(a.t-t)<.081?a:null
}
function draw(points,w,h,key,el,editing=false){
 const side=isSide(key),m=Fit.measure(points,key),p=points.map(([x,y])=>[x*1000/w,y*1000/w]),H=1000*h/w
 const partial=side&&points.length===3
 const links=partial?[[0,1,2]]:side?[[0,1,2,3],[0,4,5,6],[2,7,3]]:[[0,1,3,2,0],[2,4,6],[3,5,7]]
 const r=side?7:10
 const line=(a,b)=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke-dasharray="5 5" opacity=".8"/>`
 function arc(i,j,k,radius){
  let o=p[j],a=Math.atan2(p[i][1]-o[1],p[i][0]-o[0]),b=Math.atan2(p[k][1]-o[1],p[k][0]-o[0])
  const pt=x=>[o[0]+radius*Math.cos(x),o[1]+radius*Math.sin(x)]
  return `<path d="M${pt(a)} A${radius} ${radius} 0 0 ${Math.sin(b-a)>0?1:0} ${pt(b)}" stroke-width="2" />`
 }
 let svg=`<svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" class="pose"><g stroke="#c2fa43" fill="none" stroke-width="${side?3:4}" stroke-linejoin="round">${links.map(l=>`<polyline points="${l.map(i=>p[i].join(',')).join(' ')}"/>`).join('')}`
 if(partial)svg+=arc(0,1,2,32)
 else if(side)svg+=line(p[0],[p[0][0]+Math.sign(p[4][0]-p[0][0])*108,p[0][1]])+arc(0,1,2,32)+arc(4,0,1,32)+arc(4,5,6,29)+arc(0,4,5,23)
 else svg+=line([500,90],[500,H-75])
 svg+=`</g>${p.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#c3fc50" stroke="#181a18" stroke-width="${side?2.5:4}"/>`).join('')}</svg>`
 let labels=partial?[['knee',1,92,2]]:side?[['torso',0,-105,-42],['knee',1,92,2],['elbow',5,90,-31],['ankle',2,-92,6],['shoulder',4,-92,-33]]:[['shoulderTilt',0,-158,-20],['hipTilt',3,165,0]]
 if(!editing&&overlay){
  const dir=side&&!partial&&p[4][0]<p[0][0]?-1:1
  let leaders=''
  for(let [k,i,dx,dy] of labels){
   let [x,y]=p[i],xx=Math.max(60,Math.min(940,x+dx*dir)),yy=Math.max(60,Math.min(H-55,y+dy))
   leaders+=line([x,y],[xx,yy])
   svg+=`<button class="tag tag-${k}" data-do="metric:${k}" aria-label="${metrics[k][0]} ${val(m[k],0)} degrees" style="left:${xx/10}%;top:${100*yy/H}%">${val(m[k],0)}°</button>`
  }
  svg=svg.replace('<g ',`<g stroke="#f2f6ea" stroke-width="1.6">${leaders}</g><g `)
 }
 el.innerHTML=svg
}
function jointIcon(key){
 const paths={knee:'6,4 16,15 13,28',torso:'24,6 7,19 25,19',hip:'25,6 9,15 17,28',elbow:'5,5 13,19 27,25',shoulder:'6,22 19,6 25,23',ankle:'13,3 10,21 27,26'}
 let path=paths[key];if(!path)return icon('activity')
 return `<svg width="30" height="30" viewBox="0 0 32 32"><polyline points="${path}" fill="none" stroke="#2a3032" stroke-width="2" stroke-linecap="round"/>${path.split(' ').map((v,i)=>`<circle cx="${v.split(',')[0]}" cy="${v.split(',')[1]}" r="${i===1?3.1:1.9}" stroke="#202521" stroke-width="1.4" fill="${i===1?'#c4f85b':'#fff'}"/>`).join('')}</svg>`
}
function panel(){
 const c=current(),grade=fitScore(fit),ideas=grade.stop?[]:suggestions(fit),n=ideas.filter(x=>x.key).length
 let tabs=`<div class="tabs"><button data-do="metrics" class="${tab==='metrics'?'chosen':''}">Measurements</button><button data-do="ideas" class="${tab==='ideas'?'chosen':''}">Adjustments${n?`<b>${n}</b>`:''}</button></div>`
 let body=''
 if(tab==='ideas'){
   body=`<div class="ideas">${isSample()?'<p class="muted">Illustration only. Your fit uses a video of you pedaling.</p>':''}${grade.stop?`<p class="note warn">${grade.note}</p>`:`<p class="note"><b>First · ${grade.ranked[0].title}</b><br>${grade.ranked[0].why}</p>`}${ideas.map(x=>`<div class="idea">${icon(x.blocked?'lock-keyhole':'settings-2')}<h3>${x.area}</h3><p><b>${x.heading}</b></p><p>${x.detail}</p>${x.step&&fit.values.height?`<strong>${fit.values.height} mm to ${+(fit.values.height+x.step).toFixed(1)} mm</strong>`:''}${x.area==='Cleats'?btn('shoes:left','Review shoes','footprints','link'):''}${x.area==='Saddle fore/aft'&&!x.blocked&&!isSample()?btn('balance','Check my balance','','link'):''}${x.key&&!isSample()?btn('group:'+Object.keys(groups).find(k=>groups[k][2].includes(x.key)),'Review setting','','link'):''}</div>`).join('')}${isSample()||grade.stop?'':planSummary(fit)+`<div class="row planRow">${btn('plan',targets(fit).length?'Edit plan':'Plan a change','pencil','secondary')}${targets(fit).length?btn('trial','Record retest','video','primary'):''}</div>`}${btn('bike','Manage fixed parts' ,'lock-keyhole','secondary full')}<p class="fine">Test one change at a time. If you have pain or numbness, stop and consult a qualified professional.</p></div>`
 }else if(!c)body=`<div class="blank">${icon('activity',36)}<h3>Waiting for ${views[view].toLowerCase()} footage</h3><p>${isSide(view)?'Measure knee, torso, hip, shoulder and ankle angles.':'Compare knee tracking, pelvic movement and shoulder alignment.'}</p></div>`
 else{
  const keys=isSide(view)?['knee','torso','shoulder','elbow','ankle']:['shoulderTilt','hipTilt','leftKnee','rightKnee','center']
  body=`<div class="metricList">${keys.map(k=>metricRow(k,c)).join('')}</div>`
  if(!c.sample)body+=`<div class="fine quality">${qualityText(c)}</div>`
 }
 return tabs+body+`<div class="panelFoot">${btn('report','View full report','file-text','secondary full')}</div>`
}
function metricRow(k,c){
 const x=c.m[k],ref=refFor(k,c,fit),usable=ref&&Number.isFinite(x)
 const status=usable?Math.round(x)<ref[0]?'Low':Math.round(x)>ref[1]?'High':'In range':''
 const ratio=usable?Math.min(96,Math.max(4,30+(x-ref[0])*40/(ref[1]-ref[0]))):0
 return `<button data-do="metric:${k}" class="metric"><span class="joint">${jointIcon(k)}</span><span class="metricText"><strong>${titleOf(k,!!c.summary)}</strong>${usable?`<span class="range"><i style="left:${ratio}%"></i></span><span class="reference">${ref.join('–')}° reference</span>`:`<span class="reference">${c.summary?isSide(view)?'Video estimate':'10–90% span':'Frame estimate'}</span>`}</span><span class="metricValue">${val(x,isSide(view)?0:1)}${Number.isFinite(x)?unit(k):''}${status?`<small class="${status==='In range'?'good':'caution'}">${status}</small>`:''}</span></button>`
}
function qualityText(c){
 if(c.sample)return 'Illustrative sample'
 if(!c.summary)return c.video?'Single frame · Reanalyze for stroke analysis':'Single frame · Add video for stroke analysis'
 const {count,total,cycles,quality}=c.summary
 return `${quality?'Tracked':'Review tracking'} · ${count}/${total} frames${cycles?' · '+cycles+' cycles':''}${c.near?' · '+c.near+' leg':''}${c.summary.full<total*.72?' · Limited upper-body or shoe tracking':''}`
}
function metricDetails(k){
 const c=current(),ref=refFor(k,c,fit)
 modal(metrics[k][0],`<h1>${val(c.m[k])}${unit(k)}</h1><p>${metrics[k][1]}</p>${trace(c,view,k)}${c.summary&&!isSide(view)?'<p>Video readings show motion between the 10th and 90th percentiles, not a single signed position.</p>':''}${ref?`<p>${positionTypes[fit.type]} reference band <b>${ref.join('–')}°</b>. ${k==='knee'?'Use only at maximum dynamic extension.':'This is a coaching guide. It varies with position and mobility.'}</p>`:''}<div class="note">${c.sample?'This is an illustrative frame. The reference bands demonstrate how a full video would be assessed.':qualityText(c)} Angle labels on the image follow the current frame.</div><div class="actions">${btn('method','Methods','','link')}${btn('report','All measurements','file-text','primary')}</div>`)
}
