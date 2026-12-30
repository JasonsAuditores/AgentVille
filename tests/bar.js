import * as T from '../web/vendor/three.module.min.js'
import {bartender,drinks} from '../web/bar.js'
import assert from 'node:assert/strict'
const world=new T.Group()
const update=bartender(world,new T.BoxGeometry(),new T.CylinderGeometry(),new T.MeshBasicMaterial(),3.36)
const matrix=new T.Matrix4(),point=new T.Vector3(),bounds=new T.Box3()
const hat=world.children.find(m=>m.isGroup)
const batch=world.children.filter(m=>m.isInstancedMesh)
assert(hat && hat.children.length===7)
const hatBounds=new T.Box3()
for(const m of batch)m.geometry.computeBoundingBox()
function at(m,i){
 m.getMatrixAt(i,matrix)
 return point.setFromMatrixPosition(matrix).clone()
}
function shape(m,i){
 m.getMatrixAt(i,matrix)
 return new T.Box3().copy(m.geometry.boundingBox).applyMatrix4(matrix)
}
const names=Object.keys(drinks)
let samples=0
for(const [k,name] of names.entries()){
 let served=false,poured=false
 for(let frame=0;frame<1320;frame++){
   update(k*11000+frame*1000/120,false,names)
   samples++
   for(const m of batch){
     assert(m.count<=m.instanceMatrix.count)
     for(let i=0;i<m.count;i++){
       m.getMatrixAt(i,matrix)
       assert(matrix.elements.every(Number.isFinite))
     }
   }
   world.updateMatrixWorld()
   const brim=hatBounds.setFromObject(hat,true).min.y
   for(const [idx,first] of [[0,7],[1,5],[2,14]]){
     const mesh=batch[idx]
     for(let j=first;j<mesh.count;j++){
       const top=shape(mesh,j).max.y+mesh.position.y
       assert(top<brim,name+' hat clearance '+idx+'/'+j+' frame '+frame)
     }
   }
   const tray=at(batch[1],1)
   assert(Math.abs(tray.y-.017-1.167)<.0001)
   assert(tray.z>=.6015+.196&&tray.z<=1.318-.196)
   for(let i=5;i<=30;i++)assert(shape(batch[0],i).min.y>1.1669,name+' hand or tool below stone '+i)
   for(let i=5;i<=7;i++)assert(shape(batch[1],i).min.y>1.1669,name+' pitcher below stone')
   bounds.makeEmpty()
   for(const m of batch.slice(8)){
     assert(m.position.distanceTo(batch[0].position)<1e-6)
     if(drinks[name].hot&&m===batch[14])continue // steam
     for(let i=0;i<m.count;i++)bounds.union(shape(m,i))
   }
   if(!bounds.isEmpty()){
     assert(Math.abs(bounds.min.y-1.202)<.0001)
     for(let i=7;i<17;i++)assert(!shape(batch[0],i).intersectsBox(bounds),name+' tray fingers '+i)
     for(let i=5;i<=7;i++)assert(!shape(batch[1],i).intersectsBox(bounds),name+' pitcher '+i+' '+frame)
     for(let i=21;i<=30;i++)assert(!shape(batch[0],i).intersectsBox(bounds),name+' pitcher hand '+i)
     if(tray.z>1.1)served=true
   }
   if(batch[1].count===11){
     const stream=at(batch[1],10)
     assert(Math.hypot(stream.x-tray.x,stream.z-tray.z)<.002&&stream.y>1.202+drinks[name].h)
     const col=new T.Color()
     batch[1].getColorAt(10,col)
     assert.equal(col.getHexString(),drinks[name].color.slice(1))
     poured=true
   }
 }
 assert(served&&poured)
}
console.log(samples,'Barista frames, hat clearance, seven pours and tray deliveries OK')
