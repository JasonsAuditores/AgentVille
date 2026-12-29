import assert from 'node:assert/strict'
import * as T from '../web/vendor/three.module.min.js'
import {leisure} from '../web/leisure.js'
const world=new T.Group(),box=new T.BoxGeometry()
const animate=leisure(world,box,box,new T.MeshBasicMaterial(),[],0)
const guest={desk:new T.Matrix4(),a:{seed:0,color:'#16834b'}}
const boxes=world.children[0]
function part(i){
 const m=new T.Matrix4()
 boxes.getMatrixAt(i,m)
 return {center:new T.Vector3().setFromMatrixPosition(m),
   axes:[0,1,2].map(j=>new T.Vector3().setFromMatrixColumn(m,j))}
}
function span(b,n){return .5*b.axes.reduce((s,v)=>s+Math.abs(n.dot(v)),0)}
for(let frame=-1;frame<2400;frame++){
 animate([guest],Math.max(0,frame)*1000/120,frame<0,'deskView')
 for(const i of [3,9]){
   const sleeve=part(i),wrist=part(i+1),hand=part(i+2)
   const n=sleeve.axes[1].clone().normalize()
   const gap=hand.center.clone().sub(sleeve.center).dot(n)-span(sleeve,n)-span(hand,n)
   assert.ok(gap>.007 && gap<.009)
   const inside=p=>wrist.axes.every(v=>Math.abs(p.clone().sub(wrist.center).dot(v))<=.5*v.lengthSq()+1e-6)
   assert.ok(inside(hand.center))
   assert.ok(inside(sleeve.center.clone().addScaledVector(sleeve.axes[1],.5)))
 }
}
console.log('4802 wrist poses OK')
