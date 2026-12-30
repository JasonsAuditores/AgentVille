import {bartender} from './bar.js'
import {pads} from './arcade.js'
import {leisure} from './leisure.js'
import * as T from './vendor/three.module.min.js'

// Lowest shoe corner after rotation, in the walker's local frame.
export function shoeLift(angle,scale,height,z,heading,stairs){
 const sin=Math.sin(angle),cos=Math.cos(angle)
 const bottom=height+scale*(.87-.85*cos-.07*sin-.20*Math.abs(sin))
 let floor=0
 if(stairs){
   // The trailing edge can still be over the preceding tread.
   const heel=z+scale*((-.76*sin+.07*cos)*heading-.20*Math.abs(cos)-.09*Math.abs(sin))
   const t=(heel-4.51)*12/5,step=Math.floor(t)
   floor=-.28*T.MathUtils.clamp(step+T.MathUtils.smoothstep(t-step,0,.42),0,12)+.018
 }
 return Math.max(0,(floor-bottom)/scale)
}

const samePlace=(a,b)=>a[0]===b[0]&&a[1]===b[1]&&(a[2]??0)===(b[2]??0)
const lengthOf=path=>path.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-path[i][0],p[1]-path[i][1],(p[2]??0)-(path[i][2]??0)),0)

// Try either direction along the current corridor. Join a desk route at
// a shared waypoint so a recall never cuts through walls or skips stairs.
export function redirect(path,segment,point,routes){
 let best=null,cost=Infinity
 for(const side of [path.slice(0,segment+1).reverse(),path.slice(segment+1)]){
   for(const [i,p] of side.entries())for(const route of routes){
     for(const [j,q] of route.entries()){
       // A desk entrance can lie between two aisle junctions.
       const from=i?side[i-1]:point
       const onAisle=(from[2]??0)===(p[2]??0)&&(p[2]??0)===(q[2]??0)&&
         from[1]===p[1]&&p[1]===q[1]&&(q[0]-from[0])*(q[0]-p[0])<=0
       if(!samePlace(p,q)&&!onAisle)continue
       const candidate=[point,...side.slice(0,i),...route.slice(j)]
       const distance=lengthOf(candidate)
       if(distance<cost){cost=distance;best=candidate}
     }
   }
 }
 return best??[point,...path.slice(segment+1),...routes[0]]
}

