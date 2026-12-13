const folder=document.createElement('input')
folder.type='file'
folder.multiple=file.multiple=true
const canScan='webkitdirectory' in folder
folder.webkitdirectory=true
let batch=[],scanId=0
function pick(){
 const recent=docs.filter(m=>m.importedAt).sort((a,b)=>b.importedAt-a.importedAt).slice(0,5)
 modal('本地 JSON 文件库',`<p>选择一个或多个 JSON、KM 文件。文件只在本机解析。</p>
 <button class="primary full" onclick="choose(file)">${ico('FileJson')}选择文件 · 可多选</button>
 ${canScan?'<button class="border full" onclick="choose(folder)">'+ico('FolderOpen')+'扫描指定文件夹</button><small>仅查找所选目录及子目录中的 JSON、KM 文件。若系统不支持，请用多选。</small>':''}
 <h4>最近导入</h4>${recent.map(m=>'<button class="full border" onclick="box.close();openMap('+docs.indexOf(m)+')"><span class=clip>'+esc(m.nodes[0].meta.data.text)+'</span> · '+m.nodes.filter(Boolean).length+' 节点</button>').join('')||'<small>暂无记录，导入后可从这里打开本地副本。</small>'}`)
}
function choose(input){input.value='';input.click()}
function readMaps(r){
 if(r.zhixu!==1||!Array.isArray(r.maps))return [parse(r)]
 if(!r.maps.length)throw Error('备份为空')
 return r.maps.map(({raw,grades})=>{
 let m=parse(raw)
 if(!Array.isArray(grades)||grades.length!==m.nodes.length)throw Error('复习记录不完整')
 grades.forEach((v,i)=>{if(i&&[1,2,3].includes(v))m.scores[i]=v})
 return m})
}
file.onchange=folder.onchange=async e=>{
 const id=++scanId,files=Array.from(e.target.files).filter(f=>e.target===file||/\.(json|km)$/i.test(f.name))
 batch=[]
 modal('正在识别','<p id="scanStatus"></p>')
 let errors=[]
 for(let [j,f] of files.entries()){
 if(id!==scanId||!box.open||!document.getElementById('scanStatus'))return
 scanStatus.textContent=(j+1)+' / '+files.length+' · '+f.name
 const path=esc(f.webkitRelativePath||f.name)
 try{
 const maps=readMaps(JSON.parse((await f.text()).replace(/^\uFEFF/,'')))
 if(id!==scanId)return
 for(let m of maps)batch.push({m,path})
 }catch(err){errors.push(path+' · '+(err instanceof SyntaxError?'JSON 语法错误':esc(err.message)))}
 }
 if(id!==scanId||!box.open||!document.getElementById('scanStatus'))return
 const rows=batch.map(({m,path},j)=>`<label class="choice"><input type=checkbox value="${j}" ${e.target===file||batch.length===1?'checked':''} onchange="selectionCount()"><div><b>${esc(m.nodes[0].meta.data.text||'未命名')}</b> · ${m.nodes.length} 节点 · ${1+Math.max(...m.nodes.map(n=>n.depth))} 层<br><small>${path}</small><div class=muted>${m.nodes[0].kids.slice(0,4).map(i=>esc(m.nodes[i].meta.data.text.slice(0,25))).join(' / ')}</div></div></label>`).join('')
 modal(batch.length?'导入预览':'导入失败',`<p>找到 ${batch.length} 份导图 · ${errors.length} 个不兼容文件</p>
 ${errors.length?'<details '+(!batch.length?'open':'')+'><summary>查看错误</summary><p>'+errors.join('\n')+'</p></details>':''}
 ${batch.length?'<button onclick="selectFiles()">全选 / 清空</button>'+rows+'<div class=actions><small id=chosen></small><button id=accept class=primary onclick="acceptMaps()">确认导入</button></div>':'<p>请选择包含节点 data.text 的 KityMinder JSON 或知序备份。</p><button onclick="pick()">重新选择</button>'}`)
 if(batch.length)selectionCount()
}
function selectedFiles(){return [...box.querySelectorAll('.choice input:checked')]}
function selectionCount(){let n=selectedFiles().length;chosen.textContent='已选 '+n+' 份，添加为副本';accept.disabled=!n}
function selectFiles(){let all=selectedFiles().length===batch.length;box.querySelectorAll('.choice input').forEach(c=>c.checked=!all);selectionCount()}
function acceptMaps(){
 const maps=selectedFiles().map(c=>batch[c.value].m)
 if(!maps.length)return
 maps.forEach(m=>m.importedAt=Date.now())
 docs=maps.concat(docs);save(maps);openMap(0);box.close();notice('已导入 '+maps.length+' 份导图')
}
box.addEventListener('close',()=>{batch=[];file.value=folder.value=''})
const grades=['未学习','再复习','模糊','已掌握']
function breakdown(ids){
 let counts=[0,0,0,0]
 for(let i of ids)counts[d.scores[i]||0]++
 return '<div class=breakdown>'+counts.map((v,k)=>'<div><b>'+v+'</b>'+grades[k]+'</div>').join('')+'</div>'
}
function review(i=0){
 const run=d.run
 modal('复习中心',`
 ${run?'<button class="primary full" onclick="card()">继续上次 · '+run.at+' / '+run.ids.length+'</button>':''}
 <h4>复习范围</h4><select id=scopePick onchange="review(+this.value)">${tree(0).filter(j=>!j||j===i||kids(j).length).map(j=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+(!j?'整张导图 · ':'　'.repeat(Math.min(6,N(j).depth)))+E(j)+'</option>').join('')}</select>
 ${breakdown(tree(i).filter(Boolean))}
 <details><summary>章节掌握情况</summary>${kids(i).map(j=>{
 let ids=tree(j),n=ids.filter(k=>d.scores[k]===3).length
 return '<button class="chapter" onclick="review('+j+')"><span class=clip>'+E(j)+'</span><progress value="'+n+'" max="'+ids.length+'"></progress>'+n+'/'+ids.length+'</button>'
 }).join('')||'<p>当前范围没有下级章节。</p>'}</details>
 <h4>本轮计划</h4><div class=row>
 <select id=strategy onchange="plan()"><option>薄弱优先</option><option>仅未掌握</option><option>只练错题和模糊项</option><option>只学新内容</option><option>全部复习</option></select>
 <select id=limitCount onchange="plan()"><option value=10>10 题</option><option value=20>20 题</option><option value=50>50 题</option><option value=0>不限题量</option></select></div>
 <label class=row><input type=checkbox id=randomize>随机出题</label>
 <div class=muted id=planInfo></div><button class="primary full" id=begin onclick="plan(true)">开始本轮</button>`)
 plan()
}
function plan(go=false){
 let scope=+scopePick.value,mode=strategy.selectedIndex
 let ids=tree(scope).filter(i=>{let v=d.scores[i]||0;return i&&[v!==3,v!==3,v===1||v===2,!v,true][mode]})
 if(randomize.checked&&go)for(let i=ids.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]]}
 if(!mode)ids.sort((a,b)=>(d.scores[a]||3)-(d.scores[b]||3))
 ids=ids.slice(0,+limitCount.value||ids.length)
 planInfo.textContent=ids.length?(mode?'按所选范围练习':'先练再复习项，再练模糊项，最后学新内容'):'没有符合条件的知识点，请切换范围或选择全部复习。'
 begin.disabled=!ids.length;begin.textContent='开始本轮 · '+ids.length+' 题'
 if(go&&ids.length){
 if(d.run&&!confirm('替换上次未完成的计划？已评分的记录会保留。'))return
 launch(scope,ids)
 }}
