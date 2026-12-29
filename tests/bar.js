import * as T from '../web/vendor/three.module.min.js'
import {bartender} from '../web/bar.js'
import assert from 'node:assert/strict'
const world=new T.Group()
const update=bartender(world,new T.BoxGeometry(),new T.CylinderGeometry(),new T.MeshBasicMaterial(),3.36)
const matrix=new T.Matrix4()
let served=false,poured=false
for(let frame=0;frame<=1320;frame++){
 update(frame*1000/120,false)
 for(const mesh of world.children){
   assert(mesh.count<=mesh.instanceMatrix.count)
   for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix)
     assert(matrix.elements.every(Number.isFinite))
   }
 }
 const rounds=world.children[1]
 const cyl=i=>{rounds.getMatrixAt(i,matrix);return matrix.elements.slice(12,15)}
 const [x,y,z]=cyl(1)
 assert(Math.abs(y-.159-1.167)<.0001)
 assert(z>=.721+.02&&z<=1.318-.135)
 if(z>1.1)served=true
 if(rounds.count===12){
   const [sx,sy,sz]=cyl(rounds.count-1)
   assert(Math.hypot(sx-x,sz-z)<.02&&sy>y)
   poured=true
 }
}
assert(served&&poured)
console.log('Barista: 1321 frames, pour and serve verified')
