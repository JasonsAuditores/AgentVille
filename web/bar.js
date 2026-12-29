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
 function arm(s,x,y,z){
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
   block(black,x,y,z,.117,.175,.153)
   block(white,x+s*.033,y,z+.064,.058,.104,.033,2)
   for(let n=0;n<4;n++){
     const fy=y+.0615-n*.041
     block('#35424c',x-s*.05,fy,z+.088,.073,.033,.043,0,-s*.06)
     block(silver,x-s*.084,fy,z+.092,.021,.017,.019,2)
     block(black,x-s*.112,fy,z+.085,.058,.032,.037)
   }
   block(black,x-s*.068,y+.039,z-.071,.118,.06,.06)
 }
 const ease=(t,l,r)=>T.MathUtils.smoothstep(t,l,r)
 let previous=-1
 return function serve(ms,still){
   const t=still?3.85:(ms/1000)%11
   if(t===previous)return
   previous=t
   for(const m of batches)m.count=0
   const gather=ease(t,.45,1.8)-ease(t,5.6,7.25)
   const serve=ease(t,5.6,7.25)-ease(t,8.75,10.7)
   const raise=ease(t,1.02,2.52)-ease(t,4.95,6.6)
   const pour=ease(t,2.51,3.3)-ease(t,4.25,4.95)
   const x=-.54+.161*gather,z=.754+.365*serve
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
   // The cup slides along the stone counter. Both grips track their props.
   block('#fff0ce',x,1.326,z,.135,.318,.135,1)
   block('#e7a451',x,1.335,z,.137,.072,.137,1)
   block('#6b3922',x,1.487,z,.113,.006,.113,1)
   arm(-1,x-.174,1.33,z)
   const angle=1.16*pour
   const px=.569-.48*raise-.468*ease(pour,0,.4),py=1.608+.274*raise,pz=.75+.004*raise
   base.makeRotationZ(angle).setPosition(px,py,pz)
   block(silver,.151,-.227,0,.16,.419,.16,1)
   block(black,.151,-.037,0,.164,.042,.164,1)
   block(silver,.037,-.007,0,.113,.04,.1)
   block(white,.151,-.215,0,.162,.178,.162,1)
   block(black,.36,-.213,0,.054,.247,.071)
   for(const h of [-.1,-.318])block(black,.318,h,0,.105,.038,.071)
   base.identity()
   const hx=px+.40*Math.cos(angle)+.213*Math.sin(angle)
   const hy=py+.40*Math.sin(angle)-.213*Math.cos(angle)
   arm(1,hx,hy,pz)
   if(pour>.4){
     const length=(py-1.489)*ease(pour,.4,.87)
     const dx=px-x,dy=py-1.489
     block(gold,px-dx*length/(2*dy),py-length/2,pz,.024,length*Math.hypot(dx,dy)/dy,.024,1,-Math.atan2(dx,dy))
   }
   for(const m of batches)m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
 }
}