function launch(scope,ids){d.run={scope,ids,at:0};save();card()}
function card(){
 const {ids,at}=d.run,i=ids[at],p=N(i).parent,siblings=kids(p),slot=siblings.indexOf(i)
 let path=[]
 for(let j=N(p).parent;j!==null;j=N(j).parent)path.unshift(E(j))
 let hint=Array.from(T(i).trim())
 modal('主动回忆 · '+(at+1)+' / '+ids.length,`
 <progress value="${at}" max="${ids.length}"></progress>
 <div class=muted>${path.join(' / ')}</div>
 <div class=prompt><h3>${E(p)}</h3>
 <p>${siblings.length===1?'这个主题的下一级内容是什么？':'回忆第 '+(slot+1)+' 个要点（共 '+siblings.length+' 个）'}</p>
 ${siblings.length>1?'<div class=muted>'+[slot-1,slot,slot+1].filter(k=>k>=0&&k<siblings.length).map(k=>k===slot?'【 ？ 】':esc(T(siblings[k]).slice(0,35))).join('　·　')+'</div>':''}</div>
 <textarea id=recall placeholder="先在心里回答，或在这里写下你的回忆（不保存）"></textarea>
 <div class=row id=question><button onclick="this.textContent=this.dataset.tip" data-tip="${hint.length>1?'首字 '+esc(hint[0])+' · ':''}共 ${hint.length} 字">提示</button><button class="primary space" onclick="reveal()">显示答案</button></div>
 <div hidden id=answer><small>对照答案</small><p>${E(i)}</p><div class=muted>没想起选再复习，遗漏要点选模糊，完整答出选已掌握。</div>
 <div class=actions><button class=danger onclick="rate(1)">再复习</button><button class=border onclick="rate(2)">模糊</button><button class=primary onclick="rate(3)">已掌握</button></div></div>
 <button class=full onclick="box.close()">暂停并退出</button>`)
 box.scrollTop=0
}
function reveal(){question.hidden=true;answer.hidden=false;recall.readOnly=true;if(!recall.value)recall.hidden=true;answer.scrollIntoView({block:'nearest'})}
function rate(v){
 const run=d.run
 d.scores[run.ids[run.at++]]=v
 if(run.at===run.ids.length){d.lastRound=run;delete d.run}
 save();stats()
 if(d.run)card();else summary()
}
function summary(){
 const {ids,scope}=d.lastRound,weak=ids.filter(i=>d.scores[i]<3)
 modal('本轮完成 · '+ids.length+' 题',breakdown(ids)+(weak.length?
 '<h4>需要巩固</h4>'+weak.map(i=>'<p><small>'+grades[d.scores[i]]+' · '+E(N(i).parent)+'</small><br>'+E(i)+'</p>').join('')+'<button class="primary full" onclick="retry()">重练本轮薄弱项 · '+weak.length+' 题</button>':'<p>本轮全部掌握，可以继续下一组。</p>')+'<button class="border full" onclick="review('+scope+')">返回复习中心</button><button class=full onclick="box.close()">完成</button>')
}
function retry(){const {scope,ids}=d.lastRound;launch(scope,ids.filter(i=>d.scores[i]<3))}

