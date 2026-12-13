const ico=k=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none">'+icons[k].map(([t,a])=>'<'+t+' '+Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')+'/>').join('')+'</svg>'
document.querySelectorAll('[data-i]').forEach(e=>e.outerHTML=ico(e.dataset.i))
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const N=i=>d.nodes[i],T=i=>N(i).meta.data.text,E=i=>esc(T(i)||'（空白）'),kids=i=>N(i).kids,tree=i=>[i,...kids(i).flatMap(tree)]
const colors=['#527be5','#129e84','#e68a32','#8860dc','#dd608d','#299ec4'],bg=['#e9f1ff','#def8f0','#fff0de','#f0eaff','#ffeaf2','#e2f6fc'],symbols=['Target','Lightbulb','Brain','NotebookPen','Timer','Repeat']
let selected=null,outline=false,x=0,y=0,z=1,pos={},bounds,timer
const mobile=()=>matchMedia('(max-width:900px),(max-height:540px) and (pointer:coarse)').matches
function notice(msg){toast.hidden=false;toast.textContent=msg;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,2700)}
function toggle(){document.body.classList.toggle('hide');if(!mobile())fit()}
function openMap(j){
 d=docs[j];localStorage.lastMap=d.id
 if(mobile())document.body.classList.remove('hide')
 query.value=results.innerHTML='';mode(false)
}
function mode(v){outline=v;closePanel();stage.className=v?'outline':'';zoom.style.display=v?'none':'';[...tabs.children].forEach((b,i)=>b.classList.toggle('active',!!i===v));draw();fit(true)}
function stats(){
 titleText.textContent=T(0)||'未命名'
 library.innerHTML=docs.map((m,j)=>'<button class="'+(m===d?'active':'')+'" style="--c:'+colors[j%6]+'" onclick="openMap('+j+')">'+ico('Network')+'<span class=clip>'+esc(m.nodes[0].meta.data.text||'未命名')+'</span></button>').join('')
 let size=d.nodes.filter(Boolean).length-1,done=Object.values(d.scores).filter(v=>v===3).length
 stat.innerHTML='<div class=row>'+ico('GraduationCap')+'<b>复习进度</b></div><progress max="'+(size||1)+'" value="'+done+'"></progress><div class=row>已掌握 '+done+' / '+size+'<div class=space></div><b>'+Math.round(done*100/(size||1))+'%</b></div>'
 count.textContent=(size+1)+' 个节点'
}
function draw(){
 stats()
 let html='',lines='',a=Infinity,b=-Infinity,h=0
 const visible=i=>d.closed.includes(i)?[]:kids(i)
 if(outline){
 function row(i){
 html+='<div id=n'+i+' class="row item '+(i===selected?'active':'')+'" style="padding-left:'+Math.min(120,N(i).depth*18)+'px" onclick="edit('+i+')">'+(kids(i).length?'<button onclick="event.stopPropagation();fold('+i+')">'+ico(visible(i).length?'ChevronDown':'ChevronRight')+'</button>':'·')+'<div>'+E(i)+'</div></div>'
 visible(i).forEach(row)}
 row(0);world.innerHTML=html;return}
 pos={}
 function measure(i){
 let depth=N(i).depth,w=Math.max(depth?104:180,Math.min(240,Array.from(T(i).slice(0,30)).length*(!depth?22:depth===1?18:16)+(depth===1?70:36)))
 let height=Math.max(60,visible(i).reduce((s,k)=>s+measure(k),0))
 pos[i]={w,height};return height}
 measure(0)
 function place(i,X,Y,s,c){
 let {w,height}=pos[i],depth=N(i).depth,H=!depth?62:depth===1?50:40
 let L=X-w/2,R=X+w/2,out=X+s*w/2
 Object.assign(pos[i],{X,Y});a=Math.min(a,L-22);b=Math.max(b,R+22);h=Math.max(h,Math.abs(Y)+34)
 let style='--c:'+colors[c]+';--bg:'+bg[c]+';'
 html+='<button id=n'+i+' class="node '+(!depth?'root':depth===1?'branch':'')+(selected===i?' selected':'')+'" style="'+style+'left:'+L+'px;top:'+(Y-H/2)+'px;width:'+w+'px" onclick="edit('+i+')">'+(depth===1?ico(symbols[c]):'')+'<span class=clip>'+E(i)+'</span></button>'
 if(kids(i).length)html+='<button class=fold title="展开或折叠" style="'+style+'left:'+(out+s*10-10)+'px;top:'+(Y-10)+'px" onclick="fold('+i+')">'+(visible(i).length?'−':'+')+'</button>'
 function group(arr,side){
 let total=arr.reduce((v,k)=>v+pos[k].height,0),top=Y-total/2
 for(let k of arr){
 let color=depth?c:kids(0).indexOf(k)%6,cy=top+pos[k].height/2,start=X+side*w/2,end=start+side*(depth?65:86),mid=(start+end)/2
 lines+='<path d="M'+start+' '+Y+' C'+mid+' '+Y+' '+mid+' '+cy+' '+end+' '+cy+'" fill="none" stroke="'+colors[color]+'" opacity=".72" stroke-width="'+(depth?1.7:2.6)+'"/>'
 place(k,end+side*pos[k].w/2,cy,side,color);top+=pos[k].height
 }}
 if(depth)group(visible(i),s)
 else {let m=Math.ceil(visible(i).length/2);group(visible(i).slice(0,m),1);group(visible(i).slice(m),-1)}
 }
 place(0,0,0,1,3);bounds={a,b,h};world.innerHTML='<svg>'+lines+'</svg>'+html
}
function transform(){world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';pct.textContent=Math.round(z*100)+'%'}
function fit(initial=false){
 if(outline)return
 let {a,b,h}=bounds
 z=Math.min(1.16,(stage.clientWidth-30)/(b-a),(stage.clientHeight-(isWide()?58:155))/(2*h))
 if(mobile()&&initial&&!isWide())z=Math.max(.87,z)
 z=Math.max(.003,z);x=stage.clientWidth/2-z*(a+b)/2;y=stage.clientHeight/2-(isWide()?21:0);transform()
}
function scaleBy(f,X=stage.clientWidth/2,Y=stage.clientHeight/2){let v=Math.min(3,Math.max(.003,z*f));x=X+(x-X)*v/z;y=Y+(y-Y)*v/z;z=v;transform()}
stage.onwheel=e=>{if(outline)return;e.preventDefault();let r=stage.getBoundingClientRect();scaleBy(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)}
let pts=new Map(),moved=false
function point(){let [p,q=p]=pts.values(),r=stage.getBoundingClientRect();let X=(p.clientX+q.clientX)/2-r.left,Y=(p.clientY+q.clientY)/2-r.top;return [...(rotated()?[Y,r.width-X]:[X,Y]),Math.hypot(p.clientX-q.clientX,p.clientY-q.clientY)]}
stage.onpointerdown=e=>{if(outline)return;if(!pts.size)moved=false;pts.set(e.pointerId,e);e.target.setPointerCapture(e.pointerId)}
stage.onpointermove=e=>{if(!pts.has(e.pointerId))return;let [u,v,l]=point();pts.set(e.pointerId,e);let [U,V,L]=point();if(l||Math.abs(U-u)+Math.abs(V-v)>1)moved=true;x+=U-u;y+=V-v;scaleBy(l?L/l:1,U,V)}
stage.onpointerup=stage.onpointercancel=e=>pts.delete(e.pointerId)
stage.addEventListener('click',e=>{if(!outline&&moved&&e.detail)e.stopPropagation();else if(!e.target.closest('button,.item'))closePanel()},true)
function fold(i){d.closed=d.closed.includes(i)?d.closed.filter(j=>j!==i):[...d.closed,i];closePanel();draw();save()}
function locate(i){
 for(let p=N(i).parent;p!==null;p=N(p).parent)d.closed=d.closed.filter(j=>j!==p)
 draw()
 if(outline)document.getElementById('n'+i).scrollIntoView({block:'center'})
 else {z=Math.max(.9,z);x=(stage.clientWidth-(mobile()&&!isWide()?0:Math.min(320,stage.clientWidth*.52)))/2-pos[i].X*z;y=stage.clientHeight*(mobile()&&!isWide()?.23:.5)-pos[i].Y*z;transform()}
 edit(i)
}
function closePanel(){document.querySelector('.selected')?.classList.remove('selected');selected=null;panel.hidden=true}
function edit(i){
 closePanel();selected=i;results.innerHTML='';query.value=''
 document.getElementById('n'+i)?.classList.add('selected')
 panel.hidden=false
 panel.innerHTML='<div class=row><b>知识点详情</b><div class=space></div><button onclick="closePanel()">×</button></div>'+(i?'<button onclick="locate('+N(i).parent+')">↑ <span class=clip>'+E(N(i).parent)+'</span></button>':'')+'<textarea id=content aria-label="节点内容">'+E(i)+'</textarea><small>编辑自动保存 · '+kids(i).length+' 个子节点</small><div class=row><button class=primary onclick="add(false)">＋ 子节点</button>'+(i?'<button class=border onclick="add(true)">＋ 同级</button><button class=danger title=删除 onclick="removeNode()">'+ico('Trash2')+'</button>':'')+'</div><button onclick="review(selected)"> '+ico('GraduationCap')+'复习此分支</button>'+kids(i).map(k=>'<button style="max-width:100%" onclick="locate('+k+')">↳ <span class=clip>'+E(k)+'</span></button>').join('')
 content.value=T(i)
 content.oninput=()=>{N(i).meta.data.text=content.value;delete d.scores[i];save();draw()}
}
function add(peer){
 let p=peer&&selected?N(selected).parent:selected,i=d.nodes.length
 d.nodes.push({id:i,parent:p,depth:N(p).depth+1,kids:[],meta:{data:{id:uid(),text:'新知识点'}}})
 kids(p).splice(peer?kids(p).indexOf(selected)+1:kids(p).length,0,i)
 locate(i);content.select();save()
}
function removeNode(){
 let i=selected,ids=tree(i)
 if(!i||!confirm('确认删除此知识点及其子树（共 '+ids.length+' 个节点）？'))return
 let p=N(i).parent;N(p).kids=kids(p).filter(j=>j!==i)
 ids.forEach(j=>{d.nodes[j]=null;delete d.scores[j]});closePanel();save();draw()
}
query.oninput=()=>{
 let q=query.value.trim().toLowerCase()
 results.innerHTML=q?tree(0).filter(i=>T(i).toLowerCase().includes(q)).slice(0,100).map(i=>'<button onclick="locate('+i+')"><span class=clip>'+E(i)+'</span></button>').join('')||'<button>未找到知识点</button>':''
}
document.onkeydown=e=>{
 if(box.open)return
 if(e.key==='Escape'){closePanel();query.value=results.innerHTML='';return}
 if(e.target===query&&e.key==='Enter')results.firstElementChild?.click()
 if(e.target.matches('input,textarea,select'))return
 if(e.key==='/'){e.preventDefault();query.focus()}
 if(selected!==null){
 if(e.key==='Delete')removeNode()
 if(['Tab','Enter'].includes(e.key)){e.preventDefault();add(e.key==='Enter')}
 if(e.key==='F2')content.select()
 }}
function modal(title,html){box.innerHTML='<div class=row><h3>'+title+'</h3><div class=space></div><button onclick="box.close()">×</button></div>'+html;if(!box.open)box.showModal()}
function help(){modal('快速上手','<p>点击节点查看或编辑，点击圆形按钮收起分支。拖动空白区域移动导图，滚轮或双指缩放。大纲可阅读完整长文。</p><p>选中后按 Tab 添加子节点，Enter 添加同级，F2 编辑，Delete 删除。按 / 搜索，显示前 100 项。</p><p>数据保存在当前浏览器。清理网站数据前请下载备份。</p><button class=primary onclick="box.close()">开始探索</button>')}
function create(){let s=prompt('导图名称');if(s?.trim()){docs.unshift(sample(s.trim()));openMap(0);save();edit(0)}}
function download(all=false){
 let link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(all?{zhixu:1,maps:docs.map(m=>({raw:serialize(m),grades:ordered(m)}))}:serialize(d),null,2)],{type:'application/json'}))
 link.download=(all?'知序备份':T(0).slice(0,60)||'导图')+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
