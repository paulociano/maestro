// Pure calculations shared by the studio and regression tests.
const MaestroCore = (() => {
  const bound = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
  function calibrate(samples) {
    if (samples.length < 16) return null
    function range(key) {
      const values = samples.map(s=>s[key]).sort((a,b)=>a-b)
      return [values[Math.floor(values.length*.04)],values[Math.floor(values.length*.96)]]
    }
    const [left,right]=range('x'),[top,bottom]=range('y')
    if (right-left < .14 || bottom-top < .18) return null
    return {x:(left+right)/2,y:(top+bottom)/2,rx:(right-left)/2,ry:(bottom-top)/2}
  }
  function describe(points, handedness) {
    const dist=(i,j)=>Math.hypot(points[i].x-points[j].x,points[i].y-points[j].y)
    const folded=[8,12,16,20].filter(i=>dist(i,0)<dist(i-2,0)*1.08).length
    // Video is unmirrored. Swap the anatomical labels for a selfie view.
    return {side:handedness==='Left'?'R':'L',x:1-points[9].x,y:points[9].y,
      closed:folded===4,pinch:dist(4,8)<dist(5,17)*.33 && folded<=1}
  }
  function analyze(samples,target) {
    const periods=samples.map(s=>s.dt).filter(d=>d>0)
    if (!periods.length) return null
    const avg=periods.reduce((a,b)=>a+b)/periods.length
    const spread=Math.sqrt(periods.reduce((a,b)=>a+(b-avg)**2,0)/periods.length)
    const error=periods.map(d=>Math.abs(d-60000/target))
    const worst=error.indexOf(Math.max(...error))
    return {bpm:Math.round(60000/avg),regularity:Math.round(bound(100-200*spread/avg,0,100)),
      error:Math.round(error.reduce((a,b)=>a+b)/periods.length),worst:worst+2,
      late:periods[worst]>60000/target,range:Math.round((Math.max(...samples.map(s=>s.amp))-Math.min(...samples.map(s=>s.amp)))*100)}
  }
  function validate(data,levels){
    if(data?.schema!==1||!Array.isArray(data.sessions)||data.sessions.length>50)throw Error()
    return data.sessions.map(s=>{
      const level=levels.find(l=>l[0]===s.name)
      if(!level||!Number.isInteger(s.p)||s.p<0||s.p>100||!Number.isInteger(s.b)||s.b<0||s.b>260||s.n!==level[3]||!/^\d{2}\/\d{2}\/\d{4}$/.test(s.date)||typeof s.date!=='string')throw Error()
      const samples=Array.isArray(s.samples)?s.samples:[]
      if(samples.length>level[3]||samples.some(a=>!Number.isFinite(a.dt)||a.dt<0||a.dt>86400000||!Number.isFinite(a.amp)||a.amp<0||a.amp>1))throw Error()
      return {name:s.name,date:s.date,p:s.p,n:s.n,b:s.b,samples:samples.map(({dt,amp})=>({dt,amp}))}
    })
  }
  return {calibrate,describe,analyze,validate}
})()
if(typeof module!=='undefined')module.exports=MaestroCore