export function build(stage,labels,choose,fallback,arcade,showScores,brand){
 const gpu=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})
 const canvas=gpu.domElement
 stage.prepend(canvas)
 const world=new T.Scene(),camera=new T.OrthographicCamera(-12,12,9,-9,.1,110)
 const key=new T.DirectionalLight(0xfff2d9,2.15)
 key.position.set(6,14,6);key.castShadow=true
 Object.assign(key.shadow.camera,{left:-26,right:26,top:23,bottom:-23,near:1,far:45})
 key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0003;key.shadow.normalBias=.022
 const sky=new T.HemisphereLight(0xfffefa,0xdbe1f5,1.92)
 world.add(sky,key)
 const night=matchMedia('(prefers-color-scheme: dark)')
 const lamps=new T.Group()
 for(const [x,y,z,power,range] of [[-1.89,2.95,-3.19,6.8,6],[-3.6,3.8,1.2,10,7],[3.85,3.9,2.2,11,7],[11.3,3.9,1.6,11,7],[17,4,-2.4,22,9],[17,4,5,20,8],[1,1.25,13.1,24,11],[-7,1,14.4,14,7],[15.2,1,13.8,18,9],[5.2,1,20.2,16,9],[-6.2,1,20.4,15,9],[16,1,20.5,14,9]]){
   const lamp=new T.PointLight(0xffc786,power,range,2)
   lamp.position.set(x,y,z)
   lamps.add(lamp)
 }
 world.add(lamps)
 function syncLight(){
   const dim=night.matches
   lamps.visible=dim
   key.color.setHex(dim?0xc0d9ff:0xfff2d9)
   key.intensity=dim ? .58:2.15
   sky.color.setHex(dim?0x9ebdf3:0xfffefa)
   sky.groundColor.setHex(dim?0x7990af:0xdbe1f5)
   sky.intensity=dim ? .74:1.92
   shadow.material.opacity=dim ? .52:.26
   invalidate()
 }
 gpu.shadowMap.enabled=true;gpu.shadowMap.type=T.PCFSoftShadowMap;gpu.shadowMap.autoUpdate=false
 const unit=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,10),leaf=new T.IcosahedronGeometry(1,0)
 const paint=new T.MeshStandardMaterial({roughness:.86,flatShading:true})
 // Shared original finishes. Scale horizontal UVs in room units so the
 // weave and grain keep the same size on a floor, a desk or a rug.
 const sharpness=Math.min(8,gpu.capabilities.getMaxAnisotropy())
 function surfaceMap(source){
   const map=new T.CanvasTexture(source)
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=sharpness
   return map
 }
 const finishes=new Map(),blocks=new Map()
 function finish(kind){
   if(finishes.has(kind))return finishes.get(kind)
   const tile=document.createElement('canvas')
   tile.width=tile.height=512
   const ctx=tile.getContext('2d')
   let seed=417
   const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   ctx.fillStyle='#f7f7f7';ctx.fillRect(0,0,512,512)
   if(kind==='oak'||kind==='plank'){
     const boards=kind==='plank'
     for(let row=0;row<8;row++){
       const y=row*64
       ctx.fillStyle='rgba(79,46,21,'+rand()*(boards?.13:.055)+')'
       ctx.fillRect(0,y,512,64)
       for(let i=0;i<50;i++){
         const base=y+rand()*62,phase=rand()*6
         ctx.strokeStyle=rand()<.4?'#ffffff99':'rgba(88,51,24,'+(rand()*.10+.025)+')'
         ctx.lineWidth=.4+rand()*1.35;ctx.beginPath()
         for(let x=0;x<=512;x+=4){
           const u=x*Math.PI/256
           ctx.lineTo(x,base+Math.sin(u+phase)*1.2+Math.sin(u*3+row)*1.45+Math.cos(u*6+phase)*.38)
         }
         ctx.stroke()
       }
       if(boards){
         const joint=(row*193)%512
         ctx.fillStyle='#4e260d61';ctx.fillRect(0,y,512,2);ctx.fillRect(joint,y,2,64)
         ctx.fillStyle='#fffff385';ctx.fillRect(0,y+2,512,1);ctx.fillRect(joint+2,y,1,64)
       }
     }
   }else if(kind==='fabric'){
     for(let y=0;y<512;y+=4)for(let x=0;x<512;x+=8){
       ctx.fillStyle='rgba(20,34,32,'+rand()*.18+')'
       ctx.fillRect(x+(y%8),y,4,3)
       ctx.fillStyle='#ffffffaa';ctx.fillRect(x+(y%8),y+3,4,1)
     }
     for(let i=0;i<512;i+=16){
       ctx.fillStyle=i%32?'#25383c0b':'#ffffff44'
       ctx.fillRect(0,i,512,8);ctx.fillRect(i,0,8,512)
     }
   }else{
     for(let i=0;i<2100;i++){
       const x=rand()*512,y=rand()*512,r=rand()*4+.5
       ctx.fillStyle=['#737e7960','#cf926363','#ffffff','#5666714a'][i%4]
       ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r*1.6,y+r*.3);ctx.lineTo(x,y+r);ctx.fill()
     }
   }
   const map=surfaceMap(tile)
   map.wrapS=map.wrapT=T.RepeatWrapping
   const material=new T.MeshStandardMaterial({map,roughness:kind==='fabric'?.98:kind==='oak'?.51:.78})
   finishes.set(kind,material)
   return material
 }
 function surface(kind,c,x,y,z,w,h,d){
   const key=[kind,w,d].join('/')
   if(!blocks.has(key)){
     const geo=new T.BoxGeometry(),{uv,normal}=geo.attributes
     const span={plank:3.6,oak:2.4,fabric:1,stone:1.5}[kind]
     for(let i=0;i<uv.count;i++){
       if(normal.getY(i)>0)uv.setXY(i,uv.getX(i)*w/span,uv.getY(i)*d/span)
       else uv.setXY(i,.25,.35)
     }
     geo.userData.finish=finish(kind)
     blocks.set(key,geo)
   }
   shape(blocks.get(key),c,x,y,z,w,h,d)
 }
 let parts=new Map()
 const dummy=new T.Object3D(),origin=new T.Matrix4()
 function shape(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
   if(!parts.has(geo))parts.set(geo,[])
   parts.get(geo).push([new T.Matrix4().multiplyMatrices(origin,dummy.matrix),new T.Color(c)])
 }
 const box=(...args)=>shape(unit,...args)
 const cylinder=(c,x,y,z,r,h)=>shape(round,c,x,y,z,r,h,r)
 function flush(){
   let batch=new T.Group()
   for(let [geo,list] of parts){
    let mesh=new T.InstancedMesh(geo,geo.userData.finish||paint,list.length)
    mesh.castShadow=mesh.receiveShadow=true
    list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
    batch.add(mesh)
   }
   parts.clear();world.add(batch);return batch
 }
 const pale='#f8f6ed',wood='#dfac78',oak='#f2cb96',dark='#273b40',mid='#53666b',teal='#377e72',mint='#9cd1b4',orange='#e88a43'
 function plant(x,z,s=1,y=0){
   cylinder('#f7edd9',x,y+.32*s,z,.37*s,.64*s)
   cylinder('#b88f64',x,y+.64*s,z,.34*s,.04*s)
   for(let i=0;i<9;i++){
    let theta=2.4*i
    let h=s*(1.25+(i%3)*.18)
    shape(leaf,['#3f9870','#69b97c','#277e60'][i%3],x+Math.sin(theta)*.28*s,y+h*.8,z+Math.cos(theta)*.28*s,.19*s,.54*s,.19*s,Math.cos(theta)*.5,theta*.1,-Math.sin(theta)*.5)
   }
 }
 let walls,sign
 function room(){
   box('#93aaa3',0,-.44,0,15.9,.25,12.9)
   box('#f5ecdb',0,-.245,0,16,.34,13)
   box('#377466',0,-.078,0,15.98,.04,12.98)
   for(let i=0;i<16;i++)for(let j=0;j<13;j++)surface('fabric',['#408677','#418878','#408777','#428978'][(i*3+j*7+i*j)%4],i-7.5,-.035,j-6,.994,.07,.994)
   flush()
   box('#e6eee7',0,1.68,-6.33,16,3.45,.3)
   box('#e5ede7',-10.85,1.68,-1,.3,3.45,10.98)
   box(pale,0,3.43,-6.33,16,.12,.36)
   box(pale,-10.85,3.43,-1,.36,.12,11)
   box('#a9bfb2',0,.12,-6.12,15.65,.23,.12)
   box('#a9bfb2',-10.64,.12,-1,.12,.23,10.6)
   for(let i=0;i<5;i++){
     let z=-4.98+i*2.13
     box('#5f8788',-10.66,2.01,z,.12,2.23,2.22)
     box('#abdce0',-10.57,2.01,z,.08,2.04,2.05)
     box('#d9f2f0',-10.52,2.62,z,.03,.8,2.05)
     for(let k=0;k<8;k++)box('#eff7ec',-10.49,1.17+k*.24,z,.13,.055,2.08,0,0,-.28)
     box(pale,-10.43,.9,z,.55,.11,2.28)
   }
   for(let i=0;i<5;i++)box(wood,-1.98+i*.165,1.8,-6.14,.09,3,.09)
   for(let i=0;i<5;i++)box(wood,2.52+i*.165,1.8,-6.14,.09,3,.09)
   box('#214e47',.59,2.57,-6.11,3.88,1.32,.17)
   const logo=document.createElement('canvas');logo.width=768;logo.height=220
   const ctx=logo.getContext('2d')
   const texture=surfaceMap(logo)
   const image=document.getElementById('logo')
   function paintBrand(){
     ctx.clearRect(0,0,768,220)
     const hasImage=image.naturalWidth>0
     if(hasImage){
       const scale=148/Math.max(image.naturalWidth,image.naturalHeight)
       const w=image.naturalWidth*scale,h=image.naturalHeight*scale
       ctx.drawImage(image,96-w/2,110-h/2,w,h)
     }
     const from=hasImage?190:24,space=744-from
     ctx.fillStyle='#e6fff2';ctx.font='bold 118px sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
     ctx.fillText(brand.company,from+space/2,121,space)
     texture.needsUpdate=true
   }
   paintBrand()
   if(brand.logo&&!image.complete)image.addEventListener('load',()=>{paintBrand();invalidate()},{once:true})
   sign=new T.Mesh(new T.PlaneGeometry(3.65,1.06),new T.MeshBasicMaterial({map:texture,transparent:true}))
   sign.position.set(.59,2.57,-6.01);world.add(sign)
   walls=flush()
   // Lounge, storage, and infrastructure
   box('#809d93',-4.64,.025,-4.23,4,.045,3.16)
   box('#417b6e',-4.65,.4,-5.34,3.25,.62,1.25)
   box(teal,-4.65,1.02,-5.85,3.25,1,.33)
   for(let x of [-5.32,-3.98])box('#7fb3a0',x,.78,-5.28,1.3,.23,.94)
   for(let x of [-6.13,-3.17])box('#4c9083',x,.88,-5.29,.32,.6,1.15)
   box('#f4bf67',-5.6,1.18,-5.49,.58,.6,.22,0,0,.17)
   cylinder(wood,-4.55,.37,-3.67,.19,.71);cylinder(oak,-4.55,.72,-3.67,.74,.12)
   plant(-4.56,-3.66,.37,.79)
   flush()
   for(let j=0;j<3;j++){
    let x=-5.7+j*1.09
    box(oak,x,2.35,-6.1,.91,1.14,.1)
    box(pale,x,2.35,-6.03,.81,1.04,.05)
    box([orange,teal,mint][j],x,2.4,-5.99,.48,.5,.04,0,0,.18*j)
    box(dark,x,2.06,-5.98,.48,.04,.03)
   }
   walls.add(flush())
   for(let x of [5.95,7.03]){
    box(dark,x,1.27,-5.52,1,2.53,1)
    for(let i=0;i<7;i++){
     box(mid,x,.28+i*.32,-5,.88,.25,.06)
     box('#26373d',x-.085,.28+i*.32,-4.958,.58,.105,.04)
     box(i===2?orange:'#94efa9',x+.32,.28+i*.32,-4.95,.09,.09,.04)
    }
   }
   box(wood,4.32,.91,-5.74,1.68,1.82,.75)
   for(let j=0;j<3;j++){
    box('#805d44',4.32,.32+.56*j,-5.35,1.51,.48,.04)
    for(let i=0;i<7;i++)box([teal,pale,orange,mint,mid][(i*3+j)%5],3.74+i*.18,.29+.56*j,-5.25,.145,.33+.05*(i%3),.25)
   }
   plant(4.11,-5.58,.59,1.85)
   plant(-6.92,-5.33,1.1);plant(6.98,-3.76,.83)
   surface('fabric','#7fb2a5',-.04,.028,-4.34,4.14,.05,2.83)
   for(let i=0;i<4;i++)box('#f3dbac',-1.72+i*.15,.055,-4.33,.054,.015,2.77)
   for(let x of [-5.4,11.7])plant(x,8.55,.66)
   // Continuous service rail with twin fluorescent strips.
   for(const x of [-4.8,.1,5.32]){
     box('#819b98',x,3.23,-6.03,4.28,.15,.38)
     box('#effff6',x,3.18,-5.82,4.08,.11,.06)
   }
 }
 room();flush()
 // The east wing is permanent, including when the office is quiet.
 const tile=(x,z)=>surface(z<2&&x>=14?'stone':'fabric',z<2&&x>=14?((x+z)%2?'#cedad1':'#ebeee3'):'#408777',x+.5,-.035,z,.995,.07,.995)
 for(const [x,z,w,d] of [[14.5,0,13,13],[6.5,8,29,3]]){
   box('#93aaa3',x,-.44,z,w-.04,.25,d-.04)
   box('#f5ecdb',x,-.245,z,w,.34,d)
   box('#377466',x,-.078,z,w,.04,d)
 }
 for(let x=-8;x<21;x++)for(let z=x<8?7:-6;z<=9;z++)tile(x,z)
 box('#e6eee7',14.5,1.68,-6.33,13,3.45,.3)
 box(pale,14.5,3.43,-6.33,13,.12,.36)
 box('#a9bfb2',14.5,.12,-6.12,13,.23,.12)

 for(const x of [10.8,17.4])box('#effff6',x,3.18,-6,4.7,.14,.35)
 walls.add(flush())
 // Walnut divider and an open doorway into the tiled pantry.
 for(let i=0;i<15;i++)box('#a57850',13.77,1.47,-6+i*.22,.16,2.94,.115)
 box('#604e40',13.77,2.96,-4.44,.21,.1,3.32)
 box('#235550',13.77,.56,.68,.19,1.12,1.63)
 box(oak,13.77,1.15,.68,.28,.08,1.7)
 plant(13.77,1.09,.42,1.18)
 // Steel sink, espresso maker, stacked espresso cups and a tall fridge.
 box('#345f5b',16.55,.62,-5.49,4.95,1.2,1.25)
 surface('stone','#faf0d9',16.55,1.27,-5.49,5.08,.14,1.34)
 for(let k=0;k<5;k++){
   const x=14.61+k*.97
   box('#77a69b',x,.67,-4.84,.91,1.04,.06)
   box('#e1d5ae',x,1,-4.79,.34,.056,.05)
 }
 box('#99afb1',17.3,1.36,-5.51,1.15,.04,.82)
 box('#3d6163',17.3,1.39,-5.51,.98,.022,.67)
 cylinder(mid,17.3,1.58,-5.95,.048,.5)
 box(mid,17.3,1.82,-5.76,.093,.09,.46)
 cylinder(mid,17.3,1.74,-5.55,.046,.2)
 const mug=(x,y,z,c)=>{
   cylinder(c,x,y+.14,z,.135,.28);cylinder('#563726',x,y+.283,z,.112,.012)
   box(c,x+.14,y+.15,z,.13,.12,.065)
 }
 box('#283e40',15,1.87,-5.52,1.11,1.06,.77)
 box('#c5c9bc',15,2.28,-5.12,1.1,.32,.18)
 box('#ffb75d',15.34,2.3,-5.01,.13,.1,.05)
 box(mid,15,1.4,-5.15,1.13,.1,.55)
 for(const x of [14.77,15.2]){
   cylinder(mid,x,2.02,-5.14,.105,.21)
   mug(x,1.46,-5.1,pale)
 }
 for(let k=0;k<3;k++)cylinder([teal,orange,pale][k],16,1.48+k*.19,-5.4,.17,.26)
 box('#a6bbb5',19.9,1.45,-5.43,1.48,2.9,1.38)
 for(const [y,h] of [[1,1.82],[2.44,.94]]){
   box('#f5efda',19.9,y,-4.72,1.45,h,.17)
   box(mid,19.42,y,-4.59,.07,.48,.12)
 }
 box(orange,20.13,2.44,-4.61,.29,.32,.05,0,0,.15)
 // A backlit, original wall sign.
 box('#184843',16.99,2.57,-6.08,3.36,.8,.12)
 const board=document.createElement('canvas');board.width=640;board.height=144
 const ink=board.getContext('2d')
 ink.fillStyle='#faffdf';ink.font='bold 81px sans-serif';ink.textAlign='center';ink.fillText('BREAK ROOM',320,106)
 const lettering=surfaceMap(board)
 const teaSign=new T.Mesh(new T.PlaneGeometry(3.2,.72),new T.MeshBasicMaterial({map:lettering,transparent:true}))
 teaSign.position.set(16.99,2.57,-5.99);walls.add(teaSign)
 // Pedestal table, four molded chairs and a small carafe.
 const tx=16.98,tz=-1.64
 cylinder(mid,tx,.09,tz,.57,.16);cylinder(mid,tx,.59,tz,.13,1.03)
 cylinder('#967250',tx,1.1,tz,1.19,.16);cylinder(pale,tx,1.19,tz,1.2,.06)
 for(let i=0;i<4;i++){
   const theta=i*Math.PI/2,dx=Math.sin(theta),dz=Math.cos(theta)
   const x=tx+dx*1.54,z=tz+dz*1.54,c=i%2?'#cd7139':'#367774'
   cylinder(mid,x,.1,z,.34,.12);cylinder(mid,x,.41,z,.077,.57)
   cylinder(c,x,.73,z,.48,.16)
   box(c,x+dx*.42,1.07,z+dz*.42,.86,.69,.14,0,theta)
 }
 cylinder(teal,tx,1.49,tz,.2,.55);cylinder(mid,tx,1.81,tz,.14,.1)

 for(let i=0;i<3;i++){
   const z=-3+i*1.6
   cylinder(mid,20.15,.39,z,.12,.76)
   cylinder(mid,20.15,.09,z,.34,.14)
   cylinder('#cb7849',20.15,.74,z,.48,.17)
   box('#cb7849',20.57,1.06,z,.14,.7,.86)
 }
 // Vending machine in the corridor outside the pantry.
 box('#285751',12.26,1.52,-5.35,1.88,3.04,1.32)
 box('#f9de93',12.26,2.72,-4.66,1.63,.35,.08)
 box('#223943',12.05,1.66,-4.65,1.19,1.6,.08)
 for(let r=0;r<3;r++){
   box(mid,12.05,1+r*.47,-4.57,1.2,.06,.1)
   for(let j=0;j<4;j++)cylinder([mint,orange,pale,'#f6cb67'][(j+r)%4],11.63+j*.28,1.21+r*.47,-4.56,.096,.31)
 }
 box('#adc6c4',12.92,1.8,-4.64,.28,.74,.11)
 box(dark,12.26,.5,-4.64,1.1,.34,.08)
 plant(10.35,-5.36,1.08)
 flush()
 // Open-front game lounge. An original pixel landscape on the television.
 box('#315452',17.37,.035,5.77,7.16,.06,7.35)
 box('#253c48',17.4,.078,5.88,5.85,.03,5.91)
 surface('fabric','#3c626d',17.4,.1,5.88,5.56,.018,5.62)
 box('#39484b',17.34,1.91,2.11,7.24,3.8,.19)
 for(let j=0;j<26;j++)box('#a37757',13.91+j*.275,1.87,2.24,.19,3.73,.11)
 const stationsX=[15.68,19.04]
 for(const x of stationsX)box('#172533',x,2.36,2.42,3.22,1.91,.18)
 function display(w,h,x,y,z,draw,resolution=1024){
   const src=document.createElement('canvas')
   src.width=resolution;src.height=Math.max(192,Math.round(src.width*h/w))
   const brush=src.getContext('2d');brush.scale(src.width/512,src.height/256);draw(brush)
   const map=surfaceMap(src)
   const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
   mesh.position.set(x,y,z);return mesh
 }
 const tv=stationsX.map((x,n)=>display(3.06,1.75,x,2.36,2.524,g=>{
   const sky=g.createLinearGradient(0,0,0,236)
   sky.addColorStop(0,n?'#094359':'#292658');sky.addColorStop(.6,n?'#2baba9':'#dc6590');sky.addColorStop(1,n?'#c1e994':'#ffb364')
   g.fillStyle=sky;g.fillRect(0,0,512,256)
   g.fillStyle='#ffda83';g.beginPath();g.arc(316,124,67,0,7);g.fill()
   for(let i=0;i<64;i++){
     const h=72+Math.round((Math.cos(i*.24)*20+Math.sin(i*.73)*9+Math.abs(32-i)*1.4)/6)*6
     g.fillStyle='#37366e';g.fillRect(i*8,256-h,8,h)
     g.fillStyle='#161d40';g.fillRect(i*8,256-h*.67,8,h)
   }
   for(let i=0;i<12;i++){g.fillStyle='#83fbef';g.fillRect(256-i*8,186+i*6,8+i*13,3)}
   g.fillStyle='#fff';g.font='bold 25px monospace';g.fillText(n?'T I D E   R A L L Y':'N I G H T   R U N',24,39)
   g.fillStyle='#8afbf5';g.font='bold 16px monospace';g.fillText('▶  START',26,66)
 },512))
 const gameSign=display(3.32,.51,17.28,3.56,2.36,g=>{
   g.fillStyle='#153d3e';g.fillRect(0,0,512,256)
   g.scale(1,3);g.fillStyle='#fff6d5';g.font='bold 66px sans-serif';g.fillText('GAME ROOM',43,65)
 })
 surface('oak',oak,17.33,.81,2.97,6.68,.15,1.12)
 for(const x of [14.4,16.32,18.46,20.23])box('#865f4c',x,.44,2.97,.11,.7,1.04)
 for(let i=0;i<8;i++)box([orange,pale,mint,mid][i%4],14.62+i*.19,.42,3.09,.15,.55,.62)
 // Tall white RACE shell around a narrow black core.
 origin.makeScale(.58,.58,.58).setPosition(14.24-14.61*.58,.38,1.26)
 cylinder(dark,14.61,.94,2.97,.38,.11)
 box('#101928',14.61,1.71,2.97,.36,1.5,.65)
 for(const s of [-1,1]){
   box('#77ceff',14.61+s*.181,1.69,3.301,.046,1.38,.02)
   box('#f6fafb',14.61+s*.25,1.78,2.97,.107,1.69,.77,0,0,-s*.066)
 }
 box(dark,14.87,1.42,3.363,.043,.53,.022)
 origin.makeScale(.72,.72,.72).setPosition(20.24-19.99*.72,.26,.84)
 // Handheld console in its dock, with two contrasting side controls.
 box('#15232c',19.99,1.28,2.96,1.04,.64,.18)
 box('#365d75',19.99,1.33,3.06,.9,.44,.02)
 box('#2b3542',19.99,1.07,3.12,1.04,.34,.25)
 for(const s of [-1,1]){
   const x=19.99+s*.602
   box(s<0?'#22caff':'#ff514c',x,1.28,2.97,.2,.65,.21)
   box(dark,x,1.28-s*.12,3.09,.106,.11,.04)
   for(const k of [-1,1])box(dark,x+k*.043,1.29+s*.12,3.09,.038,.05,.04)
 }
 origin.identity()
 for(const [x,text] of [[stationsX[0],'RACE'],[stationsX[1],'RALLY']]){
   const name=display(1.18,.34,x,.67,3.57,g=>{
     g.fillStyle='#183636';g.fillRect(0,0,512,256);g.fillStyle='white';g.textAlign='center'
     g.font='bold 145px sans-serif';g.fillText(text,256,180)
   })
   world.add(name);name.userData.consolePlate=true
 }

 for(const [n,x] of stationsX.entries()){
   box('#315d55',x,.49,7.48,2.99,.85,1.23)
   box(n?'#4b6d81':'#387269',x,1.12,8.06,2.99,.96,.26)
   for(const sign of [-1,1]){
     surface('fabric',n?'#91b7c6':'#7eb2a2',x+sign*.68,.91,7.42,1.31,.24,.97)
     box('#366d62',x+sign*1.46,.91,7.49,.18,.67,1.19)
   }
   box(mid,x,.41,5.35,1.72,.68,.62)
   surface('oak',oak,x,.8,5.35,2.46,.13,.92)
 }
 function controller(x,y,z,n){
   box(dark,x,y,z,.56,.13,.24)
   for(const s of [-1,1]){
     box(n?(s<0?'#16b5ed':'#ff5449'):pale,x+s*.24,y,z,.18,.17,.35,0,-s*.23)
     cylinder(dark,x+s*.16,y+.1,z,.052,.05)
   }
 }
 const games=flush()
 games.add(...tv,gameSign,...world.children.filter(c=>c.userData.consolePlate))
 // West landing and sunken gym. Step surfaces and footfalls share one slope.
 const depth=3.36,stairTop=4.5,stairRun=5,stairX=-9.5
 box('#93aaa3',-9.5,-.32,-1,3,.5,11)
 box('#408777',-9.5,-.035,-1,3,.07,11)
 box('#e6eee7',-9.5,1.68,-6.33,3,3.45,.3)
 box(pale,-9.5,3.43,-6.33,3,.12,.36)
 walls.add(flush())
 box('#c4c8ba',-9.5,1,-5.63,2.35,2,1.03)
 for(let j=0;j<4;j++){
   box('#75948c',-9.5,.29+j*.47,-5.09,2.24,.43,.09)
   box(pale,-9.5,.32+j*.47,-5,.45,.066,.05)
 }
 plant(-9.66,-5.53,.63,2)
 box('#324b48',stairX,-2.22,7,3.02,.36,6.14,Math.atan(depth/stairRun))
 for(let i=0;i<12;i++){
   const z=stairTop+(i+.5)*stairRun/12,h=-(i+1)*depth/12
   box('#e3dfcb',stairX,h-.16,z,2.98,.32,.43)
   box('#ac875a',stairX,h+.008,z+.174,2.95,.02,.065)
   if(i%3===0||i===11)for(const x of [-10.88,-8.12])cylinder(mid,x,h+.49,z,.043,1.03)
 }
 for(const x of [-10.88,-8.12])box('#ce904f',x,-.82,7,.113,.11,6.06,Math.atan(depth/stairRun))
 // The gym is recessed beneath the main work floor. The stair opens to
 // a continuous corridor behind the equipment, not across the benches.
 origin.makeTranslation(0,-depth,0)
 box('#234044',-.3,-.36,13,21.4,.52,7)
 box('#b8c9c4',-.3,-.13,13,21.4,.22,7)
 for(let i=0;i<21;i++)for(let j=0;j<7;j++)
   surface('stone',(i+j)%2?'#536c70':'#536a70',-10.49+i*1.018,.005,10+j,1.012,.056,.995)
 // Recessed wall under the lip of the office and continuous cove light.
 box('#2e504e',1.19,1.43,9.58,18.37,2.88,.19)
 box('#dce5db',1.19,2.69,9.75,18.37,.33,.14)
 box('#fff5cf',1.19,2.52,9.83,18.37,.066,.16)
 box('#e9eee0',10.3,.56,14.35,.18,1.11,4.25)
 for(let i=0;i<6;i++){
   const x=-7.11+i*1.57
   box('#86a5a0',x,1.36,9.71,1.51,2.06,.07)
   box('#9fbbb3',x,2.17,9.76,1.47,.37,.06)
 }
 box('#163537',3.29,1.48,9.71,3.73,1.71,.08)
 const gymSign=display(3.59,1.35,3.29,1.51-depth,9.77,g=>{
   g.fillStyle='#163537';g.fillRect(0,0,512,256)
   g.fillStyle='#fff6d5';g.font='bold 128px sans-serif';g.fillText('GYM',104,146)
   g.fillStyle='#a9d8c9';g.font='bold 43px monospace';g.fillText('L E V E L  B 1',75,210)
 })
 for(let i=0;i<5;i++){
   const x=5.72+i*.93
   box('#3f605e',x,1.12,9.94,.91,2.24,.69)
   box('#88a8a0',x,1.13,10.31,.84,2.13,.06)
   for(let k=0;k<3;k++)box('#33534b',x,1.99-k*.093,10.35,.46,.036,.026)
   box(pale,x+.24,1.21,10.38,.075,.3,.07)
 }
 const treadmills=[-6.47,-4.03]
 for(const x of treadmills){
   box('#263947',x,.22,14.04,1.84,.26,3.82)
   box('#182934',x,.36,14.04,1.4,.09,3.44)
   for(const s of [-1,1]){
     box('#aeccc9',x+s*.82,.98,12.97,.11,1.7,.13,-.23)
     box(mid,x+s*.82,1.69,13.53,.12,.13,1.37)
     box('#cb8c50',x+s*.82,.39,14.03,.08,.052,3.36)
   }
   box(dark,x,1.91,12.9,1.67,.71,.21,-.32)
   box('#72e2c9',x,1.96,13.04,1.08,.29,.04,-.32)
 }
 const benches=[-1.54,.88,3.30,5.72]
 for(const x of benches){
   box('#25444c',x,.065,14.15,2.22,.07,3.99)
   box('#507f80',x,.114,14.15,2.04,.04,3.8)
   box('#f3c277',x,.146,15.88,2.04,.026,.09)
   for(const side of [-1,1])box('#213741',x,.45,13.83+side*.6,.88,.71,.16)
   box('#312f33',x,.84,13.78,.95,.2,1.84)
   box('#c27747',x,.96,13.78,.92,.085,1.82)
 }
 // Rack of free weights and a water cooler.
 for(const z of [12.83,15.46])box(dark,8.38,.69,z,.51,1.35,.12)
 for(const y of [.49,1.13]){
    box('#223338',8.38,y,14.16,.86,.11,2.83)
    for(let k=0;k<5;k++){
      box('#b1bfbe',8.38,y+.24,13.08+k*.54,.77,.083,.1)
      for(const x of [8.05,8.71])box('#223136',x,y+.24,13.08+k*.54,.19,.36,.35)
    }
 }
 box(pale,-9.48,.78,15.15,.97,1.5,.8)
 box(mid,-9.48,1,15.56,.65,.6,.05)
 cylinder('#69bdd0',-9.48,1.95,15.15,.35,.86)
 plant(-8.33,15.64,.69);plant(9.6,15.74,.67)
 origin.identity()
 const gym=flush();gym.add(gymSign)
 // Continuous lower storey behind the cutaway.
 box('#355e5b',15.68,-1.94,9.28,10.55,2.84,.36)
 box('#193c3e',15.68,-3.44,9.3,10.55,.24,.42)
 for(let k=0;k<12;k++){
   box('#749991',10.83+.879*k,-1.95,9.473,.845,2.64,.038)
   box('#507772',10.83+.879*k,-1.05,9.501,.58,.44,.027)
 }
 box('#bcd1c7',20.79,-1.94,1.36,.36,2.92,15.88)
 flush()
 // B1. A passage along the front of the gym links the four bays.
 const poolXs=[-8.04,-3.68]
 const centres=[3.1,10.17,17.34]
 function loungePlace(index){
   const reading=index<40,n=reading?index-32:index-40
   const groupIndex=n%3,chair=reading?[3,6][Math.floor(n/3)]:[0,2,1,4,5,7][Math.floor(n/3)]
   const [dx,dz,rot]=[[-.695,-1.93,0],[.695,-1.93,0],[2.05,.5,-1.97],[-2.07,-.62,1.21],[-1.25,1.77,2.58],[1.28,1.77,-2.58],[2,-.96,-1.1],[-2.09,.82,1.99]][chair]
   return {x:centres[groupIndex]+dx,z:20.78+dz,angle:rot,y:.145,lower:true,reading,quiet:!reading,groupIndex,chair}
 }
 const dinerX=n=>13.46+Math.floor(n/4)*4.64
 origin.makeTranslation(0,-depth,0)
 function wing(x,z,w,d,c){
   box('#234044',x,-.36,z,w,.52,d)
   box('#b8c9c4',x,-.13,z,w,.22,d)
   surface(w<12?'stone':'fabric',c,x,.012,z,w-.08,.065,d-.08)
 }
 wing(15.7,13,10.6,7,'#c7aa87')
 wing(5,20.12,32,7.24,'#396961')
 box('#e4eee4',20.87,1.28,13,.24,2.56,7)
 for(const x of [-10.92,-.56,20.88]){
   box('#2a4b49',x,.49,20.81,.135,.96,5.8)
   box(oak,x,1,20.81,.18,.085,5.8)
 }
 const signs=[]
 function bayName(text,x,y,z,w){
   box('#1a3835',x,y,z,w+.14,.88,.14)
   signs.push(display(w,.77,x,y-depth,z+.08,g=>{
     g.fillStyle='#163c38';g.fillRect(0,0,512,256)
     g.textAlign='center';g.fillStyle='#fff6dc';g.font='bold 89px sans-serif';g.fillText(text,256,163,475)
   }))
 }
 // Bar: backlit shelves, stone service counter and two walnut booths.
 const barX=15.7,barZ=9.61
 box('#362a2c',barX,1.47,barZ,10.09,2.91,.16)
 for(let n=-30;n<=30;n++)box(n%2?'#794537':'#6e4233',barX+n*.163,1.48,9.72,.13,2.82,.085)
 box('#dfab65',barX,2.908,9.75,10.04,.07,.19)
 box('#ffd895',barX,2.832,9.778,10,.048,.124)
 for(const s of [-1,1]){
   const x=barX+s*3.767
   box('#172d31',x,1.91,9.8,2.19,1.93,.102)
   for(const rise of [0,.737]){
     const h=1.32+rise
     box('#9f633e',x,h,9.908,2.23,.088,.36)
     box('#f5ba67',x,h-.052,10.067,2.22,.023,.038)
     for(let k=0;k<7;k++){
       const bx=x+(k-3)*.289,c=['#207c75','#85354a','#b97537','#517746','#ce7e48','#539b9a','#862e44'][(k+(s>0?2:0)+(rise?3:0))%7]
       const top=.314+.049*(k%3)
       cylinder(c,bx,h+.05+top/2,9.926,.104,top)
       cylinder(c,bx,h+.112+top,9.926,.053,.16)
       cylinder('#dfbd83',bx,h+.2+top,9.926,.056,.055)
       box('#fae6b5',bx,h+.21,10.026,.137,.14,.015)
       box(c,bx,h+.214,10.036,.086,.04,.01)
     }
   }
   const px=barX+s*1.86
   box('#dca36b',px,2.098,9.81,1.55,1.414,.07)
   signs.push(display(1.486,1.348,px,2.098-depth,9.854,g=>{
     g.fillStyle='#123439';g.fillRect(0,0,512,256)
     g.textAlign='center';g.fillStyle='#ffce7f'
     g.font='bold 36px Georgia';g.fillText(s<0?'COFFEE':'B A R',256,54)
     g.fillRect(105,76,302,2)
     g.fillStyle='#fff2d6';g.font='bold 26px sans-serif'
     const items=s<0?['TEA','JUICE','SPARKLING WATER']:['BEER','WINE','COCKTAILS']
     items.forEach((v,i)=>g.fillText(v,256,121+i*49,456))
   }))
 }
 box('#123638',barX,.571,11,9.64,1.041,.534)
 for(let n=-27;n<=27;n++)box('#2f5a54',barX+n*.17,.59,11.283,.105,.92,.047)
 for(const h of [.166,1.022])box('#d69d53',barX,h,11.307,9.65,.042,.042)
 surface('stone','#f1ce9c',barX,1.103,11,9.84,.128,.717)
 box('#182b30',barX,.615,11.352,2.68,.656,.096)
 signs.push(display(2.66,.631,barX,.615-depth,11.41,g=>{
   g.fillStyle='#162e32';g.fillRect(0,0,512,256)
   g.fillStyle='#ffcc83';g.font='bold 122px sans-serif';g.textAlign='center';g.fillText('BARISTA',256,173,420)
 }))
 // Espresso machine and fresh citrus at opposite ends.
 box('#1e383c',12.58,1.58,10.987,1.46,.804,.59)
 box('#c3804f',12.58,1.841,11.016,1.53,.323,.65)
 box('#b8c7b9',12.58,1.216,11.143,1.49,.087,.48)
 for(const s of [-1,1]){
   const x=12.58+s*.334
   box('#cbd7ce',x,1.618,11.271,.207,.156,.112)
   box('#fcda8b',x,1.826,11.352,.185,.063,.031)
   cylinder(pale,x,1.372,11.259,.113,.21)
   cylinder(mid,x,2.132,10.959,.194,.256)
   cylinder(dark,x,2.277,10.959,.21,.052)
 }
 for(const x of [13.73,14.03,14.33])cylinder(pale,x,1.307,10.946,.118,.28)
 for(const x of [17.33,17.89,18.45]){
   cylinder('#bfdad6',x,1.514,10.956,.223,.689)
   cylinder(x<17.5?'#e4a340':x<18?'#ca5748':'#68a68a',x,1.49,10.956,.231,.462)
   cylinder('#dbb476',x,1.867,10.956,.233,.067)
   box(mid,x,1.372,11.225,.113,.089,.177)
 }
 cylinder('#185259',19.21,1.259,10.975,.396,.184)
 for(let j=0;j<6;j++)shape(leaf,j%2?'#fca43e':'#bbcd5f',19.21+.232*Math.sin(j*1.24),1.417,10.975+.221*Math.cos(j*1.24),.136,.135,.14)
 for(const x of [11.22,20.1])plant(x,11,.56,1.168)
 const serveBar=bartender(world,unit,round,paint,depth)
 for(let k=0;k<2;k++){
   const x=dinerX(k*4),upholstery=k?'#914630':'#245451'
   box('#4e342c',x,.54,13.99,2.18,.98,.77)
   surface('oak','#ddab78',x,1.08,13.99,3.76,.15,1.72)
   for(const side of [-1,1]){
     box('#57392f',x,.416,13.99+side*1.46,3.41,.646,.81)
     box(upholstery,x,.976,13.99+side*1.92,3.47,.87,.181)
     box('#dfa768',x,1.422,13.99+side*1.92,3.45,.036,.195)
     for(const dx of [-.85,.85]){
       surface('fabric',upholstery,x+dx,.769,13.99+side*1.46,1.689,.132,.85)
       box('#264b47',x+dx,1.167,13.99+side*.43,1.22,.023,.683)
       cylinder('#af8051',x+dx,1.188,13.99+side*.43,.207,.017)
     }
   }
   cylinder('#805537',x,1.205,13.99,.175,.09)
   cylinder('#c99b58',x,1.378,13.99,.037,.308)
   cylinder('#ffdd8e',x,1.588,13.99,.216,.207)
   cylinder('#ffeec1',x,1.699,13.99,.188,.02)
 }
 box('#314848',-5.77,.07,20.2,9.79,.07,6.55)
 bayName('BILLIARDS',-5.84,1.42,16.85,2.88)
 for(const x of poolXs){
   for(const side of [-1,1])for(const dz of [-1,1])box(wood,x+side*.94,.55,20.28+dz*1.42,.34,.98,.33)
   box('#714b39',x,.96,20.28,2.73,.43,3.85)
   box('#138069',x,1.18,20.28,2.46,.08,3.56)
   for(const s of [-1,1]){
     box(oak,x+s*1.29,1.23,20.28,.13,.16,3.85)
     box(oak,x,1.23,20.28+s*1.84,2.62,.16,.14)
     for(const dz of [-1.71,0,1.71])cylinder('#101f22',x+s*1.17,1.293,20.28+dz,.12,.035)
   }
   for(let n=0;n<5;n++)shape(leaf,[orange,pale,'#cb5557',dark,mint][n],x-.085+(n%2)*.17,1.3,19.65+n*.21,.094,.094,.094)
 }
 // Open reading lounge. Three seating groups share the long book wall.
 surface('plank','#916f53',10.43,.056,20.25,20.72,.08,6.72)
 flush()
 for(let k=0;k<8;k++){
   const x=1.16+2.56*k
   if(k===3||k===4)continue
   box('#6e4e36',x,1.26,17.29,2.51,2.45,.56)
   for(let row=0;row<3;row++){
     box(oak,x,.31+row*.69,17.58,2.51,.082,.39)
     for(let j=0;j<10;j++){
       const h=.39+((j*7+k+row*2)%5)*.053
       box([pale,'#ba6546',teal,'#d7a24e',mid][(j+row+k)%5],x-1.041+j*.23,.36+row*.69+h/2,17.62,.198,h,.26)
     }
   }
 }
 const bookWall=flush()
 bayName('LIBRARY LOUNGE',10.14,1.67,17.39,4.68)
 const librarySign=signs.at(-1)
 for(let g=0;g<3;g++){
   const x=centres[g],z=20.78
   const rug=['#486c68','#b47650','#436b69'][g]
   cylinder('#ddbb81',x,.115,z,2.77,.05)
   cylinder(rug,x,.15,z,2.62,.044)
   cylinder('#734834',x,.41,z,.39,.55)
   cylinder('#c99964',x,.714,z,1,.105)
   cylinder('#ecd1a0',x,.78,z,.97,.042)
   box('#b35b42',x-.29,.83,z+.17,.62,.07,.46,0,.28)
   box(pale,x-.28,.874,z+.18,.58,.03,.44,0,.28)
   cylinder('#f1e3cd',x+.54,.91,z-.12,.118,.226)
   cylinder('#664239',x+.54,1.032,z-.12,.098,.015)
   plant(x-.31,z-.39,.34,.82)
   const lamp=x+(g===2?2.61:-2.63)
   cylinder(dark,lamp,.17,z-1.86,.28,.11)
   cylinder('#cda564',lamp,1.11,z-1.86,.043,1.94)
   cylinder('#ffdfa3',lamp,2.03,z-1.86,.41,.53)
   cylinder('#ffefbe',lamp,1.76,z-1.86,.37,.05)
   plant(x+(g===2?-2.7:2.7),z-1.92,.93)
 }
 function loungeChair(index){
   const {x,z,angle,groupIndex:g,chair}=loungePlace(index)
   const cloth=['#658879','#ce824b','#4f7884'][(g+(chair<=1?0:chair))%3]
   origin.makeRotationY(angle).setPosition(x,-depth,z)
   box('#4d4137',0,.32,0,1.26,.28,1.06)
   surface('fabric',cloth,0,.64,0,1.34,.51,1.13)
   box(cloth,0,1.09,-.545,1.34,1.19,.26,-.13)
   for(const side of [-1,1]){
     if(chair===0&&side===1||chair===1&&side===-1)continue
     box(cloth,side*.615,.92,-.035,.17,.49,1.06)
   }
   if(chair===0||chair===1)box('#efc883',chair===0?-.43:.43,1.23,-.28,.31,.5,.27,0,0,.18)
   origin.identity()
 }
 origin.identity();flush()
 world.add(...signs)
 // The ground-floor suite encloses the lounge and the executive rug. Panes
 // and frames are independent so the close-up can remove the near wall.
 const suiteRoom=new T.Group(),front=new T.Group()
 world.add(suiteRoom);suiteRoom.add(front)
 const glass=new T.MeshStandardMaterial({color:0x74ccd1,transparent:true,opacity:.17,roughness:.14,depthWrite:false})
 function pane(parent,x,y,z,w,h,d){
   const m=new T.Mesh(unit,glass)
   m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m)
 }
 const trim='#345a56', brass='#d1a160',frontZ=-1.65
 for(let z of [-6.12,-3.92,frontZ])box(trim,2.75,1.55,z,.095,3.1,.095)
 for(let y of [.11,3.05])box(trim,2.75,y,-3.89,.11,.14,4.56)
 pane(suiteRoom,2.75,1.57,-3.9,.04,2.98,4.45)
 box(brass,2.75,.94,-3.89,.06,.045,4.5)
 plant(2.03,-5.48,.75)
 for(let i=0;i<8;i++)box(wood,-7.27+i*.14,1.48,frontZ,.085,2.96,.11)
 suiteRoom.add(flush())
 for(let x of [-7.65,-6.16,-3.95,-2.27,1.51,2.75])box(trim,x,1.54,frontZ,.082,3.08,.09)
 for(let [x,w] of [[-5.8,3.7], [.24,5.02]]){
   pane(front,x,1.55,frontZ,w,2.95,.045)
   box(trim,x,.11,frontZ,w,.18,.1)
   box('#bddcd7',x,.36,frontZ,w,.34,.055)
   box(brass,x,.83,frontZ,w,.044,.061)
 }
 pane(suiteRoom,-7.63,1.54,-3.87,.04,3,4.44)
 box(trim,-7.63,3.04,-3.87,.09,.1,4.45)
 // Sliding glass door and recessed handle
 pane(front,-3.11,1.48,frontZ+.06,1.6,2.89,.032)
 box(brass,-2.51,1.26,frontZ+.13,.055,.75,.055)
 box(trim,-3.11,2.9,frontZ+.06,1.68,.09,.08)
 box(trim,-2.45,3.05,frontZ,10.46,.105,.105)
 box(wood,-2.45,3.13,frontZ,10.5,.065,.14)
 box('#163f37',-5.1,1.95,frontZ+.07,1.79,.84,.09)
 box(brass,-5.1,1.51,frontZ+.07,1.78,.044,.1)
 front.add(flush())
 const placard=document.createElement('canvas')
 placard.width=384;placard.height=144
 const pen=placard.getContext('2d')
 pen.fillStyle='#ffedc6';pen.font='bold 122px sans-serif';pen.textAlign='center';pen.fillText('CEO',192,116)
 const tex=surfaceMap(placard)
 const doorSign=new T.Mesh(new T.PlaneGeometry(1.57,.62),new T.MeshBasicMaterial({map:tex,transparent:true}))
 doorSign.position.set(-5.1,1.95,frontZ+.125);front.add(doorSign)
 let closeUp=false,tea=false
 // Contact shadow below the floor slab
 let shade=document.createElement('canvas');shade.width=shade.height=512
 const sc=shade.getContext('2d');sc.filter='blur(19px)';sc.fillStyle='#2c4c47';sc.fillRect(48,48,416,416)
 const shadow=new T.Mesh(new T.PlaneGeometry(19.65,16.1),new T.MeshBasicMaterial({map:new T.CanvasTexture(shade),transparent:true,opacity:.26,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.set(0,-.59,.1);world.add(shadow)
 const lowerShadow=shadow.clone()
 lowerShadow.position.set(5,-depth-.66,16.55)
 lowerShadow.scale.set(2,1.11,1)
 world.add(lowerShadow)
 function worker(a,relax=false,moving=false){
   const hair=['#323737','#704b35','#463438','#384552'][a.seed%4],skin=['#f0b685','#d9915d','#ffd2a6'][a.seed%3]
   box(a.jacket?'#233456':a.color,0,1.07,-.42,.68,.67,.43)
   if(a.jacket){
     for(const y of [.8,1.33])box('#ffd56a',0,y,-.42,.7,.074,.45)
     box('#ffce55',0,1.1,-.645,.18,.18,.025,0,0,.785)
     box('#ffce55',.16,1.16,-.195,.12,.12,.025,0,0,.785)
   }
   box(skin,0,1.65,-.4,.65,.62,.61)
   box(hair,0,1.96,-.44,.72,.22,.7)
   box(hair,0,1.72,-.69,.72,.48,.2)
   box(hair,-.19,1.84,-.11,.34,.16,.1,0,0,.17)
   if(a.seed%2)box(hair,.18,2.09,-.48,.39,.12,.42)
   for(let s of [-1,1]){
    box(dark,s*.145,1.65,-.087,.067,.093,.035)
    box(dark,s*.36,1.67,-.39,.13,.29,.27)
    box(a.color,s*.42,1.67,-.39,.045,.19,.19)
    if(moving)continue
    box(a.color,s*.35,relax?1.07:1.16,-.16,.21,.24,.56,relax?.42:0)
    box(skin,s*.35,relax?.96:1.16,.18,.19,.16,.18)
   }
   box(dark,0,2.075,-.43,.76,.08,.13)
   box(dark,0,1.505,-.087,.12,.035,.02)
 }
 function seat(i){
   if(i===30||i===31||i===38||i===39){
     const far=i%2===1
     return {x:poolXs[i>=38?1:0],z:far?17.65:22.91,angle:far?0:Math.PI,y:.12,lower:true,pool:true}
   }
   if(i>=32)return loungePlace(i)
   if(i>=20)return {x:dinerX(i-20)+(i%2?.85:-.85),z:13.99+(i%4>=2?1.46:-1.46),angle:i%4>=2?Math.PI:0,y:.09,lower:true,dining:true}

   if(i===14||i===15)return {x:treadmills[i-14],z:14.4,angle:Math.PI,y:.41,gym:true,running:true}
   if(i===13)return {x:-5.29,z:-5.18,angle:.17,y:.11,executive:true}
   if(pads.includes(i)){
     const pos=pads.indexOf(i),consoleIndex=Math.floor(pos/2)
     return {x:stationsX[consoleIndex]+(pos%2?.68:-.68),y:.24,z:7.42,angle:Math.PI,game:true,consoleIndex}
   }
   if(i>=10)return {x:benches[i===16?3:i-10],z:14.26,angle:0,y:.21,gym:true}
   const theta=[Math.PI,Math.PI/2,Math.PI*1.5,0][i]
   const x=i<4?tx+Math.sin(theta)*1.54:20.15
   const z=i<4?tz+Math.cos(theta)*1.54:-3+(i-7)*1.6
   const angle=i<4?theta+Math.PI:-Math.PI/2
   return {x,y:.02,z,angle}
 }
 const relax=leisure(world,unit,round,paint,tv,depth,arcade)
 const guests=[]
 function rest(a,i,selected){
   const place=seat(i),{x,y,z,angle,game,gym,executive,running,pool}=place
   const lower=gym||place.lower
   if(game&&tea==='pantry')return
   origin.makeRotationY(angle).setPosition(x,y-(lower?depth:0),z)
     .multiply(new T.Matrix4().makeTranslation(0,0,.42))
   if(place.dining&&a.activity==='用餐'){
     cylinder(pale,0,1.146,.61,.28,.072)
     cylinder('#d69453',0,1.2,.61,.18,.066)
   }
   seated(a,()=>{
   guests.push({a,i,...place})
   worker(a,true,true)
   if(pool){for(const side of [-1,1]){box(mid,.17*side,.5,-.42,.25,.86,.25);box(dark,.17*side,.12,-.36,.26,.17,.4)}return}
   if(running)return
   for(const side of [-1,1]){
     box(dark,side*.19,.84,-.135,.28,.23,.615)
     box(mid,side*.19,.53,.261,.24,.55,.23)
     box(dark,side*.19,.24,.33,.27,.16,.41)
   }
   })
   if(selected&&!running)cylinder('#a2e7bd',0,.04-y,-.42,.66,.07)
   origin.identity()
   if(!tea||a.lounge!==tea)return
   const el=document.createElement('button'),line=document.createElement('i')
   el.className='guest';el.textContent=(a.tierName?a.tierName+' · ':'')+a.pinName+(!a.compact&&(gym||place.reading)?' · '+a.activity:'');el.dataset.key=a.key
   el.setAttribute('aria-pressed',selected);describe(el,a)
   line.className='leader';line.style.background=mid
   labels.append(line,el)
   points.push({guest:true,x,z,centerZ:z,scale:.46,y:2.25+y-(lower?depth:0),lower,key:a.key,el,line})
 }
 // The only luminous face is on the keyboard side, in desk coordinates.
 const face=new T.PlaneGeometry(1.08,.64)
 const screens=new T.Group()
 world.add(screens)
 const screenKey=a=>JSON.stringify([a.registration,a.events?.slice(-30).map(e=>e.kind)])
 const pinText=a=>a.compact?a.pinRole:a.registration?a.team+' · '+a.brief:a.brief
 function describe(el,a){
   const hint=a.compact?'View details':a.aria
   if(el.title!==hint)el.title=hint
   if(el.getAttribute('aria-label')!==a.aria)el.setAttribute('aria-label',a.aria)
 }
 function paintScreen(a,panel){
   panel.width=576;panel.height=336
   const g=panel.getContext('2d');g.scale(2,2)
   const live=a.state==='working',idle=a.state==='ended'
   const phosphor=live?'#92fff1':'#ffcf83'
   g.fillStyle=idle?'#16262c':live?'#074456':'#432e17';g.fillRect(0,0,288,168)
   if(!idle){
     g.fillStyle=phosphor;g.font='bold 24px monospace'
     g.fillText(a.registration||'AV / '+(a.role==='CEO'?'HQ':'OPS'),10,26)
     g.fillText(live?'ON':a.state==='unknown'?'?':'!',237,26)
     g.fillRect(10,34,268,3)
     // Each glyph denotes a recorded event, newest at upper left.
     const symbols={start:'+',report:'=',result:'*',outcome:'!',end:'-'}
     const history=(a.events||[]).slice(-30).reverse()
     g.font='bold 32px monospace'
     for(let i=0;i<30;i++){
       const x=13+i%10*27,y=68+Math.floor(i/10)*32
       g.fillStyle=history[i]?phosphor:live?'#6ecad5':'#c29754'
       g.fillText(history[i]?(symbols[history[i].kind]||'1'):'0',x,y)
     }
     g.fillStyle=phosphor;g.fillRect(10,143,268,3)
     for(let i=0;i<5;i++)g.fillRect(12+54*i,152,44,7)
     g.fillStyle='#00192238'
     for(let y=0;y<168;y+=4)g.fillRect(0,y,288,1)
   }else{
     g.fillStyle='#34474b';g.fillRect(14,9,260,6)
   }
 }
 function consoleFace(a){
   const panel=document.createElement('canvas')
   paintScreen(a,panel)
   const map=surfaceMap(panel)
   const material=new T.MeshBasicMaterial({map})
   const m=new T.Mesh(face,material)
   m.userData.key=a.key
   m.userData.history=screenKey(a)
   m.matrixAutoUpdate=false
   m.matrix.copy(origin).multiply(new T.Matrix4().makeTranslation(-.46,1.65,.546))
     .multiply(new T.Matrix4().makeRotationY(Math.PI))
   screens.add(m)
 }
 function desk(a,x,z,active,scale,reverse,partition){
   origin.makeScale(reverse?-scale:scale,scale,reverse?-scale:scale).setPosition(x,0,z)
   const c=a.color,chief=a.role==='CEO',occupied=a.state==='working'
   if(active){
    box(occupied?'#1b9e74':'#8a9aa3',0,.065,0,3.19,.068,2.55)
    surface('fabric',occupied?'#569f8d':'#d8e0e4',0,.105,0,3.04,.03,2.4)
   }
   cylinder(mid,0,.17,-.5,.42,.1);cylinder(dark,0,.43,-.5,.1,.54)
   box(dark,0,.68,-.45,.82,.16,.77)
   box(mid,0,1.07,-.83,.82,.89,.17)
   box(c,0,1.18,-.93,.64,.42,.04)
   for(let side of [-1,1]){
    box(mid,side*1.16,.54,.51,.13,.97,.9)
    box(mid,side*1.16,.13,.51,.23,.11,1.02)
   }
   if(chief){
    box('#734c35',0,.98,.49,3.52,.16,1.3)
    surface('oak','#bf8455',0,1.045,.49,3.6,.068,1.34)
    box('#215749',0,.65,.99,2.96,.57,.12)
    box(brass,0,.91,1.06,2.98,.035,.027)
    box('#cfa86a',0,.64,1.06,.26,.21,.04,0,0,.785)
    for(let side of [-1,1]){
     box('#885d42',side*1.42,.54,.5,.43,.87,1.07)
     for(let k=0;k<3;k++)box('#af784e',side*1.42,.28+.22*k,1.05,.37,.19,.04)
    }
    cylinder(brass,-1.4,1.13,.36,.17,.08)
    cylinder(brass,-1.4,1.48,.36,.028,.74)
    cylinder('#fce9bc',-1.4,1.86,.36,.21,.25)
    cylinder(brass,-1.4,2,.36,.095,.04)
    box('#254438',0,1.098,.43,1.64,.018,.91)
    box('#183930',0,1.33,-.89,.94,1.26,.18)
   }else{
    // Laminate wraparound bench with felt screens and a filing pedestal.
    box('#71928b',0,.98,.49,3.14,.13,1.32)
    surface('oak','#eeeedd',0,1.045,.49,3.18,.075,1.35)
    box('#e8e5d3',1.18,.57,.54,.64,.85,1.07)
    for(let k=0;k<3;k++){
      box('#c9d4c9',1.18,.31+k*.26,1.09,.56,.23,.05)
      box(mid,1.18,.38+k*.26,1.13,.24,.036,.04)
    }
    box('#bbcec2',-.24,.67,1.065,2.13,.56,.09)
    box('#3c7974',-.24,.7,1.12,1.98,.39,.035)
    for(let k=0;k<5;k++)box('#264c4a',-1+k*.1,.7,1.15,.035,.24,.02)
    // Waist-high textile dividers on the shared spine of each desk island.
    box('#cad8cf',0,.86,1.217,3.23,1.63,.105)
    box('#437974',0,1.35,1.154,3.14,.56,.045)
    box('#e7ebe1',0,1.688,1.219,3.24,.065,.138)
    box('#64968b',0,1.354,1.277,3.09,.52,.034)
    if(partition){
      box('#c6d3c9',partition*1.61,.864,.26,.067,1.64,1.97)
      box('#4b857f',partition*1.61,1.33,.26,.093,.61,1.9)
      box('#edf0e6',partition*1.61,1.68,.26,.112,.072,1.98)
    }
   }
   box('#7b9391',.09,1.12,.31,.87,.063,.34)
   box('#3c6363',-.546,1.108,.275,.436,.024,.426)
   if(!occupied)box('#c4d2c7',-.546,1.142,.282,.171,.092,.224)
   for(let k=0;k<3;k++)for(let j=0;j<9;j++)box(j===8?mint:pale,-.27+j*.09,1.16,.21+k*.1,.071,.036,.069)
   box('#acae9f',-.46,1.16,.76,.94,.15,.56)
   box('#f0ebd6',-.46,1.63,.76,1.32,.87,.41)
   box('#495f5d',-.46,1.65,.55,1.16,.71,.006)
   box('#d2d1c1',-.46,1.65,1.025,1.07,.67,.15)
   for(let k=0;k<9;k++)box('#586664',-.85+k*.094,1.8,1.105,.042,.18,.016)
   box('#536763',-.46,1.48,1.11,.41,.15,.02)
   box('#dbebe0',-.49,1.49,1.123,.23,.035,.009)
   box(occupied?'#78ffb5':'#6a787b',.04,1.24,.546,.085,.04,.02)
   consoleFace(a)
   if(occupied){
     seated(a,()=>worker(a,false,true))
     guests.push({a,desk:origin.clone()})
   }
   cylinder(pale,.99,1.23,.52,.12,.29);cylinder('#81523a',.99,1.38,.52,.099,.02)
   box(c,.64,1.115,.72,.39,.066,.45,0,.1)
   box(pale,.64,1.154,.72,.31,.02,.37,0,.1)
   box(a.hex,1.155,1.14,.96,.29,.12,.15)
   origin.identity()
 }
 // Animate only successive verified observations. No animation on navigation.
 let previous=new Map(),walks=[],ranges=new Map()
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 function seated(a,draw){
   const start=parts.get(unit)?.length||0
   draw()
   ranges.set(a.key,[start,parts.get(unit).length])
 }
 function gymApproach(s){
   if(s.dining){
     const lane=s.x+(s.x<13.46||s.x>16&&s.x<18.1?-1.33:1.33)
     return s.z>14?[[lane,11.72,-depth],[lane,s.z,-depth],[s.x,s.z,-depth]]:[[s.x,11.72,-depth],[s.x,s.z,-depth]]
   }
   if(s.lower){
     const path=[[-10.28,11.32,-depth],[-10.28,16.83,-depth]]
     if(s.pool)return [...path,[s.x-1.76,16.83,-depth],[s.x-1.76,s.z,-depth],[s.x,s.z,-depth]]
     const door=s.groupIndex===2?13.77:s.groupIndex===1?6.65:-.08
     const aisle=s.z<20?18.15:23.05
     return [...path,[door,16.83,-depth],[door,aisle,-depth],[s.x,aisle,-depth],[s.x,s.z,-depth]]
   }
   // Board from the side behind the handrails, clear of the console.
   if(s.running){
     const side=s.x-1.22
     return [[side,11.32,-depth],[side,15.15,-depth],[s.x,15.15,s.y-depth],[s.x,s.z,s.y-depth]]
   }
   return [[s.x,11.32,-depth],[s.x,s.z,-depth]]
 }
 function route(d,index){
   const s=seat(index),exit=d.reverse?-1:1
   const path=[[d.x,d.z-exit*.43*d.scale],[d.x+exit*.91,d.z-exit*.51*d.scale]]
   if(index===13)return [[d.x,d.z-.5],[-1.54,-4.68],[-2.6,-4.55],[-4.1,-4.62],[s.x,s.z]]
   const aisle=d.reverse?7.9:.07
   if(s.gym||s.lower){
     path.push([d.x+exit*.91,aisle],[-7.22,aisle],[-7.22,3.59],[stairX,3.59],[stairX,stairTop],
       [stairX,stairTop+stairRun,-depth],[stairX,11.32,-depth],...gymApproach(s))

     return path
   }
   path.push([d.x+exit*.91,aisle],[12.98,aisle])
   if(s.game){
     path.push([12.98,6.38],[s.x,6.38])
   }else{
     path.push([12.98,-1.12],[14.18,-1.12])
     if(index>=7)path.push([14.43,.84],[19.12,.84],[19.12,s.z])
     else if(index===0)path.push([14.34,-3.99],[s.x,-3.99])
     else if(index===2)path.push([14.58,s.z])
     else{
       path.push([14.43,.84])
       if(index===3)path.push([s.x,.84])
       else path.push([19.12,.84],[19.12,s.z])
     }
   }
   path.push([s.x,s.z])
   return path
 }
 // The common junction is the east end of the clear aisle. Reuse the
 // same approaches for both directions, including the lower landing.
 function approach(index){
   const points=route({x:0,z:0,reverse:false,scale:1},index).slice(3)
   if(seat(index).gym||seat(index).lower)points.unshift([12.98,.07])
   return points
 }
 // Bind the new stationary mesh to the visible walker, never to a
 // destination they have not reached. Paths use [x,z,elevation].
 function beginWalk(a,desk,index,back,delay,old){

   const transfer=desk.seat!=null&&desk.working===false&&!back
   let path
   if(transfer&&[seat(desk.seat),seat(index)].every(s=>s.gym||s.lower)){
     const src=gymApproach(seat(desk.seat)),dst=gymApproach(seat(index))
     while(src.length>1&&dst.length>1&&src[1][0]===dst[1][0]&&src[1][1]===dst[1][1]){src.shift();dst.shift()}
     if(src[0][0]===dst[0][0]&&src[0][1]===dst[0][1])dst.shift()
     path=src.reverse().concat(dst)
   }else path=transfer?approach(desk.seat).reverse().concat(approach(index).slice(1)):route(desk,index)
   if(back)path.reverse()
   if(old){
     const joins=[path]
     if(back&&old.source!=null)joins.push(route(desk,old.source).reverse())
     path=redirect(old.path,old.segment??0,old.point??old.path[0],joins)
   }
   path=path.filter((v,i)=>!i||!samePlace(v,path[i-1]))
   if(path.length<2)return
   let distance=0
   const segments=path.slice(1).map(([x,z,y=0],i)=>{
     const [px,pz,py=0]=path[i],dx=x-px,dz=z-pz,dy=y-py,len=Math.hypot(dx,dz,dy)
     const span=dy?len*1.42:len
     distance+=span
     return {px,pz,py,dx,dz,dy,len:span,end:distance,angle:Math.atan2(dx,dz)}
   })
   const {target,saved}=hideArrival(a.key)
   origin.makeTranslation(0,0,.42);worker(a,true,true);origin.identity()
   const actor=flush(),limbs=[]

   for(const side of [-1,1]){
     for(const leg of [true,false]){
       const joint=new T.Group()
       joint.position.set(side*(leg?.18:.433),leg?.87:1.24,0)
       const segment=(col,y,z,w,h,d)=>{
         const piece=new T.Mesh(unit,new T.MeshStandardMaterial({color:col}))
         piece.scale.set(w,h,d);piece.position.set(0,y,z);piece.castShadow=true;joint.add(piece)
       }
       if(leg){
         segment(mid,-.36,0,.26,.72,.28);segment(dark,-.76,.07,.27,.18,.4)
       }else{
         const skin=['#f0b685','#d9915d','#ffd2a6'][a.seed%3]
         segment(a.color,-.19,0,.19,.41,.23)
         segment(skin,-.42,0,.12,.09,.12);segment(skin,-.52,0,.18,.18,.2)
       }
       limbs.push({joint,side,leg});actor.add(joint)
     }
   }
   const tag=document.createElement('span')
   tag.className='inTransit';tag.textContent=a.pinName
   labels.append(tag)
   walks.push({key:a.key,actor,tag,limbs,target,saved,path,segments,distance,source:transfer?desk.seat:null,start:performance.now()+(old? -320:delay),
     from:old?.actor.scale.x??(back||transfer?1:desk.scale),to:back?desk.scale:1,angle:back?(desk.reverse?Math.PI:0):seat(index).angle,
     initial:transfer?seat(desk.seat).angle:back?seat(index).angle:(desk.reverse?Math.PI:0)})
 }
 function hideArrival(key){
   const target=group.children.find(m=>m.geometry===unit),saved=[]
   const [first,end]=ranges.get(key)
   for(let i=first;i<end;i++){
     const pose=new T.Matrix4();target.getMatrixAt(i,pose);saved.push([i,pose])
     target.setMatrixAt(i,new T.Matrix4().makeScale(0,0,0))
   }
   target.instanceMatrix.needsUpdate=true
   return {target,saved}
 }
 function settle(w){
   for(const [i,m] of w.saved)w.target.setMatrixAt(i,m)
   w.target.instanceMatrix.needsUpdate=true
   w.tag.remove();world.remove(w.actor)
   w.actor.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.isMesh)m.material.dispose()})
   gpu.shadowMap.needsUpdate=true
 }
 function stopWalks(){
   walks.forEach(settle);walks=[]
   delete stage.dataset.walking
 }
 function stride(t){
   if(!walks.length)return
   if(reduced.matches){stopWalks();return}
   walks=walks.filter(w=>{
     const seconds=Math.max(0,(t-w.start)/1000),duration=w.distance/5.6
     if(seconds>=duration+.64){settle(w);return false}
     const distance=T.MathUtils.clamp((seconds-.32)*5.6,0,w.distance)
     w.segment=w.segments.findIndex(s=>s.end>=distance)
     const seg=w.segments[w.segment]
     const f=1-(seg.end-distance)/seg.len
     w.point=[seg.px+seg.dx*f,seg.pz+seg.dz*f,seg.py+seg.dy*f]
     const standing=Math.min(1,seconds/.32,(duration+.64-seconds)/.32)
     const step=(Math.abs(seg.dy)>1?Math.sin(f*12*Math.PI):Math.sin(distance*3.7))*Math.min(1,distance*2,(w.distance-distance)*2)
     const scale=T.MathUtils.lerp(w.from,w.to,distance/w.distance)
     w.actor.position.set(seg.px+seg.dx*f,seg.py+seg.dy*f+.11*(standing-1)+Math.abs(step)*.063,seg.pz+seg.dz*f)
     w.actor.scale.setScalar(scale)
     const angle=seconds<.32?w.initial:w.angle
     w.actor.rotation.y=angle+Math.atan2(Math.sin(seg.angle-angle),Math.cos(seg.angle-angle))*standing
     for(const {joint,side,leg} of w.limbs){
       const lift=Math.abs(seg.dy)>1?Math.max(0,side*Math.cos(f*12*Math.PI)):0
       joint.rotation.x=leg?side*step*(seg.dy?.34:.56)-(1-standing)*1.23:-side*step*.46-.17
       if(leg){
         const pos=w.actor.position,stairs=Math.abs(seg.dy)>1
         const clearance=stairs||!seg.dy?
           shoeLift(joint.rotation.x,scale,pos.y-(stairs?0:seg.py),pos.z,Math.cos(seg.angle),stairs):0
         joint.position.y=.87+Math.max(.2*lift,clearance)
       }
     }
     return true
   })
   gpu.shadowMap.needsUpdate=true
   if(walks.length){stage.dataset.walking=String(walks.length);invalidate()}
   else delete stage.dataset.walking
 }
 let near=null,layoutKey='',unfocused=false,background=false
 let lastScorePaint=-Infinity,scoreTimer
 function animatePeople(t){
   const visible=guests.filter(p=>!walks.some(w=>w.key===p.a.key))
   const still=reduced.matches||unfocused||background||fps===15
   const playing=!unfocused&&!background&&(!tea||tea==='games')&&visible.some(p=>p.game)
   serveBar(t,still||!!tea&&tea!=='cafe'&&tea!=='counter'||closeUp,
     visible.filter(p=>p.dining).map(p=>p.a.activity))
   if(!still&&(tea==='cafe'||tea==='counter'))invalidate()
   relax(visible,t,still,tea,playing)
   if(playing&&tea==='games'&&t-lastScorePaint>=250){showScores();lastScorePaint=t}
   clearTimeout(scoreTimer)
   if(playing&&still)scoreTimer=setTimeout(invalidate,800)
   for(const p of visible)if(p.running){
     const mesh=group.children.find(m=>m.geometry===unit)
     const [first,end]=ranges.get(p.a.key)
     if(!p.heights)p.heights=Array.from({length:end-first},(_,i)=>mesh.instanceMatrix.array[16*(first+i)+13])
     p.heights.forEach((y,i)=>{mesh.instanceMatrix.array[16*(first+i)+13]=y+p.bob})
     mesh.instanceMatrix.needsUpdate=true
   }
   if(!still&&!walks.length&&visible.some(p=>!tea||(near?p.a.key===picked&&p.desk:p.a.lounge===tea)))invalidate()
 }
 let group,points=[],picked='',cache='',blocked=false,hidden=false,raf=0,pending=true,last=0
 let wide=false,homeAngle=.43,angle=homeAngle,zoom=1,fps=30,width=0,height=0
 const vector=new T.Vector3()
 // Keep highlights independent of the seat cache and movement timeline.
 // Separate markers follow bodies even when there is no visible nameplate.
 const gems=new Map(),pose=new T.Matrix4()
 function highlight(ids,description){
   let changed=false
   for(const {key,el} of points){
     const marked=ids.has(key)
     el.classList.toggle('participant',marked)
     if(marked)el.setAttribute('aria-description',description)
     else el.removeAttribute('aria-description')
   }
   for(const w of walks)w.tag.classList.toggle('participant',ids.has(w.key))
   for(const [key,el] of gems)if(!ids.has(key)||!ranges.has(key)){
     el.remove();gems.delete(key)
   }
   for(const key of ranges.keys())if(ids.has(key)&&!gems.has(key)){
     const el=document.createElement('i')
     el.className='taskGem'
     el.setAttribute('aria-hidden','true')
     el.dataset.person=key
     el.hidden=true
     stage.append(el)
     gems.set(key,el)
     changed=true
   }
   if(changed)invalidate()
 }
 function placeGems(){
   if(!gems.size)return
   const mesh=group.children.find(m=>m.geometry===unit)
   for(const [key,el] of gems){
     const walk=walks.find(w=>w.key===key)
     if(walk){
       vector.copy(walk.actor.position)
       vector.y+=2.27*walk.actor.scale.x
     }else{
       // The second box of every worker is the head, in world coordinates.
       const range=ranges.get(key)
       if(!range||!mesh){el.hidden=true;continue}
       mesh.getMatrixAt(range[0]+1,pose)
       vector.set(0,1.06,0).applyMatrix4(pose)
     }
     vector.project(camera)
     const x=Math.round((1+vector.x)*width/2),y=Math.round((1-vector.y)*height/2)-4
     el.hidden=x<0||x>width||y<0||y>height
     const transform='translate('+x+'px,'+y+'px) rotate(45deg)'
     if(el._position!==transform){el.style.transform=transform;el._position=transform}
   }
 }
 function size(){
   width=stage.clientWidth;height=stage.clientHeight
   if(!width||!height)return
   const budget=fps===60?5500000:3600000
   gpu.setPixelRatio(Math.min(devicePixelRatio,fps===15?1:2,Math.sqrt(budget/(width*height))))
   gpu.setSize(width,height,false)
   invalidate()
 }
 function render(t){
   raf=0
   if(blocked||hidden||document.hidden||!pending||!width||!height)return
   if(t-last+1<1000/fps){invalidate();return}
   pending=false;last=t;stride(t)
   animatePeople(t)
   const counter=tea==='counter'
   const focus={counter:[15.7,10.54,5.44],cafe:[15.7,12.77,12.2],lounge:[10.17,20.05,22.45],pool:[-5.72,20.3,13.2]}[tea]
   const lower=tea==='gym'||!!focus
   const scoreSpace=tea==='games'?(innerWidth<=560?116:76):0
   const w=(focus?Math.max(focus[2],(counter?3.55:tea==='cafe'?7.85:10.6)*width/Math.max(1,height-80)):lower?Math.max(23.4,12.8*width/Math.max(1,height-75)):near?Math.max(5.45,4.55*width/Math.max(1,height-50)):closeUp?Math.max(13.9,10.75*width/Math.max(1,height-94)):tea?Math.max(12.2,10.3*width/Math.max(1,height-scoreSpace-90)):Math.max(43,30.8*width/Math.max(1,height-90)))/zoom,h=w*height/width
   Object.assign(camera,{left:-w/2,right:w/2,top:h/2+scoreSpace*w/(2*width),bottom:-h/2+scoreSpace*w/(2*width)})
   camera.position.set(34*Math.sin(angle),counter?15:near?68:27.7,34*Math.cos(angle))
   const cx=focus?focus[0]:lower?-.41:near?near.x:closeUp?-2.5:tea?17.17:4.25,cz=focus?focus[1]:lower?12.8:near?near.z:closeUp?-3.65:tea==='games'?5.49:tea?-2.28:8.35
   camera.position.x+=cx;camera.position.z+=cz
   camera.near=counter?35.7:.1
   const centerY=counter?1.59-depth:lower?1.24-depth:near||tea||closeUp?1.24:.42
   camera.position.y+=centerY-1.24
   camera.lookAt(cx,centerY,cz);camera.updateProjectionMatrix()
   const show=Math.sin(angle)>-.04&&Math.cos(angle)>-.04
   if(show!==walls.visible){walls.visible=sign.visible=show;gpu.shadowMap.needsUpdate=true}
   gpu.render(world,camera)
   placeGems()
   for(const w of walks){
     vector.copy(w.actor.position);vector.y+=2.4*w.actor.scale.x;vector.project(camera)
     w.tag.style.transform='translate(-50%,-100%) translate('+Math.round((1+vector.x)*width/2)+'px,'+Math.round((1-vector.y)*height/2)+'px)'
   }

   const placement=[width,height,angle,zoom].join('/')
   if(layoutKey===placement)return
   layoutKey=placement
   // Keep badges clear of the controls, other labels, and seated workers.
   const agents=points.filter(p=>!p.guest&&!p.chief).length
   const slots=Math.max(1,...[true,false].map(side=>points.filter(p=>!p.guest&&!p.chief&&p.reverse===side).length))
   const pinWidth=Math.max(35,Math.min(153,Math.floor((width-18-(slots-1)*9)/slots)))
   labels.style.setProperty('--pin-width',pinWidth+'px')
   labels.classList.toggle('tight',pinWidth<126)
   const anchors=points.filter(p=>!!p.guest===!!tea).map(p=>{
     vector.set(p.x,p.y,p.z).project(camera)
     return {p,ax:Math.round((1+vector.x)*width/2),ay:Math.round((1-vector.y)*height/2),
       half:p.el.offsetWidth/2,boxH:p.el.offsetHeight}
   })
   // Dedicated rails for each side of the island. Resolve the whole row
   // in screen space so one long title cannot push its neighbour over a desk.
   const crew=anchors.filter(a=>!a.p.guest&&!a.p.chief)
   if(crew.length>=2&&!tea){
     const aft=Math.cos(angle)>0
     const rows=[false,true].map(below=>crew.filter(a=>(a.p.reverse===aft)===below).sort((a,b)=>a.ax-b.ax))
     const inset=9,gap=9
     const chief=anchors.find(a=>a.p.chief)
     const card=Math.max(...anchors.map(a=>a.boxH))
     const topLimit=66+card+(chief?card+gap:0)
     const bottomLimit=height-66
     const top=T.MathUtils.clamp(Math.min(...crew.map(a=>a.ay))-11,topLimit,bottomLimit-card-gap)
     const bottom=T.MathUtils.clamp(Math.max(...crew.map(a=>a.ay+a.p.scale*width/w*1.9))+card+10,top+card+gap,bottomLimit)
     function rail(item,x,y,below,anchor){
       const {p,ax,boxH}=item
       p.el.classList.toggle('below',below)
       p.el.style.transform='translate(-50%,-100%) translate('+x+'px,'+y+'px)'
       const edge=below?y-boxH:y
       const dx=ax-x,dy=anchor-edge,len=Math.hypot(dx,dy)
       p.line.hidden=len<5||len>width*.36
       p.line.style.width=len+'px'
       p.line.style.transform='translate('+x+'px,'+edge+'px) rotate('+Math.atan2(dy,dx)+'rad)'
     }
     if(chief)rail(chief,T.MathUtils.clamp(chief.ax,inset+chief.half,width-inset-chief.half),T.MathUtils.clamp(chief.ay,66+card,top-card-gap),false,chief.ay)
     for(const [index,row] of rows.entries()){
       if(!row.length)continue
       const below=!!index
       const len=row.reduce((n,a)=>n+2*a.half,0)+gap*(row.length-1)
       const middle=(row[0].ax+row.at(-1).ax)/2
       let left=T.MathUtils.clamp(middle-len/2,inset,width-inset-len)
       for(const a of row){
         const foot=a.ay+(below?a.p.scale*width/w*1.79:0)
         rail(a,left+a.half,below?bottom:top,below,foot)
         left+=a.half*2+gap
       }
     }
     return
   }
   const placed=[]
   for(const {p,ax,ay,half,boxH} of anchors){
     const shift=p.chief&&walls.visible?Math.min(35,width*.05):0
     const below=!p.chief&&!p.guest&&((Math.cos(angle)>0)===p.reverse)
     p.el.classList.toggle('below',below)
     const offset=below?Math.ceil((p.working?2.32:1.93)*p.scale*width/w*.79)+boxH+4:0
     const x0=ax-shift,y0=ay+offset
     const xs=[x0],ys=[y0]
     for(const b of placed){
       xs.push(b.x-b.half-half-6,b.x+b.half+half+6)
       ys.push(b.y-b.boxH-7,b.y+boxH+7)
     }
     const chief=anchors[0]
     if(chief.p.chief&&chief.p.working&&!p.chief){
       xs.push(chief.ax-half-17,chief.ax+half+17)
     }
     let best=Infinity,pos
     for(const tx of xs)for(const ty of ys){
       const x=T.MathUtils.clamp(tx,half+5,width-half-5)
       const y=T.MathUtils.clamp(ty,boxH+64,height-62)
       let cost=(x-x0)**2+1.7*(y-y0)**2
       if(cost>=best)continue
       if(placed.some(b=>Math.abs(b.x-x)<b.half+half+4&&y>b.y-b.boxH-5&&y-boxH<b.y+5))continue
       for(const a of anchors){
         if(a.p.working&&Math.abs(a.ax-x)<half+12&&y>a.ay+3&&y-boxH<a.ay+31)cost+=3600
       }
       if(cost<best){best=cost;pos={x,y,half,boxH}}
     }
     if(!pos)pos={x:x0,y:y0,half,boxH}
     const {x,y}=pos
     placed.push(pos)
     p.el.style.transform='translate(-50%,-100%) translate('+x+'px,'+y+'px)'
     const anchorY=below?y-boxH:y
     const dx=ax-x,dy=ay+(below?offset-boxH-6:0)-anchorY,length=Math.hypot(dx,dy)
     p.line.hidden=length<16
     if(length>=16){
       p.line.style.width=length+'px'
       p.line.style.transform='translate('+x+'px,'+anchorY+'px) rotate('+Math.atan2(dy,dx)+'rad)'
     }
   }
 }
 function invalidate(){
   pending=true
   if(!raf&&!blocked&&!hidden&&!document.hidden)raf=requestAnimationFrame(render)
 }
 function update(desks,selected,suite=false,pantry=false,observe=false){
   const extend=!suite
   if(pantry!=='deskView')near=null
   if(suite!==closeUp||wide!==extend||tea!==pantry){
     tea=pantry
     closeUp=suite;wide=extend
     homeAngle=suite ? .39 : tea==='games' ? .38 : tea==='gym' ? .25 : tea==='pantry' ? .33 : tea==='counter' ? .035 : tea==='cafe' ? .095 : tea==='pool' ? .58 : tea ? .17 : .25
     angle=homeAngle;zoom=1
   }
   shadow.scale.set(1.95,1.16,1);shadow.position.set(5,-depth-.66,1.4)
   librarySign.visible=bookWall.visible=tea!=='cafe'&&tea!=='counter'
   games.visible=tea!=='pantry'
   suiteRoom.visible=true
   front.visible=!closeUp&&tea!=='deskView'
   // Reports should not interrupt a walk or rebuild occupied desks.
   const id=JSON.stringify([document.documentElement.lang,desks.map(a=>[a.key,a.state,a.slot,a.seat,a.activity,a.role,a.pinName,a.pinRole,a.tier,a.color,a.jacket]),selected,closeUp,tea])
   if(id===cache){
     const people=new Map(desks.map(a=>[a.key,a]))
     for(const {el,key,guest} of points){
       const a=people.get(key)
       if(!a)continue
       describe(el,a)
       if(!guest&&el.lastElementChild.textContent!==pinText(a)){
         el.lastElementChild.textContent=pinText(a)
         layoutKey='';invalidate()
       }
     }
     for(const screen of screens.children){
       const a=people.get(screen.userData.key)
       if(!a||screen.userData.history===screenKey(a))continue
       screen.userData.history=screenKey(a)
       paintScreen(a,screen.material.map.image)
       screen.material.map.needsUpdate=true;invalidate()
     }
     return
   }
   const moving=new Map()
   if(!tea&&!closeUp&&!unfocused&&!background&&!hidden&&!document.hidden&&!reduced.matches){
     for(const w of walks)moving.set(w.key,w)
     walks=[]
   }else stopWalks()
   const next=new Map(),trips=[]
   guests.length=0; ranges.clear()
   layoutKey='';cache=id;picked=selected
   if(group){world.remove(group);group.children.forEach(m=>m.dispose())}
   for(const material of new Set(screens.children.map(m=>m.material))){
     material.map.dispose();material.dispose()
   }
   screens.clear()
   // Keep the original desk controls mounted during a change of room.
   const retained=new Map()
   for(const p of points){
     if(!p.guest&&!tea&&observe)retained.set(p.key,p)
     else {p.el.remove();p.line.remove()}
   }
   points=[]
   for(const i of pads)if(tea!=='pantry'&&!desks.some(a=>a.seat===i))
     controller(seat(i).x,.98,5.35,seat(i).consoleIndex)

   const chairs=new Set([40,41,42,43,44,45,46,47,48,32,33,34])
   for(const a of desks)if(a.lounge==='lounge')chairs.add(a.seat)
   for(const index of chairs)loungeChair(index)
   const workers=desks.filter(a=>a.slot!=null)
   const cols=Math.max(4,...workers.map(a=>1+Math.floor(a.slot/2)))
   const vacant={role:'AGENT',state:'ended',color:'#638882',hex:'#93a29e'}
   const stations=closeUp?[]:Array.from({length:cols*2},(_,slot)=>workers.find(a=>a.slot===slot)||{...vacant,slot})
   const chiefDesk=desks.find(a=>a.role==='CEO')
   if(chiefDesk)stations.unshift(chiefDesk)
   for(const a of desks){
     if(a.role==='CEO'||a.seat==null)continue
     const prior=previous.get(a.key)
     next.set(a.key,{seat:a.seat,working:false})
     if(observe&&!unfocused&&!background&&prior&&(prior.working||(prior.seat!=null&&prior.seat!==a.seat))&&!tea&&!closeUp&&!hidden&&!document.hidden&&!reduced.matches)
       trips.push([a,prior,a.seat,false])
     rest(a,a.seat,a.key===picked)
   }
   stations.forEach(a=>{
     const chief=a.role==='CEO',j=a.slot??0
     const col=Math.floor(j/2),reverse=!chief&&j%2===1
     const scale=chief?1.18:Math.min(1.14,5.17/cols)
     const active=a.key===picked
     const split=cols>3?Math.ceil(cols/2):cols
     const half=col>=split
     const span=cols*3.265*scale+(cols>3?2.27:0)
     const x=chief?-.32:2.54-span/2+(col+.5)*3.265*scale+(half?2.27:0)
     const z=chief?-4.08:3.86+(reverse?1:-1)*scale*1.286
     const partition=(col+1!==split&&col+1<cols)?(reverse?-1:1):0
     if(!a.key){desk(a,x,z,false,scale,reverse,partition);return}
     const prior=previous.get(a.key),place={x,z,scale,reverse,seat:a.seat,working:a.state==='working'}
     if(tea==='deskView'&&active){
       if(near?.key!==a.key||near.reverse!==reverse){
         angle=homeAngle=(reverse?0:Math.PI)+.80;zoom=1
       }
       near={key:a.key,x,z,reverse}
     }
     next.set(a.key,place)
     if(observe&&!unfocused&&!background&&prior&&!tea&&!closeUp&&!hidden&&!document.hidden&&!reduced.matches){
       if(prior.working&&a.resting)trips.push([a,prior,a.seat,false])
       if(prior.seat!=null&&place.working)trips.push([a,place,prior.seat,true])
     }
     desk(a,x,z,active,scale,reverse,partition)
     if(a.resting)rest(a,a.seat,active)
     if(tea)return
     const oldPin=retained.get(a.key)
     retained.delete(a.key)
     const el=oldPin?.el||document.createElement('button')
     el.className='pin '+a.state+(active?' selected':'');el.dataset.key=a.key
     el.style.setProperty('--c',a.hex);el.style.setProperty('--ink',a.ink);el.setAttribute('aria-pressed',active)
     const header=JSON.stringify([a.pinName,a.pinRole,a.tierName,a.compact])
     if(el._header!==header){
       el._header=header
       el.innerHTML='<span><i class="dot"></i></span><small></small>'
       if(a.tierName){
         const tag=document.createElement('b')
         tag.className='tier '+a.tier
         tag.textContent=a.tierName
         el.firstElementChild.append(tag)
       }
       if(a.compact){
         const name=document.createElement('strong')
         name.textContent=a.pinName
         el.firstElementChild.append(name)
       }else el.firstElementChild.append(a.pinName)
       if(!a.compact&&!chief&&a.pinRole){
         const position=document.createElement('b')
         position.className='jobTitle'
         position.textContent=a.pinRole
         el.firstElementChild.append(position)
       }
     }
     if(el.lastElementChild.textContent!==pinText(a))el.lastElementChild.textContent=pinText(a)
     describe(el,a)
     const line=oldPin?.line||document.createElement('i')
     line.className='leader'
     line.style.background=a.ink
     if(!oldPin)labels.append(line,el)
     const sofa=chief&&a.resting
     points.push({chief,reverse,scale,line,working:a.state==='working',x:sofa?-5.29:x,centerZ:sofa?-5.18:z,z:sofa?-5.18:z+(reverse?.48:-.48)*scale,y:sofa?2.42:scale*(reverse?2.38:a.state==='working'?2.36:1.94),key:a.key,el})
   })
   for(const p of retained.values()){p.el.remove();p.line.remove()}
   group=flush()
   previous=next
   for(const [key,w] of moving){
     const continuing=next.has(key)&&ranges.has(key)&&!trips.some(([a])=>a.key===key)
     if(continuing){
       Object.assign(w,hideArrival(key))
       walks.push(w)
     }else settle(w)
   }
   trips.forEach((trip,i)=>beginWalk(...trip,i*260,moving.get(trip[0].key)))
   if(!walks.length)delete stage.dataset.walking
   gpu.shadowMap.needsUpdate=true;invalidate()
 }
 function action(key){
   if(key==='home'){angle=homeAngle;zoom=1}
   if(key==='left')angle-=Math.PI/6
   if(key==='right')angle+=Math.PI/6
   if(key==='plus'||key==='minus')zoom=T.MathUtils.clamp(zoom*(key==='plus'?1.16:1/1.16),.68,2.6)
   invalidate()
 }
 let drag
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,a:angle};canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(drag){angle=drag.a+(e.clientX-drag.x)*.008;invalidate()}}
 canvas.onpointercancel=()=>drag=null
 const ray=new T.Raycaster(),bounds=new T.Box3(),hit=new T.Vector3()
 canvas.onpointerup=e=>{
   if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5){
    let r=canvas.getBoundingClientRect(),best=Infinity,choice
    ray.setFromCamera({x:(e.clientX-r.left)/width*2-1,y:1-(e.clientY-r.top)/height*2},camera)
    // Hit the actual figures first, including lounge occupants whose
    // nameplates only appear in close-up. Keep desks as larger targets.
    const figures=group?.children.find(m=>m.geometry===unit)
    if(figures)for(const {instanceId,distance} of ray.intersectObject(figures,false)){
     for(const [key,[first,end]] of ranges){
      if(instanceId>=first&&instanceId<end){choice=key;best=distance;break}
     }
     if(choice)break
    }
    for(const w of walks){
     const body=ray.intersectObject(w.actor,true)[0]
     if(body&&body.distance<best){choice=w.key;best=body.distance}
    }
    if(!choice)for(const p of points){
     bounds.min.set(p.x-1.43*p.scale,p.lower?-depth:.1,p.centerZ-1.15*p.scale);bounds.max.set(p.x+1.43*p.scale,p.guest?2.3-(p.lower?depth:0):1.91*p.scale,p.centerZ+1.15*p.scale)
     if(ray.ray.intersectBox(bounds,hit)&&hit.distanceTo(camera.position)<best){
      best=hit.distanceTo(camera.position);choice=p.key
     }
    }
    if(choice)choose(choice)
   }
   drag=null
 }
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.0015),.68,2.6);invalidate()},{passive:false})
 canvas.addEventListener('webglcontextlost',()=>{blocked=true;fallback()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stopWalks();previous.clear();cancelAnimationFrame(raf);raf=0}else invalidate()})
 reduced.addEventListener('change',()=>{invalidate()})
 window.addEventListener('office-focus',e=>{
   background=!e.detail
   if(background){stopWalks();previous.clear()}
   invalidate()
 })
 window.addEventListener('blur',()=>{unfocused=true;stopWalks();invalidate()})
 window.addEventListener('focus',()=>{unfocused=false;invalidate()})
 night.addEventListener('change',syncLight)
 syncLight()
 new ResizeObserver(size).observe(stage);size()
 return {update,action,highlight,quality(n){fps=n;gpu.shadowMap.enabled=n!==15;gpu.shadowMap.needsUpdate=true;size()},pause(h){hidden=h;if(h){stopWalks();}else size()}}
}
