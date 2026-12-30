import {createArcade,targets,medal,profiles,rewards,gameChoices} from './arcade.js'
import {english,initLanguage,shortTitle,text as tr,markup,guide,esc} from './language.js'
import {arrangeBreaks,advanceBreak,restLabel,restDetails} from './breaks.js'
const $=id=>document.getElementById(id)
const config=await fetch('/config',{cache:'no-store'}).then(res=>res.json())
config.company=String(config.company||'AgentVille')
const logo=$('logo')
if(/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(config.logo)){
 logo.src=config.logo
 logo.hidden=false
 logo.onerror=()=>logo.hidden=true
}
$('demo').hidden=!config.demo
const seedOf=id=>Array.from(id).reduce((seed,char)=>(Math.imul(seed,31)+char.codePointAt(0))>>>0,7)
const paths={
 lounge:'M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15',
 cafe:'M4 3v7q3 3 6 0V3M7 3v18M19 21V3q-5 2-5 11h5',
 pool:'M3 18 12 3l9 15zM11 11h2m-5 4h2m4 0h2',

 gym:'M3 9v6M6 6v12M9 8v8M9 12h6M15 8v8M18 6v12M21 9v6',
 deskView:'M3 4h18v13H3zM12 17v4M7 21h10M6 8l3 2-3 2m6 0h5',
 games:'M8 6h8q4 0 5 6l1 6q-1 4-5 0l-2-2H9l-2 2q-4 4-5 0l1-6q1-6 5-6ZM6 11h5M8.5 8.5v5M15 11h.1M18 9h.1',
 pantry:'M3 8h14v6a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 9h2a3 3 0 0 1 0 6h-2M2 22h18M7 2v3M12 2v3',
 eyes:'M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 blind:'M3 3l18 18M3 10l-1 2q5 8 13 6M8 6q8-3 14 6l-2 3',
 org:'M9 3h6v5H9zM12 8v4M5 16v-4h14v4M2 16h6v5H2zM16 16h6v5h-6z',
 suite:'M3 21h18M5 21V4l11-2v19M16 6h4v15M12 12v1',
 three:'M12 2 2 7l10 5 10-5z M2 7v10l10 5 10-5V7 M12 12v10',
 list:'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
 sync:'M20 10a8 8 0 1 0-.8 6 M20 4v6h-6',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2c-1.5 1-2 1.2-2 2.8M12 17h.01',
 left:'M7 7h9a5 5 0 0 1 0 10H9M9 3 5 7l4 4',right:'M17 7H8a5 5 0 0 0 0 10h7M15 3l4 4-4 4',
 home:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',
 expand:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',close:'m6 6 12 12M18 6 6 18',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',ok:'M4 5 12 2l8 3v7q0 5-8 10-8-5-8-10zM8 11l3 3 5-5',tick:'M4 12l5 5L20 6'
}
const icon=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
for(let k in paths)if($(k)){
 let b=$(k); b.innerHTML=icon(k)+b.innerHTML
 if(b.title&&!b.textContent)b.setAttribute('aria-label',b.title)
}
const roles={CEO:['总控','#258961','#d6ebdf'],TD:['技术设计','#6863ad','#e8e6fc'],DEV:['开发','#307cba','#dceefb'],QA:['质量验证','#cf8035','#fff0d7'],CI:['持续集成','#168985','#d5efed'],PACK:['发布打包','#98604c','#f5e4d8'],CLERK:['记录','#8b6296','#efe3f3'],AGENT:['协作','#506377','#e1eaf3']}
Object.assign(roles,{CALC:['计算分析','#4f7894','#e0eef6'],OPS:['运维','#5d6b9b','#e5edff'],GOV:['规范','#7b5da4','#f0eafa'],BIZ:['业务','#c68042','#ffeed6'],REL:['发布','#af714c','#ffe5d4'],DOC:['文档','#8c6496','#efe4f2'],AUDIT:['审查','#8f5965','#f4e3e6'],CHART:['图表','#2b8176','#ddf2ed']})
const states={working:['工作中','#0bb472','#066642'],ended:['已离岗','#93a29e','#50605b'],interrupted:['已中断','#d28341','#905021'],failed:['失败','#cd5149','#aa3f39'],unknown:['待确认','#dda039','#845214']}
const dot=s=>`<i class="dot" style="--c:${states[s][1]}"></i>`
const badge=s=>`<span class="status" style="--c:${states[s][1]};--ink:${states[s][2]}">${dot(s)}${states[s][0]}</span>`
const pad=n=>String(n).padStart(2,'0')
function stamp(t,full=false){
 if(!t)return '暂无记录'
 let d=new Date(t*1000)
 return (full||d.toDateString()!==new Date().toDateString()?pad(d.getMonth()+1)+'/'+pad(d.getDate())+' ':'')+[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':')
}
function avatar(a){
 const [,shirt,bg]=Object.hasOwn(roles,a.role)?roles[a.role]:roles.AGENT,hair=['#313839','#734e3e','#45393a','#364150'][a.seed%4]
 return `<span class="avatar" style="--p:${bg}"><svg viewBox="0 0 40 40" aria-hidden="true"><path fill="${shirt}" d="M6 40v-7l6-5h16l6 5v7z"/><path fill="#ffdfc0" d="M12 12h16v12l-5 5h-6l-5-5z"/><path fill="${hair}" d="M9 20V10h3V7h4V5h10v2h4v4h1v9h-4v-6h-5v-2h-3v2h-6v6zM15 18h2v3h-2zm8 0h2v3h-2z"/><path fill="${shirt}" d="M8 16h4v7H8zm20 0h4v7h-4z"/><path fill="#fff" d="M16 29h8l-4 5z"/></svg></span>`
}
let data,desks=[],selected='',scene,mode=location.hash==='#ceo'?'suite':'three',busy=false,broken=false,signature
const via=a=>({outcome:'最后工作汇报',dispatch:'派工摘要',report:a.role==='CEO'?'总控汇报':'成员汇报',previous:'上次可核实汇报',history:'本任务记录',pending:'待确认'})[a.taskSource]||'待确认'
const brief=a=>a.registration&&a.taskSource==='pending'&&a.state==='working'?'进展待汇报':a.taskSource==='previous'?'上次汇报 · '+a.task:a.state==='working'&&a.progress?'汇报 · '+a.progress:a.taskSource==='report'?'汇报 · '+a.task:a.taskSource==='dispatch'?'派工 · '+a.task:a.task
const locationOf=a=>a.lounge==='lounge'?(a.activity==='读书'?'阅读客厅 · 读书':'阅读客厅 · 休息'):a.lounge==='cafe'?'Bar · '+a.activity:a.lounge==='pool'?'桌球馆 · 打台球':a.lounge==='executive'?'CEO 办公室 · 沙发休憩':a.lounge==='gym'?'健身房 · '+a.activity:a.lounge==='games'?'游戏室 · '+restLabel(a):a.lounge==='pantry'?'茶水间 · '+a.activity:isWorking(a)?(a.role==='CEO'?'CEO 独立办公室':'共享工位 '+(a.slot+1)):a.resting&&a.breakChoice?restLabel(a):a.state==='ended'&&a.role!=='CEO'?(a.breakChoice?'当时选择 · '+a.breakChoice:'休息方式未登记'):'未占用工位'
const effortNames={none:'关闭',minimal:'最低',low:'低',medium:'中',high:'高',xhigh:'超高',max:'最高',ultra:'极高'}
const effortOf=a=>english&&a.effort==='none'?'Off':effortNames[a.effort]||'未记录'
const modelOf=a=>a.model?a.model.replace(/^gpt-/,'GPT-').replace(/-([a-z])/g,(_,s)=>' '+s.toUpperCase()):'模型未记录'
const configOf=a=>!a.model&&!a.effort?'':modelOf(a)+' · 推理'+(a.effort?' '+effortOf(a):'强度未记录')
const configLine=a=>!a.model&&!a.effort?'':'<em class="modelLine">'+esc(modelOf(a))+' <b>推理 '+esc(effortOf(a))+'</b></em>'
const positionOf=a=>a.role!=='CEO'&&a.position?a.position:''
const department=a=>a.registration?a.team+' · '+a.registration:''
const filterKey=a=>a.role==='CEO'?'CEO':a.registration?a.team+' · '+a.position:a.position||a.role
const tierNames={core:'核心',reserve:'候补'}
const tierBadge=a=>tierNames[a.tier]?'<b class="tier '+esc(a.tier)+'">'+tierNames[a.tier]+'</b>':''
// The office name follows the role. Verification and history keep the original identity.
const chiefName=String(config.ceo||'CEO')
const chiefTitle=chiefName==='CEO'?chiefName:chiefName+' · CEO'
const displayName=a=>a.role==='CEO'?chiefTitle:a.label||a.name
const titleOf=a=>a.role==='CEO'?chiefTitle:[...new Set([a.label||a.name,tierNames[a.tier],department(a),positionOf(a),a.duty].filter(Boolean))].join(' · ')
const positionBadge=a=>tierBadge(a)+(positionOf(a)?'<b class="jobTitle">'+esc(positionOf(a))+'</b>':'')
let pantry=false,observe=false,layoutTask=''
let orgMode='teams'
// Only this live roster supplies the scene, the counters and the member list.
// The task picker owns a separate record reader. It never selects a desk.
let preference='home',recordPerson='',chooseSignature='',recordScope=''
let homeRows=[],recordName=''
function residents(tasks){
 const byId=new Map()
 for(const t of tasks)for(const a of t.members){
   if(a.latestRun&&(a.role==='CEO'||a.tier==='core'||isWorking(a)))
     byId.set(a.id,{...a,sourceKey:t.key,resident:true})
 }
 for(const a of data.unassignedCore||[])if(!byId.has(a.id))byId.set(a.id,{...a,resident:true})
 // An active assistant may not yet be linked to a task. Never borrow an
 // older run's duties or leisure plans to seat that person.
 for(const a of data.active)if(byId.get(a.id)?.state!=='working')byId.set(a.id,{...a,resident:true})
 return [...byId.values()]
}
const personBadge=a=>a.resident&&a.state==='ended'?badge('ended').replace('已离岗','休息中'):badge(a.state)
const isWorking=a=>a.state==='working'
// Only search this member's events in the selected task. A final subject
// alone doesn't establish an action, and an assignment is not a result.
function lastWork(a){
 let topic='',order=''
 const events=a.events||[]
 for(let i=events.length-1;i>=0;i--){
  const {kind,text}=events[i]
  if(kind==='start'&&topic)break
  if(!text)continue
  if(kind==='outcome'||kind==='report')return text
  if(kind==='result'&&!topic)topic=text
  if((kind==='dispatch'||kind==='note')&&!order)order=text
 }
 if(topic)return '汇报涉及'+topic
 if(a.progress)return a.progress
 if(a.taskSource==='report')return a.task
 if(order||a.taskSource==='dispatch')return '派工 · '+(order||a.task)
 return '暂无工作记录'
}
function shortFocus(text){
 const focus=(text||'').split('、')[0]
 return focus
}
function deskActivity(a){
 if(a.state==='ended')return shortFocus(lastWork(a).replace(/^汇报涉及/,'汇报 · '))
 if(!isWorking(a))return states[a.state][0]
 if(a.taskSource==='previous')return '上次 · '+shortFocus(a.task)
 if(a.registration&&a.taskSource==='pending')return '进展待汇报'
 if(a.taskSource==='pending'&&a.role==='CEO')return '总控进度待确认'
 if(a.taskSource==='pending')return a.assigned&&!a.supplement?'待汇报':'任务待确认'
 return shortFocus(a.progress||a.task||'任务待确认')
}
function pinSummary(a){
 const activity=deskActivity(a)
 const fallback=a.registration&&/^(进展待汇报|暂无工作记录|汇报 · |任务待确认)/.test(activity)
 return fallback?a.duty:activity
}
function deskDescription(a){
 const text=a.state==='ended'?lastWork(a):isWorking(a)&&a.progress?'汇报 · '+a.progress:brief(a)
 return titleOf(a)+' · '+configOf(a)+' · '+(a.resident&&a.state==='ended'?'休息中':states[a.state][0])+' · '+text
}
const eventNames={end:'本轮结束',start:'开始工作',dispatch:'收到派工',note:'收到补充',report:'进展汇报',outcome:'最后工作汇报',result:'最终汇报涉及',delegate:'派出成员',ended:'本轮结束',interrupted:'本轮中断',failed:'本轮失败'}
function updateOffice(){
 homeRows=healthy()?residents(data.tasks||[]):[]
 const counts=healthy()?markup(`<span>核心 <b>${homeRows.filter(a=>a.tier==='core').length}</b></span><span>候补 <b>${homeRows.filter(a=>a.tier==='reserve').length}</b></span><span class="liveCount">${dot('working')}工作中 <b>${homeRows.filter(isWorking).length}</b> 人${homeRows.some(a=>a.role==='CEO'&&isWorking(a))?'<small>含 CEO</small>':''}</span>`):tr('正在等待核实')
 if($('counts').innerHTML!==counts)$('counts').innerHTML=counts
 updateRecords()
}
// Membership belongs to the selected turn. Decorate only existing people,
// never add seats, reorder the live desk model or infer a match from a name.
let participants=new Set(),participationKey=''
function participantsFirst(rows){
 if(!participants.size)return rows
 const first=[],others=[]
 for(const a of rows)(participants.has(a.id)?first:others).push(a)
 return first.concat(others)
}
function markRows(root){
 for(const el of root.querySelectorAll('[data-key],[data-person]')){
   const marked=participants.has(el.dataset.key||el.dataset.person)
   el.classList.toggle('participant',marked)
   if(marked)el.setAttribute('aria-description',tr('参与本任务'))
   else el.removeAttribute('aria-description')
 }
}
function showParticipation(task){
 participants=new Set(task?.members?.map(a=>a.id))
 $('participationKey').hidden=!participants.size
 const present=homeRows.filter(a=>participants.has(a.id)).length
 $('presentCount').textContent=tr('办公室内')+' '+tr(present+' 人')
 const key=task?JSON.stringify([task.key,...participants]):''
 if(key!==participationKey){
   participationKey=key
   roster();table();updateDirectory()
   $('members').scrollTop=$('table').scrollTop=0
 }
 markRows($('chart'))
 if($('info').classList.contains('directory'))markRows($('content'))
 scene?.highlight(participants,tr('参与本任务'))
}
function updateRecords(){
 const tasks=data.tasks||[]
 const latest=tasks.find(t=>t.working)||tasks.find(t=>!t.clarification)||tasks[0]
 const live=preference==='live'
 const task=preference==='auto'?latest:tasks.find(t=>t.key===preference)
 if(healthy()&&!live&&!task)preference='home'
 const choices=[['home',tr('常驻办公室 · 全部核心与在岗助手')]]
 for(const t of tasks){
   const label=tr('任务')+' '+pad(t.seq)+' · '+stamp(t.start,true).slice(0,11)
   const count=tr(t.members.length+' 人')+(t.working?' · '+tr(t.working+' 人工作中'):'')
   // Only UI labels are localized. The project title is supplied by the reporter.
   choices.push([t.key,label+' · '+t.title+'　'+count])
 }
 choices.push(['live',tr('全部任务 · 当前在岗')])
 const sig=JSON.stringify(choices)
 if(sig!==chooseSignature){
   $('taskChoice').replaceChildren(...choices.map(([id,text])=>new Option(text,id)))
   chooseSignature=sig
 }
 const show=healthy()&&preference!=='home'
 $('taskChoice').value=show?(live?'live':task.key):'home'
 $('taskChoice').disabled=!healthy()
 $('follow').disabled=!healthy()||(!show&&!latest)
 $('follow').setAttribute('aria-pressed',preference==='auto')
 $('follow').textContent=tr(show?'关闭记录':'跟随最新')
 $('follow').title=show?tr('关闭记录'):tr('优先跟随正在进行的最新任务')
 $('historyPanel').hidden=!show
 $('detail').hidden=show
 showParticipation(show&&!live?task:null)
 if(!show){recordScope='';return}
 const members=live?homeRows.filter(isWorking):task.members||[]
 const scope=live?'live':task.key
 if(recordScope!==scope){recordScope=scope;recordPerson='';recordName=''}
 // Keep the clicked identity even if there is no record in this task.
 // Never substitute the first participant or the person's latest work.
 const person=recordPerson?members.find(a=>a.id===recordPerson):members[0]
 const missing=!!recordPerson&&!person
 if(person){recordPerson=person.id;recordName=displayName(person)}
 const chooser=$('recordPerson')
 const options=members.map(a=>[a.id,[displayName(a),positionOf(a)].filter(Boolean).join(' · ')])
 if(missing)options.unshift([recordPerson,recordName])
 const optionsKey=JSON.stringify([english,options,missing])
 if(chooser._options!==optionsKey){
   chooser.replaceChildren(...options.map(([id,label])=>new Option(label,id)))
   if(missing)chooser.options[0].disabled=true
   chooser._options=optionsKey
 }
 chooser.value=recordPerson
 chooser.hidden=!options.length
 $('historyLabel').textContent=tr(preference==='auto'?'已跟随最新':live?'当前在岗':'任务 '+pad(task.seq))
 $('historySize').textContent=tr((task?.jobs||members).length+' 人')
 const body=$('historyBody')
 const title=live?'':task.title
 let lines=''
 if(missing){
   lines='<p>'+tr(live?'当前未在岗':'未参与本任务')+'</p>'
 }else if(person){
   const role=person.role==='CEO'?'':[...new Set([department(person),positionOf(person),person.duty].filter(Boolean))].join(' · ')
   lines=markup((role?'<p>'+esc(role)+'</p>':'')+(timeline(person)||'<p>暂无工作记录</p>'))
 }else lines=tr('当前无人上岗')
 const html=(title?'<strong class="historyTitle">'+esc(title)+'</strong>':'')+lines
 const key=scope+'/'+recordPerson
 if(body._html!==html){body.innerHTML=html;body._html=html}
 if(body._key!==key){body.scrollTop=0;body._key=key}
}
function switchTask(pref,uid=''){
 preference=pref;recordPerson=uid;recordScope=pref;recordName=''
 if(pref!=='home'&&document.body.classList.contains('big'))expand()
 updateRecords()
 if(pref!=='home'&&innerWidth<=820)$('historyPanel').scrollIntoView({block:'nearest'})
}
$('taskChoice').onchange=()=>switchTask($('taskChoice').value)
$('recordPerson').onchange=e=>{recordPerson=e.target.value;updateRecords()}
$('follow').onclick=()=>switchTask(preference==='home'?'auto':'home')
function timeline(a){
 const events=(a.events||[]).slice().reverse()
 return events.map(e=>`<div class="entry"><time>${stamp(e.at,true)}</time><div>${eventNames[e.kind]||'活动记录'}${e.kind==='start'?configLine(e):''}${e.text?'<strong>'+esc(e.text)+'</strong>':''}</div></div>`).join('')
}
function openLog(a){
 popup(displayName(a)+' · 工作记录',`<p>本轮<br>${esc(a.runs||1)} 次上岗。回合结束不代表验收通过。</p>`+timeline(a))
}
// Only show verified idle assistants in their latest task.
const restingNow=a=>a.state==='ended'&&healthy()&&a.tier!=='reserve'&&
 !data.active.some(x=>x.id===a.id)&&!data.pending.some(x=>x.id===a.id)&&
 (a.latestRun||data.recent?.some(x=>x.id===a.id&&x.state==='ended'&&x.last===a.last))
