import assert from 'node:assert/strict'
import {advanceBreak,arrangeBreaks} from '../web/breaks.js'
const agent=(key,breakChoice)=>({key,seed:3,resting:true,start:1,last:2,breakChoice})
const coffee=Array.from({length:6},(_,i)=>agent(801+i,'喝咖啡→读书'))
arrangeBreaks(coffee,0)
assert.equal(coffee.filter(a=>a.lounge==='pantry').length,3)
assert.equal(coffee.filter(a=>a.lounge==='cafe').length,3)
const seats=coffee.map(a=>a.seat)
arrangeBreaks(coffee,26000)
assert.deepEqual(coffee.map(a=>a.seat),seats)
const exclusive=['喝茶','喝果汁','喝气泡水','喝啤酒','喝葡萄酒','喝鸡尾酒','用餐','喝茶'].map((s,i)=>agent(820+i,s))
const busy=[...coffee,...exclusive]
arrangeBreaks(busy,30000)
assert.equal(new Set(busy.map(a=>a.seat)).size,14)
assert(coffee.every(a=>a.lounge==='pantry'&&a.activity==='喝咖啡'&&a.nextRoomAt===303000))
assert(exclusive.every(a=>a.lounge==='cafe'&&a.activity===a.breakChoice))
const crowd=Array.from({length:16},(_,i)=>agent(860+i,'喝咖啡→读书'))
arrangeBreaks(crowd,0)
assert.equal(crowd.filter(a=>a.lounge==='pantry').length,7)
assert.equal(crowd.filter(a=>a.lounge==='cafe').length,8)
assert.equal(crowd.filter(a=>a.activity==='读书').length,1)
assert.equal(new Set(crowd.map(a=>a.seat)).size,16)
const rounds=[agent(890,'喝茶→喝气泡水→喝咖啡→读书')]
arrangeBreaks(rounds,0)
for(const [i,action] of ['喝气泡水','喝咖啡','读书','喝茶'].entries()){
 assert(advanceBreak(rounds,(i+1)*510000))
 arrangeBreaks(rounds,(i+1)*510000)
 assert.equal(rounds[0].activity,action)
}
console.log('Balanced coffee, explicit drinks, capacity and timers verified')
