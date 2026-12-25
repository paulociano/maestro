const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),paths={
wand:'M3 21L20 4M5 4v6M2 7h6M17 14v6M14 17h6M6 18l3 3',map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15M15 6v15',chart:'M4 20v-6M10 20V5M16 20V9M22 20V2',help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1M12 17h.1',set:'M9 3l1-2h4l1 2 3 1 2 0 2 4-2 2v4l2 2-2 4-3-1-2 2-1 2h-4l-1-2-3-2-2 1-2-4 2-2v-4L2 8l2-4h3ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',music:'M9 17V5l12-3v13M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M21 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M9 9l12-3',down:'M6 9l6 6 6-6',wave:'M2 11v3M6 7v10M10 3v18M14 6v12M18 9v6M22 11v2',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',cam:'M3 5h12v14H3Q1 19 1 17V7Q1 5 3 5M15 10l7-4v12l-7-4',mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0ZM12 6v4',full:'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',tempo:'M5 21L10 3h4l5 18ZM12 17l8-13M9 17h6',play:'M6 3l15 9-15 9Z',pause:'M6 4h4v16H6ZM15 4h4v16h-4Z',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',mix:'M5 3v9m0 5v4M3 12h4v5H3ZM12 3v3m0 5v10M10 6h4v5h-4ZM19 3v10m0 5v3M17 13h4v5h-4Z',volume:'M2 9h5l5-5v16l-5-5H2ZM16 8q4 4 0 8M19 5q7 7 0 14',off:'M2 9h5l5-5v16l-5-5H2ZM16 9l6 6M22 9l-6 6',x:'M5 5l14 14M19 5L5 19'}
const icon=k=>'<svg viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.insertAdjacentHTML('afterbegin',icon(e.dataset.i)))
const pieces=[['Noturno Celeste','Orquestra sinfônica',97],['Luz de Inverno','Piano solo',91],['Vozes da Aurora','Treino coral · órgão',97]],levels=[['Primeiro pulso',2,70,12,40],['Triângulo',3,80,18,48],['Quatro tempos',4,90,24,55],['Allegro',4,115,32,60],['Contrastes',3,96,36,65],['Concerto',4,110,48,72]]
let samples=[];let piece=0,files=[],tracks=[],meter=4,target=90,bpm=90,dynamic=.63,running=false,demo=false,guided=false,level=2,last=0,hits=0,score=[],intervals=[],muted=false,stream=null,prev=null,sense=1,show=true,trail=[],motion=null,notice,origin=0,best={},historyList=[],ending=false,started=0
try{best=JSON.parse(localStorage.maestroBest||'{}');historyList=JSON.parse(localStorage.maestroHistory||'[]')}catch{}
const canvas=$('pad'),ctx=canvas.getContext('2d'),modal=$('modal')
let W,H,R,cx,cy,pts=[]
function size(){
 W=canvas.clientWidth;H=canvas.clientHeight;let d=Math.min(devicePixelRatio,2);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0)
 R=Math.min((H-155)/2.35,W*.30,175);cx=W/2;cy=H/2-4
 pts=({2:[[0,1],[0,-1]],3:[[-.35,1],[1,.25],[0,-1]],4:[[0,1],[-1.02,.21],[1.02,.21],[0,-1]]})[meter].map(([x,y])=>[cx+x*R,cy+y*R])
}
new ResizeObserver(size).observe(canvas);size()
function toast(s){$('message').textContent=s;clearTimeout(notice);notice=setTimeout(()=>$('message').textContent='',4200)}
function openPanel(title,html){
 if(running&&title!=='Mesa de som'){if(demo)reset();else pause()}
 modal.innerHTML='<button class=close aria-label="Fechar" onclick="modal.close()">'+icon('x')+'</button><h2 id=modalTitle>'+title+'</h2>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
 modal.querySelector('.close').focus()
}
function option(a,b,fn,on=false){return '<button class="option '+(on?'on':'')+'" onclick="'+fn+'"><span>'+a+'<small>'+b+'</small></span></button>'}
function library(){openPanel('Repertório',pieces.map(([a,b],i)=>option(a,b,'selectPiece('+i+')',i===piece)).join('')+option('Coral SATB','Soprano, contralto, tenor e baixo','voicePanel()')+'<p>Use uma gravação ou até oito faixas sincronizadas, uma por naipe. Para coral com vozes, carregue as gravações do seu grupo.</p><input type=file id=files multiple accept="audio/*"><div class=flex>BPM da gravação<input type=number id=base min=35 max=220 value=90></div><button class=gold onclick="importAudio()">Usar minhas faixas</button>')}
function importAudio(){let arr=[...$('files').files],base=+$('base').value;if(!arr.length||arr.length>8||base<35||base>220){openPanel('Importação','<p>Escolha de 1 a 8 arquivos de áudio e informe o andamento entre 35 e 220 BPM.</p>'+option('Voltar','Repertório','library()'));return}
 reset();files.forEach(f=>URL.revokeObjectURL(f.url));files=arr.map(f=>({url:URL.createObjectURL(f),name:f.name}));pieces[3]=['Meu ensemble',arr.length+' faixa(s) locais',base];selectPiece(3)}
