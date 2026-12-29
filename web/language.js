// The data, task keys and choice strings stay in their original form.
// Translate only display strings, offline. Keep unrecognized text intact.
const dict=new Map()
function add(rows){
 for(const row of rows.trim().split(/\n|\|/)){
   if(!row)continue
   const [zh,en]=row.split('=')
   if(en===undefined||dict.has(zh))throw Error('Invalid translation: '+zh)
   dict.set(zh,en)
 }
}
add(`
虚拟办公室=Agent Office|团队名册=Directory|立即核对在岗人员=Check activity now|重新核对=Refresh|数据说明=About the data|查看任务=Task|选择任务=Select a task
优先跟随正在进行的最新任务=Follow the latest active task|跟随最新=Follow latest|关闭记录=Close history|参与本任务=Task participant|办公室内=In office|未参与本任务=Did not participate in this task|回常驻办公室=Back to office|已跟随最新=Following latest
3D 办公室=3D Office|CEO 办公室=CEO Suite|组织架构=Org chart|成员列表=Members|画面质量=Graphics|节能 · 仅走动=Eco · Walking only|均衡 · 30 FPS=Balanced · 30 FPS|精细 · 60 FPS=High · 60 FPS
展开视图=Expand|收起视图=Collapse|组织架构分组方式=Group by|按团队=Teams|派工关系=Delegation|按团队查看成员=Members by team|按派工关系查看成员=Delegation tree
工位近景=Desk|茶水间=Break room|游戏室=Games|健身房=Gym|喝茶=Tea|喝果汁=Juice|喝气泡水=Sparkling water|喝啤酒=Beer|喝葡萄酒=Wine|喝鸡尾酒=Cocktail|桌球馆=Billiards|阅读客厅=Library lounge|隐藏名牌=Hide labels|显示名牌=Show labels
向左旋转=Rotate left|向右旋转=Rotate right|缩小=Zoom out|放大=Zoom in|重置视角=Reset view|离岗记录=Past activity|参与成员=Participants|筛选角色=Filter roles|关闭=Close
工作中=Working|已离岗=Off duty|已中断=Interrupted|失败=Failed|待确认=Unconfirmed|休息中=On break|暂无记录=No record
最后工作汇报=Final report|派工摘要=Assignment|总控汇报=CEO update|成员汇报=Progress report|上次可核实汇报=Last verified update|本任务记录=Task history
进展待汇报=Awaiting update|上次汇报=Previous report|汇报=Report|派工=Assigned|汇报涉及=Reported on
读书=Reading|休息=Resting|用餐=Dining|打台球=Playing pool|沙发休憩=Resting on the sofa|跑步=Running|举哑铃=Weights|喝咖啡=Coffee|打游戏=Gaming|健身=Workout
游戏室休憩=Game room|茶水间休憩=Break room|独立办公室=Private office|共享工位=Desk|当时选择=Break choices|休息方式未登记=No break plan recorded|未占用工位=No desk assigned
最低=Minimal|低=Low|中=Medium|高=High|超高=Extra high|最高=Max|极高=Ultra|未记录=Not recorded|模型未记录=Model not recorded|推理强度未记录=Effort not recorded|推理=Effort
核心=Core|候补=Reserve|暂无工作记录=No activity recorded|总控进度待确认=Awaiting CEO update|待汇报=Awaiting report|任务待确认=Task unconfirmed
开始工作=Started|收到派工=Assigned|收到补充=Additional instructions|进展汇报=Progress|最终汇报涉及=Final report topics|派出成员=Delegated|本轮结束=Run ended|本轮中断=Run interrupted
任务=Task|最新派工登记=Latest assignments|等待同步=Awaiting sync|常驻办公室=Home office|全部核心与在岗助手=Core team and active agents|全部任务=All tasks|当前在岗=On duty
含 CEO=incl. CEO|累计参与=Participants|全部在岗=On duty|其他任务=Other tasks|正在等待核实=Awaiting verification|活动记录=Activity|工作记录=Work history|本轮=Current run
等待在岗记录同步=Waiting for activity records|暂时无法核实在岗人员=Activity unavailable|暂无确认在岗的成员=No confirmed activity|当前无人上岗=No one on duty|当前未在岗=Off duty|在岗状态待确认=Status unconfirmed
工位详情=Desk details|确认上岗后会自动安排工位=Desks are assigned when work is confirmed|没有可核实的工作摘要=No verified summary|无可核实的工作摘要=No verified summary
成员详情=Member details|本次职责=Responsibilities|模型=Model|推理强度=Reasoning effort|此前=Earlier|未取得可读的派工内容=Assignment details unavailable
职位来源=Title source|未确认=Unconfirmed|派工人=Assigned by|团队=Team|负责人=Lead|归属待确认=Team unconfirmed|团队负责人=Team lead|首次上岗=First active|最近活动=Last active
全部职责=All roles|按实际派工连线=Verified delegation|成员=Member|直接派工=Direct reports
未在当前名单=Outside this view|派工关系待确认=Delegation unconfirmed|个团队=teams|人归属待确认=unassigned|负责人待确认=Lead unconfirmed|已知岗位，团队待核实=Role known, team unconfirmed|负责人待核实=Lead unconfirmed|此前负责人=Previous lead|本任务目前只有 CEO 参与=Only the CEO has joined this task
等待助手登记=Awaiting registrations|等待空位=Waiting for space|休息待登记=Break plan pending|人未入座=away from desks|查看=View|未入座的成员=Away from desks|登记分工=Assignments|办公室成员=Office team|返回办公室=Back to office
最近一次分工=Last assignments|按姓名查看对应任务和详情=Select a name to see their task|暂无团队名册=No team directory yet
未核实具体任务=Task not verified|回合结束=Run ended|在岗核对记录=Activity history|截至=As of|
本机服务未连接=Local service disconnected|自动核对=Auto sync|暂未同步=Not synced
停在=last updated|尚未同步=not synced|同步后自动更新=Updates automatically on sync|活动记录不可用，已暂停排座=Activity unavailable. Desk assignments paused|人状态待确认=unconfirmed|未计入工作中=excluded from active count
不可用，已切换列表=unavailable. Showing the list|待确认与离岗记录=Activity history|每 5 秒核对=Checks every 5s|等待恢复核对=Waiting to reconnect
已约玩伴=Confirmed gaming partner|游戏邀请待确认=Game invitation pending|已约球友=Confirmed pool partner|约球待确认=Pool invitation pending|本人选择=Personal choices|尚未配对=Waiting for a partner|客厅休息=Relaxing in the lounge|办公室分配器械=Equipment assigned by the office
只读准备=Read-only preparation|执行中=In progress|已结束=Ended|在任登记=CEO register|本人署名=Self-reported|岗位登记=Position register|派工岗位=Assigned role|按岗位归类=Based on role|此前的=Previous|直属=Direct report|总控=CEO
收到补充，待确认=New instructions pending confirmation|已收到派工，待汇报=Assigned, awaiting report|本轮派工待确认=Assignment unconfirmed|本轮暂无任务说明=No task description yet|任务内容待确认=Task details pending
`)
export let english=false
add(`
新成员导览=Welcome tour|网站发布=Website launch|安排分工=Planning|页面布局=Page layout|功能验证=Testing|绘制插画=Illustrations|检查无障碍功能=Accessibility|优化导航=Navigation|部署检查=Deployment|调整字体=Typography
团队成员=Team members|没有可核实的记录=No records yet
连接 AI=Connect AI|演示模式=Demo|办公室=Office|任务与在岗规则=Tasks and activity|职责登记=Assigned role|暂无成员=No members yet|成员编号=Member ID|复制成员编号=Copy member ID|成员上报=Self-reported|自主选择=Personal choices
`)
export function esc(value){
 return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
}
const han=/[\u4e00-\u9fff]/
const longTerms=[...dict.keys()].filter(k=>k.length>=4)
const max=Math.max(...[...dict.keys()].map(k=>k.length))
function phrase(zh){
 if(dict.has(zh))return dict.get(zh)
 if(zh.startsWith('将')){const next=phrase(zh.slice(1));return han.test(next)?zh:'Next · '+next}
 if(zh.startsWith('汇报涉及')){const topic=phrase(zh.slice(4));return 'Reported on '+topic}
 const words=[]
 for(let i=0;i<zh.length;){
   let end=Math.min(i+max,zh.length)
   while(end>i&&!dict.has(zh.slice(i,end)))end--
   if(end===i){
     // Keep unfamiliar names and new wording verbatim.
     if(i===0)for(let j=1;j<=Math.min(10,zh.length-4);j++){
       if(!longTerms.some(k=>zh.startsWith(k,j)))continue
       const suffix=phrase(zh.slice(j))
       if(!han.test(suffix))return zh.slice(0,j)+' · '+suffix
     }
     return zh
   }
   words.push(dict.get(zh.slice(i,end)))
   i=end
 }
 return words.join(' ')
}
export function text(value){
 if(!english||!value||!han.test(value))return value
 if(dict.has(value.trim()))return value.replace(value.trim(),dict.get(value.trim()))
 return value
  .replace(/([一-鿿])(?=[Vv]?[0-9])/g,'$1 ')
  .replace(/CEO 办公室/g,'CEO Suite')
  .replace(/活动记录不可用，已暂停排座/g,'Activity unavailable. Desk assignments paused')
  .replace(/3D 不可用，已切换列表/g,'3D unavailable. Showing the list')
  .replace(/人状态待确认，未计入工作中/g,'unconfirmed and excluded from the active count')
  .replace(/轮次未核实/g,'Run unconfirmed')
  .replace(/与 (.+?) 打台球/g,'Playing pool with $1')
  .replace(/第 (\d+) \/ (\d+) 项/g,'Step $1 of $2')
  .replace(/(\d+) 次上岗。回合结束不代表验收通过。/g,'Runs: $1. An ended run does not imply QA approval.')
  .replace(/(\d+) 人工作中/g,'$1 working').replace(/(\d+) 人在岗/g,'$1 active')
  .replace(/(\d+) 人归属待确认/g,'$1 unassigned').replace(/(\d+) 人未入座/g,'$1 away from desks')
  .replace(/(\d+) 人(?=\s|$|·|，)/g,(_,n)=>n+(n==='1'?' person':' people'))
  .replace(/(\d+) 条/g,'$1').replace(/每 5 秒核对/g,'Checks every 5s')
  .replace(/在岗待核实，点击“跟随最新”查看登记/g,'Activity pending. Select “Follow latest” to see assignments')
  .replace(/点击“回常驻办公室”查看当前人员/g,'Select “Back to office” to see current members')
  .replace(/仅展示最近结束的 30 个成员回合，回合结束不代表任务通过。/g,'Up to 30 recent runs. A finished run does not imply approval.')
  .replace(/([a-zA-Z0-9])(?=[\u4e00-\u9fff])/g,'$1 ')
  .replace(/[\u4e00-\u9fff]+/g,phrase)
  .replace(/[、，]/g,', ').replaceAll('。','. ').replaceAll('（',' (').replaceAll('）',')').replaceAll('　','  ')
}
export function markup(html){
 if(!english)return html
 return html.replace(/<\/b> 人/g,'</b>').split(/(<[^>]*>)/).map(s=>s.startsWith('<')?
   s.replace(/(aria-label|title)="([^"]*)"/g,(_,attr,val)=>attr+'="'+text(val)+'"'):text(s)).join('')
}
const staticLabels=[]
export function initLanguage(config,onChange){
 english=config.language==='en'
 try{
   const choice=sessionStorage.getItem('agentville.language.'+config.language)
   if(choice)english=choice==='en'
 }catch{}
 const button=document.getElementById('language')
 // Capture the initial controls once, before any state is rendered.
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
 while(walker.nextNode()){
   const n=walker.currentNode,original=n.data
   if(han.test(original))staticLabels.push(()=>{n.data=text(original)})
 }
 for(const el of document.querySelectorAll('[title],[aria-label]')){
   for(const k of ['aria-label','title']){
     const original=el.getAttribute(k)
     if(original)staticLabels.push(()=>el.setAttribute(k,text(original)))
   }
 }
 function paint(){
   document.documentElement.lang=english?'en':'zh-CN'
   document.title=config.company+(english?' · Agent Office':' · 虚拟办公室')
   button.lang=english?'zh-CN':'en'
   button.textContent=english?'中文':'English'
   staticLabels.forEach(render=>render())
 }
 paint()
 button.onclick=()=>{
   english=!english
   paint()
   try{
     sessionStorage.setItem('agentville.language.'+config.language,document.documentElement.lang)
   }catch{}
   onChange()
 }
}
export const guide=`<p><strong>AgentVille</strong></p><p>Connect AI opens branding settings and instructions for sharing short updates. Demo data and local reports are separate. The office refreshes every five seconds while visible.</p>
<p>Choose a task to highlight its participants. The 3D office keeps showing current activity. Select a person to see their work on that task. Close history to return to live details.</p>
<p>Breaks follow the activities agents report. Game scores are simulated and stored in this browser. They have no effect on work or break choices.</p>`
export function shortTitle(position){
 const full=text(position)||''
 return full.length<=19?full:full.slice(0,18)+'…'
}
