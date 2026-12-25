const test=require('node:test')
const assert=require('node:assert/strict')
const {calibrate,describe,analyze,validate}=require('../dist/gestures.js')
test('recusa calibração sem movimento',()=>{
 assert.equal(calibrate(Array(50).fill({x:.45,y:.52})),null)
})
test('calibração descarta os extremos',()=>{
 let points=Array.from({length:100},(_,i)=>({x:i%2?.7:.3,y:i%3?.8:.2}))
 let c=calibrate([...points,{x:1,y:1}])
 assert.equal(c.x,.5);assert.equal(c.y,.5)
})
test('espelha a posição e detecta o punho',()=>{
 let hand=Array.from({length:21},()=>({x:.25,y:.45}));hand[0].y=.8
 for(const i of [8,12,16,20])hand[i].y=.7
 const r=describe(hand,'Left');assert.equal(r.side,'R');assert.equal(r.x,.75);assert.ok(r.closed)
 for(const i of [8,12,16,20])hand[i].y=.2
 assert.ok(!describe(hand,'Left').closed)
})
test('mede intervalos e identifica atrasos',()=>{
 let s=[0,500,500,500].map(dt=>({dt,amp:.5}));let a=analyze(s,120)
 assert.equal(a.bpm,120);assert.equal(a.error,0);assert.equal(a.regularity,100)
 s[2].dt=750;a=analyze(s,120);assert.equal(a.worst,3);assert.equal(a.late,true)
})
test('aceita o histórico anterior e rejeita valores inválidos',()=>{
 const l=[['Pulso',2,90,12]],s={name:'Pulso',p:95,b:89,n:12,date:'24/12/2026'}
 const read=x=>validate({schema:1,sessions:[x]},l)
 assert.equal(read(s)[0].samples.length,0)
 for(const x of [{p:110},{date:'<script>'},{name:'<img>'},{samples:[{amp:99,dt:5}]}])assert.throws(()=>read({...s,...x}))
})
