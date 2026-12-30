import * as T from './vendor/three.module.min.js'

// Counter coordinates are local to the service bay. The robot has no roster ID.
export function bartender(world,unit,round,paint,depth){
 const white='#e2e9f2',black='#111923',silver='#91a5ac',light='#69fff4',gold='#e5ac68'
 // Shaped cross sections, from the bottom rim to the crown.
 function loft(rows,n=48){
   const xyz=[],idx=[]
   for(const [y,w,d,offset=0,p=.76] of rows){
     const signed=x=>Math.sign(x)*Math.abs(x)**p
     for(let j=0;j<n;j++){
       const t=j*Math.PI*2/n
       xyz.push(w*signed(Math.sin(t)),y,offset+d*signed(Math.cos(t)))
     }
   }
   for(let k=0;k<rows.length-1;k++)for(let j=0;j<n;j++){
     const a=k*n+j,b=k*n+(j+1)%n
     idx.push(a,b,a+n,b,b+n,a+n)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
   geo.setIndex(idx);geo.computeVertexNormals()
   return geo
 }
 const helmet=loft([[-.308,.01,.01,.073],[-.29,.136,.137,.066],[-.218,.221,.218,.034],[-.087,.268,.267],[.109,.272,.274,-.009],[.186,.258,.25,-.009],[.244,.222,.218,-.015],[.293,.164,.165,-.014],[.323,.091,.093],[.333,.002,.002]])
 const visor=loft([[-.306,.008,.009,.165],[-.287,.117,.058,.165],[-.23,.181,.098,.163],[-.13,.227,.144,.151],[.058,.248,.162,.144],[.135,.242,.15,.146],[.178,.215,.124,.153],[.205,.14,.087,.16],[.216,.001,.001,.17]])
 const chest=loft([[-.27,.17,.126],[-.239,.256,.172],[-.124,.359,.215],[.017,.394,.246],[.114,.401,.224],[.163,.361,.201],[.227,.184,.149],[.229,.001,.001]])
 const sleeve=loft([[-.5,.68,.68],[-.42,.92,.92],[-.21,1.02,1.02],[.11,.966,.966],[.449,.711,.711],[.5,.58,.58]],24)
 const shell=new T.SphereGeometry(1,28,20)
 const ceramic=new T.MeshStandardMaterial({roughness:.33,metalness:.12})
 const gloss=new T.MeshStandardMaterial({roughness:.19,metalness:.22})
 // Soft reflections from the bar windows on the curved faceplate.
 gloss.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 r=reflect(-normalize(vViewPosition),normal);
     float stripe=smoothstep(.78,.96,r.y-.22*r.x);
     float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
     outgoingLight+=vec3(.32,.50,.72)*(.135*stripe+.26*edge);
     #include <opaque_fragment>`)
 }
 // Shaped felt, rolled edge, leather band and a brass concho.
 const hat=new T.Group()
 world.add(hat)
 function felt(rows,color){
   const pos=[],indices=[],n=80
   rows.forEach(([w,d,h,curl=0,pinch=0,dip=0],k)=>{
     for(let i=0;i<n;i++){
       const t=2*Math.PI*i/n,x=Math.sin(t),z=Math.cos(t)
       pos.push(w*x*(1-pinch*Math.max(0,z)*Math.abs(x)*2),h+curl*Math.pow(x,4)-dip*z*z,d*z)
       if(k){
         const a=(k-1)*n+i,b=(k-1)*n+(i+1)%n
         indices.push(a,b,a+n,b,b+n,a+n)
       }
     }
   })
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
   geo.setIndex(indices);geo.computeVertexNormals()
   hat.add(new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.86})))
 }
 felt([[.26,.286,.166],[.397,.411,.162,.026,0,.019],[.52,.49,.171,.115,0,.032],[.586,.525,.194,.18,0,.043],[.592,.53,.216,.18,0,.043],[.53,.5,.197,.12,0,.032],[.406,.415,.189,.028,0,.018],[.25,.28,.193]],'#a75a26')
 felt([[.589,.527,.197,.18,0,.043],[.598,.535,.207,.18,0,.043],[.593,.531,.217,.18,0,.043]],'#e3a459')
 felt([[.338,.352,.181],[.328,.341,.302,0,.036],[.303,.324,.449,.021,.17,.027],[.28,.298,.491,.026,.20,.038],[.239,.26,.503,.018,.18,.036],[.176,.213,.475,.021,.08,.016],[.11,.18,.423],[.001,.001,.407]],'#b86b30')
 felt([[.342,.356,.205],[.342,.356,.219],[.335,.349,.29,0,.03],[.331,.345,.298,0,.03]],'#42221a')
 felt([[.337,.351,.281,0,.025],[.337,.351,.291,0,.025]],'#d79f56')
 for(const [w,h,d,z,c] of [[.071,.056,.017,.353,'#edb253'],[.044,.038,.014,.364,'#2c8784']]){
   const gem=new T.Mesh(new T.SphereGeometry(1,24,16),new T.MeshStandardMaterial({color:c,metalness:.28,roughness:.36}))
   gem.position.set(0,.251,z);gem.scale.set(w,h,d);hat.add(gem)
 }
 hat.matrixAutoUpdate=false
 const batches=[unit,new T.CylinderGeometry(1,1,1,32),shell,unit,helmet,visor,chest,sleeve].map((geo,i)=>{
   const m=new T.InstancedMesh(geo,i===3?new T.MeshBasicMaterial():i===5?gloss:ceramic,96)
   m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
   m.position.set(15.7,-depth,10.04)
   world.add(m);return m
 })
 const piece=new T.Object3D(),color=new T.Color(),up=new T.Vector3(0,1,0)
 const base=new T.Matrix4(),pose=new T.Matrix4(),rotation=new T.Matrix4()
 const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3()
 function emit(i,c){
   const m=batches[i]
   piece.updateMatrix()
   m.setMatrixAt(m.count,pose.multiplyMatrices(base,piece.matrix))
   m.setColorAt(m.count++,color.set(c))
 }
 function block(c,x,y,z,w,h,d,i=0,tilt=0){
   piece.position.set(x,y,z);piece.scale.set(w,h,d);piece.rotation.set(0,0,tilt)
   emit(i,c)
 }
 function link(c,from,to,w,start,end){
   v.subVectors(to,from)
   piece.position.copy(from).addScaledVector(v,(start+end)*.5)
   piece.scale.set(w,v.length()*(end-start),w)
   piece.quaternion.setFromUnitVectors(up,v.normalize());emit(c===white?7:1,c)
 }
 function arm(s,x,y,z,roll=0){
   const ex=s*(.596+.08*(y-1.4)),ey=1.44+.54*(y-1.39),ez=.34+(z-.8)*.71
   a.set(s*.458,1.912,0);b.set(ex,ey,ez)
   block(black,a.x,a.y,0,.175,.178,.178,2)
   block(white,a.x+s*.032,1.966,0,.154,.155,.162,2)
   link(black,a,b,.106,0,1);link(white,a,b,.135,.18,.82)
   block(black,ex,ey,ez,.139,.14,.139,2)
   block(silver,ex+s*.113,ey,ez,.038,.084,.084,2)
   block(black,ex+s*.139,ey,ez,.023,.053,.053,2)
   a.set(x+s*.083,y,z)
   link(black,b,a,.082,0,1);link(white,b,a,.113,.12,.82)
   block(silver,a.x,y,z,.071,.073,.076,2)
   base.makeTranslation(x,y,z).multiply(rotation.makeRotationZ(roll)).multiply(pose.makeTranslation(-x,-y,-z))
   block(black,x,y,z,.117,.175,.153)
   block(white,x+s*.033,y,z+.064,.058,.104,.033,2)
   for(let n=0;n<4;n++){
     const fy=y+.0615-n*.041
     block('#35424c',x-s*.05,fy,z+.088,.073,.033,.043,0,-s*.06)
     block(silver,x-s*.084,fy,z+.092,.021,.017,.019,2)
     block(black,x-s*.112,fy,z+.085,.058,.032,.037)
   }
   block(black,x-s*.068,y+.039,z-.071,.118,.06,.06)
   base.identity()
 }
 const ease=(t,l,r)=>T.MathUtils.smoothstep(t,l,r)
 const vessels=glassware(world,new T.Vector3(15.7,-depth,10.04))
 let previous=-1,cycle=-1,name='喝咖啡',lastName

 return function serve(ms,still,orders=[]){
   const roundIndex=Math.floor(ms/11000)
   if(roundIndex!==cycle||still){
     cycle=roundIndex
     const queue=orders.filter(n=>Object.hasOwn(drinks,n))
     name=queue[(still?0:cycle)%queue.length]||'喝咖啡'
   }
   const cup=drinks[name]
   const t=still?3.85:(ms/1000)%11
   if(t===previous&&lastName===name)return
   lastName=name
   previous=t
   for(const m of batches)m.count=0
   const gather=ease(t,.45,1.8)-ease(t,5.6,7.25)
   const serve=ease(t,5.6,7.25)-ease(t,8.75,10.7)
   const raise=ease(t,1.02,2.52)-ease(t,4.95,6.6)
   const pour=ease(t,2.51,3.3)-ease(t,4.25,4.95)
   const x=-.54+.161*gather,z=.806+.313*serve
   base.identity()
   for(const side of [-1,1]){
     block(black,side*.181,.56,0,.238,1.06,.267)
     block(white,side*.181,.734,0,.251,.473,.289)
   }
   block(black,0,1.19,0,.256,.245,.185,2)
   for(let j=0;j<5;j++)block(j%2?'#303d4b':'#101825',0,1.286+j*.086,0,.222+j*.009,.077,.181,2)
   block('#101821',0,1.808,-.006,1.02,1,.99,6)
   block(white,0,1.845,0,1,1,1,6)
   for(const side of [-1,1]){
     block(white,side*.241,1.424,0,.048,.146,.139,2,side*-.15)
     block(silver,side*.301,1.828,.176,.009,.084,.012,2,-side*.3)
   }
   block(black,0,1.898,.241,.158,.028,.016)
   block(light,0,1.898,.251,.103,.009,.009,3)
   block(black,0,2.146,0,.129,.245,.129,1)
   const yaw=-.24+.21*raise-.14*serve
   base.makeRotationY(yaw).multiply(rotation.makeRotationX(.025+.095*pour+.06*serve)).setPosition(0,2.464,.014)
   hat.matrix.makeTranslation(15.7,-depth,10.04).multiply(base).multiply(rotation.makeRotationX(-.125))
   hat.matrixWorldNeedsUpdate=true
   block('#edf2f6',0,0,0,1,1,1,4)
   block('#394350',0,.004,.002,1.04,1.035,1,5)
   block('#071321',0,0,.009,1,1,1,5)
   for(const s of [-1,1]){
     block(black,s*.269,-.023,-.018,.043,.093,.099,2)
     block(silver,s*.289,-.023,-.018,.027,.076,.08,2)
     block(white,s*.304,-.023,-.018,.021,.059,.065,2)
     block('#194452',s*.095,.003,.309,.074,.018,.009,2)
     block(light,s*.095,.006,.315,.058,.010,.007,2)
   }
   base.identity()
   // Move the tray by its raised side tab, away from the glass and liquid.
   const fill=t>8.75?0:ease(t,3.14,4.39),bottom=1.202
   block('#1b4244',x,1.184,z,.196,.034,.196,1)
   block(gold,x,1.193,z,.198,.009,.198,1)
   block('#1b4244',x-.211,1.187,z,.115,.033,.055)
   block(gold,x-.25,1.234,z,.036,.112,.046)
   vessels.begin()
   if(t<8.75||t>10.7)vessels.cup(base,name,x,bottom,z,0,1,t,fill)
   vessels.end()
   arm(-1,x-.353,1.264,z)
   const shake=name==='喝鸡尾酒'?Math.sin(t*17)*(ease(t,.7,1.2)-ease(t,2,2.47)):0
   const angle=(cup.hot?.99:1.16)*pour+.15*shake
   const px=.569-.48*raise-.468*ease(pour,.36,.8),py=1.641+.421*raise+.064*shake+.112*Math.abs(shake),pz=.783+.023*raise
   base.makeRotationZ(angle).setPosition(px,py,pz)
   block(silver,.151,-.227,0,.16,.419,.16,1)
   block(black,.151,-.037,0,.164,.042,.164,1)
   block(silver,.037,-.007,0,.113,.04,.1)
   block(cup.color,.151,-.215,0,.162,.178,.162,1)
   block(black,.36,-.213,0,.054,.247,.071)
   for(const h of [-.1,-.318])block(black,.318,h,0,.105,.038,.071)
   base.identity()
   const hx=px+.447*Math.cos(angle)+.213*Math.sin(angle)
   const hy=py+.447*Math.sin(angle)-.213*Math.cos(angle)
   arm(1,hx,hy,pz,angle)
   if(pour>.8){
     const level=name==='喝葡萄酒'?.214+.126*fill:name==='喝鸡尾酒'?.21+.168*fill:
       cup.hot?cup.h-.01:.029+fill*(cup.h-(name==='喝啤酒'?.086:.043))
     const surface=bottom+level
     const length=(py-surface)*ease(pour,.8,.98)
     const dx=px-x,dy=py-surface
     block(cup.color,px-dx*length/(2*dy),py-length/2,pz,.024,length*Math.hypot(dx,dy)/dy,.024,1,-Math.atan2(dx,dy))
   }
   for(const m of batches)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
 }
}

