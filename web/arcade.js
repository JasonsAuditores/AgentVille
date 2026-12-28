// One local simulation per occupied console. A pair shares a round.
// Neither the score nor the elapsed time is ever fed into seat allocation.
export const pads=[4,6,5,17]
export const targets=[[120,160,200],[4,8,12]]
export const medal=(index,value)=>targets[index].filter(n=>value>=n).length

export function play(index,t,course=0){
 if(!index){
   const speed=Math.round(78+Math.min(1,t/5)*(86-course*3+37*Math.sin(t*.82)+20*Math.sin(t*1.7)))
   return {score:speed}
 }
 // The ball touches the paddles at whole crossings. A miss ends the streak.
 const period=.88,cycle=44-course,offset=(t/period)%cycle
 let phase=offset
 for(const hits of [6,10,15-course,9]){
   if(phase<hits+1){
     if(phase>=hits+.65)return {score:0,x:128,y:74}
     break
   }
   phase-=hits+1
 }
 const travel=phase
 const x=travel%2<=1?travel%2:2-travel%2
 const y=74+30*Math.sin(travel*2.1)
 return {score:Math.floor(phase),x:22+212*x,y}
}
export function createArcade(book=profiles()){
 const records=[new Map(),new Map()]
 const games=records.map(()=>({people:[],key:'',time:0,last:null,score:0,best:0,distance:0}))
 function seat(desks){
   games.forEach((game,i)=>{
     const people=desks.filter(a=>a.resting&&a.lounge==='games'&&Math.floor(pads.indexOf(a.seat)/2)===i)
       .sort((a,b)=>a.seat-b.seat).map(a=>({id:a.key,name:a.pinName,run:[a.start,a.last,a.runs].join('/')}))
     for(const a of desks){
       const best=book.all.get(a.key)?.best[i]
       if(best)records[i].set(a.key,{name:a.pinName,best})
     }
     const key=JSON.stringify(people.map(p=>[p.id,p.run]))
     // Vary the simulated track and rally by completed run, never by performance.
     const course=people.reduce((sum,p)=>sum+(Math.floor(Number(p.run.split('/')[0]))||0),0)%6
     if(key!==game.key)Object.assign(game,{key,course,time:0,last:null,score:0,best:0,distance:0})
     game.people=people
   })
 }
 function step(i,now,ready){
   const g=games[i]
   if(!ready||!g.people.length){g.last=null;return}
   const elapsed=g.last===null?0:Math.max(0,(now-g.last)/1000)
   g.last=now
   // Discard time spent suspended or in the background.
   let peak=g.best
   // Sample the interval even at the power-saving refresh rate.
   const end=g.time+(elapsed<=1.5?elapsed:0)
   while(g.time<end){
     const next=Math.min(end,g.time+.05)
     const {score}=play(i,next,g.course)
     if(!i)g.distance+=score*(next-g.time)/3.6
     peak=Math.max(peak,score)
     g.time=next
   }
   const state=play(i,g.time,g.course)
   g.score=state.score
   peak=Math.max(peak,g.score)
   if(peak>g.best){
     g.best=peak
     for(const p of g.people){
       book.record(p,i,g.best)
       const old=records[i].get(p.id)
       if(!old||old.best<g.best)records[i].set(p.id,{name:p.name,best:g.best})
     }
   }
   return state
 }
 return {games,records,seat,step}
}

