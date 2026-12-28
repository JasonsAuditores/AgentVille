const $=id=>document.getElementById(id)
const [cfg,link]=await Promise.all(['/config','/connect'].map(x=>fetch(x).then(r=>r.json())))
const labels=[...document.querySelectorAll('[data-en]')].map(el=>[el,el.textContent])
const t=(zh,en)=>$('lang').value==='en'?en:zh
const api=window.webkit?.messageHandlers?.codexProject
let uninstall=false,logo=cfg.logo
$('lang').value=cfg.language
$('company').value=cfg.company
$('ceo').value=cfg.ceo==='CEO'?'':cfg.ceo
$('native').hidden=!api
$('manual').hidden=!!api
function preview(){
 $('preview').hidden=$('remove').hidden=!logo
 if(logo)$('preview').src=logo
}
function command(){
 $('install').value=link.command+' codex '+(uninstall?'uninstall':'install')+' --project "$PWD" --lang '+$('lang').value
 $('switch').textContent=uninstall?t('查看接入命令','Show install command'):t('查看移除命令','Show removal command')
}
async function connection(){
 try{
 const current=await fetch('/config').then(r=>r.json())
 $('status').textContent=current.demo?t('演示中 · 收到第一条真实汇报后自动切换','Demo · Your first report switches to live data'):t('已收到本机汇报 · 演示数据已隐藏','Reports received · Demo hidden')
 }catch{$('status').textContent=t('未连接到本机办公室','Office unavailable')}
}
function render(){
 document.documentElement.lang=t('zh-CN','en')
 for(const [el,zh] of labels)el.textContent=t(zh,el.dataset.en)
 $('prompt').value=link[$('lang').value]
 $('result').textContent=''
 command();connection()
}
$('lang').onchange=render
$('switch').onclick=()=>{uninstall=!uninstall;command()}
for(const id of ['general','codex'])$(id).onclick=()=>{
 const general=id==='general'
 $('general').setAttribute('aria-pressed',general)
 $('codex').setAttribute('aria-pressed',!general)
 $('multi').hidden=!general;$('dedicated').hidden=general
 $('result').textContent=''
}
for(const [b,id] of [['copy','prompt'],['copyCmd','install']])$(b).onclick=async()=>{
 const field=$(id)
 try{await navigator.clipboard.writeText(field.value)}
 catch{field.select();if(!document.execCommand('copy')){$('result').textContent=t('请手动复制选中文字','Copy the selected text manually');return}}
 $('result').textContent=t('已复制','Copied')
}
for(const [b,action] of [['enable','install'],['disable','uninstall']])$(b).onclick=async()=>{
 try{
   const ok=await api.postMessage({action,language:$('lang').value})
   $('result').textContent=ok?t(action==='install'?'已接入，请新建 Codex 对话。':'已移除。',action==='install'?'Connected. Start a new Codex chat.':'Removed.'):t('未更改','No changes')
 }catch{$('result').textContent=t('未完成，请检查项目权限和原有说明。','Check project permissions and existing instructions.')}
}
$('remove').onclick=()=>{logo='';$('logo').value='';preview()}
$('logo').onchange=async()=>{
 const file=$('logo').files[0]
 if(!file)return
 $('save').disabled=true
 try{
   if(file.size>5000000||!['image/jpeg','image/png'].includes(file.type))throw Error()
   const img=await createImageBitmap(file),c=document.createElement('canvas')
   const scale=Math.min(1,224/Math.max(img.width,img.height))
   c.width=Math.max(1,img.width*scale);c.height=Math.max(1,img.height*scale)
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
   logo=c.toDataURL();preview()
 }catch{alert(t('请选择不超过 5 MB 的 PNG 或 JPEG','Select a PNG or JPEG under 5 MB'))}
 finally{$('save').disabled=false}
}
$('save').onclick=async()=>{
 try{
   const obj={company:$('company').value,ceo:$('ceo').value,language:$('lang').value,logo}
   const r=await fetch('/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)})
   if(!r.ok)throw Error()
   sessionStorage.removeItem('agentville.language.'+obj.language)
   location.assign('/')
 }catch{$('status').textContent=t('保存失败，请检查公司名称是否已填写。','Could not save. Check your company name.')}
}
preview();render();$('save').disabled=false
setInterval(connection,5000)