// Dimensions are measured from the base. All three poses (counter, table,
// raised) share the same rim, handle, stem and liquid profile.
export const drinks={
 '喝咖啡':{h:.285,r:.142,grip:.242,y:.145,tip:.54,pace:1,color:'#754128',handle:true,hot:true},
 '喝茶':{h:.213,r:.163,grip:.165,y:.105,tip:.41,pace:1.16,color:'#bd792b',hot:true},
 '喝果汁':{h:.309,r:.119,grip:.119,y:.19,tip:.155,pace:.89,color:'#ff8821',straw:true},
 '喝气泡水':{h:.41,r:.099,grip:.099,y:.21,tip:.39,pace:.96,color:'#80d6ed'},
 '喝啤酒':{h:.385,r:.153,grip:.264,y:.188,tip:.61,pace:1.23,color:'#e89217',handle:true},
 '喝葡萄酒':{h:.445,r:.114,grip:.072,y:.113,tip:.48,pace:1.12,color:'#972344',stem:true},
 '喝鸡尾酒':{h:.409,r:.183,grip:.072,y:.118,tip:.32,pace:1.06,color:'#ff4773',stem:true}
}
export function glassware(world,offset){
 const stone=new T.MeshStandardMaterial({roughness:.27})
 const clear=new T.MeshStandardMaterial({transparent:true,opacity:.27,roughness:.14,depthWrite:false})
 const cylinder=new T.CylinderGeometry(1,1,1,28)
 const taper=new T.CylinderGeometry(1,.11,1,32)
 const bowl=new T.LatheGeometry([[0,0],[.52,.04],[.86,.18],[1,.45],[.97,.7],[.82,1]].map(v=>new T.Vector2(...v)),32)
 const sunset=taper.clone(),tones=[]
 for(let j=0;j<sunset.attributes.position.count;j++){
   const top=sunset.attributes.position.getY(j)>0
   tones.push(...new T.Color(top?'#ff846d':'#95084c').toArray())
 }
 sunset.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 const gradient=new T.MeshStandardMaterial({vertexColors:true,roughness:.26})
 const meshes=[cylinder,new T.BoxGeometry(),new T.SphereGeometry(1,12,8),new T.TorusGeometry(1,.049,8,32),sunset,bowl,cylinder,taper,bowl].map((geo,i)=>{
   const mesh=new T.InstancedMesh(geo,i>=6?clear:i===4?gradient:stone,384)
   if(offset)mesh.position.copy(offset)
   mesh.frustumCulled=false;mesh.count=0;mesh.setColorAt(0,new T.Color())
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   world.add(mesh);return mesh
 })
 const part=new T.Object3D(),pose=new T.Matrix4(),matrix=new T.Matrix4(),color=new T.Color()
 function draw(i,c,x,y,z,w,h=w,d=w,rx=0,rz=0){
   const m=meshes[i]
   part.position.set(x,y,z);part.rotation.set(rx,0,rz);part.scale.set(w,h,d);part.updateMatrix()
   m.setMatrixAt(m.count,matrix.multiplyMatrices(pose,part.matrix))
   m.setColorAt(m.count++,color.set(c))
 }
 const glass='#d4f6f7',milk='#fff3cf'
 function cup(parent,name,x,y,z,angle,side,time,fill=1){
   const {r,h,hot,handle,stem,color:c}=drinks[name]
   pose.makeRotationX(-angle).setPosition(x,y,z).premultiply(parent)
   const ring=(height,radius,col=glass)=>draw(3,col,0,height,0,radius,radius,radius,Math.PI/2)
   const beer=name==='喝啤酒',tea=name==='喝茶',wine=name==='喝葡萄酒'
   const edge=hot?(tea?'#9bd5c4':'#fff1cf'):glass
   if(stem){
     draw(0,glass,0,.012,0,.101,.024,.101)
     draw(0,glass,0,.119,0,.018,.211,.018)
     const b=.21
     if(wine){
       draw(8,glass,0,b,0,.139,h-b,.139)
       if(fill>0){
         draw(5,c,0,b+.004,0,.132*Math.sqrt(fill),.126*fill,.132*Math.sqrt(fill))
         draw(0,c,0,b+.004+.126*fill,0,.11*Math.sqrt(fill),.005,.11*Math.sqrt(fill))
       }
     }else{
       draw(7,glass,0,(h+b)/2,0,r,h-b,r)
       const a=fill*.168
       if(a>0)draw(4,'#ffffff',0,b+a/2,0,.013+.82*a,a,.013+.82*a)
       if(fill>.93){
         draw(1,'#795338',-.116*side,h+.016,.055,.012,.146,.012,0,side*.44)
         draw(2,'#bd143a',-.126*side,h+.045,.055,.042)
       }
     }
   }else{
     draw(0,edge,0,.014,0,tea?.106:r,.028,tea?.106:r)
     if(tea){
       draw(5,edge,0,.018,0,r,h-.018,r)
       draw(0,'#32736a',0,.033,0,.107,.024,.107)
       ring(.18,.146,'#f5cf75')
     }else draw(hot?0:6,edge,0,hot?(h-.014)/2:h/2,0,r,hot?h-.014:h,r)
     if(fill>0){
       const top=.029+fill*(h-(beer?.086:.043))
       const width=tea?.136:r-.008
       if(!hot)draw(0,c,0,(top+.028)/2,0,width,top-.028,width)
       draw(0,c,0,hot?h-.008:top,0,width,.006,width)
       if(beer){
         draw(0,milk,0,top+.023,0,.146,.05,.146)
         for(let j=0;j<6;j++)draw(2,milk,.091*Math.sin(j*1.047),top+.047,.091*Math.cos(j*1.047),.055,.034,.055)
       }else if(hot&&fill>.85){
         if(tea){
           for(const side of [-1,1])draw(2,'#577733',side*.032,h-.003,side*.014,.018,.005,.05,0,side*.19)
         }else{
           for(const side of [-1,1])draw(2,milk,side*.031,h-.003,-.019,.044,.006,.051)
           for(let j=0;j<5;j++)draw(2,milk,0,h-.003,.01+.015*j,.061-.012*j,.005,.02)
         }
       }else if(name==='喝气泡水'){
         for(let j=0;j<8;j++)draw(2,'#efffff',.093*Math.sin(j*2.4),.035+((time*.55+j*.387)%1)*(top-.035),.093*Math.cos(j*2.4),.011)
       }
     }
     if(!hot&&!beer&&fill>.93){
       const juice=name==='喝果汁'
       draw(0,juice?'#ff9a1f':'#96c83f',-side*r,h,.032,.068,.024,.068,Math.PI/2)
       draw(0,juice?'#ffdc63':'#edff99',-side*r,h,.032,.054,.026,.054,Math.PI/2)
       if(juice){
         draw(0,'#fef6dd',0,h+.002,-.081,.012,.145,.012,-.26)
         for(const s of [-1,1])draw(1,glass,.044*s,h-.022,.025,.054,.052,.054,.15,s*.28)
       }
     }
   }
   ring(h,tea?.134:r,edge)
   if(handle){
     const a=drinks[name].grip-.017,b=beer?.113:.087
     for(const k of [-1,1])draw(1,edge,side*(a+r)/2,h/2+k*b,0,a-r+.022,.034,.042)
     draw(1,edge,side*a,h/2,0,.034,b*2+.03,.042)
   }
   if(hot&&fill>.85&&angle<.22)for(let j=0;j<3;j++){
     const f=(time*.8+j/3)%1
     draw(6,'#fffaf2',.038*Math.sin(6*f),h+.045+.17*f,.024,.015*(1-f),.052,.015*(1-f))
   }
 }
 return {cup,begin(){for(const m of meshes)m.count=0},end(){for(const m of meshes){
   m.visible=m.count>0
   if(m.visible)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
 }}}
}