let nextMove=0
function changeRoom(){
 const now=performance.now()
 if(!healthy()||document.hidden||mode!=='three'||pantry==='deskView'||
    now<nextMove||$('stage').dataset.walking||!document.hasFocus())return
 if(advanceBreak(desks,now)){
   nextMove=now+45000
   arrangeBreaks(desks)
   drawWithMotion(true)
 }
}
function model(){
 const ordered=homeRows.slice().sort((a,b)=>Number(b.role==='CEO')-Number(a.role==='CEO')||Number(isWorking(b))-Number(isWorking(a)))
 const oldDesks=desks
 const owner=data.history?.at(-1)?.id||'ceo'
 const layoutKey=(config.demo?'demo':'live')+'/'+owner
 if(layoutTask===layoutKey){
   const oldOrder=new Map(desks.map((a,i)=>[a.key,i]))
   ordered.sort((a,b)=>(oldOrder.get(a.id)??Infinity)-(oldOrder.get(b.id)??Infinity))
 }
 layoutTask=layoutKey
 desks=ordered.map((a,i)=>({
   ...a,manager:a.managerId&&a.managerId===owner?chiefTitle:a.manager,breakScope:layoutKey+'/'+(a.sourceKey||'home'),tierName:tierNames[a.tier],resting:!!restingNow(a),seed:seedOf(a.id),key:a.id,color:(roles[a.role]||roles.AGENT)[1],
   pinRole:/^(Member|协作成员|成员|待确认)$/i.test(a.position)?'':positionOf(a),brief:pinSummary(a),pinName:displayName(a),hex:states[a.state][1],ink:states[a.state][2],aria:deskDescription(a)
 }))
 // Preserve occupied desks, never reserve a desk for someone off duty.
 const workers=desks.filter(a=>a.role!=='CEO'&&isWorking(a))
 const available=new Set(Array.from({length:Math.max(8,workers.length,...oldDesks.filter(x=>workers.some(w=>w.key===x.key)).map(x=>(x.slot??-1)+1))},(_,i)=>i))
 for(const a of workers){
   const old=oldDesks.find(x=>x.key===a.key)
   if(old&&available.delete(old.slot))a.slot=old.slot
 }
 for(const a of workers)if(a.slot==null){
   a.slot=available.values().next().value
   available.delete(a.slot)
 }
 arrangeBreaks(desks,performance.now(),oldDesks)

 if(mode==='suite')selected=desks.find(a=>a.role==='CEO')?.key||''
 else if(!desks.some(a=>a.key===selected))selected=desks.find(isWorking)?.key||desks[0]?.key||''
 const filter=$('filter'),old=filter.value
 const choices=new Map(desks.map(a=>[filterKey(a),a.position||a.role==='CEO'||a.registration?filterKey(a):a.duty||a.role]))
 filter.replaceChildren(new Option(tr('全部职责'),''),...[...choices].map(([value,label])=>new Option(tr(label),value)))
 if(choices.has(old))filter.value=old
}
const healthy=()=>data.health==='ok'&&data.source==='ok'
const empty=()=>!healthy()?'暂时无法核实在岗人员':data.pending.length?'暂无确认在岗的成员':'当前无人上岗'
const suiteEmpty=()=>healthy()&&!data.pending.some(a=>a.role==='CEO')?'CEO 当前未在岗':'CEO 在岗状态待确认'
function details(){
 const a=desks.find(a=>a.key===selected)
 if(!a){
   $('detail').innerHTML=markup(`<div class="heading"><h2>工位详情</h2></div><p class="empty">${mode==='suite'?suiteEmpty():empty()}。<br>确认上岗后会自动安排工位。</p>`)
   return
 }
 const label=a.role==='CEO'?chiefName:a.label||a.name
 const events=(a.events||[]).filter(e=>e.text)
 const progressFirst=isWorking(a)&&a.progress&&a.taskSource==='dispatch'
 const summary=a.registration&&a.taskSource==='pending'&&isWorking(a)?'进展待汇报':progressFirst?a.progress:a.taskSource==='pending'&&!isWorking(a)?'没有可核实的工作摘要':a.task
 const previous=events.slice().reverse().find(e=>e.text!==summary)
 $('detail').innerHTML=markup(`<div class="heading"><h2>成员详情</h2><small>${esc(locationOf(a))}</small></div>
 <div class="person">${avatar(a)}<div><h3>${esc(label)}</h3>${positionBadge(a)}<p>${esc(a.role==='CEO'?'CEO':a.registration?department(a):a.duty)}</p></div>${personBadge(a)}</div>
 ${a.registration?'<div class="registeredDuty"><strong>本次职责</strong> '+esc(a.duty)+'<div>'+esc(a.positionSource)+' · '+esc(a.registrationPhase)+'</div></div>':''}
 ${restDetails(a)}
 <div class="modelDetail" ${!a.model&&!a.effort?'hidden':''}><span>模型 <strong>${esc(modelOf(a))}</strong></span><span>推理强度 <strong>${esc(effortOf(a))}</strong></span></div>
 <div class="assignment"><div class="origin">${progressFirst?'成员汇报':via(a)}${(progressFirst||['report','outcome','previous'].includes(a.taskSource))&&a.reported?' · '+stamp(a.reported):''}</div><strong>${esc(summary)}</strong>
 ${progressFirst?'<div class="extra">派工摘要 · '+stamp(a.assigned)+'<br>'+esc(a.task)+'</div>':previous&&isWorking(a)?'<div class="extra">此前 · '+esc(previous.text)+'</div>':''}
 ${a.protected&&a.taskSource==='pending'?'<small>未取得可读的派工内容</small>':''}</div>
 <div class="fields">${a.role!=='CEO'?'<span>职位来源</span><div>'+esc(a.positionSource||'未确认')+'</div>':''}${a.manager?'<span>派工人</span><div>'+esc(a.manager)+(a.assigned?' · '+stamp(a.assigned):'')+'</div>':''}
 ${mode==='org'&&a.role!=='CEO'&&!a.registration?'<span>团队</span><div>'+esc(a.team?a.team+(a.teamLead?' · 负责人':'')+'（'+(a.teamSource||'成员上报')+'）':a.teamSource||'归属待确认')+'</div>':''}
 ${mode==='org'&&a.teamOwner&&!a.teamLead?'<span>团队负责人</span><div>'+esc(a.teamOwner)+'</div>':''}
 <span>首次上岗</span><div>${stamp(a.start,true)}</div><span>最近活动</span><div id="lastActivity">${stamp(a.last,true)}</div></div>
 <div class="detailActions"><button id="log" ${a.events?.length?'':'hidden'}>工作记录 · ${a.events?.length||0} 条 ↗</button><button id="copy" aria-label="复制成员编号">${icon('copy')} 复制成员编号</button></div>
 <details id="more"><summary>成员编号</summary><code>${esc(a.id)}</code></details>`)
 if(a.role!=='CEO'){
   const button=document.createElement('button')
   button.className='gameProfile'
   button.textContent=english?'Game profile · Simulated ›':'个人游戏档案 · 模拟 ›'
   button.onclick=()=>gameProfile(a)
   $('detail').querySelector('.person').after(button)
 }
 if($('log'))$('log').onclick=()=>openLog(a)
 $('copy').onclick=async e=>{
   const b=e.currentTarget
   try{await navigator.clipboard.writeText(a.id);b.innerHTML=icon('tick');setTimeout(()=>b.innerHTML=icon('copy'),1500)}
   catch{const s=getSelection();$('more').open=true;s.selectAllChildren($('more').querySelector('code'))}
 }
}
function roster(){
 const subset=participantsFirst(desks.filter(a=>!$('filter').value||filterKey(a)===$('filter').value))
 $('total').textContent=subset.length
 const html=markup(subset.map(a=>{
   const title=english?a.pinName:[a.pinName,a.pinRole].filter(Boolean).join(' · ')
   const note=english?[shortTitle(a.pinRole),restLabel(a)].filter(Boolean).join(' · '):(restLabel(a)?restLabel(a)+' · ':'')+a.brief
   return `<button class="member ${esc(a.state)} ${a.key===selected?'chosen':''}" data-key="${esc(a.key)}">${avatar(a)}<span><strong>${tierBadge(a)}${esc(title)}</strong>${note?'<small>'+esc(note)+'</small>':''}</span>${personBadge(a)}</button>`
 }).join('')||`<p class="empty">${empty()}</p>`)
 if($('members')._html!==html){$('members').innerHTML=html;$('members')._html=html}
 markRows($('members'))
}
function table(){
 $('table').innerHTML=markup(participantsFirst(desks).map(a=>`<button class="tabrow ${a.key===selected?'chosen':''}" data-key="${esc(a.key)}">${avatar(a)}<span><strong>${esc(titleOf(a))}</strong>${configLine(a)}<small>${esc(locationOf(a))}</small></span>${personBadge(a)}<span>${esc(isWorking(a)&&a.progress?a.progress:a.task)}<small>${isWorking(a)&&a.progress&&a.role!=='CEO'?'成员汇报':via(a)}</small></span><time>${stamp(a.last)}</time></button>`).join('')||`<p class="empty">${empty()}</p>`)
 markRows($('table'))
}
// Draw the confirmed delegation tree for this task. The live-only view
// can exclude a manager; label the missing link instead of guessing a boss.
function organization(){
 const chart=$('chart')
 if(mode!=='org')return
 const teams=orgMode==='teams'
 $('teamCount').textContent=tr(teams?'':'按实际派工连线')
 if(!desks.length){chart.innerHTML='<p class="empty">'+tr(empty())+'</p>';return}
 const byId=new Map(desks.map(a=>[a.id,a])),children=new Map(),roots=[]
 for(const a of homeRows){
  const person=byId.get(a.id)
  const lineage=new Set([a.id])
  let parent=a.managerId
  while(parent&&byId.has(parent)&&!lineage.has(parent)){
    lineage.add(parent)
    parent=byId.get(parent).managerId
  }
  if(a.managerId&&byId.has(a.managerId)&&!lineage.has(parent)){
   if(!children.has(a.managerId))children.set(a.managerId,[])
   children.get(a.managerId).push(person)
  }else roots.push(person)
 }
 const card=(a,top=false)=>{
  const n=children.get(a.id)?.length||0
  const title=displayName(a)
  const work=a.state==='ended'?lastWork(a):isWorking(a)?(a.taskSource==='previous'?brief(a):a.progress||(a.registration&&a.taskSource==='pending'?'进展待汇报':a.task)):states[a.state][0]
  const membership=a.registration?department(a)+' · '+(a.teamLead?'负责人':'成员'):teams&&!top?(a.team?(a.teamLead?'负责人':'成员')+' · '+(a.teamSource||'成员上报'):a.teamSource||'归属待确认'):''
  const manager=a.manager?' · 派工人 '+a.manager:''
  const owner=a.managerId&&byId.has(a.managerId)?byId.get(a.managerId):null
  const from=owner?' · '+displayName(owner)+' 派工':''
  return `<button data-key="${esc(a.id)}" class="orgCard ${esc(a.state)}${top?' topCard':''}" aria-pressed="${a.id===selected}" aria-label="${esc(a.aria)}${esc(membership&&!a.registration?' · '+(a.team||'')+membership:'')}${esc(manager)}">
    ${avatar(a)}<span class="orgWho"><strong>${esc(title)}${positionBadge(a)}</strong><small>${esc(membership||(a.duty+from+(n?' · 直接派工 '+n+' 人':'')))}</small>${a.registration?'<span class="orgDuty">'+esc(a.duty)+'</span>':''}${configLine(a)}</span>${personBadge(a)}
    <span class="orgWork">${esc(work)}</span></button>`
 }
 function branch(a){
  const reports=children.get(a.id)||[]
  return '<li>'+card(a)+(reports.length?'<ul class="orgReports">'+reports.map(branch).join('')+'</ul>':'')+'</li>'
 }
 function tree(a){
  const reports=children.get(a.id)||[]
  const note=a.role==='CEO'?'':a.manager?'派工人 '+a.manager+'（未在当前名单）':'派工关系待确认'
  const width=chart.clientWidth||$('room').clientWidth
  const cols=Math.min(reports.length,width>=780?3:width>=535?2:1)
  const columns=Array.from({length:cols},()=>[])
  reports.forEach((child,i)=>columns[i%cols].push(branch(child)))
  const groups=columns.map(list=>'<div class="orgColumn"><ul class="orgReports">'+list.join('')+'</ul></div>').join('')
  return '<div class="orgTree">'+(note?'<div class="orgNote">'+esc(note)+'</div>':'')+card(a,true)+
    (cols?'<div class="orgBranches" style="--columns:'+cols+'">'+groups+'</div>':'')+'</div>'
 }
 function grouped(){
  const groups=new Map(),chief=desks.find(a=>a.role==='CEO')
  for(const a of desks){
   if(a.role==='CEO')continue
   const key=a.team||''
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push(a)
  }
  const unknown=groups.get('')?.length||0
  const total=groups.size-Number(!!unknown)
  $('teamCount').textContent=tr(total+' 个团队'+(unknown?' · '+unknown+' 人归属待确认':''))
  const rank=name=>name?0:1
  const panels=[...groups].sort(([a],[b])=>rank(a)-rank(b)||a.localeCompare(b,'zh')).map(([name,list])=>{
   const leads=list.filter(a=>a.teamLead),active=list.filter(isWorking).length
   const names=leads.map(a=>a.label||a.name).join('、')
   const owners=[...new Set(list.map(a=>a.teamOwner).filter(Boolean))]
   const direct=owners.length===1&&owners[0].endsWith('直属')
   const known=owners.length===1?(direct?owners[0]:'负责人 · '+owners[0]):'负责人待确认'
   const who=!name?'按派工关系查看成员':leads.length>1?'负责人待核实':names?(leads[0].teamSource?.startsWith('此前')?'此前负责人 · ':'负责人 · ')+names:known
   const title=name||'团队成员'
   const people=list.sort((a,b)=>Number(!!b.teamLead)-Number(!!a.teamLead))
   return `<article class="teamPanel${name?'':' unassigned'}" aria-label="${esc(title)}">
    <div class="teamHeader"><h3>${esc(title)}</h3><span>${list.length} 人 · ${active} 人工作中</span><div class="teamOwner">${esc(who)}</div></div>${people.map(a=>card(a)).join('')}</article>`
  }).join('')
  return '<div class="teamsView">'+(chief?card(chief,true):'')+
   (panels?'<div class="teamGrid">'+panels+'</div>':'<p class="empty">本任务目前只有 CEO 参与</p>')+'</div>'
 }
 const html=markup(teams?grouped():roots.map(tree).join(''))
 if(chart._html!==html||!chart.querySelector('.orgCard')){chart.innerHTML=html;chart._html=html}
 markRows(chart)
}
function groupBy(next){
 orgMode=next
 $('byTeam').setAttribute('aria-pressed',next==='teams')
 $('byManager').setAttribute('aria-pressed',next==='tree')
 $('chart').setAttribute('aria-label',tr(next==='teams'?'按团队查看成员':'按派工关系查看成员'))
 $('chart').scrollTop=0
 organization()
}
$('byTeam').onclick=()=>groupBy('teams')
$('byManager').onclick=()=>groupBy('tree')
new ResizeObserver(()=>{if(mode==='org'&&data)organization()}).observe($('chart'))

