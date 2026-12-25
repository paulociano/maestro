let tracker,loadingTracker,session=0,nextScan=0,leader='R',scanMode='off',calibration=null,measuring=null,expression=null,gateStart=0,cut=false,held=false,cueStart=0,prepared=null
const phaseLabel={off:'Desligada',loading:'Preparando IA…',motion:'Movimento simples',hands:'Duas mãos'}
function remember(){
 try{localStorage.maestroCamera=JSON.stringify({leader,sense,calibration})}catch{}
}
try{
 const saved=JSON.parse(localStorage.maestroCamera)
 if(saved){leader=saved.leader==='L'?'L':'R';sense=clamp(+saved.sense||1,.5,2.2);calibration=saved.calibration}
}catch{}
function indicator(s){$('tracking').textContent=s;$('tracking').hidden=!stream}
function stopHands(){
 session++;scanMode='off';expression=measuring=prepared=null;gateStart=cueStart=0;cut=held=false
 $('tracking').hidden=true;$('calibrate').hidden=true
}
async function loadVision(){
 if(!loadingTracker)loadingTracker=(async()=>{
 const {HandLandmarker,FilesetResolver}=await import('./vision/vision_bundle.mjs')
 const base=new URL('vision/',location.href).href
 const files=await FilesetResolver.forVisionTasks(base+'wasm')
 return HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:base+'hands.task',delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.55})
 })()
 tracker=await loadingTracker
}
async function startHands(){
 const token=++session
 scanMode='loading';indicator('Preparando rastreamento…')
 try{
 await loadVision()
 if(token!==session||!stream)return
 scanMode='hands';$('calibrate').hidden=false;indicator('Mostre as mãos')
 }catch{loadingTracker=null;if(token===session)fallback()}
}
function fallback(){scanMode='motion';expression=measuring=null;cut=false;$('calibrate').hidden=true;indicator('Movimento simples');toast('IA indisponível. Use uma mão e mantenha o corpo parado.')}
function selectLeader(side){leader=side;calibration=expression=prepared=null;remember();settings()}
function calibrate(){
 if(scanMode!=='hands')return toast('Ative a câmera e aguarde o rastreamento.')
 if(demo)reset();else pause()
 measuring={start:performance.now(),samples:[]};modal.close();$('tip').textContent='Desenhe um retângulo amplo com a mão '+(leader==='R'?'direita':'esquerda')
}
function scan(now){
 if(now<nextScan||v.readyState<2)return
 nextScan=now+40
 let result
 try{result=tracker.detectForVideo(v,now)}catch{return fallback()}
 const hands=result.landmarks.map((lm,i)=>MaestroCore.describe(lm,result.handedness[i][0].categoryName))
 let hand=hands.find(h=>h.side===leader)
 if(hands.length===2&&hands[0].side===hands[1].side)hand=hands.sort((a,b)=>leader==='R'?b.x-a.x:a.x-b.x)[0]
 const left=hands.find(h=>h!==hand)
 if(measuring){
 const t=now-measuring.start
 if(hand&&t>1000)measuring.samples.push(hand)
 indicator('Calibrando · '+Math.max(0,Math.ceil((6000-t)/1000))+' s')
 if(t>=6000){
 const value=MaestroCore.calibrate(measuring.samples)
 if(value){calibration=value;sense=1;remember()}
 measuring=null;controls();toast(value?'Calibração salva. Inicie a regência.':'Pouco movimento. Repita com a palma aberta e amplie o gesto.')
 }
 return
 }
 indicator(!hand?'Mostre a mão '+(leader==='R'?'direita':'esquerda'):left?'Duas mãos · '+(leader==='R'?'D':'E')+' marca o pulso':'Pulso · '+(leader==='R'?'direita':'esquerda'))
 if(demo||modal.open)return
 if(!left){if(cut&&hand)cut=false;expression=null;gateStart=cueStart=0;held=false}
 else if(left.closed){
   if(!gateStart)gateStart=now
   if(now-gateStart>280&&running&&!cut){
    cut=true;last=0;motion=null;tracks.forEach(t=>t.a.pause());$('tip').textContent='Corte · abra a mão para retomar'
   }
 }else{
   gateStart=0
   if(cut){cut=false;$('tip').textContent='Retome no tempo '+(hits%meter+1)}
   if(left.pinch&&tracks.length>1){
    if(!cueStart)cueStart=now
    const i=clamp(Math.floor(left.y*tracks.length),0,tracks.length-1)
    indicator('Pinça · naipe '+(i+1))
    if(!held&&now-cueStart>400){held=true;prepared=i;toast('Naipe '+(i+1)+' alterna no próximo pulso')}
   }else{
    cueStart=0;held=false
    let value=clamp((.84-left.y)/.64,.1,1)
    expression=expression===null?value:expression*.7+value*.3
    if(running&&Math.abs(dynamic-expression)>.025){dynamic=expression;sound();read()}
   }
 }
 if(cut||!hand||hand.closed)return
 const box=calibration||{x:leader==='R'?.64:.36,y:.5,rx:.22,ry:.29}
 const x=cx+(hand.x-box.x)/box.rx*R*sense,y=cy+(hand.y-box.y)/box.ry*R*sense
 move(x,y,now)
}
function applyCue(){
 if(prepared===null)return
 const t=tracks[prepared]
 if(t){t.gain=t.gain?0:1;toast(t.name+(t.gain?' · entrada':' · corte'))}
 prepared=null
}
