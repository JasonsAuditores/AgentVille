import {drinks,glassware} from './bar.js'
import * as T from './vendor/three.module.min.js'

// Shared batches for hands, props and luminous terminal overlays.
export function leisure(world,unit,round,paint,tv,depth,arcade){
 const props=[unit,round,unit,new T.IcosahedronGeometry(1,1)].map((geo,i)=>{
   const m=new T.InstancedMesh(geo,i===2?new T.MeshBasicMaterial():paint,i?256:1536)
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
 function link(c,a,b,w,end=.025){
   part.position.lerpVectors(a,b,.5)
   dir.subVectors(b,a)
   part.scale.set(w,dir.length()+.025+end,w)
   part.position.addScaledVector(dir.normalize(),(end-.025)*.5)
   part.quaternion.setFromUnitVectors(up,dir);part.updateMatrix();place(0,c)
 }
 const wrist=new T.Vector3(),hand=new T.Vector3(),joint=new T.Vector3(),shoulder=new T.Vector3(),tmp=new T.Matrix4()
 function arm(a,side,x,y,z,skin,working=false,floor=0,sip=0){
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
   if(floor)joint.y=Math.max(floor,joint.y)
   if(!working){
     // Keep elbows outside the jacket and forward of chair backs.
     joint.x=side*Math.max(.474,side*joint.x)
     joint.z=Math.max((.29+(floor===1.33?.118*smooth((.85-z)/.14):0))*smooth((z-.30)/.16),joint.z)
   }
   link(a.color,shoulder,joint,.185)
   forearm(a,skin,sip)
 }
 function forearm(a,skin,sip=0){
     // Project the palm onto the forearm axis. Keep the entire cuff
     // behind its nearest corner, including during diagonal mouse reaches.
     dir.subVectors(hand,joint).normalize()
     const c=Math.cos(sip),s=Math.sin(sip)
     const extent=.09*(Math.abs(dir.x)+Math.abs(dir.z*c+dir.y*s))+.08*Math.abs(dir.y*c-dir.z*s)
     wrist.copy(hand).addScaledVector(dir,-extent-.008)
     link(a.color,joint,wrist,.155,0)
     link(skin,wrist,hand,.105,0)
     part.position.copy(hand);part.scale.set(.18,.16,.18)
     part.rotation.set(-sip,0,0);part.updateMatrix();place(0,skin)
 }
 const smooth=x=>T.MathUtils.smoothstep(x,0,1)
 // Illustrative motion only. The cursor never changes the recorded event grid.
 const vessels=glassware(world)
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
     const y=1.273+.072*typing-.072*tap+.106*Math.sin(Math.PI*r)+r*(.012-.004*click)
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
     ankle.set(side*.16,.126+heel,forward)
     dir.subVectors(ankle,hip)
     const bend=Math.sqrt(Math.max(.004,.445**2-dir.lengthSq()*.25))
     dir.normalize()
     knee.lerpVectors(hip,ankle,.5)
     knee.y+=dir.z*bend;knee.z-=dir.y*bend
     link('#37555c',hip,knee,.215)
     link('#293e47',knee,ankle,.163,0)
     piece('#f6f3da',ankle.x,ankle.y-.035,forward+.052,.218,.135,.35)
     piece('#d57544',ankle.x,ankle.y-.098,forward+.052,.226,.035,.36)
     const pump=still?0:Math.cos((u+.06)*2*Math.PI)
     shoulder.set(side*.352,1.27+p.bob,0)
     joint.set(side*.49,1.002+p.bob,-.065-.25*pump)
     hand.set(side*.474,1.14+p.bob-.185*pump,.258-.256*pump)
     link(a.color,shoulder,joint,.174);forearm(a,skinOf(a))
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
       arm(a,side,open?side*.53:side*.184,open?1.119+.025*ease:1.05,open?.285:.493,skin,false,1.15)
     }
     return
   }
   if(dining&&(!a.activity||a.activity==='用餐')){
     const bite=smooth((Math.sin(t*1.76)+.5)/1.28)
     arm(a,-1,-.38,1.18,.61,skin,false,1.14)
     const hx=.29+.045*bite,hy=1.254+.218*bite,hz=.735-.285*bite
     arm(a,1,hx,hy,hz,skin,false,1.16)
     // Turn the spoon from the plate towards the mouth.
     local.multiply(tmp.makeTranslation(hx,hy,hz)).multiply(tmp.makeRotationY(-.77-.80*bite))
     piece('#cedbdc',0,.04,.105,.046,.035,.37)
     piece('#fff0d5',0,.047,.32,.125,.048,.14)
     return
   }
   if(reading){
     for(const side of [-1,1]){
       arm(a,side,side*.535,1.15,.796,skin,false,1.15)
       local.copy(base).multiply(tmp.makeTranslation(side*.22,1.25,.673)).multiply(tmp.makeRotationX(-.58)).multiply(tmp.makeRotationY(side*-.22))
       piece('#943f2d',0,0,0,.445,.54,.059)
       piece('#fff2cd',0,0,-.05,.406,.486,.05)
       for(let j=0;j<4;j++)piece('#8f9181',0,.128-j*.085,-.079,.28,.016,.008)
       local.copy(base)
     }
     // Thumbs wrap the outside edges while the palms stay off the pages.
     for(const side of [-1,1])piece(skin,side*.451,1.133,.72,.089,.076,.091)
     const page=smooth(((t%5.6)-4.47)/.86)
     local.multiply(tmp.makeTranslation(0,1.25,.569)).multiply(tmp.makeRotationX(-.58)).multiply(tmp.makeRotationY(page*Math.PI))
     // Foreshorten the turning leaf as it bends past the spine.
     const width=.36-.226*Math.sin(page*Math.PI)
     piece('#f1e6ca',width/2,0,0,width,.43,.012)
     return
   }
   if(pool){
     // A shared table clock gives each end one turn. Only the shooter
     // draws the two moving balls, while the partner holds the cue upright.
     const phase=(still?0:time+(i>=38?2.25:0))%10.8
     const u=phase%5.4
     if(!paired||(phase>=5.4)!==!!(i%2)){
       arm(a,1,.48,1.19,.25,skin);arm(a,-1,-.466,.94,.27,skin)
       piece('#e9bf82',.48,1.18,.25,.056,2.13,.056)
       return
     }
     const stroke=.34*smooth((u-.57)/.34)-.34*smooth((u-1.18)/.8)
     const travel=1-(1-smooth((u-.85)/1.33))**2
     arm(a,1,.51,1.256,.04+stroke,skin)
     arm(a,-1,.436,1.271,.656,skin,false,1.205)
     piece('#eccc90',.51,1.263,.13+stroke,.063,.061,1.87)
     const roll=smooth((u-1.43)/1.62)
     piece('#fdf7e7',.51-.70*roll,1.196,1.495+1.06*travel+1.23*roll,.086,.086,.086,3)
     piece('#f6b54a',.50+.58*Math.sin(roll*Math.PI)-.68*roll,1.196,2.715-.17*roll+Math.sin(roll*Math.PI),.086,.086,.086,3)
     return
   }
   if(gym){
     for(const side of [-1,1]){
       const phase=still?0:.5+.5*Math.sin(time*2.68+i*1.34+side*1.57)
       const lift=smooth(phase)
       const x=side*.64,y=1.025+.525*lift,z=.66-.12*lift+.12*Math.sin(lift*Math.PI)
       arm(a,side,x,y,z,skin,false,1.08)
       piece('#c3d8db',x,y,z,.49,.074,.074)
       for(const k of [-1,1]){
         piece('#192933',x+k*.233,y,z,.126,.3,.3)
         piece('#f6a44e',x+k*.31,y,z,.03,.14,.14)
       }
     }
     return
   }
   if(game){
     const t=still?0:time+i*2.37
     const roll=still?0:.255*Math.sin(t*3.2)+.052*Math.sin(t*5.4)
     const cx=.105*Math.sin(t*3.2),cy=1.32+.053*Math.sin(t*4.6),cz=.665
     for(const s of [-1,1]){
       const dx=s*.389
       arm(a,s,cx+dx*Math.cos(roll),cy+dx*Math.sin(roll),cz-.045,skin)
     }
     local.multiply(tmp.makeTranslation(cx,cy,cz)).multiply(tmp.makeRotationZ(roll)).multiply(tmp.makeRotationX(.32))
     piece('#18232c',0,0,0,.61,.145,.27)
     for(const s of [-1,1]){
       piece(consoleIndex?(s<0?'#17bffb':'#ff513c'):'#fffdec',s*.25,0,0,.15,.18,.32)
       piece('#21333c',s*.182,.105,0,.055,.07,.055,1)
       const press=still?0:smooth(.5+.5*Math.sin(t*(s<0?7:10)))
       piece(skin,s*.336,.083,-.062,.084,.115,.09)
       piece(skin,s*.266,.148-.018*press,-.046+.048*press,.127,.068,.118)
       piece(s<0?'#53e0fc':'#f9768c',s*.301,.1,.066,.044,.032,.045)
     }
   }else{
     const phase=(time+i*2.19+(a.seed%9)*.13)%8.4
     const name=drinks[a.activity]?a.activity:'喝咖啡',cup=drinks[name]
     const clock=phase/cup.pace
     const lift=still?0:smooth((clock-.35)/1.16)*smooth((4.28-clock)/1.24)
     const tilt=still?0:smooth((clock-1.51)/.55)*smooth((3.04-clock)/.52)
     const side=i===1||i===3?-1:1
     const table=i<4||dining
     const startY=dining?1.107:table?1.207:.985
     // Pivot on the near rim (or straw tip) once it reaches the lips.
     const angle=cup.tip*(.76*smooth((lift-.45)/.55)+.24*tilt),sn=Math.sin(angle),cs=Math.cos(angle)
     const lip=cup.h+(cup.straw?.073:0),near=cup.straw?.101:name==='喝茶'?.134:cup.r
     const cx=side*mix(dining?0:.237,.035,lift)
     const cy=mix(startY,1.49-lip*cs+near*sn,lift)+.14*Math.sin(lift*Math.PI)
     const cz=mix(dining?1.03:table?.755:.698,.354+near*cs+lip*sn,lift)
     if(executive)arm(a,-side,-side*.307,1.049,.57,skin,false,1.10)
     else{
       // Abstract feed, no real messages. Hold the phone above the tabletop.
       const swipe=smooth(((phase+1.55)%3.1-1.4)/.5)
       const scroll=swipe*(1-smooth(((phase+1.55)%3.1-2.2)/.39))
       const px=-side*.328,py=1.465-.027*lift,pz=.53
       arm(a,-side,px-side*.203,py-.116,pz+.01,skin,false,1.33)
       local.multiply(tmp.makeTranslation(px,py,pz)).multiply(tmp.makeRotationX(.32))
       piece('#18272b',0,0,0,.256,.415,.052)
       piece('#ade7f8',0,.005,-.03,.217,.34,.014,2)
       for(let j=0;j<3;j++)piece(j===1?'#35868b':'#5077ad',0,((j+swipe)%3)*.09-.09,-.042,.153,.044,.012,2)
       piece(skin,-side*.14,-.094+.05*scroll,-.014,.06,.115,.125)
       piece(skin,-side*.098,-.079+.10*scroll,-.081,.097,.086,.063)
       local.copy(base)
     }
     const gx=side*(cup.grip+.093),gy=cy+cup.y*cs,gz=cz-cup.y*sn
     arm(a,side,cx+gx,gy,gz,skin,false,table?1.33:1.08,cup.stem?angle:0)
     vessels.cup(base,name,cx,cy,cz,angle,side,still?0:time)
     // Fingertips wrap around the handle, stem or glass, never through it.
     local.multiply(tmp.makeTranslation(cx,cy,cz)).multiply(tmp.makeRotationX(-angle))
     const reach=cup.handle?.04:cup.stem?.036:cup.grip+.018
     const tip=cup.handle?cup.grip-.052:cup.stem?-.009:.025
     for(const j of [-1,0,1])piece(skin,side*(tip+cup.grip+.05)/2,cup.y+j*.036,reach,cup.grip+.05-tip,.031,.031)
     piece(skin,side*(cup.stem?.046:cup.grip+.035),cup.y,-(cup.handle||cup.stem?reach:reach*.63),cup.stem?.093:.078,.058,.033)
     if(!cup.handle&&!cup.stem)for(const k of [-1,1])piece(skin,side*(cup.grip+.029),cup.y,k*reach*.72,.047,.082,reach*.52)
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
   vessels.begin()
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
   vessels.end()
   panels.forEach((update,i)=>update(players[i],t,still,playing))
 }
}