function updateOffDesk(){
 const button=$('offDesk')
 const outside=desks.filter(a=>a.role!=='CEO'&&!isWorking(a)&&a.seat==null)
 button.hidden=mode!=='three'||!!pantry||!outside.length
 if(button.hidden)return
 const lines=outside.map(a=>a.pinName+' · '+(a.resting?(a.breakChoice?'等待空位':'休息待登记'):states[a.state][0]))
 button.textContent=tr(lines.length===1?lines[0]:lines.length+' 人未入座 · 查看')
 button.title=tr(lines.join('，'))
 button.onclick=()=>outside.length===1?choose(outside[0].key):popup('未入座的成员',lines.map(line=>'<p>'+esc(line)+'</p>').join(''))
}
const storePrefix='agentville.arcade.'+(config.demo?'demo.':'live.')
let storageError=false,saved=[]
try{
 for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i)
   if(key?.startsWith(storePrefix))saved.push(JSON.parse(localStorage.getItem(key)))
 }
 if(!Array.isArray(saved)||!saved.every(p=>typeof p.week==='string'&&[p.best,p.weekBest,p.wins].every(a=>Array.isArray(a)&&a.length===2&&a.every(Number.isFinite))&&Array.isArray(p.medals)&&p.medals.every(m=>m&&Number.isInteger(m.tier))))throw Error()
}catch{storageError=true;saved=[]}
const book=profiles(saved,p=>{
 try{localStorage.setItem(storePrefix+p.id,JSON.stringify(p))}catch{storageError=true}
})
const arcade=createArcade(book)
const jacket=id=>book.all.get(id)?.medals.filter(m=>m.tier===3).length>=3
function gameProfile(a){
 book.rollover()
 const p=book.all.get(a.key)
 const content=$('content')
 $('info').classList.remove('directory')
 $('title').textContent=a.pinName+(english?' · Game profile':' · 个人游戏档案')
 content.replaceChildren()
 const line=(tag,value)=>{
   const el=document.createElement(tag);el.textContent=value;content.append(el)
 }
 line('p',english?'Local simulation · No effect on work or break choices':'本机模拟 · 不影响派工、回岗或休息选择')
 if(storageError)line('p',english?'Storage unavailable. Scores may be temporary.':'本机档案暂时不可用，成绩可能无法保存。')
 if(p){
   line('h3',english?'Achievements':'已获奖励')
   line('p',rewards(p,english).join('  ·  '))
   for(const i of [0,1]){
     line('h3',gameName(i))
     line('p',(english?'Personal best  ':'个人最佳  ')+units(i,p.best[i])+(english?'   ·   This week  ':'   ·   本周  ')+units(i,p.weekBest[i]))
     const next=targets[i].find(v=>v>p.best[i])
     if(next)line('p',award(i,next)+' · '+units(i,next))
   }
 }else line('p',english?'No scores yet. All break choices remain open.':'暂无模拟成绩，可以自由选择休息活动。')
 line('h3',english?'How to earn rewards':'成就规则')
 line('p',english?'Earn a rookie badge on first play. A new personal best earns a star. Each game awards one medal and one star at most per work break. Three gold medals unlock a gold-trimmed jacket on your next appearance.':'首次游玩获得新人徽章。刷新个人纪录可得星星。每次工作结束后，每个游戏最多获得一枚最高奖章和一颗星。累计三枚金章，下次出场穿上金边队服。')
 line('p',english?'Weekly leaders earn Racing champion or Table tennis champion. Ties share the title. Weeks start Monday.':'周一结算上周成绩。赛车和乒乓球冠军分别获得“赛车手”和“球王”称号，并列同享。')
 $('info').showModal()
}

