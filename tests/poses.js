import * as T from '../web/vendor/three.module.min.js'
import {drinks} from '../web/bar.js'
import {leisure} from '../web/leisure.js'
import assert from 'node:assert/strict'
const world=new T.Group(),unit=new T.BoxGeometry(),vec=T.Vector3
const update=leisure(world,unit,unit,new T.MeshBasicMaterial(),[],0)
const failures={},axis=[new vec(1,0,0),new vec(0,1,0),new vec(0,0,1)]
function box(x,y,z,w,h,d){return {c:new vec(x,y,z),axes:axis,size:[w/2,h/2,d/2]}}
const span=(b,n)=>b.axes.reduce((s,v,k)=>s+Math.abs(n.dot(v))*b.size[k],0)
function hit(a,b,name){
 const delta=a.c.clone().sub(b.c)

 let min=Infinity
 function free(n){
   const overlap=span(a,n)+span(b,n)-Math.abs(delta.dot(n))
   min=Math.min(min,overlap);return overlap<.00001
 }
 if(a.axes.some(free)||b.axes.some(free))return
 for(const u of a.axes)for(const v of b.axes){
   const n=new vec().crossVectors(u,v)
   if(n.lengthSq()>1e-9&&free(n.normalize()))return
 }
 failures[name]=Math.max(failures[name]||0,Math.ceil(min*1000))
}
const head=box(0,1.65,.02,.65,.62,.61),body=box(0,1.07,0,.68,.67,.43)
function read(mesh,i){
 const m=new T.Matrix4();mesh.getMatrixAt(i,m)
 const axes=axis.map((_,j)=>new vec().setFromMatrixColumn(m,j))
 const size=axes.map(v=>v.length()/2)
 return {c:new vec().setFromMatrixPosition(m),size,axes:axes.map(v=>v.normalize())}
}
const kinds={coffee:[0,1,2,3,7,8,9],executive:[13],quiet:[40,41,42],game:[4,5,6,17],reading:[32,33,34,35,36,37],dining:[20,21,22,23,24,25,26,27],gym:[10,11,12,16],running:[14,15],pool:[30,31,38,39]}
let samples=0
for(const [kind,seats] of Object.entries(kinds))for(const i of seats){
 const guest={a:{color:'#348967',seed:0},x:0,y:0,z:0,i,angle:0,[kind]:true}
 const other={...guest,i:i^1}
 for(let frame=-1;frame<660;frame++){
   update(kind==='pool'?[guest,other]:[guest],frame*1000/60,frame<0)
   samples++
   const mesh=world.children[0]
   const b=Array.from({length:mesh.count},(_,j)=>read(mesh,j))
   const shooting=guest.pool&&Math.abs(b[8].size[2]-.935)<.001
   const arms=guest.running?[10,18]:guest.gym?[0,9]:guest.reading?[0,10]:guest.coffee?[0,7]:[0,4]
   for(const j of arms){
     const [upper,sleeve,wrist,palm]=b.slice(j,j+4)
     const check=(a,c,n)=>hit(a,c,kind+j+" "+n)
     check(sleeve,palm,'cuff')
     for(const [idx,item] of [sleeve,wrist,palm].entries()){
       check(item,body,'torso '+idx)
       check(item,head,'face '+idx)
       for(const side of [-1,1]){
         check(item,box(.36*side,1.67,.03,.13,.29,.27),'headphones '+idx)
         if(guest.dining||guest.gym||guest.quiet||guest.reading||guest.coffee||guest.game||guest.executive)check(item,box(.19*side,.84,.285,.28,.23,.615),'lap '+idx)
       }
       if(guest.pool)check(item,box(0,1.11,.79,2.62,.16,.14),'rail '+idx)
       if(guest.game)check(item,box(0,.67,0,1.31,.24,.97),'sofa '+idx)
       if(guest.dining)check(item,box(0,.99,1.46,3.76,.15,1.72),'table '+idx)
       if(guest.quiet||guest.reading)for(const s of [-1,1])check(item,box(.615*s,.775,-.035,.17,.49,1.06),'armrest '+idx)
       if(i<4)check(item,box(0,1.17,.94,1.2,.06,1.2),'coffee table '+idx)
       if(guest.gym)for(const k of [5,7,14,16])check(item,b[k],'weight '+idx)
       if(guest.reading)for(const k of [4,5,14,15,22])check(item,b[k],'book '+idx)
     }
     if(guest.running){
       check(b[j-1],box(0,.004,0,1.27,.012,3.5),'belt')
       check(b[j-3],b[j-1],'sole')
     }
   }
   if(guest.pool){
     hit(b[8],body,'cue torso')
     hit(b[8],box(0,1.11,.79,2.62,.16,.14),'cue rail')
     if(shooting)hit(b[8],head,'cue face')
   }
   if(guest.coffee||guest.executive){
     const mug=read(world.children[4],0)
     hit(mug,head,'mug face')
     hit(mug,b[arms[1]+3],'mug hand')
     if(i<4)hit(b[4],box(0,1.17,.94,1.2,.06,1.2),'phone table')
   }
   if(guest.dining)hit(b[9],head,'spoon face')
   if(guest.reading)for(const k of [4,5,14,15,22])hit(b[k],head,'book face')
   if(guest.gym)for(const k of [5,7,14,16]){
     hit(b[k],head,'weight face')
     hit(b[k],body,'weight torso')
     for(const side of [-1,1])hit(b[k],box(side*.19,.84,.285,.28,.23,.615),'weight knee')
   }
   if(guest.coffee){
     hit(b[4],head,'phone face')
     for(const j of [1,2,3])hit(read(world.children[2],0),b[j],'phone screen '+j)
   }
   if(guest.game)for(const j of [8,9,13])hit(b[j],head,'controller face')
   for(const j of arms.slice(0,1))for(const k of arms.slice(1)){
     for(const l of [0,1,2,3])for(const r of [0,1,2,3])hit(b[j+l],b[k+r],kind+' opposite arms')
   }
   if(guest.game)for(const j of [1,5])hit(b[j],b[8],'controller sleeve')
 }
}
// Check the actual oriented boxes of the seven drinks through every sip.
const center=new T.Vector3(),extent=new T.Vector3(),transform=new T.Matrix4()
for(const m of world.children)m.geometry.computeBoundingBox()
for(const name of Object.keys(drinks))for(const i of name==='喝咖啡'?[0,1,7,13,20]:name==='喝茶'?[0,1,2,3,7,8,9,20]:[20]){
 const guest={a:{color:'#348967',seed:0,activity:name},x:0,y:0,z:0,i,angle:0,dining:i===20,executive:i===13}
 const table=i===20?box(0,.99,1.46,3.76,.15,1.72):i<4?box(0,1.17,.94,1.2,.06,1.2):null
 for(let frame=0;frame<505;frame++){
   update([guest],frame*1000/60,false)
   const b=Array.from({length:world.children[0].count},(_,j)=>read(world.children[0],j))
   const palm=(i===13?4:7)+3
   for(let j=palm-2;j<b.length;j++){
     hit(head,b[j],name+' fingers/head '+j)
     if(table)hit(table,b[j],name+' arm/table '+j)
     for(let k=0;k<(i===13?4:7);k++)hit(b[k],b[j],name+' arms '+k+'/'+j)
   }
   for(const [n,m] of world.children.slice(4).entries()){
     m.geometry.boundingBox.getSize(extent)
     m.geometry.boundingBox.getCenter(center)
     for(let j=0;j<m.count;j++){
       const q=read(m,j)
       m.getMatrixAt(j,transform)
       q.c.copy(center).applyMatrix4(transform)
       q.size=q.size.map((v,k)=>v*extent.getComponent(k))
       const tag=name+' '+n+'-'+j+' '
       hit(q,head,tag+'head')
       hit(q,body,tag+'body')
       if(table)hit(q,table,tag+'table')
       if(i===20)hit(q,box(0,1.098,1.03,.414,.017,.414),tag+'coaster')
       for(let k=0;k<=palm;k++)hit(q,b[k],tag+'arm'+k)
     }
   }
   samples++
 }
}
console.log(samples,failures)
assert.deepEqual(failures,{})
