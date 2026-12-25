function voicePanel(){
 openPanel('Coral · SATB','<p>Selecione quatro gravações do mesmo arranjo, alinhadas no início e com a mesma duração. Os arquivos ficam neste dispositivo.</p>'+['Soprano','Contralto','Tenor','Baixo'].map((name,i)=>'<label for="voice'+i+'">'+name+'</label><input type=file accept="audio/*" id=voice'+i+'>').join('')+'<div class=flex>BPM original<input id=base type=number min=35 max=220 value=90></div><p id=error></p><button class=gold onclick="voices()">Ensaiar com o coral</button>')
}
function voices(){
 const names=['Soprano','Contralto','Tenor','Baixo'],arr=names.map((_,i)=>$('voice'+i).files[0]),base=+$('base').value
 if(arr.some(f=>!f)||base<35||base>220){$('error').textContent='Carregue os quatro naipes e confira o BPM (35–220).';return}
 reset();files.forEach(f=>URL.revokeObjectURL(f.url));files=arr.map((f,i)=>({name:names[i],url:URL.createObjectURL(f)}));pieces[3]=['Coral SATB','Quatro vozes · ensaio local',base];selectPiece(3);mixer()
}
function report(i){
 const r=historyList[i],l=levels.find(l=>l[0]===r.name),a=MaestroCore.analyze(r.samples||[],l[2])
 const graph=(r.samples||[]).map((s,j)=>'<i title="Pulso '+(j+1)+' · '+Math.round(s.amp*100)+'%" style="height:'+Math.max(3,100*s.amp)+'%"></i>').join('')
 openPanel(r.name,'<span class=number>'+r.p+'%</span>　'+r.date+'<p>'+r.b+' BPM · alvo '+l[2]+' BPM · '+r.n+' pulsos</p>'+(a?'<div class=metrics><div>'+a.regularity+'%<small>Regularidade</small></div><div>'+a.error+' ms<small>Erro médio</small></div></div><h3>Dinâmica por pulso</h3><div class=graph>'+graph+'</div><p>'+(a.error<40?'O ritmo ficou próximo do alvo. Experimente repetir sem o guia visual.':'Treine a passagem para o pulso '+a.worst+'. Foi o ponto de maior desvio. A entrada veio '+(a.late?'depois':'antes')+' do tempo esperado.')+'</p>':'')+option('Voltar ao histórico','Sessões salvas neste navegador','stats()')+'<button class=gold onclick="lesson('+levels.indexOf(l)+')">Treinar novamente</button>')
}
function stats(){
 openPanel('Desempenho','<p>'+levels.filter((l,i)=>best[i]>=l[4]).length+' de 6 níveis concluídos · últimas 50 sessões</p><div class=flex><button class=glass onclick="saveProgress()">Exportar progresso</button><button class=glass onclick="restorePanel()">Importar</button></div>'+(historyList.length?historyList.map((r,i)=>option(r.name+' · '+r.p+'%',r.date+' · '+r.b+' BPM · '+r.n+' pulsos','report('+i+')')).join(''):option('Comece sua jornada','Conclua um exercício para ver seu resultado.','journey()')))
}
function saveProgress(){
 const blob=new Blob([JSON.stringify({schema:1,sessions:historyList,best})],{type:'application/json'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='maestro-progresso.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function restorePanel(){
 openPanel('Importar progresso','<p>Escolha um JSON exportado pelo Maestro. Os resultados serão combinados, mantendo os melhores registros e até 50 sessões.</p><input id=backup type=file accept=".json"><p id=error></p><button class=gold onclick="restoreProgress()">Combinar resultados</button>')
}
async function restoreProgress(){
 try{
 const f=$('backup').files[0];if(!f||f.size>600000)throw Error()
 const data=JSON.parse(await f.text()),rows=MaestroCore.validate(data,levels)
 const merged=new Map([...historyList,...rows].map(r=>[JSON.stringify([r.name,r.date,r.b,r.p,r.samples]),r]))
 const dateKey=r=>r.date.split('/').reverse().join('')
 historyList=[...merged.values()].sort((a,b)=>dateKey(b).localeCompare(dateKey(a))).slice(0,50)
 for(const [i,l] of levels.entries()){
 const p=data.best?.[i]
 best[i]=Math.max(best[i]||0,...rows.filter(r=>r.name===l[0]).map(r=>r.p),Number.isInteger(p)&&p>=0&&p<=100?p:0)
 }
 localStorage.maestroHistory=JSON.stringify(historyList);localStorage.maestroBest=JSON.stringify(best);stats()
 }catch{if($('error'))$('error').textContent='Não foi possível importar. Confira o arquivo e o armazenamento do navegador.'}
}
function settings(){
 openPanel('Configurações','<p>Rastreamento · '+phaseLabel[scanMode]+'</p><div class=flex>Mão que marca o pulso<select onchange="selectLeader(value)"><option value=R '+(leader==='R'?'selected':'')+'>Direita</option><option value=L '+(leader==='L'?'selected':'')+'>Esquerda</option></select></div><div class=flex>Sensibilidade<input type=range min=5 max=22 value="'+sense*10+'" oninput="sense=value/10;remember()"></div><div class=flex>Mostrar percurso<input type=checkbox '+(show?'checked':'')+' onchange="show=checked"></div><div class=flex>Prévia da câmera<input type=checkbox '+(!v.hidden?'checked':'')+' onchange="v.hidden=!stream||!checked"></div>'+(scanMode==='hands'?option('Calibrar alcance','Desenhe um retângulo por 5 segundos','calibrate()'):'')+option('Guia de gestos','Pulso, dinâmica, cortes e naipes','help()')+option('Diagnóstico local','Teste o modelo sem ligar a câmera','diagnose()')+'<p id=diagnosis></p><small>MAESTRO 1.5 · Câmera e arquivos de ensaio processados localmente.</small>')
}
async function diagnose(){
 const line=$('diagnosis');line.textContent='Verificando o modelo de mãos…'
 try{await loadVision();line.textContent='Modelo pronto. Ative a câmera no palco para testar seus gestos.'}
 catch(e){loadingTracker=null;line.textContent='Modelo indisponível. Movimento simples habilitado. '+e.message.slice(0,100)}
}
