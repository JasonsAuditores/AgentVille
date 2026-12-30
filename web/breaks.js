import {esc} from './language.js'
// Only the owner-verified, turn-scoped answer supplies a sequence.
// A legacy "健身" reserves any available gym apparatus, never a new activity.
const equipment={'读书':[32,33,34,35,36,37],'用餐':[20,24,23,27,21,25,22,26],'打台球':[30,31,38,39],'跑步':[14,15],'举哑铃':[10,11,12,16],'打游戏':[4,5],'喝咖啡':[0,1,2,3,7,8,9],'健身':[14,10,15,11,12,16]}
const rooms={'读书':'lounge','用餐':'cafe','打台球':'pool','跑步':'gym','举哑铃':'gym','打游戏':'games','喝咖啡':'pantry','健身':'gym'}
const counter=equipment['用餐'],pantry=equipment['喝咖啡']
for(const drink of ['喝果汁','喝气泡水','喝啤酒','喝葡萄酒','喝鸡尾酒']){
 equipment[drink]=counter
 rooms[drink]='cafe'
}
const sharedSeats=[...pantry,...counter]
for(const drink of ['喝茶','喝咖啡']){
 equipment[drink]=sharedSeats
 rooms[drink]='pantry'
}
const shared=action=>equipment[action]===sharedSeats
function freeSeat(action,used){
 if(!shared(action))return equipment[action].find(i=>!used.has(i))
 const count=seats=>seats.filter(i=>used.has(i)).length
 const order=count(pantry)<=count(counter)?[pantry,counter]:[counter,pantry]
 return order.flat().find(i=>!used.has(i))
}
const progress=new Map()
const token=a=>[a.breakScope,a.key,a.start,a.last,a.runs,a.breakChoice,a.gameConsole,a.gameBuddy,a.gameInvite].join('/')
const duration=a=>300000+((a.seed+47*a.step)%181)*1000
// Keep only the current position in this window, separated by owner, turn
// and completed run. No app-wide store and no changes to the registration.
function remember(a){
 const key=token(a)
 progress.set(key,{step:a.step,seat:a.seat,nextRoomAt:a.nextRoomAt})
 try{
   sessionStorage.setItem('office.break.'+key,JSON.stringify([a.step,a.seat,Date.now()+a.nextRoomAt-performance.now()]))
 }catch{}
}
function recall(a,now){
 const key=token(a)
 if(progress.has(key))return progress.get(key)
 try{
   const stored=sessionStorage.getItem('office.break.'+key)
   if(!stored)return
   const [step,seat,until]=JSON.parse(stored)
   if(!Number.isInteger(step)||!equipment[a.plan[step]]?.includes(seat)||!Number.isFinite(until))return
   return {step,seat,nextRoomAt:now+Math.max(0,Math.min(480000,until-Date.now()))}
 }catch{}
}
function occupy(a,seat,now,old){
 a.seat=seat
 a.lounge=counter.includes(seat)?'cafe':rooms[a.plan[a.step]]
 a.activity=a.plan[a.step]==='健身'?(equipment['跑步'].includes(seat)?'跑步':'举哑铃'):a.plan[a.step]
 a.nextRoomAt=old?.nextRoomAt??now+duration(a)
 remember(a)
}
// One screen per console. Only an agreed pair can use the second seat.
const consoles=new Map([['RACE',[4,6]],['RALLY',[5,17]]])
const booked=(a,action)=>action==='打游戏'&&a.gameInvite
function gameFriend(a,people){
 if(!a.gameInvite||!a.gameBuddy||!consoles.has(a.gameConsole))return
 return people.find(b=>b!==a&&b.resting&&b.key===a.gameBuddy&&b.gameInvite&&b.gameBuddy===a.key&&
   b.gameConsole===a.gameConsole&&b.breakScope===a.breakScope&&b.plan?.includes('打游戏'))
}
function startGame(a,b,now,old){
 const seats=consoles.get(a.gameConsole)
 const end=old?.nextRoomAt??now+duration(a)
 for(const [i,p] of [a,b].entries()){
   occupy(p,seats[i],now,{nextRoomAt:end})
   p.gamePartner=(i?a:b).pinName||(i?a:b).key
 }
}
function compatible(a,b){
 if(a===b)return false
 if(!a.poolInvite&&!b.poolInvite)return true
 return a.breakScope===b.breakScope&&a.poolBuddy===b.key&&b.poolBuddy===a.key
}
function match(candidates){
 for(const a of candidates){
   const b=candidates.find(b=>compatible(a,b))
   if(b)return [a,b]
 }
 return []
}
function partnerComing(a,people){
 return people.some(b=>b.resting&&compatible(a,b)&&b.plan?.includes('打台球')&&b.activity!=='打台球'&&
   (b.plan[b.step]==='打台球'||b.plan[(b.step+1)%b.plan.length]==='打台球'||a.poolBuddy===b.key))
}
export function arrangeBreaks(people,now=performance.now(),previous=people){
 const quietSeats=new Map(previous.filter(a=>a.seat>=40).map(a=>[a.key,a.seat]))
 for(const a of people){
   delete a.gamePartner;delete a.plan;delete a.lounge;delete a.seat;delete a.activity;delete a.partner;delete a.nextRoomAt
 }
 const idle=people.filter(a=>a.resting).sort((a,b)=>a.last-b.last)
 const used=new Set(),players=[],hotDrinks=[]
 for(const a of idle){
   if(a.role==='CEO'){a.seat=13;a.lounge='executive';a.brief='沙发休憩';continue}
   if(!a.breakChoice)continue
   a.plan=a.breakChoice.split('→')
   const old=recall(a,now)
   a.step=old?.step??0
   if(shared(a.plan[a.step])){hotDrinks.push({a,old});continue}
   if(booked(a,a.plan[a.step]))continue
   if(a.plan[a.step]==='打台球'){
     players.push({a,old})
     continue
   }
   if(old&&!used.has(old.seat)){
     occupy(a,old.seat,now,old)
     used.add(old.seat)
   }
 }
 // Restore existing games before seating new pairs on free consoles.
 for(const existing of [true,false])for(const a of idle){
   if(a.seat!=null||!booked(a,a.plan?.[a.step]))continue
   const b=gameFriend(a,idle)
   if(!b||b.seat!=null||b.plan[b.step]!=='打游戏')continue
   const seats=consoles.get(a.gameConsole)
   if(seats.some(i=>used.has(i)))continue
   const old=recall(a,now),other=recall(b,now)
   const resume=old?.seat===seats[0]&&other?.seat===seats[1]
   if(existing!==resume)continue
   startGame(a,b,now,resume?old:null)
   seats.forEach(i=>used.add(i))
 }
 // Keep complete matches together. An unpaired visitor never plays solo.
 const tables=[[30,31],[38,39]]
 for(const seats of tables){
   const pair=seats.map(s=>players.find(p=>p.old?.seat===s))
   if(pair.every(Boolean)&&compatible(pair[0].a,pair[1].a))startMatch(pair,seats)
 }
 function startMatch(pair,seats){
   pair.forEach(({a,old},i)=>{
     occupy(a,seats[i],now,old);used.add(seats[i])
     a.partner=pair[1-i].a.pinName||pair[1-i].a.key
   })
 }
 for(const seats of tables){
   const free=players.filter(p=>p.a.seat==null)
   const pair=match(free.map(p=>p.a)).map(a=>free.find(p=>p.a===a))
   if(!used.has(seats[0])&&pair.length===2)startMatch(pair,seats)
 }
 // A new Bar order should use a vacant place before displacing a guest.
 const held=new Set(hotDrinks.map(({old})=>old?.seat))
 const barOrder=[...counter.filter(i=>!held.has(i)),...counter.filter(i=>held.has(i))]
 // New specific reservations precede unqualified legacy requests.
 for(const generic of [false,true])for(const a of idle){
   if(!a.plan||a.seat!=null)continue
   const action=a.plan[a.step]
   if(shared(action)||action==='打台球'||booked(a,action))continue
   if((action==='健身')!==generic)continue
   const seats=equipment[action]===counter?barOrder:equipment[action]
   const seat=seats.find(i=>!used.has(i))
   if(seat==null)continue
   occupy(a,seat,now)
   used.add(seat)
 }
 // Seat Bar-only orders first. Retain existing tea and coffee seats where possible,
 // moving the fewest people needed to rebalance a crowded pantry.
 const open=counter.filter(i=>!used.has(i)).length
 const total=Math.min(hotDrinks.length,pantry.length+open)
 const half=(counter.length-open+total)/2
 // On a tie keep the extra seat in the room already using it.
 const preferBar=counter.filter(i=>held.has(i)&&!used.has(i)).length>total-Math.ceil(half)
 const inPantry=Math.min(total,pantry.length,preferBar?Math.floor(half):Math.ceil(half))
 const quota=[inPantry,total-inPantry]
 for(const resume of [true,false])for(const {a,old} of hotDrinks){
   if(a.seat!=null)continue
   const room=resume?(pantry.includes(old?.seat)?0:1):quota[0]?0:1
   if(!quota[room])continue
   const seats=room?counter:pantry
   const seat=resume?old?.seat:seats.find(i=>!used.has(i))
   if(!seats.includes(seat)||used.has(seat))continue
   occupy(a,seat,now,old);used.add(seat);quota[room]--
 }
 // On first arrival, try only the remaining registered choices in order.
 for(const a of idle){
   if(!a.plan||a.seat!=null)continue
   if(a.plan[a.step]==='打台球'&&!recall(a,now)&&partnerComing(a,idle))continue
   if(booked(a,a.plan[a.step])&&!recall(a,now)&&gameFriend(a,idle))continue
   const next=nextAvailable(a,used)
   if(next){a.step=next.step;occupy(a,next.seat,now);used.add(next.seat)}
 }
 // Neutral seating is not a personal activity and never starts a cycle.
 const waiting=people.filter(a=>a.seat==null&&((a.resident&&a.tier==='core'&&a.state!=='working')||(a.resting&&(a.plan?.[a.step]==='打台球'||booked(a,a.plan?.[a.step])))))
 const available=new Set(Array.from({length:18},(_,i)=>i+40))
 for(const a of waiting){
   a.lounge='lounge'
   const last=quietSeats.get(a.key)
   if(available.delete(last))a.seat=last
 }
 for(const a of waiting)if(a.seat==null&&available.size){
   a.seat=available.values().next().value
   available.delete(a.seat)
 }
 if(progress.size>512){
   const visible=new Set(idle.map(token))
   for(const k of progress.keys())if(!visible.has(k))progress.delete(k)
 }
}
function nextAvailable(a,occupied){
 for(let offset=1;offset<a.plan.length;offset++){
   const step=(a.step+offset)%a.plan.length
   const action=a.plan[step]
   if(action==='打台球'||booked(a,action)||action===a.plan[a.step])continue
   // Switching drinks does not need a free chair, even at full capacity.
   const keep=(shared(action)&&sharedSeats.includes(a.seat))||
     (equipment[action]===counter&&counter.includes(a.seat))
   const seat=keep?a.seat:freeSeat(action,occupied)
   if(seat!=null)return {step,seat}
 }
}
export function advanceBreak(people,now){
 const occupied=new Set(people.map(a=>a.seat))
 const due=people.filter(a=>a.resting&&a.plan&&a.seat<40&&a.seat!=null&&a.nextRoomAt<=now).sort((a,b)=>a.nextRoomAt-b.nextRoomAt)
 const readyGame=people.filter(a=>a.resting&&a.gameInvite&&a.plan&&
   (a.seat>=40? a.plan[a.step]==='打游戏':
    due.includes(a)&&!a.gamePartner&&a.plan[(a.step+1)%a.plan.length]==='打游戏'))
 for(const a of readyGame){
   const b=gameFriend(a,readyGame)
   if(!b||consoles.get(a.gameConsole).some(i=>occupied.has(i)))continue
   for(const p of [a,b])if(p.seat<40)p.step=(p.step+1)%p.plan.length
   startGame(a,b,now)
   return true
 }
 const table=[30,38].find(s=>!occupied.has(s)&&!occupied.has(s+1))
 if(table!=null){
   const ready=people.filter(a=>a.resting&&a.seat>=40&&a.plan?.[a.step]==='打台球')
   const pair=match(ready.concat(due.filter(a=>a.activity!=='打台球'&&a.plan[(a.step+1)%a.plan.length]==='打台球')))
   if(pair.length===2){
     pair.forEach((a,i)=>{
       if(a.seat<40)a.step=(a.step+1)%a.plan.length
       occupy(a,table+i,now)
       a.partner=pair[1-i].pinName||pair[1-i].key
     })
     return true
   }
 }
 for(const a of due){
   if(a.plan.length===1){
     a.nextRoomAt=now+duration(a)
     remember(a)
     continue
   }
   // Keep the earlier player in their current activity until the other
   // player's turn, instead of requiring both timers to expire together.
   if(a.plan[(a.step+1)%a.plan.length]==='打台球'&&partnerComing(a,people))continue
   if(booked(a,a.plan[(a.step+1)%a.plan.length])&&gameFriend(a,people))continue
   const next=nextAvailable(a,occupied)
   if(!next){
     // Two fully occupied rooms can still exchange two due visitors.
     const wanted=a.plan[(a.step+1)%a.plan.length]
     if(booked(a,wanted)||a.gamePartner||wanted==='打台球'||a.activity==='打台球')continue
     const other=due.find(b=>!b.gamePartner&&!booked(b,b.plan[(b.step+1)%b.plan.length])&&b.activity!=='打台球'&&b!==a&&b.plan.length>1&&equipment[wanted].includes(b.seat)&&equipment[b.plan[(b.step+1)%b.plan.length]].includes(a.seat))
     if(!other)continue
     const old=a.seat
     a.step=(a.step+1)%a.plan.length
     other.step=(other.step+1)%other.plan.length
     occupy(a,other.seat,now);occupy(other,old,now)
     return true
   }
   a.step=next.step
   occupy(a,next.seat,now)
   return true
 }
 return false
}
export function restLabel(a){
 if(!a.resting||a.role==='CEO')return a.breakChoice
 if(a.gamePartner)return a.gameConsole+' · '+a.gamePartner
 if(a.activity==='打游戏')return a.seat===4?'RACE':'RALLY'
 if(a.partner)return '与 '+a.partner+' 打台球'
 if(a.seat>=40||!a.plan)return '客厅休息'
 return a.activity||a.plan[a.step]+' · 等待空位'
}
export function restDetails(a){
 if(!a.breakChoice)return ''
 const title=a.breakChoice.split('→').join(' → ')+(a.plan?' ↻':'')
 let info=''
 if(a.plan){
   const step=a.plan.length>1?'第 '+(a.step+1)+' / '+a.plan.length+' 项 · ':''
   const note=a.plan[a.step]==='健身'&&a.activity?'（办公室分配器械）':''
   info='<div>'+step+esc(restLabel(a))+note+(a.seat>=40&&a.plan[a.step]==='打台球'?' · 尚未配对':'')+'</div>'
 }
 const invite=a.poolInvite?'<div>'+(a.poolBuddy?'已约球友':'约球待确认')+(a.poolName?' · '+esc(a.poolName):'')+'</div>':''
 const game=a.gameInvite?'<div>'+[a.gameBuddy?'已约玩伴':'游戏邀请待确认',a.gameName,a.gameConsole].filter(Boolean).map(esc).join(' · ')+'</div>':''
 return '<div class="registeredDuty"><strong>本人选择</strong> '+esc(title)+info+invite+game+'</div>'
}