function ordered(m){function walk(i){return [m.scores[i]||0,...m.nodes[i].kids.flatMap(walk)]}return walk(0)}
function backup(){modal('备份与恢复','<p>备份全部导图与复习记录。恢复时添加为副本，保留当前内容。</p><button class=primary onclick="download(true)">下载完整备份</button><button onclick="pick()">从文件恢复</button><hr><button class=danger onclick="dropMap()">删除当前导图</button>')}
function dropMap(){
 if(!confirm('永久删除当前导图及复习记录？'))return
 let tx=db.transaction('maps','readwrite');tx.objectStore('maps').delete(d.id)
 docs=docs.filter(m=>m!==d);if(!docs.length){docs.push(sample('未命名'));tx.objectStore('maps').put(docs[0])}
 tx.onabort=()=>notice('删除未保存');box.close();openMap(0)
}
let imported
function pick(){box.close();file.value='';file.click()}
file.onchange=async()=>{
 try{
 let r=JSON.parse((await file.files[0].text()).replace(/^\uFEFF/,''))
 imported=r.zhixu===1&&Array.isArray(r.maps)?r.maps.map(({raw,grades})=>{let m=parse(raw);if(!Array.isArray(grades)||grades.length!==m.nodes.length)throw Error('复习记录不完整');grades.forEach((v,i)=>{if(i&&[1,2,3].includes(v))m.scores[i]=v});return m}):[parse(r)]
 if(!imported.length)throw Error('备份为空')
 modal('导入预览',imported.map(m=>'<p><b>'+esc(m.nodes[0].meta.data.text)+'</b><br>'+m.nodes.length+' 个节点 · '+(1+Math.max(...m.nodes.map(n=>n.depth)))+' 层<br>'+m.nodes[0].kids.slice(0,6).map(i=>esc(m.nodes[i].meta.data.text)).join(' / ')+'</p>').join('')+'<button class=primary onclick="acceptMaps()">确认导入</button>')
 }catch(e){modal('导入失败','<p>请选择 UTF-8 编码的 KityMinder JSON 或知序备份。'+esc(e.message)+'</p>')}
}
function acceptMaps(){docs.unshift(...imported);save(imported);openMap(0);box.close();notice('已导入 '+imported.length+' 份导图')}
let queue,index,scope
function review(i){
 scope=i
 modal('主动回忆','<p>根据上级主题和顺序，尝试回忆对应知识点。</p><select id=range>'+tree(0).filter(j=>!j||j===i||kids(j).length).map(j=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+(!j?'整张导图 · ':'　'.repeat(Math.min(6,N(j).depth)))+E(j)+'</option>').join('')+'</select><div class=row><button class=primary onclick="startReview(+range.value,false)">全部复习</button><button class=border onclick="startReview(+range.value,true)">仅未掌握</button></div>')
}
function startReview(i,weak){scope=i;queue=tree(i).filter(j=>j&&(!weak||d.scores[j]!==3));index=0;card()}
function card(){
 let i=queue[index]
 if(!i){modal('本轮结束','<p>已复习 '+index+' 项，范围内还有 '+tree(scope).filter(j=>j&&d.scores[j]!==3).length+' 项未掌握。</p><button onclick="review(scope)">重新选择范围</button><button class=primary onclick="box.close()">完成</button>');return}
 let p=N(i).parent
 modal('主动回忆 · '+(index+1)+' / '+queue.length,'<progress value="'+index+'" max="'+queue.length+'"></progress><p>'+E(p)+'</p><h3>第 '+(kids(p).indexOf(i)+1)+' 个子知识点是什么？</h3><p></p><button class=primary onclick="this.hidden=true;answer.hidden=false">显示答案</button><div hidden id=answer><p>'+E(i)+'</p><div class=row><button class=danger onclick="rate(1)">再复习</button><button class=border onclick="rate(2)">模糊</button><button class=primary onclick="rate(3)">已掌握</button></div></div>')
}
function rate(v){d.scores[queue[index++]]=v;save();stats();card()}
function rotated(){return document.body.classList.contains('rotated')}
function isWide(){return document.body.classList.contains('wide')}
function screenLayout(){
 if(innerWidth>innerHeight&&!document.activeElement.matches('textarea,input'))document.body.classList.remove('rotated')
 document.body.classList.toggle('wide',mobile()&&(rotated()||innerWidth>innerHeight))
 rotateView.lastElementChild.textContent=rotated()?'退出横屏':'横屏'
 pts.clear()
 if(d)fit(true)
}
function switchView(){
 document.body.classList.toggle('rotated')
 screenLayout()
}
onresize=screenLayout
screenLayout()
boot()


