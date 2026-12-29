function compareFrame(r){
  if(!r.picture)return '';if(!r.before||!src(r.before))return `<figure class="bigShot">${still(r.picture,r.title)}</figure>`;
  const labels=String(r.comparison||'Before / After').split('/').map(x=>x.trim());
  return `<figure class="compare"><div style="--reveal:50%" id="pair">${still(r.picture,r.title)}${still(r.before,r.title+' · '+labels[0],'prior')}<div class="rule"></div><b>${e(labels[0])}</b><b>${e(labels[1]||'After')}</b></div><figcaption><span>${e(labels[0])}</span><input type="range" value="50" min="0" max="100" id="pairSlide" aria-label="Adjust the comparison"><span>${e(labels[1]||'After')}</span></figcaption></figure>`
 }
 function inspect(k,id){
  let r=row(k,id);if(!r)return;let i=P[k].indexOf(r),s=schema[k],f=frameOf(r);
  let lead=stack(pill(r.state),r.priority?pill(r.priority):'',r.access?pill(r.access):'',r.group?label(r.group):'');
  let times=num(f)&&!isStill()?`<div class="timeLine"><time>${tm(f)}${num(r.end)?' – '+tm(r.end):''}</time><span>${tc(f)} · f${f}</span><div>${btn('seek:'+f,D?'Play '+b().playback:'Find in movie','play','textbtn')}${btn('annotate:'+k+':'+id,'Note','add','textbtn')}</div></div>`:'';
  let dl='';
  const labels={...s.labels,...(k==='signoff'?{submitted:'Submitted',reviewer:'Reviewer',date:'Decision date',evidence:'Decision record',deliveredBy:'Delivered by',deliveredOn:'Delivered on',receipt:'Delivery check'}:{})};
  for(let [a,labelText]of Object.entries(labels)){
   if(['title','picture','before','start','frame','end','url','guide','state','priority','group','access','depends','comparison'].includes(a)||blank(r[a]))continue;
   let val=r[a];
   if(a==='section')val=P.sections.find(x=>x.section===val)?.title||val;
   if(a==='task')val=row('tasks',val)?.title||'Linked task';
   if(a==='submitted')val=stamp(val);
   if(labelText.includes('date')&&String(val).length===10)val=dt(val);
   const content=a==='palette'?`<div class="swatches">${(val.match(/#[a-f\d]{6}\b/ig)||[]).map(hex=>`<span><i style="background:${hex}"></i>${hex}</span>`).join('')}</div>`:'';
   dl+=`<div><dt>${e(labelText.split('|')[0].replace('*',''))}</dt><dd>${e(val)}${content}</dd></div>`
  }
  let detail=`${lead}${compareFrame(r)}${times}<dl class="inspectInfo">${dl}</dl>`;
  if(r.url||r.guide)detail+=stack(url(r.url,'Open link','btn'),url(r.guide,'Open section guide','btn'));
  if(k==='tasks'&&r.state==='Done'&&blockers(r).length)detail+=tip(reopenedLabel,'This task is still complete. Review the linked work below and choose Reopen if the changes affect this task.');
  if(k==='tasks'&&depList(r).length)detail+=`<section class="related">${label('Depends on')}${depList(r).map(id=>row('tasks',id)).filter(Boolean).map(x=>action('inspect:tasks:'+x.id,`<b>${e(x.title)}</b>${pill(x.state)}`,'relatedlink')).join('')}</section>`;
  if(k==='sections'){
   let related=['beats','songs','shots','titles','assets'].flatMap(k=>P[k].filter(v=>v.section===r.section).map(v=>[k,v]));
   if(related.length)detail+=`<section class="related">${label('In this section')}${related.map(([k,v])=>action('inspect:'+k+':'+v.id,`<span>${e(schema[k].single)}</span><b>${e(v.title)}</b><time>${e(tm(frameOf(v),0))}</time>`,'relatedlink')).join('')}</section>`
  }
  if(k==='deliverables'){
   let matches=P.signoff.filter(v=>clean(v.title)===clean(r.title));
   if(matches.length)detail+=`<section class="related">${label('Version reviews')}${matches.map(v=>action('inspect:signoff:'+v.id,`<span>${e(v.revision)}</span><b>${e(v.scope)}</b>${pill(v.state)}`,'relatedlink')).join('')}</section>`
  }
  let nav='<div class="steps">';
  for(let x of [-1,1]){let z=P[k][i+x];if(z)nav+=icon('inspect:'+k+':'+z.id,x<0?'back':'right',x<0?'Previous':'Next')}
  if(['sections','songs','titles','beats','shots','phases','script','brand','colors','stage','links'].includes(k)){
   nav+='<span class="barRule"></span>';if(i)nav+=icon('move:'+k+':'+id+':-1','up','Move earlier');if(i<P[k].length-1)nav+=icon('move:'+k+':'+id+':1','down','Move later')
  }
  nav+='</div>';
  let controls=[];
  if(k==='signoff'){
   if(r.state==='Submitted')controls.push(btn('edit:'+k+':'+id,'Edit','edit'),btn('decision:'+id+':Changes requested','Request changes'),btn('decision:'+id+':Approved','Record approval','check','btn dark'));
   else if(r.state==='Approved'&&['Final release','Venue use'].includes(r.scope))controls.push(btn('decision:'+id+':Delivered','Record delivery','check','btn dark'));
   else controls.push(btn('resubmit:'+id,'Submit a new version','add'))
  }else{
   controls.push(btn('edit:'+k+':'+id,'Edit','edit'));
   if(['beats','songs','checks','sound','script','updates','notes','questions','decisions','handoff','shots','brand','colors','verify','recovery','field'].includes(k))controls.push(btn('quicktask:'+k+':'+id,'Make task','add'));
   if(k==='deliverables')controls.push(btn('submitItem:'+id,'Submit version','check','btn dark'));
   if(k==='tasks'&&r.route)controls.push(btn('go:'+r.route,'Open work','right','btn dark'));
   if(r.view&&D)controls.push(btn('view:'+k+':'+id,'Open review','film','btn dark'));
   if(k==='tasks')controls.push(btn('done:'+id,r.state==='Done'?'Reopen':'Mark done','check',r.route?'btn':'btn dark'))
  }
  modal(r.title,detail,nav+`<span class="spacer"></span>`+controls.join(''),r.picture?'wideModal':'detailModal',s.title+'   /   '+pad(i+1)+' of '+P[k].length);
  if($('pairSlide'))$('pairSlide').oninput=ev=>$('pair').style.setProperty('--reveal',ev.target.value+'%')
 }
 function receiptView(){
  const list=A.rows,received=list.filter(x=>x.matched).length;
  return header('Media status','Dated sender check · '+A.asOf,stack(btn('csv:receipts','Receipts CSV','save'),btn('getchecker','Local file checker','save','btn dark')))+
  `<div class="receiptSummary"><div><h3>${received}<span> / ${list.length}</span></h3>${p(A.summary)}${stack(list.some(x=>x.state==='Pending')?btn('pending',filter.state==='Pending'?'Show all':'Show pending','list','btn'):'',btn('go:files/verify','Check playback','film','btn'))}</div>
  <div class="coverage">${A.sections.map((r,i)=>action('receiptsection:'+i,`<span>${e(r.title)}</span><progress class="${r.received<r.total?'partial':''}" value="${r.received}" max="${r.total}"></progress><code>${r.received}/${r.total}</code>`,'coverageLine')).join('')}</div></div>
  ${tip('A copy on the sender is only the first check','The snapshot compares saved clip links and remote receipts. Match the media ID and file location when a clip name appears more than once. Download the checker on the receiving workstation, then play the timeline and record the result.')}`+
  filterBar('receipts',list)+`<div id="rowResults"></div>`
 }
 function receiptRows(list){return `<div class="receiptRows">${list.map(r=>action('receipt:'+r.id,`<time>${num(r.frame)?tm(r.frame):'—'}</time><div><b>${e(r.name)}</b><small>${meta(r.section,r.type)}</small></div><code>${e(r.id.slice(0,8))}</code><span>${bytes(r.bytes)}</span>${pill(r.state)}`,'receiptRow')).join('')}</div>`}
 function receiptDetail(id){
  let r=A.rows.find(row=>row.id===id);if(!r)return;
  const s=[['Section',r.section],['Role',r.type],['Sender',r.senderStatus],['Remote receipt',r.remote?'Received':'Pending'],['Saved link',r.linked?'Yes':'No'],['Size',r.bytes.toLocaleString()+' bytes'],['Media Pool ID',r.id],['Media ID',r.mediaId],['First use',num(r.frame)?tm(r.frame)+' elapsed · '+tc(r.frame):'Check timeline'],['Reference',r.detail]];
  let i=D.study.findIndex(x=>r.name.startsWith(x.id+' '));
  modal(r.name,pill(r.state)+`<dl class="inspectInfo">${s.map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`,stack(i<0?'':btn('room:shade:'+i,'Compare shot','film'),btn('testmedia:'+r.id,'Log playback','check','btn dark')),'narrow','Media status   /   '+A.asOf)
 }
 function verifyIntro(){
  return (A?`<details class="guideBox" open><summary>Receiver instructions ${ic('down')}</summary><ol>${A.steps.map(r=>`<li><b>${e(r.title)}</b>${p(r.detail)}</li>`).join('')}</ol>${btn('getchecker','Download offline checker','save','btn dark')}</details>
  <details class="guideBox"><summary>${A.tests.length} playback points ${ic('down')}</summary><div>${A.tests.map((r,i)=>`<div class="testrow"><time>${tm(r.frame)}</time><div><b>${e(r.title)}</b>${p(r.detail)}</div>${btn('probe:'+i,'Log result','add')}</div>`).join('')}</div></details>`:tip('Test away from the source drive','Choose an authorized second machine. Confirm the downloaded source, then the same moment in the timeline. Check picture, sound, overlays and transitions.',btn('go:setup/book','How to verify','book','textbtn')))+header('Receiver reports',P.verify.length?'Notes from playback tests.':'No independent playback result has been recorded.')
 }
 function captionIntro(){
  let prompts=stack(btn('importSubs','Import SRT or VTT','folder'),...(P.captions.length?[btn('subout:srt','SRT','save'),btn('subout:vtt','WebVTT','save')]:[]));
  let flags=0;const sorted=P.captions.slice().sort((a,b)=>a.frame-b.frame);let last=-1;
  for(let x of sorted){let L=x.detail.split('\n');if((x.end-x.frame)/fps()<1||L.length>2||L.some(t=>t.length>42)||x.frame<last||x.detail.replace(/\n/g,' ').length*fps()/(x.end-x.frame)>20)flags++;last=Math.max(last,x.end)}
  return (D?tip('Reference and draft are separate','Open the screening room for the checked text and all subtitle formats. Import a file below to work on a separate draft. Avoid double captions on a movie with burned-in text.',btn('cue:1','Checked captions','right','textbtn')):'')+
   `<div class="call">${prompts}${P.captions.length?pill(P.captions.length+' cues')+pill(flags+' review flags',flags?'amber':'green'):''}</div>`+
   (flags?tip('Reading checks','The count includes overlaps, lines over 42 characters, more than two lines, durations under one second or more than 20 characters per second. Use the picture to judge timing.',btn('flagcaps','Inspect cues','right','textbtn')):'')
 }
 function captionFlags(){
  let rows=P.captions.slice().sort((a,b)=>a.frame-b.frame),a=[],last=-1;
  for(let q of rows){let d=(q.end-q.frame)/fps(),l=q.detail.split('\n'),reasons=[q.frame<last?'Overlap':'',d<1?'Under 1 s':'',l.length>2?'More than 2 lines':'',l.some(t=>t.length>42)?'Long line':'',q.detail.replace(/\n/g,' ').length/d>20?'Fast reading':''].filter(Boolean);last=Math.max(q.end,last);if(reasons.length)a.push(action('edit:captions:'+q.id,`<time>${e(tm(q.frame))}</time><div><b>${e(q.detail)}</b><small>${meta(...reasons)}</small></div>`,'relatedlink'));if(a.length>=100)break}
  modal('Reading flags',p('Up to 100 matches at a time. Select a cue to edit it.')+a.join(''),'','narrow','Subtitle draft')
 }
 function importSubs(){
  if(isStill())return toast('Choose a moving-picture frame rate in Edit settings first.');
  pick('.srt,.vtt,text/vtt,application/x-subrip',async file=>{
   if(file.size>12000000)throw Error('Choose a subtitle file under 12 MB.');
   const {rows,warnings}=captions.parse(await file.text(),fps());if(b().duration&&rows.some(x=>x.end>b().duration))throw Error('At least one cue runs beyond the project. Check the file and project clock.');
   const note=(P.captions.length?'This will replace '+P.captions.length+' draft cues. A copy of the current draft will download as WebVTT. ':'')+rows.length+' cues at '+b().timebase+' fps. '+(warnings.length?warnings.length+' warnings.':'Ready for review.');
   confirmAction('Import a caption draft?',note,'Import draft',()=>{
    if(P.captions.length)exportSubs('vtt');undoPoint();P.captions=rows.map(x=>({...x,id:uid()}));close();changed('Imported '+rows.length+' draft subtitle cues');toast('Caption draft imported.')
   },p(warnings.slice(0,8).join('\n'),'muted'))
  })
 }
 function exportSubs(kind){if(!['srt','vtt'].includes(kind))return;download(captions.write(P.captions,fps(),kind),filePrefix()+' - Caption draft.'+kind,kind==='vtt'?'text/vtt;charset=utf-8':'application/x-subrip;charset=utf-8')}