// Monday in the Mac's local time. Store only simulation data per exact ID.
export function weekOf(date=new Date()){
 const d=new Date(date)
 d.setDate(d.getDate()-(d.getDay()+6)%7)
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function rewards(p,en=false){
 if(!p)return []
 const tags=[en?'Rookie badge':'游戏新人徽章','★ '+p.stars]
 const counts=[1,2,3].map(t=>p.medals.filter(m=>m.tier===t).length)
 counts.forEach((v,i)=>{if(v)tags.push((en?['Bronze','Silver','Gold']:['铜章','银章','金章'])[i]+' × '+v)})
 if(counts[2]>=3)tags.push(en?'Gold jacket':'金边队服')
 if(p.wins[0])tags.push((en?'Racing champion':'赛车手')+' × '+p.wins[0])
 if(p.wins[1])tags.push((en?'Table tennis champion':'球王')+' × '+p.wins[1])
 return tags
}
export function reminder(p){
 const scores=p.best.map((v,i)=>{
   if(!v)return ''
   const next=targets[i].find(n=>n>v)
   return (i?'乒乓球最长连击 '+v+' 次':'赛车最高时速 '+v+' km/h')+(next?'（离下一枚奖章还差 '+(next-v)+(i?' 次':' km/h')+'）':'')
 }).filter(Boolean)
 return '本机模拟成绩：'+scores.join('、')+'。虚拟奖励：'+rewards(p).join('、')+'。休息活动由你自由选择，可以不玩，不影响工作或派工。'
}
export function profiles(initial=[],write=()=>{},today=()=>weekOf()){
 const all=new Map(initial.map(p=>[p.id,p]))
 function save(p){p.reminder=reminder(p);write(p)}
 function rollover(){
   const week=today()
   const past=new Set([...all.values()].map(p=>p.week).filter(w=>w<week))
   for(const w of past){
     const group=[...all.values()].filter(p=>p.week===w)
     const top=[0,1].map(i=>Math.max(...group.map(p=>p.weekBest[i])))
     for(const p of group){
       top.forEach((v,i)=>{if(v&&v===p.weekBest[i])p.wins[i]++})
       p.week=week;p.weekBest=[0,0];save(p)
     }
   }
 }
 function record(person,i,value){
   rollover()
   const id=person.id
   const p=all.get(id)||{id,week:today(),weekBest:[0,0],best:[0,0],medals:[],stars:0,wins:[0,0]}
   const run=person.run
   let entry=p.medals.find(m=>m.run===run&&m.game===i)
   const tier=medal(i,value)
   if(entry&&value<=p.best[i]&&value<=p.weekBest[i]&&tier<=entry.tier)return
   if(!entry){
     entry={game:i,run,tier:0,star:false,prior:p.best[i]}
     p.medals.push(entry)
   }
   if(!entry.star&&entry.prior&&value>entry.prior){entry.star=true;p.stars++}
   entry.tier=Math.max(tier,entry.tier)
   p.best[i]=Math.max(p.best[i],value)
   p.weekBest[i]=Math.max(p.weekBest[i],value)
   all.set(id,p);save(p)
 }
 rollover()
 return {all,record,rollover}
}

// The register has no submission timestamp. Use the verified end of work.
export function gameChoices(tasks,boundary){
 const rows=new Map()
 for(const task of tasks||[]){
   if(!task.key)continue
   for(const a of task.members||[]){
     if(!a.id||a.role==='CEO'||a.state!=='ended'||!a.breakChoice||!Number.isFinite(a.last)||a.last<=0)continue
     const key=JSON.stringify([task.key,a.id])
     const prev=rows.get(key)
     if(!prev||prev.last<a.last)rows.set(key,a)
   }
 }
 const before=[],after=[]
 for(const a of rows.values())(a.last<boundary?before:after).push(a)
 function counts(group){
   const people=new Set(),players=new Set()
   let games=0,first=0
   for(const a of group){
     people.add(a.id)
     const steps=a.breakChoice.split('→')
     if(!steps.includes('打游戏'))continue
     players.add(a.id);games++
     if(steps[0]==='打游戏')first++
   }
   return [[players.size,people.size],[games,group.length],[first,group.length]]
 }
 const ids=group=>new Set(group.map(a=>a.id))
 const prior=ids(before),later=ids(after)
 const paired=[counts(before.filter(a=>later.has(a.id))),counts(after.filter(a=>prior.has(a.id)))]
 return [counts(before),counts(after)].map((r,i)=>[...r,paired[i][0]])
}
