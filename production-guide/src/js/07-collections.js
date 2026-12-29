const grids=['beats','sections','colors','brand','titles','songs'];
 const clean=v=>String(v??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").toLowerCase().trim();
 const match=(v,s)=>{if(!s)return true;let full=clean(v);return clean(s).split(/\s+/).every(t=>full.includes(t))};
 const strings=r=>Object.entries(r).filter(([k])=>!['picture','before'].includes(k)).map(([k,v])=>typeof v==='string'?v:num(v)&&['frame','start','end'].includes(k)?`${tm(v)} ${tc(v)} ${v}`:String(v)).join(' ');
 function filterRows(k,list){
  return list.filter(r=>{
   if(!match(strings(r),filter.q))return false;
   if(filter.group&&category(r)!==filter.group)return false;
   if(filter.owner&&(filter.owner==='~'?!!r.owner:r.owner!==filter.owner))return false;
   if(filter.section&&String(r.section)!==filter.section)return false;
   if(filter.type&&r.type!==filter.type)return false;
   if(filter.state&&r.state!==filter.state)return false;
   if(filter.kind==='urgent'&&!(r.priority==='High'&&r.state!=='Done'))return false;
   if(filter.kind==='open'&&r.state==='Done')return false;
   if(filter.kind==='blocked'&&(!blockers(r).length||r.state==='Done'))return false;
   if(filter.kind==='overdue'&&!overdue(r))return false;
   if(filter.kind==='archived'&&(category(r)!=='Archive'&&r.state!=='Archive'))return false;
   return true
  })
 }
 const pageSize=k=>['captions','receipts'].includes(k)?50:60;
 function filterBar(k,list,extras=''){
  const select=(id,options,title)=>options.length>1?`<select name="${id}" data-filter="${id}" aria-label="${title}">${makeOpt(options,filter[id],title)}</select>`:'';
  const groups=unique(list.map(category)),states=unique(list.map(t=>t.state)),sections=unique(list.map(x=>x.section)).sort((a,b)=>a-b),owners=unique(list.map(x=>x.owner));
  let fields=select('group',groups,'All groups')+select('type',unique(list.map(t=>t.type)),'All types')+select('section',sections.map(x=>[String(x),typeof x==='number'?(x===0?'Master':'Section '+pad(x)):x]),'All sections')+select('state',states,'All statuses')+(!['receipts','captions'].includes(k)&&owners.length?select('owner',[...owners,['~','Unassigned']],'All owners'):'');
  return `<div class="filters">${list.length?`<label class="filtertext">${ic('search',16)}<input type="search" data-filter="q" value="${e(filter.q||'')}" placeholder="Search ${e(schema[k]?.title.toLowerCase()||'records')}" aria-label="Search records"></label>${fields}`:''}${extras}<div class="results"><span id="resultCount"></span>${icon('clearFilter','close','Clear filters','ico clear')}</div></div>`
 }
 function pagination(k,list){
  let count=Math.max(1,Math.ceil(list.length/pageSize(k)));
  if(count<=1)return '';return `<div class="pager">${atPage>1?btn('flip:'+(atPage-1),'Previous','back'):''}<span>${atPage} of ${count}</span>${atPage<count?btn('flip:'+(atPage+1),'Next','right'):''}</div>`
 }
 function filtered(k,base){
  let list=filterRows(k,base),size=pageSize(k);atPage=Math.min(atPage,Math.max(1,Math.ceil(list.length/size)));
  const rows=list.slice((atPage-1)*size,atPage*size);
  return {list,rows,pager:pagination(k,list),count:list.length===base.length?base.length+' total':list.length+' of '+base.length}
 }
 function refreshResults(k=page==='tasks'&&sub==='tasks'?'tasks':sub){
  let base=k==='receipts'&&A?A.rows:P[k];if(!base||!$('rowResults'))return;
  const {list,rows,pager,count}=filtered(k,base);let s=$('resultCount');if(s)s.textContent=count;
  let clearBtn=document.querySelector('.filters .clear');if(clearBtn)clearBtn.hidden=!['q','group','section','type','state','owner','kind'].some(k=>filter[k]);
  let holder=$('rowResults');holder.innerHTML=(!rows.length&&base.length?empty('No matches','Change the filters or try another term.',btn('clearFilter','Clear filters','close')):k==='tasks'?taskRows(rows):k==='receipts'&&A?receiptRows(rows):listRows(k,rows))+pager;
  for(let a of $$('[data-kind]'))a.setAttribute('aria-pressed',String(a.dataset.kind===(filter.kind||'')))
 }
 function taskPill(key,title,n){return action('kind:'+key,`<strong>${n}</strong><span>${e(title)}</span>`,'taskPill',`data-kind="${key}" aria-pressed="${key===(filter.kind||'')}"`)}
 let boardMode=false;
 function tasksView(){
  let list=P.tasks,open=activeTasks(),blocks=open.filter(r=>blockers(r).length),done=doneCount();
  return header('Tasks',schema.tasks.desc,stack(btn('csv:tasks','CSV','save'),btn('edit:tasks','New task','add','btn dark')))+
   `<div class="taskbar">${taskPill('','Total',list.length)}${taskPill('open','Open',open.length)}${taskPill('urgent','High priority',open.filter(x=>x.priority==='High').length)}${taskPill('blocked','Waiting',blocks.length)}${taskPill('overdue','Overdue',open.filter(overdue).length)}<div class="taskProgress"><span>${done} of ${list.length} done</span><progress value="${done}" max="${Math.max(1,list.length)}"></progress></div></div>`+
   filterBar('tasks',list,`<div class="switcher">${action('taskmode:list',ic('list',16)+' List','',`aria-pressed="${!boardMode}"`)}${action('taskmode:grid',ic('grid',15)+' Board','',`aria-pressed="${boardMode}"`)}</div>`)+`<div id="rowResults"></div>`+
   tip('Version decisions stay separate','A completed task records work. Use Version review to log who approved a specific cut or requested changes.',btn('go:tasks/signoff','Version review','right','textbtn'))
 }
 const reopenedLabel='Prerequisite reopened';
 function taskDependencyLabel(task,board=false){
  const count=blockers(task).length;
  if(!count)return '';
  if(task.state==='Done')return board?pill(reopenedLabel,'amber'):reopenedLabel;
  return board?pill('Waiting'):'Waiting for '+count
 }
 function taskRows(list){
  if(!P.tasks.length)return empty('What happens first?','Name the outcome, then set an owner and a date.',btn('edit:tasks','Add task','add','btn dark'));
  if(boardMode)return `<div class="board">${taskStates.map(state=>{let tasks=list.filter(r=>r.state===state);return `<div class="lane"><div>${pill(state)}<span>${tasks.length}</span></div>${tasks.map(r=>action('inspect:tasks:'+r.id,`${label(r.group||r.role||'Task')}<strong>${e(r.title)}</strong>${r.priority==='High'&&r.state!=='Done'?pill('High'):''}${taskDependencyLabel(r,true)}<small>${meta(r.owner||'Unassigned',dt(r.due))}</small>`,'tile')).join('')||p('No tasks','muted')}</div>`}).join('')}</div>`;
  return `<div class="tasktable"><div class="taskrow th"><div>Task</div><div>Owner</div><div>Due</div><div>Status</div><span></span></div>${list.map(r=>{
   let done=r.state==='Done';return `<div class="taskrow ${done?'done':''}"><div>${action('done:'+r.id,done?ic('check',15):'','tick',`aria-label="${done?'Reopen':'Complete'} ${e(r.title)}" aria-pressed="${done}"`)}${action('inspect:tasks:'+r.id,`<b>${e(r.title)}</b><small>${meta(r.group,!done&&r.priority==='High'?'High priority':'',taskDependencyLabel(r))}</small>`,'taskName')}</div><div class="owner">${r.owner?e(r.owner):`<span class="unassigned">${e(r.role||'Unassigned')}</span>`}</div><div class="date ${overdue(r)?'late':''}">${e(dt(r.due))||'—'}</div><div>${action('edit:tasks:'+r.id,pill(r.state),'stateBtn',`aria-label="Change status for ${e(r.title)}"`)}</div>${icon('edit:tasks:'+r.id,'edit','Edit '+r.title)}</div>`
  }).join('')}</div>`
 }
 function toggleTask(id){
  let t=row('tasks',id),prev=t.state;if(prev!=='Done'&&blockers(t).length){inspect('tasks',id);showError(Error('Waiting for '+blockers(t).map(r=>r.title).join(', ')+'.'));return}
  undoPoint();t.state=prev==='Done'?'To do':'Done';changed((t.state==='Done'?'Completed ':'Reopened ')+t.title);toast(t.state==='Done'?'Task marked done.':'Task reopened.')
 }
 function linkRow(r,k){
  return `<article class="linkrow"><span class="fileicon">${ic(r.url?.includes('/folders/')?'folder':k==='clips'?'film':'doc',20)}</span><div>${validURL(r.url)?url(r.url,r.title,'filetitle'):action('inspect:'+k+':'+r.id,e(r.title),'filetitle')}${p(r.note||r.detail||r.ref,'muted')}</div><div>${r.access?pill(r.access,r.access==='Link viewing'?'amber':'neutral'):r.size?`<code>${bytes(r.size)}</code>`:''}</div>${icon('inspect:'+k+':'+r.id,'info','Details for '+r.title)}${icon('edit:'+k+':'+r.id,'edit','Edit '+r.title)}</article>`
 }
 function infoRow(k,r,i){
  let f=frameOf(r),aside=r.state?pill(r.state):'',main=r.detail||r.intention||r.note||'',tag=meta(category(r),r.owner,r.revision,dt(r.date||r.due));
  if(k==='team'){tag=meta(r.group,r.owner||'Unassigned',r.backup?'Backup · '+r.backup:'');aside=r.owner?pill('Assigned','green'):pill('Open')}
  if(k==='costs')tag=meta(category(r),r.currency,r.plan!==''&&num(r.plan)?'Est. '+r.plan:'',r.actual!==''&&num(r.actual)?'Actual '+r.actual:'',r.owner);
  if(k==='schedule')tag=meta(dt(r.date),r.time?[r.time,r.until].filter(Boolean).join(' – '):'Time to set',r.owner,r.location);
  if(k==='signoff')tag=meta(r.scope,r.revision,r.owner?'Submitted by '+r.owner:'',dt(r.date));
  if(k==='assets'||k==='versions')tag=meta(r.group,r.owner,r.revision);
  let ref=num(f)&&!isStill()?`<time>${tm(f)}</time>`:`<span class="ord">${pad(i+1)}</span>`;
  return `<article class="infoRow">${action('inspect:'+k+':'+r.id,`${ref}<div>${tag?`<div class="caption">${tag}</div>`:''}<h3>${e(r.title)}</h3>${r.reason?p(r.reason,'why'):''}${p(main)}${r.next?p(r.next,'next'):''}${r.evidence?p(r.evidence,'evidence'):''}${r.spec?p(r.spec,'muted'):''}</div>`,'infoMain')}
  <div class="infoSide">${aside}<div class="actions">${r.view&&D?btn('view:'+k+':'+r.id,'Review','film','textbtn'):r.url?url(r.url,'Open'):''}${k==='signoff'?btn('inspect:'+k+':'+r.id,'Details','right','textbtn'):icon('edit:'+k+':'+r.id,'edit','Edit '+r.title)}</div></div></article>`
 }
 function listRows(k,rows){
  const s=schema[k];
  if(!rows.length)return empty('Add the first '+s.single,s.desc,btn('edit:'+k,'Add '+s.single,'add'));
  if(k==='links'||(k==='clips'&&!rows.some(x=>x.picture))){
   return `<div class="linklist">${unique(rows.map(r=>r.group||'Other')).sort((a,b)=>Number(a==='Archive')-Number(b==='Archive')).map(g=>`<h3 class="linkgroup">${e(g)}</h3>${rows.filter(r=>(r.group||'Other')===g).map(r=>linkRow(r,k)).join('')}`).join('')}</div>`
  }
  if(grids.includes(k)||k==='clips'||(k==='shots'&&rows.some(r=>r.picture))){
   return `<div class="grid three">${rows.map(r=>thumbnail(k,r,P[k].indexOf(r),k==='beats')).join('')}</div>`
  }
  if(k==='captions')return rows.map(x=>action('inspect:captions:'+x.id,`<time>${tm(x.frame)} – ${tm(x.end)}</time><span>${e(x.detail)}</span>`,'capLine')).join('');
  return `<div class="records">${rows.map((r,i)=>infoRow(k,r,P[k].indexOf(r))).join('')}</div>`
 }
 function costsSummary(){
  let s=unique(P.costs.map(x=>x.currency));return s.map(currency=>{
   let list=P.costs.filter(r=>r.currency===currency&&r.state!=='Cancelled'),total=k=>list.reduce((a,r)=>a+(+r[k]||0),0);
   let format=x=>currency+' '+x.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
   return `<div class="costSummary"><strong>${e(currency)}</strong><span>Estimated ${e(format(total('plan')))}</span><span>Actual ${e(format(total('actual')))}</span><span>Difference ${e(format(total('plan')-total('actual')))}</span></div>`
  }).join('')
 }
 function collectionView(k){
  let s=schema[k],list=P[k],title=s.title,desc=s.desc,pre='',bottom='',extra='';
  if(k==='schedule'||k==='shots')extra=btn('print','Print','print');
  if(k==='schedule')pre=`<div class="call"><div>${label('Location')}<h3>${e(b().place||'To confirm')}</h3></div><div>${label('Event date')}<h3>${e(dt(b().date)||'To confirm')}</h3></div><div>${label('Local time')}<h3>${e(b().zone||'To confirm')}</h3></div>${btn('go:setup/team','People & roles','right')}</div>`;
  if(k==='costs')pre=costsSummary();
  if(k==='signoff')pre=tip('Review the exact version','Log a submission, then record the separate reviewer’s decision. A request for changes needs a note and a new submission. Delivery is recorded only on an approved release or venue version. Nothing is sent from this page.');
  if(k==='links')extra=btn('sheetRows','Sheet rows','copy');
  if(k==='links')pre=tip('One directory at the project root','Keep exact document tabs and spreadsheet links. Mark superseded links as Archive. Check permissions before adding private material to a folder.',btn('go:setup/access','Access checks','right','textbtn'));
  if(k==='access')pre=tip('Check each service separately','These are working notes. Changing a row here does not change folder access or project membership.');
  if(k==='clips'&&D)pre=tip(D.clips.length+' checked Drive files','The live set, alternate introduction, rehearsal material and picture studies have different uses. This inventory totals '+bytes(D.clips.reduce((a,x)=>a+x.bytes,0))+'.',btn('go:production/stage','Stage instructions','right','textbtn'));
  if(k==='assets')pre=tip(b().workspace||'Shared project',[b().library,b().bin,b().timeline].filter(Boolean).join('  →  ')||'Set the library, current bin and timeline before distributing the edit.',btn('go:setup/technical','Settings','right','textbtn'));
  if(k==='verify')pre=verifyIntro();
  if(k==='captions')pre=captionIntro();
  if(k==='recovery')pre=tip('Preserve the originals','A saved project and its source media are separate. Prove that the archive works on a different path before retiring any working copy.',btn('go:files/handoff','Editor handoff','right','textbtn'));
  if(k==='deliverables')pre=tip('Record the decision on the version','A ready item is prepared for review. Record approval and delivery against the exact revision.',btn('go:delivery/signoff','Approvals','right','textbtn'));
  if(k==='deliverables'&&P.privateReview)pre+=tip('Private screening',P.privateReview.movies.length?P.privateReview.movies.length+' verified movie links are available. Final release is a separate decision.':'Private review exports are authorized. Movie links appear after verification. Final release remains open.',url(P.privateReview.folder,'Review folder','btn'));
  if(k==='script'&&D)pre=tip('Narration and full transcript','The editable opening lines below are working notes. The screening room holds the timed dialogue, lyrics and sound cues.',btn('cue:1',D.cues.length+' timed cues','right','textbtn'));
  if(k==='beats'&&D)pre=tip('Reference frames','The story cards use earlier review frames. Open a card for the matching cue. Use the screening room for current picture comparisons.',btn('go:screen/story','Review sequence','film','textbtn'));
  if(k==='sound'&&D)pre=tip('Earlier listening reference',P.reviewLabels.sound,btn('go:screen/sound','Listening points','right','textbtn'));
  if(k==='checks'&&D)pre=tip('Screen the master in Resolve','Judge movement and sound together on the current timeline. Use the matched stills to inspect individual fixes.',btn('go:screen/repairs','View repairs','film','textbtn'));
  if(k==='titles'&&D)pre=tip(D.titles.length+' reference frames',P.reviewLabels.titles,btn('go:screen/titles','Review title placement','right','textbtn'));
  if(k==='colors'&&D)pre=tip('A matched pair for every correction','Open an image to move the comparison line or use the screening room to see the neighboring shots.',btn('go:screen/looks','Compare cameras','film','textbtn'));
  if(k==='sections'&&D)extra=btn('go:visuals/beats','Storyboard','grid');
  return header(title,desc,stack(extra,list.length?icon('csv:'+k,'save','Export '+title+' as CSV','btn'):'',btn('edit:'+k,'Add '+s.single,'add','btn dark')))+pre+filterBar(k,list)+`<div id="rowResults"></div>`+bottom
 }
