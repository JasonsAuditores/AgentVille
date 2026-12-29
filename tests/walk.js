import assert from 'node:assert/strict'
import {redirect,shoeLift} from '../web/scene.js'
const tea=[13,-1],east=[13,0],west=[-7,0],top=[-9,4],bottom=[-9,10,-3],library=[10,20,-3],desk=[3,3]
const trip=[tea,east,west,top,bottom,library]
const routes=[[library,bottom,top,west,desk],[tea,east,desk]]
assert.deepEqual(redirect(trip,0,[13,-.5],routes),[[13,-.5],east,desk])
assert.deepEqual(redirect(trip,3,[-9,7,-1.5],routes),[[-9,7,-1.5],top,west,desk])
assert.deepEqual(redirect(trip,4,[1,15,-3],routes),[[1,15,-3],bottom,top,west,desk])
console.log('Mid-route recalls: pantry, stairs and lower floor verified')
assert.deepEqual(redirect(trip,1,[7,0],[[library,bottom,top,west,[3,0],desk]]),[[7,0],[3,0],desk])

for(const scale of [.5,1,1.18])for(const direction of [-1,1])for(let i=0;i<=600;i++){
 const f=i/600,z=4.5+5*f
 for(const stairs of [false,true])for(const side of [-1,1]){
   const step=Math.sin(f*12*Math.PI),a=side*step*(stairs?.34:.56)
   const y=(stairs?-3.36*f:0)+Math.abs(step)*.063
   const lift=shoeLift(a,scale,y,z,direction,stairs)
   for(const dy of [-.85,-.67])for(const dz of [-.13,.27]){
     const foot=z+scale*direction*(dy*Math.sin(a)+dz*Math.cos(a))
     const level=stairs?-.28*Math.max(0,Math.min(12,Math.floor((foot-4.51)*12/5)+1))+.018:0
     assert.ok(y+scale*(.87+lift+dy*Math.cos(a)-dz*Math.sin(a))>=level-1e-6)
   }
 }
}