const gameName=i=>english?['Racing','Table tennis'][i]:['赛车','乒乓球'][i]
const units=(i,v)=>i?(v+(english?' hits':' 连击')):v+' km/h'
function award(i,value){
 const tier=medal(i,value)
 return (english?['','Bronze','Silver','Gold']:['','铜章','银章','金章'])[tier]
}
const rewardPreference='agentville.rewardStart.'+(config.demo?'demo':'live')
let customStart=0
try{customStart=Number(localStorage.getItem(rewardPreference))}catch{}
const rewardTime=()=>customStart||data.rewardStart
const validTime=seconds=>Number.isFinite(seconds)&&seconds>0&&seconds<253402300800
function mountStats(){
 const t=(zh,en)=>english?en:zh
 const body=$('content')
 body.innerHTML=`<form id="rewardForm">
   <label for="rewardTime">${t('奖励启用时间（本地时间）','Reward start (local time)')}</label>
   <input type="datetime-local" step="1" id="rewardTime" required>
   <button type="submit" id="saveReward">${t('保存时间','Save time')}</button>
   <button type="button" id="resetReward">${t('重置','Reset')}</button>
   <small id="rewardNote" role="status"></small>
 </form><div id="statsResult"></div>`
 const input=$('rewardTime')
 const note=$('rewardNote')
 const hint=config.demo?t('仅应用于此浏览器的演示模式。','Demo only, in this browser.'):t('仅应用于此浏览器的实际工作记录。','Local reports only, in this browser.')
 note.textContent=hint
 function syncInput(){
   const seconds=rewardTime()
   const date=new Date(seconds*1000)
   input.value=validTime(seconds)?new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,19):''
   $('resetReward').hidden=!customStart
 }
 function save(seconds){
   customStart=seconds
   try{
     if(seconds)localStorage.setItem(rewardPreference,String(seconds))
     else localStorage.removeItem(rewardPreference)
     note.textContent=(seconds?t('时间已保存。','Time saved. '):t('已重置。','Reset. '))+hint
   }catch{note.textContent=t('浏览器存储不可用，本次设置仅在此页有效。','Storage unavailable. This setting lasts until the page closes.')}
   syncInput()
   updateGameStats()
 }
 $('rewardForm').onsubmit=e=>{
   e.preventDefault()
   const seconds=Math.floor(new Date(input.value).getTime()/1000)
   if(!validTime(seconds)||seconds>Date.now()/1000){
     note.textContent=t('请选择有效的时间，不能晚于现在。','Choose a valid start time no later than now.')
     return
   }
   save(seconds)
 }
 $('resetReward').onclick=()=>save(0)
 syncInput()
}
function updateGameStats(){
 const modal=$('info'),body=$('statsResult')
 if(!modal.open||!modal.classList.contains('gameStats')||!body)return
 const t=(zh,en)=>english?en:zh
 const ok=healthy()&&Array.isArray(data.tasks)
 const rewardStart=rewardTime()
 if(ok&&!validTime(rewardStart)){
   body.textContent=t('未设置奖励启用时间，暂不比较。','No reward start time set. Comparison unavailable.')
   body._stats=null
   return
 }
 const [before,after]=gameChoices(ok?data.tasks:[],rewardStart)
 const labels=english?['People who chose gaming','Choices including gaming','Gaming as first choice','Same people in both periods']:['选过游戏的员工','包含游戏的登记','游戏排在首位的登记','两期都登记过的员工中，选过游戏的比例']
 const percent=([n,d])=>d?(100*n/d).toFixed(1)+'%':'—'
 function value(pair){
   const [n,d]=pair
   return d?'<td><b>'+percent(pair)+'</b><small>'+n+' / '+d+'</small><div><i style="width:'+percent(pair)+'"></i></div></td>':'<td>'+t('暂无数据','No data')+'</td>'
 }
 const lines=labels.map((label,i)=>{
   const [a,b]=before[i],[c,d]=after[i]
   const diff=b&&d?100*(c/d-a/b):null
   const delta=diff===null?'—':(diff>0?'+':'')+diff.toFixed(1)+t(' 个百分点',' pp')
   return '<tr><th scope="row">'+label+'</th>'+value(before[i])+value(after[i])+'<td>'+delta+'</td></tr>'
 }).join('')
 const note=!after[0][1]?t('奖励后还没有有效登记，暂时无法比较。','No verified choices since rewards began.'):!before[0][1]?t('暂无奖励前的登记，暂时无法比较。','No verified choices before rewards began.'):t('前后变化仅供参考，不能单凭比例判断奖励是否有效。','A change in choices alone cannot establish the effect of rewards.')
 const html=!ok?'<p>'+t('休息登记暂时无法核实。','Break choices unavailable.')+'</p>':
 '<p>'+t('奖励启用时间','Rewards started')+' · '+new Date(rewardStart*1000).toLocaleString(english?'en-GB':'zh-CN',{hour12:false})+'</p>'+
 '<table><thead><tr><th>'+t('统计项','Measure')+'</th><th>'+t('奖励前','Before')+'</th><th>'+t('奖励后','After')+'</th><th>'+t('变化','Change')+'</th></tr></thead><tbody>'+lines+'</tbody></table>'+
 '<p><strong>'+note+'</strong></p><p>'+t('只统计已上报的休息选择。每期每人只算一次，登记次数按每人每项任务一次计算。最后一行只比较两期都登记过的人。','Reported break choices only. Each person counts once per period, each choice once per person per task. The last row compares only people with records in both periods.')+'</p><p>'+
 t('按工作结束时间分期。选了游戏就算，不要求入座。登记无法确认本人是否看过提醒。','Grouped by work end time. Selecting gaming counts even without playing. Records cannot confirm who saw a reminder.')+'</p>'
 if(body._stats!==html){body.innerHTML=html;body._stats=html}
}
$('gameStats').onclick=()=>{
 const info=$('info')
 info.classList.remove('directory')
 info.classList.add('gameStats')
 $('title').textContent=english?'Gaming choices · Before and after rewards':'主动选择游戏 · 奖励前后对比'
 mountStats()
 info.showModal()
 updateGameStats()
 $('content').scrollTop=0
}
function showScores(){
 if($('scores').hidden)return
 const statsLabel=english?'Choice stats':'选择统计'
 if($('gameStats').textContent!==statsLabel)$('gameStats').textContent=statsLabel
 const label=english?'Simulated · Medals ›':'模拟评分 · 奖章 ›'
 if($('rewards').textContent!==label)$('rewards').textContent=label
 arcade.games.forEach(({people,score,best},i)=>{
   const el=$('game'+i),name=people.map(p=>p.name).join(' + ')
   const title=gameName(i)+' · '+(name||(english?'No players':'暂无玩家'))
   const status=name?units(i,score)+'  ·  '+(english?'Best ':'最高 ')+best:
      (english?'Bronze at ':'铜章目标 ')+units(i,targets[i][0])
   const prize=award(i,best)
   if(el.firstElementChild.textContent!==title){
     el.firstElementChild.textContent=title
     el.firstElementChild.title=title
   }
   if(el.children[1].textContent!==status)el.children[1].textContent=status
   if(el.lastElementChild.textContent!==prize){
     el.lastElementChild.textContent=prize
     el.lastElementChild.dataset.medal=medal(i,best)
   }
 })
}
$('rewards').onclick=()=>{
 const info=$('info'),body=$('content')
 info.classList.remove('directory')
 $('title').textContent=english?'Simulated scores · Virtual medals':'模拟评分 · 虚拟奖章'
 body.replaceChildren()
 function line(tag,text){
   const el=document.createElement(tag)
   el.textContent=text
   body.append(el)
 }
 line('p',english?'Personal bests are stored in this browser. Select a name for achievements. Partners share a score. Medals do not affect assignments or breaks.':'个人最佳成绩保存在当前浏览器。点姓名查看成就。双人同局共享得分。奖章不影响派工和休息选择。')
 if(storageError)line('p',english?'Local storage unavailable':'本机档案暂时不可用')
 arcade.records.forEach((records,i)=>{
   line('h3',gameName(i)+' · '+(english?['Top speed','Longest rally'][i]:['最高时速','最长连击'][i]))
   line('p',targets[i].map(v=>award(i,v)+' '+units(i,v)).join('　'))
   if(!records.size)line('p',english?'No scores yet':'暂无成绩')
   for(const [key,{name,best}] of [...records].sort((a,b)=>b[1].best-a[1].best)){
     line('button',[name,units(i,best),award(i,best),'›'].filter(Boolean).join(' · '))
     const row=body.lastElementChild
     row.className='gameProfile'
     row.onclick=()=>gameProfile({key,pinName:name})
   }
 })
 info.showModal()
}
function draw(leisureOnly=false){
 const atCounter=pantry==='counter'
 $('barTools').hidden=(!atCounter&&pantry!=='cafe')||mode!=='three'
 $('counterView').textContent=atCounter?(english?'Back to Bar':'返回 Bar'):(english?'Barista close-up':'Barista 近景')
 $('drinks').textContent=english?'Drinks menu':'饮品单'
 arcade.seat(desks)
 $('scores').hidden=pantry!=='games'||mode!=='three'
 showScores()
 const more=$('more')?.open&&$('more')?.querySelector('code')?.textContent===selected
 const focus=document.activeElement,container=focus?.closest('#chart')?'chart':focus?.parentElement?.id,key=focus?.dataset.key
 $('roster').querySelector('h2').firstChild.textContent=tr('办公室成员 ')
 if(!leisureOnly||!isWorking(desks.find(a=>a.key===selected)||{}))details()
 roster()
 if(!leisureOnly){table();organization()}
 if(more&&$('more'))$('more').open=true
 const chief=desks.find(a=>a.role==='CEO')
 const current=mode==='suite'?(chief?[chief]:[]):desks.filter(a=>a.role==='CEO'||isWorking(a)||a.seat!=null)
 const canZoom=current.some(a=>a.key===selected&&(isWorking(a)||a.role==='CEO'))
 if(pantry==='deskView'&&!canZoom)pantry=false
 updateOffDesk()
 $('noSeats').hidden=pantry||!!current.length
 for(const [id,name] of [['deskView','工位近景'],['pantry','茶水间'],['games','游戏室'],['gym','健身房'],['cafe','Bar'],['pool','桌球馆'],['lounge','阅读客厅']]){
   const b=$(id),on=pantry===id||atCounter&&id==='cafe'
   b.hidden=id==='deskView'?!canZoom:mode==='suite'
   b.setAttribute('aria-pressed',String(on))
   b.lastChild.textContent=tr(on?'返回办公室':name)
   const visitors=current.filter(a=>a.lounge===id)
   if(visitors.length&&!on)b.dataset.count=visitors.length
   else delete b.dataset.count
   b.title=tr(on?'返回办公室':id==='deskView'?name:name+' · '+visitors.length+' 人'+(visitors.length?' · '+visitors.map(a=>a.pinName).join('、'):''))
   b.setAttribute('aria-label',b.title)
 }
 $('eyes').hidden=!!pantry
 $('labels').classList.toggle('teaFocus',!!pantry)
 $('noSeats').textContent=tr(mode==='suite'?suiteEmpty():empty())
 $('labels').classList.toggle('dense',current.length>3)
 const dressed=current.map(a=>jacket(a.key)?{...a,jacket:true}:a)
 const visible=english?dressed.map(a=>({...a,compact:true,tierName:tr(a.tierName),pinRole:shortTitle(a.pinRole),aria:tr(a.aria)})):dressed
 scene?.update(visible,selected,mode==='suite',pantry,observe&&mode==='three')
 scene?.highlight(participants,tr('参与本任务'))
 if(key&&container)$(container)?.querySelector('[data-key="'+key+'"]')?.focus({preventScroll:true})
}
function drawWithMotion(leisureOnly=false){
 observe=true
 try{draw(leisureOnly)}finally{observe=false}
}
function inspectRecord(a){
 recordPerson=a.id
 recordName=displayName(a)
 if(document.body.classList.contains('big'))expand()
 updateRecords()
 $('historyBody').scrollTop=0
 if(innerWidth<=820)$('historyPanel').scrollIntoView({block:'nearest'})
}
function choose(key){
 const a=desks.find(a=>a.key===key)
 if(!a)return
 if(!$('historyPanel').hidden){
   // Inspect the same task without moving the camera or ending a walk.
   inspectRecord(a)
   return
 }
 if(mode==='suite'&&a.role!=='CEO')view('three')
 pantry=a.lounge==='executive'?false:a.lounge||(pantry==='deskView'&&isWorking(a)?pantry:false);selected=key
 if(document.body.classList.contains('big'))expand()
 if($('filter').value&&$('filter').value!==filterKey(a))$('filter').value=''
 draw()
 $('detail').scrollTop=0
 if(mode==='org')$('chart').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
 if(innerWidth<=820)$('detail').scrollIntoView({block:'nearest'})
}
for(let id of ['members','table','labels','chart'])$(id).onclick=e=>{
 const k=e.target.closest('button')?.dataset.key
 if(k)choose(k)
}
$('filter').onchange=roster
function expand(){
 const big=document.body.classList.toggle('big')
 $('expand').innerHTML=icon(big?'close':'expand')
 $('expand').setAttribute('aria-label',tr(big?'收起视图':'展开视图'))
}
$('expand').onclick=expand
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('big'))expand()})
function view(m){
 pantry=false
 if(mode!==m)history.replaceState(null,'',m==='suite'?'#ceo':location.pathname)
 mode=m
 if(data){model();draw()}
 const list=m==='list',org=m==='org'
 $('three').setAttribute('aria-pressed',m==='three');$('suite').setAttribute('aria-pressed',m==='suite');$('list').setAttribute('aria-pressed',list)
 $('org').setAttribute('aria-pressed',org);$('orgPanel').hidden=$('chart').hidden=!org
 $('table').hidden=!list;$('stage').hidden=$('controls').hidden=$('qualityBox').hidden=list||org
 scene?.pause(list||org)
}
$('org').onclick=()=>view('org');$('suite').onclick=()=>view('suite');$('three').onclick=()=>view('three');$('list').onclick=()=>view('list')
for(const k of ['deskView','pantry','games','gym','cafe','pool','lounge'])$(k).onclick=()=>{pantry=(pantry===k||k==='cafe'&&pantry==='counter')?false:k;draw()}
$('eyes').onclick=()=>{
 const hide=$('labels').style.visibility!=='hidden'
 $('labels').style.visibility=hide?'hidden':''
 const button=$('eyes')
 button.title=tr(hide?'显示名牌':'隐藏名牌')
 button.setAttribute('aria-label',button.title)
 button.innerHTML=icon(hide?'blind':'eyes')
}
for(const k of ['left','right','plus','minus','home'])$(k).onclick=()=>{if(k==='home'&&pantry==='deskView'){pantry=false;draw()}else scene?.action(k)}
$('quality').onchange=()=>scene?.quality(+$('quality').value)
function updateDirectory(){
 const list=data.directory||[]
 const modal=$('info')
 if(!modal.open||!modal.classList.contains('directory'))return
 const columns=['core','reserve'].map(tier=>{
   const group=participantsFirst(list.filter(a=>a.tier===tier))
   const rows=group.map(a=>`<button data-person="${esc(a.id)}" class="directoryRow">
    <span><strong>${esc(a.label)}</strong>${personBadge(a)}</span>
    <small>${esc([a.team,a.position].filter(Boolean).join(' · '))}</small>
    <span class="directoryDuty">${esc(a.duty)}</span></button>`).join('')
   return `<div class="directoryGroup"><h3>${tierBadge({tier})}${group.length} 人</h3>${rows}</div>`
 }).join('')
 const html=list.length?`<p>最近一次分工 · 按姓名查看对应任务和详情</p><div class="directoryGrid">${columns}</div>`:'<p>暂无团队名册。</p>'
 if(modal._lastDirectory!==html){
   const top=$('content').scrollTop
   $('content').innerHTML=markup(html)
   $('content').scrollTop=top
   modal._lastDirectory=html
   markRows($('content'))
 }
}
$('directory').onclick=()=>{
 const modal=$('info')
 modal.classList.add('directory')
 modal._lastDirectory=null
 $('title').textContent=tr('团队名册')
 $('content').replaceChildren()
 modal.showModal()
 updateDirectory()
}
$('info').addEventListener('close',()=>$('info').classList.remove('directory','gameStats'))
$('content').addEventListener('click',e=>{
 const uid=e.target.closest('[data-person]')?.dataset.person
 if(!uid)return
 const member=data.directory?.find(a=>a.id===uid)
 if(member&&!$('historyPanel').hidden&&!['auto','live'].includes(preference)){
   $('info').close()
   inspectRecord(member)
   return
 }
 const task=data.tasks?.find(t=>t.members.some(a=>a.id===uid))
 if(!task)return
 $('info').close()
 switchTask(task.key,uid)
})
$('counterView').onclick=()=>{pantry=pantry==='counter'?'cafe':'counter';draw()}
$('drinks').onclick=()=>{
 const zh=!english
 $('info').classList.remove('directory')
 $('title').textContent=zh?'Bar · 饮品单':'Bar · Drinks menu'
 $('content').innerHTML='<div class="drinkList">'+(zh?
   '<p><strong>咖啡与软饮</strong><br>咖啡 · 茶 · 果汁 · 气泡水</p><p><strong>酒精饮料</strong><br>啤酒 · 葡萄酒 · 鸡尾酒</p><p>Barista 在吧台服务。喝茶或咖啡时，办公室会根据空位安排在茶水间或 Bar，饮品由本人选择。其他饮品按本人登记提供，原有用餐选择也保留。</p>':
   '<p><strong>Coffee and soft drinks</strong><br>Coffee · Tea · Juice · Sparkling water</p><p><strong>Alcoholic drinks</strong><br>Beer · Wine · Cocktails</p><p>Barista serves the bar. Tea and coffee are served in the pantry and Bar based on available seats. You choose the drink. Other drinks follow individual choices. Meals are still available.</p>')+'</div>'
 $('info').showModal()
}
function popup(title,html){$('info').classList.remove('directory');$('title').textContent=tr(title);$('content').innerHTML=markup(html);$('info').showModal()}
$('close').onclick=()=>$('info').close()
function logRows(rows){
 return rows.map(a=>`<p><strong>${esc(titleOf(a))}</strong><br>${esc(configOf(a))}<br>${esc(a.taskSource==='pending'?'未核实具体任务':brief(a))}<br>${a.assigned?'派工 '+stamp(a.assigned)+' · ':''}${({ended:'回合结束',interrupted:'已中断',failed:'失败',unknown:'待确认'})[a.state]} · ${stamp(a.last,true)}</p>`).join('')
}
$('records').onclick=()=>popup('在岗核对记录',`<p>截至 ${stamp(data.checked)}。仅展示最近结束的 30 个成员回合，回合结束不代表任务通过。</p>`+(data.pending.length?'<p><strong>待确认</strong></p>'+logRows(data.pending):'')+'<p><strong>已离岗</strong></p>'+(logRows(data.recent)||'<p>没有可核实的记录</p>'))
$('help').onclick=()=>popup('任务与在岗规则',english?guide:`<p><strong>AgentVille</strong></p><p>点击“连接 AI”设置公司信息，查看上报方法。演示与实际工作记录分开显示，窗口可见时每五秒刷新。</p><p>选择任务后，参与者会被标记并优先显示。3D 办公室保持实时状态。点选成员可查看该任务下的记录，关闭记录后恢复实时详情。</p><p>员工按上报的顺序休息。游戏分数是本地模拟成绩，只保存在当前浏览器，不影响派工和休息选择。</p>`)
const errors={lost:'本机服务未连接'}
function notices(){
 updateGameStats()
 updateDirectory()
 const ok=data.health==='ok'
 $('stamp').innerHTML=markup('<b>'+(healthy()?'自动核对':'暂未同步')+'</b>　'+stamp(data.checked))
 const problems=[errors[data.health],ok&&!healthy()?'活动记录不可用，已暂停排座':'',data.pending.length?`${data.pending.length} 人状态待确认`:'',broken?'3D 不可用，已切换列表':''].filter(Boolean)
 $('warning').hidden=!problems.length;$('warning').textContent=tr(problems.join('。'))
 $('records').textContent=tr(data.pending.length?'待确认与离岗记录':'离岗记录')
 $('legend').innerHTML=markup(healthy()?`<span>${dot('working')}工作中</span><span>${dot('ended')}休息中</span><span>${dot('unknown')}待确认</span><span>每 5 秒核对</span>`:'<span>等待恢复核对</span>')
}
let nextCheck
async function refresh(manual=false){
 if(busy)return
 busy=true
 try{
  const res=await fetch('/state',{cache:'no-store',signal:AbortSignal.timeout(4500)})
  if(!res.ok)throw Error()
  const next=await res.json()
  for(const a of [...(next.tasks||[]).flatMap(t=>t.members),...next.active,...(next.unassignedCore||[]),...(next.directory||[])]){
    if(typeof a.id!=='string'||!/^[A-Za-z0-9_.:-]+$/.test(a.id))throw Error('Invalid member identifier')
    if(!Object.hasOwn(roles,a.role))a.role='AGENT'
    if(!Object.hasOwn(states,a.state))a.state='unknown'
    if(!['core','reserve'].includes(a.tier))a.tier=a.role==='CEO'?null:'core'
  }
  if(!Array.isArray(next.active))throw Error()
  if(next.demo!==undefined&&next.demo!==config.demo){location.reload();return}
  data=next
 }catch{data={history:data?.history||[],checked:data?.checked,active:[],pending:[],recent:[],health:'lost'}}
 finally{busy=false;scheduleCheck()}
 book.rollover()
 updateOffice()
 notices()
 const rows=homeRows
 const key=JSON.stringify([data.health,data.source,rows.map(({last,...a})=>isWorking(a)?a:{...a,last}),rows.map(restingNow),data.recent?.find(a=>a.role==='CEO')?.last,data.pending.length])
 if(key!==signature){signature=key;model();drawWithMotion()}
 else {
   // A heartbeat changes the clock, not the office, selection or scroll position.
   const times=new Map(rows.map(a=>[a.id,a.last]))
   for(const a of desks){
     if(!times.has(a.key)||times.get(a.key)===a.last)continue
     a.last=times.get(a.key)
     if(a.key===selected&&$('lastActivity'))$('lastActivity').textContent=tr(stamp(a.last,true))
     const clock=$('table').querySelector('[data-key="'+a.key+'"] time')
     if(clock)clock.textContent=stamp(a.last)
   }
 }
 changeRoom()
 if(manual){$('sync').innerHTML=icon(healthy()?'tick':'help');setTimeout(()=>$('sync').innerHTML=icon('sync'),1200)}
}
$('sync').onclick=()=>refresh(true)
function fallback(){broken=true;$('three').disabled=$('suite').disabled=true;view('list');notices()}
window.addEventListener('hashchange',()=>view(location.hash==='#ceo'&&!broken?'suite':'three'))
initLanguage(config,()=>{
 chooseSignature=''
 if(!data)return
 updateOffice();model();draw();notices()
 const hide=$('labels').style.visibility==='hidden'
 $('eyes').title=tr(hide?'显示名牌':'隐藏名牌')
 $('eyes').setAttribute('aria-label',$('eyes').title)
 $('chart').setAttribute('aria-label',tr(orgMode==='teams'?'按团队查看成员':'按派工关系查看成员'))
})
$('company').textContent=config.company
$('company').title=config.company
view(mode)
await refresh()
function scheduleCheck(){
 clearTimeout(nextCheck)
 if(!document.hidden)nextCheck=setTimeout(()=>{if(!document.hidden)refresh()},5000)
}
window.addEventListener('office-focus',e=>{if(e.detail&&!document.hidden)refresh()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
try{
 const {build}=await import('./scene.js')
 scene=build($('stage'),$('labels'),choose,fallback,arcade,showScores,config)
 draw();view(mode)
}catch(e){console.warn('3D 视图未能启动',e.name);fallback()}
