/* Velometric geometry. All point coordinates use the natural image aspect ratio. */
const Fit = (() => {
  const side=k=>['side','left','right'].includes(k)
  const deg = 180 / Math.PI, dist = (p,q) => Math.hypot(p[0]-q[0],p[1]-q[1])
  const bearing = (p,q) => Math.atan2(q[1]-p[1],q[0]-p[0])*deg
  const bend = a=>((a+540)%360)-180
  function angle(p,o,q) {return dist(o,p)<1||dist(o,q)<1 ? null : Math.abs(bend(bearing(o,p)-bearing(o,q)))}
  const horizontal = (p,q) => Math.atan2(Math.abs(p[1]-q[1]),Math.abs(p[0]-q[0]))*deg
  const tilt=(p,q)=>Math.atan2(q[1]-p[1],Math.abs(q[0]-p[0]))*deg
  function quant(vals,q=.5) {
    const a=vals.filter(Number.isFinite).sort((a,b)=>a-b)
    if (!a.length) return null
    const i=(a.length-1)*q, k=Math.floor(i)
    return a[k]+(a[Math.ceil(i)]-a[k])*(i-k)
  }
  const range=a=>a.some(Number.isFinite)?quant(a,.9)-quant(a,.1):null
  const sub180=v=>v==null?null:180-v
  function measure(points,view) {
    const [h,k,a,t,s,e,w,heel]=points
    if(side(view)){
      if(points.length===3)return {knee:sub180(angle(h,k,a)),hip:null,torso:null,shoulder:null,elbow:null,ankle:null,foot:null}
      return {knee:sub180(angle(h,k,a)),hip:angle(s,h,k),torso:horizontal(h,s),shoulder:angle(h,s,e),elbow:sub180(angle(s,e,w)),ankle:angle(k,a,t),foot:horizontal(heel,t)}
    }
    // In the image, the first set of points is always on the viewer's left.
    const [ls,rs,lh,rh,lk,rk,la,ra]=points, span=Math.max(1,dist(ls,rs))
    const left=100*(lk[0]-la[0])/span, right=100*(rk[0]-ra[0])/span
    return {hipTilt:tilt(lh,rh),shoulderTilt:tilt(ls,rs),leftKnee:view==='front'?right:left,rightKnee:view==='front'?left:right,center:100*((lh[0]+rh[0])-(la[0]+ra[0]))/(span*2)}
  }
  function landmarks(raw,view,near,w,h) {
    if(!raw) return null
    const flip=(view==='side'?near:view)==='left'?0:1
    let ids=side(view)?[23,25,27,31,11,13,15,29].map(i=>i+flip):[11,12,23,24,25,26,27,28]
    if(!side(view)&&raw[11].x>raw[12].x)ids=ids.map(i=>i+(i%2?1:-1))
    const nodes=ids.map(i=>raw[i])
    const usable=(p,i)=>p && Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1&&(p.visibility??1)>=((side(view)&&[3,5,6,7].includes(i))?.38:.55)
    if(!nodes.every(usable)){
      // An obscured wrist or toe should not discard a visible knee stroke.
      if(!side(view)||!nodes.slice(0,3).every(usable))return null
      nodes.length=3
    }
    const pts=nodes.map(p=>[Math.round(p.x*w*10)/10,Math.round(p.y*h*10)/10])
    if(!side(view)&&(dist(...pts.slice(0,2))<w*.035||pts[2][0]>pts[3][0]))return null
    if(side(view)){
      const thigh=dist(pts[0],pts[1]),shin=dist(pts[1],pts[2])
      if(thigh/shin<.43||thigh/shin>1.9||thigh<h*.05||shin<h*.05||(pts[4]&&pts[4][1]>=pts[0][1]))return null
    }
    return pts
  }
  function summarize(frames,view,total=frames.length) {
    if(!frames.length)return null
    const rows=frames.map(f=>({...measure(f.p,view),t:f.t}))
    const vals=key=>rows.map(row=>row[key])
    const med=key=>quant(vals(key))
    const measures=Object.fromEntries(Object.keys(rows[0]).filter(k=>k!=='t').map(k=>[k,med(k)]))
    const result={count:rows.length,total,coverage:rows.length/total,m:measures,cycles:0,rep:0,quality:false}
    if(!side(view)){
      Object.keys(measures).forEach(k=>{measures[k]=range(vals(k))})
      result.quality=result.coverage>=.7&&rows.length>=60&&rows.at(-1).t-rows[0].t>=3
      result.rep=Math.floor(rows.length/2)
      return result
    }
    // Find successive flexion peaks. Only accept continuous complete revolutions.
    const knees=vals('knee'), mid=quant(knees,.5), amp=quant(knees,.85)-quant(knees,.15)
    const smooth=knees.map((x,i)=>quant(knees.slice(Math.max(0,i-1),i+2)))
    const peaks=[], periods=[], mins=[], maxs=[], hips=[], bottoms=[]
    for(let i=1;i<rows.length-1;i++){
      if(smooth[i]<mid+amp*.22||smooth[i]<smooth[i-1]||smooth[i]<=smooth[i+1])continue
      let last=peaks.at(-1)
      if(last!=null&&rows[i].t-rows[last].t<.37){if(smooth[i]>smooth[last])peaks[peaks.length-1]=i;continue}
      peaks.push(i)
    }
    for(let j=1;j<peaks.length;j++){
      const from=peaks[j-1],to=peaks[j],span=rows[to].t-rows[from].t
      const r=rows.slice(from,to+1)
      if(span<.38||span>1.8||r.length<8||r.some((v,i)=>!Number.isFinite(v.knee)||(i>0&&v.t-r[i-1].t>.14)))continue
      const low=Math.min(...smooth.slice(from,to+1)),high=Math.max(...smooth.slice(from,to+1))
      if(high-low<24||low<5||high>155||low>80)continue
      const bottom=smooth.indexOf(low,from)
      periods.push(span);mins.push(low);maxs.push(high);bottoms.push(bottom);hips.push(quant(r.map(v=>v.hip),.05))
    }
    result.cycles=mins.length
    result.extensions=mins.slice()
    result.spread=range(mins)
    result.full=frames.filter(f=>f.p.length===8).length
    result.periodVariation=periods.length?range(periods)/quant(periods):null
    result.quality=result.coverage>=.72&&mins.length>=3&&result.spread<=10&&result.periodVariation<.32
    if(mins.length){
      measures.knee=quant(mins);measures.hip=quant(hips);measures.peak=quant(maxs)
      measures.cadence=60/quant(periods)
      result.rep=bottoms.reduce((a,b)=>Math.abs(knees[b]-measures.knee)<Math.abs(knees[a]-measures.knee)?b:a)
    }else{measures.knee=null;measures.hip=null}
    measures.ankleRange=range(vals('ankle'));measures.footRange=range(vals('foot'))
    if(result.full/total<.72){
      for(const key of ['hip','torso','shoulder','elbow','ankle','foot','ankleRange','footRange'])measures[key]=null
    }
    return result
  }
  function calibrated(points,length,mode){
    const [p,q,a,b]=points
    if(!a||!b||dist(p,q)<8||length<=0||dist(a,b)<2)return null
    const scale=length/dist(p,q)
    const u=mode==='horizontal'?Math.abs(b[0]-a[0]):mode==='vertical'?Math.abs(b[1]-a[1]):dist(a,b)
    if(mode==='slope')return -tilt(a,b)
    if(mode==='offset')return (b[1]-a[1])*scale
    if(mode==='setback')return (a[0]-b[0])*scale
    if(mode==='drop')return (b[1]-a[1])*scale
    return u*scale
  }
  function cleat(p,len){
    if(p.length<7||len<=0||dist(p[0],p[1])<8||dist(p[2],p[3])<8||dist(p[4],p[5])<2)return null
    const [r,s,h,t,c,f,ball]=p,scale=len/dist(r,s)
    const dx=(t[0]-h[0])/dist(t,h),dy=(t[1]-h[1])/dist(t,h)
    const fore=point=>((point[0]-h[0])*dx+(point[1]-h[1])*dy)*scale
    return {heel:fore(c),lateral:((c[1]-h[1])*dx-(c[0]-h[0])*dy)*scale,rotation:bend(bearing(c,f)-bearing(h,t)),setback:fore(ball)-fore(c),sole:fore(t)}
  }
  return {measure,angle,dist,quant,landmarks,summarize,calibrated,cleat}
})()
if(typeof module!=='undefined')module.exports=Fit