function selectPiece(i){
 reset();piece=i
 tracks.forEach(t=>{t.a.removeAttribute('src');t.a.load()})
 tracks=(i===3?files:[{url:i+'.mp3',name:pieces[i][1]}]).map(f=>{
  const a=new Audio(f.url)
  a.loop=true;a.preload='auto';a.preservesPitch=true
  a.onerror=()=>{if(tracks.some(t=>t.a===a)){pause();toast('Falha ao abrir a faixa. Experimente MP3 ou WAV.')}}
  return {a,name:f.name,gain:1,solo:false}
 })
 const [first,...rest]=pieces[i][0].split(' ')
 const second=document.createElement('i')
 second.textContent=rest.join(' ')
 $('title').replaceChildren(first+' ',second)
 $('subtitle').textContent=pieces[i][1]
 modal.close();sound()
}
function sound(){
 let solo=tracks.some(t=>t.solo);tracks.forEach(t=>{t.a.volume=muted||solo&&!t.solo?0:t.gain*dynamic*$('vol').value/100;t.a.playbackRate=clamp(bpm/pieces[piece][2],.35,3)})
 $('mute').innerHTML=icon(muted||!+$('vol').value?'off':'volume')
}
function silence(){muted=!muted;sound()}
function mixer(){openPanel('Mesa de som','<p>O gesto controla a intensidade geral. Use Solo para destacar um ou mais naipes.</p>'+tracks.map((t,i)=>'<div style="overflow-wrap:anywhere" id="track'+i+'"></div><div class=flex><input type=range aria-label="Ganho" value="'+t.gain*100+'" oninput="tracks['+i+'].gain=value/100;sound()"><button class="glass '+(t.solo?'on':'')+'" onclick="tracks['+i+'].solo=!tracks['+i+'].solo;sound();mixer()">Solo</button></div>').join('')+option('Carregar faixas','Repertório e naipes','library()'));tracks.forEach((t,i)=>$('track'+i).textContent=t.name)}
function help(){openPanel('Como reger','<ol><li>Escolha o conjunto pelo título da obra. Veja a <b>Demonstração</b> para aprender o percurso.</li><li>Ative a câmera, fique de frente para uma parede lisa e mova uma mão bem iluminada. Aguarde o modelo, clique em Calibrar e desenhe um retângulo com a mão dominante aberta. A engrenagem permite escolher a mão esquerda. No modo simples, mantenha o tronco parado. Também pode arrastar o dedo ou mover o mouse sobre o palco.</li><li>Pressione <b>Iniciar regência</b>. Desça até o 1 e passe pelos outros números na ordem. Volte ao 1 para iniciar outro compasso. A tecla Espaço também marca pulsos.</li><li>Gestos mais rápidos aceleram a música. Amplie o movimento para tocar mais forte. Pare para suspender o som.</li><li>Com duas mãos, erga a mão auxiliar para aumentar o volume e abaixe para reduzir. Feche-a para cortar e abra para retomar. Com várias faixas, faça pinça por 0,4 s na altura do naipe (primeiro no alto, último embaixo) para alterná-lo no próximo pulso.</li><li>No modo guiado, acompanhe o anel que se fecha sobre cada alvo. A pontuação mede o intervalo entre gestos. Os últimos níveis também avaliam a dinâmica.</li></ol><p>Atalhos ao reger com várias faixas: teclas 1 a 8 alternam a entrada de cada naipe. Esc pausa o ensaio.</p>')}
function pattern(){openPanel('Compasso',[2,3,4].map(m=>option(m+'/4 · '+['Binário','Ternário','Quaternário'][m-2],['Baixo, cima','Baixo, direita, cima','Baixo, esquerda, direita, cima'][m-2],'changeMeter('+m+')',meter===m)).join('')+'<p>A escolha altera o exercício gestual. O compasso da gravação permanece o original.</p>')}
function changeMeter(m){mode(0);meter=m;size();reset();modal.close()}
function journey(){openPanel('Jornada de regência',levels.map(([name,m,t,n,min],i)=>option((i+1)+' · '+name+'　'+(best[i]>=min?'✓ '+best[i]+'%':''),m+'/4 · '+t+' BPM · '+n+' pulsos · meta '+min+'%','lesson('+i+')',guided&&level===i)).join(''))}
function lesson(i){level=i;guided=true;meter=levels[i][1];target=levels[i][2];modal.close();size();reset()}
function mode(g){if(g){journey();return}guided=false;reset()}
function finish(){pause();let p=Math.round(score.reduce((a,b)=>a+b,0)/score.length),[name,m,t,n,min]=levels[level],pass=p>=min
 best[level]=Math.max(p,best[level]||0);historyList.unshift({name,p,date:new Date().toLocaleDateString('pt-BR'),b:intervals.length?Math.round(60000/(intervals.reduce((a,b)=>a+b,0)/intervals.length)):0,n,samples});historyList=historyList.slice(0,50)
 try{localStorage.maestroHistory=JSON.stringify(historyList);localStorage.maestroBest=JSON.stringify(best)}catch{}
 openPanel(pass?'Nível concluído':'Continue praticando','<span class=number>'+p+'%</span><p>'+name+' · Meta de '+min+'%<br>Média de '+historyList[0].b+' BPM para um alvo de '+t+' BPM.</p>'+option('Análise do ensaio','Regularidade, dinâmica e precisão','report(0)')+option('Repetir exercício','Tente superar sua precisão','lesson('+level+')')+(pass&&level<5?'<button class=gold onclick="lesson('+(level+1)+')">Próximo nível</button>':''));ending=true}
