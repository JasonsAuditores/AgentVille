import * as T from './vendor/three.module.min.js'

// Shared batches for hands, props and luminous terminal overlays.
export function leisure(world,unit,round,paint,tv,depth,arcade){
 const props=[unit,round,unit,new T.IcosahedronGeometry(1,1)].map((geo,i)=>{
   const m=new T.InstancedMesh(geo,i===2?new T.MeshBasicMaterial():paint,i?192:768)
   m.frustumCulled=false;m.count=0;m.setColorAt(0,new T.Color())
   m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   world.add(m)
   return m
 })
 const base=new T.Matrix4(),local=new T.Matrix4(),transform=new T.Matrix4(),part=new T.Object3D()
 const tint=new T.Color(),up=new T.Vector3(0,1,0),dir=new T.Vector3()
 function place(index,color){
   const mesh=props[index]
   mesh.setMatrixAt(mesh.count,transform.multiplyMatrices(local,part.matrix))
   mesh.setColorAt(mesh.count++,tint.set(color))
 }
 function piece(c,x,y,z,w,h,d,index=0){
   part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(0,0,0);part.updateMatrix()
   place(index,c)
 }
 function link(c,a,b,w){
   part.position.lerpVectors(a,b,.5)
   dir.subVectors(b,a);part.scale.set(w,dir.length()+.05,w)
   part.quaternion.setFromUnitVectors(up,dir.normalize());part.updateMatrix();place(0,c)
 }
 const hand=new T.Vector3(),joint=new T.Vector3(),shoulder=new T.Vector3(),tmp=new T.Matrix4()
 function arm(a,side,x,y,z,skin,working=false){
   hand.set(x,y,z);shoulder.set(.335*side,1.265,.005)
   // Bend the elbow down and out as the cup comes up to the lips.
   joint.lerpVectors(shoulder,hand,.5)
   dir.subVectors(hand,shoulder)
   const bend=Math.sqrt(Math.max(.007,.39**2-dir.lengthSq()*.25))
   dir.normalize()
   const outward=part.position.set(side*.44,-1,-.1)
   outward.addScaledVector(dir,-outward.dot(dir)).normalize()
   joint.addScaledVector(outward,bend)
   if(working){
     // Rest the forearm above the front edge instead of clipping the desk.
     joint.y=Math.max(1.22,joint.y)
     joint.z=Math.min(.32,joint.z)
   }
   link(a.color,shoulder,joint,.185);link(a.color,joint,hand,.155)
   piece(skin,x,y,z,.18,.16,.18)
 }
 const smooth=x=>T.MathUtils.smoothstep(x,0,1)
 // Illustrative motion only. The cursor never changes the recorded event grid.
 const skinOf=a=>['#f0b685','#d9915d','#ffd2a6'][a.seed%3]
 const mix=T.MathUtils.lerp
 function operate({a,desk},time,still){
   local.copy(desk)
   const skin=skinOf(a)
   const t=still?0:time*(.93+(a.seed%13)*.011)+(a.seed%89)*.317
   const cycle=t%8.6
   const reach=smooth((cycle-4.18)/.56)*smooth((8.14-cycle)/.55)
   const move=smooth((cycle-4.74)/.35)*smooth((7.58-cycle)/.34)
   const typing=still?0:smooth(cycle/.38)*smooth((4.18-cycle)/.4)
   const mouseX=-.546+move*.106*Math.sin((cycle-4.7)*3.28)
   const mouseZ=.282+move*.073*Math.sin((cycle-4.7)*5.12)
   const click=move*Math.pow(.5+.5*Math.sin(t*8),4)
   piece('#c4d2c7',mouseX,1.142,mouseZ,.171,.092,.224)
   piece('#334643',mouseX,1.19,mouseZ+.043,.032,.018,.084)
   for(const side of [-1,1]){
     const r=side<0?reach:0
     const pulse=.5+.5*Math.cos(t*14.4+side*1.69+.52*Math.sin(t*3.2))
     const tap=typing*pulse*pulse
     const keyX=.088+side*.176+typing*.085*Math.sin(t*4.2+side)
     const keyZ=.255+typing*.05*Math.cos(t*5.1+side)
     const x=mix(keyX,mouseX,r),z=mix(keyZ,mouseZ-.026,r)
     const y=1.27+.072*typing-.072*tap+.106*Math.sin(Math.PI*r)-r*.009*click
     local.multiply(tmp.makeTranslation(0,0,-.42))
     arm(a,side,x,y,z+.42,skin,true)
     local.copy(desk)
     for(const d of [-1,1]){
       piece(skin,x+d*.045,y-.026-.031*tap*(d===side?1:.36),z+.103,.074,.072,.099)
     }
   }
   // The same hand trajectory drives the amber pointer, and taps pulse
   // the scan line. No text, completion percentage or simulated report.
   const ix=-.46-(mouseX+.546)*3.5,iy=1.63+(mouseZ-.282)*1.62
   const ink='#ffe58a'
   if(move>.01){
     piece(ink,ix,iy,.533,.014,.127,.008,2)
     piece(ink,ix,iy,.533,.122,.014,.008,2)
     piece('#ffffff',ix,iy,.524,.033+.047*click,.033+.047*click,.007,2)
   }else{
     const row=.5-.5*Math.cos(t*3.25)
     const scan=1.735-.238*row
     const x=-.028-.856*(.5-.5*Math.cos(t*2.95))
     piece('#39ccd3',-.46,scan,.535,.99,.009,.006,2)
     piece(ink,x,scan+.029,.529,.071,.05,.007,2)
     piece(ink,x,1.377,.535,.12,.022,.006,2)
   }
 }
 const hip=new T.Vector3(),knee=new T.Vector3(),ankle=new T.Vector3()
 function jog(p,time,still){
   const {a,i,x,y,z,angle}=p
   base.makeRotationY(angle).setPosition(x,y-depth,z)
   local.copy(base)
   const cycle=still?0:(time*(1.32+.08*(i-14))+a.seed*.083)%1
   p.bob=still?0:.044*(1-Math.cos(4*Math.PI*(cycle-.18)))
   // Foot contact occupies 38% of a stride. Match the tread's speed to
   // the planted foot and lift the trailing heel during recovery.
   const speed=.66/.38
   for(let n=0;n<6;n++){
     const dz=1.95-((n*.55+cycle*speed)%3.3)
     piece('#46585c',0,.004,dz,1.27,.012,.029)
   }
   for(const side of [-1,1]){
     const u=(cycle+(side>0?.5:0))%1
     const swing=Math.max(0,(u-.38)/.62)
     const heel=still?0:.32*Math.sin(Math.PI*swing)**2
     const forward=still?0:u<.38?.33-u*speed:-.33+.66*smooth(swing)-.13*Math.sin(2*Math.PI*swing)
     hip.set(side*.16,.86+p.bob,0)
     ankle.set(side*.16,.117+heel,forward)
     dir.subVectors(ankle,hip)
     const bend=Math.sqrt(Math.max(.004,.445**2-dir.lengthSq()*.25))
     dir.normalize()
     knee.lerpVectors(hip,ankle,.5)
     knee.y+=dir.z*bend;knee.z-=dir.y*bend
     link('#37555c',hip,knee,.215)
     link('#293e47',knee,ankle,.179)
     piece('#f6f3da',ankle.x,ankle.y-.035,forward+.052,.218,.135,.35)
     piece('#d57544',ankle.x,ankle.y-.098,forward+.052,.226,.035,.36)
     const pump=still?0:Math.cos((u+.06)*2*Math.PI)
     shoulder.set(side*.352,1.27+p.bob,0)
     joint.set(side*.439,1.002+p.bob,-.065-.25*pump)
     hand.set(side*.384,1.14+p.bob-.185*pump,.258-.256*pump)
     link(a.color,shoulder,joint,.174);link(a.color,joint,hand,.146)
     piece(skinOf(a),hand.x,hand.y,hand.z,.177,.162,.17)
   }
 }
 function pose({a,i,x,y,z,angle,game,consoleIndex,gym,lower,quiet,pool,paired,dining,reading,executive},time,still){
   const skin=skinOf(a)
   base.makeRotationY(angle).setPosition(x,y-(gym||lower?depth:0),z);local.copy(base)
   const t=still?0:time+i*1.76
   if(quiet){
     const ease=still?0:.5+.5*Math.sin(t*1.32)
     for(const side of [-1,1]){
       const open=(i+side)%3!==0
       arm(a,side,open?side*.53:side*.184,open?1.09+.025*ease:.997,open?.285:.413,skin)
     }
     return
   }
   if(dining){
     const bite=smooth((Math.sin(t*1.76)+.5)/1.28)
     arm(a,-1,-.38,1.12,.61,skin)
     const hx=.34-.19*bite,hy=1.25+.22*bite,hz=.57-.18*bite
     arm(a,1,hx,hy,hz,skin)
     piece('#cedbdc',hx,hy+.06,hz+.085,.046,.035,.38)
     piece('#fff0d5',hx,hy+.088,hz+.23,.125,.048,.16)
     return
   }
   if(reading){
     for(const side of [-1,1]){
       arm(a,side,side*.38,1.12,.52,skin)
       local.copy(base).multiply(tmp.makeTranslation(side*.22,1.25,.56)).multiply(tmp.makeRotationX(-.58)).multiply(tmp.makeRotationY(side*-.22))
       piece('#943f2d',0,0,0,.445,.54,.059)
       piece('#fff2cd',0,0,-.05,.406,.486,.05)
       for(let j=0;j<4;j++)piece('#8f9181',0,.128-j*.085,-.079,.28,.016,.008)
       local.copy(base)
     }
     const page=smooth(((t%5.6)-4.47)/.86)
     local.multiply(tmp.makeTranslation(0,1.25,.44)).multiply(tmp.makeRotationX(-.58)).multiply(tmp.makeRotationY(page*Math.PI))
     piece('#f1e6ca',.18,0,0,.36,.43,.012)
     return
   }
   if(pool){
     // A shared table clock gives each end one turn. Only the shooter
     // draws the two moving balls, while the partner holds the cue upright.
     const phase=(still?0:time+(i>=38?2.25:0))%10.8
     const u=phase%5.4
     if(!paired||(phase>=5.4)!==!!(i%2)){
       arm(a,1,.48,1.19,.25,skin);arm(a,-1,-.386,.94,.27,skin)
       piece('#e9bf82',.48,1.18,.25,.056,2.13,.056)
       return
     }
     const stroke=.34*smooth((u-.57)/.34)-.34*smooth((u-1.18)/.8)
     const travel=1-(1-smooth((u-.85)/1.33))**2
     arm(a,1,.414,1.23,.04+stroke,skin)
     arm(a,-1,.146,1.23,.529,skin)
     piece('#eccc90',.19,1.225,.13+stroke,.063,.061,1.87)
     const roll=smooth((u-1.43)/1.62)
     piece('#fdf7e7',.19*(1-2*roll),1.196,1.495+1.06*travel+1.23*roll,.086,.086,.086,3)
     piece('#f6b54a',.18+.85*Math.sin(roll*Math.PI)-.36*roll,1.196,2.715-.17*roll+Math.sin(roll*Math.PI),.086,.086,.086,3)
     return
   }
   if(gym){
     for(const side of [-1,1]){
       const phase=still?0:.5+.5*Math.sin(time*2.68+i*1.34+side*1.57)
       const lift=smooth(phase)
       const x=side*.56,y=.88+.67*lift,z=.53-.23*lift+.12*Math.sin(lift*Math.PI)
       arm(a,side,x,y,z,skin)
       piece('#c3d8db',x,y,z,.49,.074,.074)
       for(const k of [-1,1]){
         piece('#192933',x+k*.209,y,z,.126,.3,.3)
         piece('#f6a44e',x+k*.28,y,z,.03,.14,.14)
       }
     }
     return
   }
   if(game){
     const t=still?0:time+i*2.37
     const roll=still?0:.255*Math.sin(t*3.2)+.052*Math.sin(t*5.4)
     const cx=.105*Math.sin(t*3.2),cy=1.32+.053*Math.sin(t*4.6),cz=.665
     for(const s of [-1,1])arm(a,s,cx+s*.328,cy+s*.328*Math.sin(roll)-.035,cz-.05,skin)
     local.multiply(tmp.makeTranslation(cx,cy,cz)).multiply(tmp.makeRotationZ(roll)).multiply(tmp.makeRotationX(.32))
     piece('#18232c',0,0,0,.61,.145,.27)
     for(const s of [-1,1]){
       piece(consoleIndex?(s<0?'#17bffb':'#ff513c'):'#fffdec',s*.265,0,0,.19,.18,.32)
       piece('#21333c',s*.182,.105,0,.055,.07,.055,1)
       const press=still?0:smooth(.5+.5*Math.sin(t*(s<0?7:10)))
       piece(skin,s*.234,.158-.035*press,-.046+.048*press,.093,.081,.135)
       piece(s<0?'#53e0fc':'#f9768c',s*.301,.1,.066,.044,.032,.045)
     }
   }else{
     const phase=(time+i*2.19+(a.seed%9)*.13)%8.4
     const lift=still?0:smooth((phase-.4)/1.05)*smooth((4.1-phase)/1.2)
     const tilt=still?0:smooth((phase-1.34)/.5)*smooth((3.12-phase)/.55)
     const side=i===1||i===3?-1:1
     const cx=side*(.265-.242*lift),cy=(i<4?1.374:1.06)+(i<4?.072:.386)*lift+.14*Math.sin(lift*Math.PI)
     const cz=(i<4?.755:.636)*(1-lift)+.515*lift
     if(executive)arm(a,-side,-side*.307,1.02,.57,skin)
     else{
       // Abstract feed, no real messages. Hold the phone above the tabletop.
       const swipe=smooth(((phase+1.55)%3.1-1.4)/.5)
       const scroll=swipe*(1-smooth(((phase+1.55)%3.1-2.2)/.39))
       const px=-side*.328,py=1.426-.074*lift,pz=.53
       arm(a,-side,px,py-.11,pz-.04,skin)
       local.multiply(tmp.makeTranslation(px,py,pz)).multiply(tmp.makeRotationX(.32))
       piece('#18272b',0,0,0,.256,.415,.052)
       piece('#ade7f8',0,.005,-.03,.217,.34,.014,2)
       for(let j=0;j<3;j++)piece(j===1?'#35868b':'#5077ad',0,((j+swipe)%3)*.09-.09,-.042,.153,.044,.012,2)
       piece(skin,-side*.053,-.079+.156*scroll,-.078,.077,.086,.065)
       local.copy(base)
     }
     arm(a,side,cx+side*.208,cy-.008,cz-.032,skin)
     local.multiply(tmp.makeTranslation(cx,cy,cz)).multiply(tmp.makeRotationX(-.56*tilt))
     const glaze=['#faf4db','#ff984b','#51c3b7','#fff5cc'][i%4]
     piece(glaze,0,0,0,.147,.291,.147,1)
     piece('#623824',0,.147,0,.119,.009,.119,1)
     for(const k of [-1,1])piece(glaze,.18*side,k*.085,0,.13,.037,.046)
     piece(glaze,.234*side,0,0,.042,.182,.046)
   }
 }
 const panels=tv.map((tv,n)=>{
 const map=tv.material.map,screen=map.image,g=screen.getContext('2d')
 const title=document.createElement('canvas')
 title.width=screen.width;title.height=screen.height;title.getContext('2d').drawImage(screen,0,0)
 const pixels=document.createElement('canvas');pixels.width=screen.width;pixels.height=screen.height
 const ctx=pixels.getContext('2d');ctx.scale(pixels.width/256,pixels.height/128)
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false
 let running=false,frame=-1
 function drawGame(t,players,state,distance){
   const fill=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
   const bend=Math.sin(t*1.3),curb=Math.sin(t*.85)
   ctx.drawImage(title,0,0,256,128)
   if(!n){
     fill('#292658',0,0,256,36)
     // Parallax skyline, striped shoulder and foreshortened lane markers.
     for(let i=0;i<34;i++){
       const x=i*8-8+curb*5,h=Math.round(6+Math.sin(i*5)*5+Math.cos(i*.85)*4)
       fill('#24204b',x,75-h,9,h+5);fill('#ff9855',x+2,77-h,2,1)
     }
     for(let y=0;y<53;y++){
       const r=y/53,w=10+Math.round(r*132),x=128+35*bend*(1-r)**2
       const stripe=(.96/(r+.05)+distance/16)%1<.48
       fill('#25183c',0,75+y,256,1)
       fill(stripe?'#fa587c':'#ffdeab',x-w-4,75+y,2*w+8,1)
       fill(stripe?'#454260':'#3a3955',x-w,75+y,2*w,1)
       if(stripe)for(const s of [-1,1])fill('#fbf2cf',x+s*w*.38,75+y,1+Math.floor(r*4),1)
     }
     function car(x,y,k,c){
       fill('#151532',x-11*k,y-4*k,22*k,6*k)
       fill(c,x-6*k,y-9*k,12*k,6*k);fill('#222643',x-5*k,y-8*k,10*k,4*k)
       fill(c,x-10*k,y-5*k,20*k,5*k)
       for(const s of [-1,1])fill('#fff1a4',x+s*7*k-2*k,y-4*k,4*k,2*k)
     }
     car(117+20*bend,88+6*Math.sin(t*2),1,'#ff8558')
     car(137+24*Math.sin(t*1.6),115,2,'#3ee6f2')
   }else{
     fill('#103944',0,0,256,28)
     for(let i=0;i<10;i++)fill('#45c4c6',i*30-15+9*Math.sin(t*3+i),105+i%3*8,17,3)
     const {x,y}=state
     for(const side of [-1,1]){
       const reach=side*(x-128)/106
       const cy=y+(1-reach)*12*Math.sin(t*2+side)
       fill(side<0?'#65edff':'#ff865d',side<0?10:238,cy-16,8,32)
     }
     fill('#103944',x-5,y-5,10,10)
     fill('#fff9c8',x-4,y-4,8,8)
   }
   ctx.font='bold 12px monospace';ctx.fillStyle='#fff';ctx.fillText(n?'TIDE RALLY':'NIGHT RUN',8,15)
   ctx.fillText(players+'P',226,15)
   ctx.font='bold 11px monospace';ctx.fillStyle='#9ffbee'
   ctx.fillText('SIM  '+state.score+(n?' HITS':' KM/H'),113,15)
   for(let i=0;i<20;i++)fill(i<state.score/(n?15:220)*20?'#55ffff':'#54507e',9+i*12,20,10,4)
   g.drawImage(pixels,0,0,screen.width,screen.height);map.needsUpdate=true
 }
 return function updatePanel(players,t,still,playing){
   const game=arcade.games[n]
   const state=arcade.step(n,t,playing&&players===game.people.length)
   const tick=still?game.score:Math.floor(game.time*15)
   if(players&&state&&(players!==running||tick!==frame)){
     drawGame(still?0:game.time,players,still?{...state,x:128,y:74}:state,still?0:game.distance);frame=tick
   }
   if(!players&&running){g.drawImage(title,0,0);map.needsUpdate=true}
   running=players
 }
 })
 return function animate(guests,t,still,room,playing){
   for(const mesh of props)mesh.count=0
   const players=[0,0]
   for(const p of guests){
     const inView=!room||(room==='deskView'?p.desk:p.a.lounge===room)
     if(inView&&p.game)players[p.consoleIndex]++
     if(p.pool)p.paired=guests.some(q=>q.pool&&q.i===(p.i^1))
     const motion=p.desk?operate:p.running?jog:pose
     motion(p,t/1000,still||!inView)
   }
   for(const mesh of props){
     mesh.visible=mesh.count>0
     if(mesh.visible)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
   }
   panels.forEach((update,i)=>update(players[i],t,still,playing))
 }
}
