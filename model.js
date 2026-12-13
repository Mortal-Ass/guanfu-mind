const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2)
function parse(raw){
 let bare=!raw?.root,nodes=[],closed=[]
 function walk(r,parent,depth){
 if(depth>250||nodes.length>=20000)throw Error('超过 250 层或 20000 个节点，请拆分导图')
 if(typeof r?.data?.text!=='string'||('children'in r&&!Array.isArray(r.children)))throw Error('第 '+(nodes.length+1)+' 个节点缺少 data.text 字符串或 children 不是数组')
 let {children,...meta}=r,id=nodes.length,n={id,parent,depth,meta,has:!!children,kids:[]}
 nodes.push(n)
 if(r.data.expandState==='collapse')closed.push(id)
 n.kids=(children||[]).map(c=>walk(c,id,depth+1))
 return id
 }
 walk(bare?raw:raw.root,null,0)
 let {root,...extra}=raw
 return {id:uid(),nodes,extra:bare?{}:extra,bare,closed,scores:{}}
}
function serialize(d,i=0){
 let n=d.nodes[i],r={...n.meta}
 if(n.has||n.kids.length)r.children=n.kids.map(k=>serialize(d,k))
 return i||d.bare?r:{...d.extra,root:r}
}
function sample(name,rows=[]){
 const leaf=(text,children=[])=>({data:{text,id:uid()},children})
 return parse({root:leaf(name,rows.map(s=>{let [a,...b]=s.split(' ');return leaf(a,b.map(t=>leaf(t)))})),template:'default',theme:'fresh-blue',version:'1.4.43'})
}
const examples=()=>[sample('高效学习方法',['明确目标 拆解学习任务 设定优先级 制定学习计划','主动学习 费曼学习法 提问与思考 刻意练习','巩固记忆 间隔重复 主动回忆 联想记忆','知识管理 结构化笔记 构建知识网络 整理与归档','专注管理 番茄工作法 减少干扰 深度工作','复盘反思 每日回顾 错题分析 持续改进']),sample('马原知识框架',['唯物辩证法 联系与发展 对立统一规律','认识论 实践与认识 真理与价值','历史唯物主义 社会存在与社会意识 人民群众的作用']),sample('英语语法笔记',['句子成分 主语 谓语 宾语','从句 定语从句 状语从句'])]
let db,docs=[],d,pending=0,failed=false
function save(batch=[d]){
 pending++;saved.textContent='保存中…'
 try{
 let tx=db.transaction('maps','readwrite')
 tx.onabort=fail
 tx.oncomplete=()=>{if(!--pending&&!failed)saved.innerHTML=ico('CloudCheck')+'已保存'}
 for(let m of batch)tx.objectStore('maps').put(m)
 }catch{fail()}
 function fail(){failed=true;pending--;saved.textContent='保存失败';notice('本地写入失败，请立即下载备份')}
}
onbeforeunload=e=>{if(pending||failed){e.preventDefault();e.returnValue=true}}
function boot(){
 let req=indexedDB.open('zhixu',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('maps',{keyPath:'id'})
 req.onerror=()=>alert('请允许浏览器使用本地存储后刷新')
 req.onsuccess=()=>{
 db=req.result
 let all=db.transaction('maps').objectStore('maps').getAll()
 all.onsuccess=()=>{
 docs=all.result
 if(!docs.length){docs=examples();save(docs)}
 else saved.innerHTML=ico('CloudCheck')+'已保存'
 openMap(Math.max(0,docs.findIndex(m=>m.id===localStorage.lastMap)))
 }}
}