function tempo(n){if(guided){toast('Na Jornada, o andamento é definido pelo nível.');return}target=clamp(target+n,45,180);bpm=target;sound();read()}
function read(){
 $('bpm').textContent=Math.round(bpm);$('tempoName').textContent=(bpm<60?'Largo':bpm<76?'Adagio':bpm<108?'Andante':bpm<120?'Moderato':bpm<156?'Allegro':'Presto')+(guided?' · alvo '+target:'')
 let k=clamp(Math.floor(dynamic*6),0,5);$('dyn').textContent=['pp','p','mp','mf','f','ff'][k];$('dynName').textContent=['Pianíssimo','Piano','Mezzo piano','Mezzo forte','Forte','Fortíssimo'][k]
 $('bars').innerHTML=Array.from({length:32},(_,i)=>'<i class="'+(i<32*dynamic?'fill':'')+'" style="height:'+(6+i*.6)+'px"></i>').join('')
 $('beats').innerHTML=pts.map((_,i)=>'<span class="'+(i===(hits?hits-1:0)%meter?'lit':'')+'"></span>').join('')
 $('status').textContent=demo?'Demonstração':guided?'Nível '+(level+1)+' · '+hits+'/'+levels[level][3]:hits===1?'1 pulso':hits?hits+' pulsos':'Ensaio livre'
 $('time').style.width=guided&&!demo?100*hits/levels[level][3]+'%':'0'
}
function controls(){
 $('free').setAttribute('aria-pressed',!guided)
 $('learn').setAttribute('aria-pressed',guided)
 $('demo').setAttribute('aria-pressed',demo)
 $('pointer').setAttribute('aria-pressed',!stream)
 document.querySelectorAll('.step').forEach(button=>button.disabled=guided)
 $('free').classList.toggle('on',!guided);$('learn').classList.toggle('on',guided);$('pointer').classList.toggle('on',!stream)
 $('meter').dataset.meter=meter+'/4';$('meter').innerHTML=meter+'/4　'+['Binário','Ternário','Quaternário'][meter-2]+icon('down')
 $('go').innerHTML=icon(running?'pause':'play')+(running?'Pausar':hits&&!ending?'Continuar':'Iniciar regência')
 $('demo').classList.toggle('on',demo)
 $('tip').textContent=demo?'Observe o percurso da batuta':running?'Marque o tempo '+(hits%meter+1):guided?levels[level][0]+' · '+target+' BPM':'Siga os pontos para reger'
 read()
}
function pause(){running=false;tracks.forEach(t=>t.a.pause());last=0;motion=null;controls()}
function reset(){samples=[];prepared=measuring=null;cut=false;pause();tracks.forEach(t=>{t.a.currentTime=0});hits=0;demo=ending=false;dynamic=.63;bpm=target;score=[];intervals=[];trail=[];sound();controls()}
function play(){tracks.forEach(t=>{if(t.a.paused)t.a.play().catch(e=>{if(e.name!=='AbortError'){pause();toast('Não foi possível reproduzir o áudio. Verifique o arquivo.')}})})}
function toggle(){if(measuring)return;if(running){pause();if(demo)reset();return}if(ending)reset();running=true;started=performance.now();controls();tracks.forEach(t=>{t.a.play().catch(()=>{});t.a.pause()})}
function demonstrate(){if(demo){reset();return}reset();running=demo=true;origin=performance.now();controls();beat(origin,.65)}
function beat(now,amp){
 if(cut||measuring)return
 let dt=last?now-last:0;if(dt&&dt<240)return
 if(dt&&!demo){let instant=clamp(60000/dt,45,180);bpm=intervals.length?.35*bpm+.65*instant:instant;intervals.push(dt);if(intervals.length>100)intervals.shift()}
 if(!demo)applyCue()
 dynamic=clamp(!demo&&expression!==null?expression:amp,.09,1);sound();play()
 if(!demo&&guided)samples.push({dt:Math.round(dt),amp:+dynamic.toFixed(3)})
 if(guided&&!demo&&hits&&!dt)score.push(0);if(guided&&!demo&&dt){let accuracy=Math.max(0,100-Math.abs(dt*target/60000-1)*(175+level*30));if(level>3)accuracy=accuracy*.75+25*Number(hits%(meter*2)<meter?dynamic<.55:dynamic>=.55);score.push(accuracy)}
 hits++;last=now;read()
 if(guided&&!demo&&hits>=levels[level][3]){finish();controls();return}
 if(!demo)$('tip').textContent=(guided&&score.length?Math.round(score.at(-1))+'%  ·  ':'')+'Tempo '+(hits%meter+1)+(guided&&level>=4?(hits%(2*meter)<meter?' · suave':' · forte'):'')
}
function move(x,y,now){
 if(demo)return
 trail.push({x,y,t:now})
 if(!running||modal.open)return
 if(!motion)motion={x,y,max:0}
 let [tx,ty]=pts[hits%meter],dist=Math.hypot(x-tx,y-ty)
 motion.max=Math.max(motion.max,Math.hypot(x-motion.x,y-motion.y))
 if(dist<R*(stream?.48:.32)&&(!last||motion.max>R*.52)&&(!last||now-last>245)){
 let strength=motion.max/(R*2.2);beat(now,motion.max?strength:.6);motion={x,y,max:0}
 }
}
canvas.onpointermove=e=>{if(!stream){let r=canvas.getBoundingClientRect();move(e.clientX-r.left,e.clientY-r.top,performance.now())}}
canvas.onpointerdown=canvas.onpointermove
document.addEventListener('keydown',e=>{
 if(modal.open||e.repeat||e.target.tagName==='INPUT')return
 if(e.code==='Space'&&e.target.tagName==='BUTTON'&&e.target!==$('go'))return
 if(e.code==='Space'){e.preventDefault();if(!running)toggle();if(!demo)beat(performance.now(),e.shiftKey?.88:.48)}
 if(e.key==='Escape'){if(demo)reset();else pause()}
 if(/^[1-8]$/.test(e.key)&&tracks[e.key-1]){let t=tracks[e.key-1];t.gain=t.gain?0:1;sound();toast(t.name+(t.gain?' · entrada':' · silêncio'))}
})
const mini=document.createElement('canvas'),v=$('preview');mini.width=96;mini.height=72;const mc=mini.getContext('2d',{willReadFrequently:true})
let check=0,point=null
function mouseMode(){stopHands();if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;v.srcObject=null;v.hidden=true;point=prev=null;$('cam').innerHTML=icon('cam')+'Ativar câmera';$('cam').classList.remove('on');controls()}
async function camera(){
 if(stream){mouseMode();return}
 $('cam').disabled=true
 try{
 stream=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480,facingMode:'user'},audio:false});v.srcObject=stream;v.hidden=false;await v.play();$('cam').innerHTML='<span class="dot live"></span>'+icon('cam')+'Câmera ativa';$('cam').classList.add('on');controls();toast('Mova uma mão de cada vez. Ajuste a sensibilidade na engrenagem.')
 stream.getVideoTracks()[0].onended=mouseMode;startHands()
 }catch{mouseMode();toast('Câmera indisponível. Confira a permissão no navegador ou use o mouse.')}finally{$('cam').disabled=false}
}
function capture(now){
 if(!stream||v.readyState<2||now-check<32)return;check=now
 mc.drawImage(v,0,0,96,72);let pixels=mc.getImageData(0,0,96,72).data
 if(prev){
 let cells=new Float32Array(192),max=0,id=0
 for(let i=0;i<6912;i++){
 let j=i*4,d=Math.abs(pixels[j]-prev[j])+Math.abs(pixels[j+1]-prev[j+1])+Math.abs(pixels[j+2]-prev[j+2]);if(d<85/sense)continue
 let idx=Math.floor(i%96/6)+Math.floor(i/576)*16;cells[idx]+=Math.min(200,d);if(cells[idx]>max){max=cells[idx];id=idx}
 }
 if(max>500/sense){
 let sx=0,sy=0,s=0
 cells.forEach((a,i)=>{if(Math.abs(i%16-id%16)<=2&&Math.abs((i>>4)-(id>>4))<=2){sx+=a*(i%16+.5);sy+=a*((i>>4)+.5);s+=a}})
 let x=cx+(8-sx/s)*R*.25*sense,y=cy+(sy/s-6)*R*.31*sense
 if(point&&now-point.t<160){x=x*.65+point.x*.35;y=y*.65+point.y*.35}point={x,y,t:now};move(x,y,now)
 }
 }prev=pixels
}
function circle(x,y,r,color,fill=true,line=1,end=2*Math.PI){ctx.beginPath();ctx.arc(x,y,r,-Math.PI/2,end-Math.PI/2);if(fill){ctx.fillStyle=color;ctx.fill()}else{ctx.strokeStyle=color;ctx.lineWidth=line;ctx.stroke()}}
function curve(i,f){let [x,y]=pts[i],[u,v]=pts[(i+1)%meter],b=Math.sin(Math.PI*f)*R;return [x+(u-x)*f+(meter===2?(i?-.18:.18):i===meter-1?.06:0)*b,y+(v-y)*f+(i===meter-1?0:i===0?-.25:.19)*b]}
function frame(now){
 if(scanMode==='hands')scan(now);else if(scanMode==='motion')capture(now);ctx.clearRect(0,0,W,H)
 let at=hits%meter,elapsed=now-last,period=60000/target
 if(demo&&running){
 if(elapsed>=period){beat(now,.58+.19*Math.sin(hits*.8));elapsed=0;at=hits%meter}
 let [x,y]=curve((hits-1)%meter,elapsed/period);trail.push({x,y,t:now})
 }else if(running&&last&&elapsed>Math.max(1650,period*2.2)){tracks.forEach(t=>t.a.pause());$('tip').textContent='Som suspenso · marque o '+(at+1)+' para voltar'}
 if(running&&!cut&&tracks.length>1){let a=tracks[0].a;for(let t of tracks.slice(1))if(t.a.duration&&Math.abs(t.a.currentTime-a.currentTime%t.a.duration)>.12)t.a.currentTime=a.currentTime%t.a.duration}
 let rad=W<701?15:18
 if(show||guided||demo){
 ctx.save();ctx.shadowColor='#070916';ctx.shadowBlur=6
 for(let i=0;i<meter;i++){
 ctx.beginPath();for(let k=0;k<=40;k++){let [x,y]=curve(i,k/40);ctx.lineTo(x,y)}
 ctx.strokeStyle='rgba(255,229,179,.85)';ctx.lineWidth=1.65;ctx.setLineDash([5,5]);ctx.stroke();ctx.setLineDash([])
 let [x,y]=curve(i,.56),[x1,y1]=curve(i,.55);ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(y-y1,x-x1));ctx.beginPath();ctx.moveTo(-6,-5);ctx.lineTo(1,0);ctx.lineTo(-6,5);ctx.lineWidth=2.2;ctx.strokeStyle='#ffe3a8';ctx.stroke();ctx.restore()
 }
 pts.forEach(([x,y],i)=>{let active=i===at;ctx.shadowBlur=active?23:6;ctx.shadowColor=active?'#ffbe52':'#000'
 if(active){circle(x,y,rad+7,'#ffdd95aa',false,1.5);if(guided&&running&&!reduced.matches)circle(x,y,rad+7+22*(1-((now-(last||started))%period)/period),'#fff5ce',false,2)}
 circle(x,y,rad,active?'#ffda91':'#0b1326ee');circle(x,y,rad,'#ffdfaa',false,1.6);ctx.shadowBlur=0;ctx.fillStyle=active?'#251a0c':'#ffe3ab';ctx.font='bold '+(rad+1)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(i+1,x,y+1)})
 ctx.restore()
 }
 trail=trail.filter(p=>now-p.t<320)
 if(reduced.matches)trail=trail.slice(-1)
 ctx.save();ctx.shadowBlur=reduced.matches?0:15;ctx.shadowColor='#ffda85'
 trail.forEach((p,i)=>{let a=1-(now-p.t)/320;circle(p.x,p.y,i===trail.length-1?7:4*a,'rgba(255,246,202,'+a+')')});ctx.restore()
 requestAnimationFrame(frame)
}
async function full(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('Tela cheia indisponível neste navegador.')}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(demo)reset();else pause();if(stream)mouseMode()}})
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
window.addEventListener('DOMContentLoaded',()=>{selectPiece(0);requestAnimationFrame(frame)})
