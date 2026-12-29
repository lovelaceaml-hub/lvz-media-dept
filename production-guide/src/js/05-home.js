function keyLine(dest,tag,title){return go(dest,`<span>${e(tag)}</span><b>${e(title)}</b>${ic('right',15)}`,'keyline')}
 function thumbTop(i,t){return `<span class="imageNo">${pad(i+1)}</span>${num(t)&&!isStill()?`<time>${tm(t,0)}</time>`:''}`}
 function thumbnail(k,r,i,full=false){
  const q=r.picture||P.beats.find(x=>k==='sections'&&x.section===r.section)?.picture;
  let shot=still(q,r.title)||`<div class="frameEmpty"><span>${ic(k==='sections'?'film':'grid',27)}</span><small>${k==='sections'?'Section':'Frame'} ${pad(i+1)}</small></div>`;
  return action('inspect:'+k+':'+r.id,`<div class="imageBox">${shot}${thumbTop(i,frameOf(r))}</div><div class="shotBody">${r.section&&k!=='sections'?label('Section '+pad(r.section)):''}<h3>${e(r.title)}</h3>${p(k==='sections'?r.intention:r.detail||r.credit,'muted')} ${full&&r.watch?`<div class="watch"><strong>Watch for</strong>${p(r.watch)}</div>`:''}</div>`,'frameCard',`aria-label="View ${e(r.title)}"`)
 }
 const homeGroups=()=>P.reviewLabels?.departments||[];
 function nextList(){
  let urgent=activeTasks().filter(t=>!blockers(t).length),t=urgent.map((x,i)=>[x,i]).sort(([x,i],[y,j])=>Number(overdue(y))-Number(overdue(x))||Number(y.priority==='High')-Number(x.priority==='High')||(x.due||'z').localeCompare(y.due||'z')||i-j).slice(0,4).map(x=>x[0]);
  if(!t.length)t=activeTasks().slice(0,3);
  return `<div class="todoList">${t.length?t.map((r,i)=>action('inspect:tasks:'+r.id,`<span class="ord">${pad(i+1)}</span><div><b>${e(r.title)}</b><small>${meta(r.owner||r.role||'Unassigned',r.due&&dt(r.due),blockers(r).length?'Waiting':'')}</small></div>${pill(r.state)}${ic('right')}`,'nextrow')).join(''):empty(P.tasks.length?'Tasks complete':'Add the first task','Capture the next action, the person responsible and the deadline.',btn('edit:tasks','Add task','add'))}</div>`
 }
 function home(){
  const q=b(),count=P.sections.length,n=P.songs.length,dur=q.duration&&!isStill()?tm(q.duration):'';
  let tag=meta([q.department,q.place].filter(Boolean).join(' / '),dt(q.date)),details=meta(dur,n?n+(D?' songs':' program items'):'',D?P.beats.length+' chapters':count?count+' sections':q.stage,q.due?'Due '+dt(q.due):'');
  let hero=still(q.picture,q.title)||cropMark;
  let lead=q.tagline|| (q.purpose?'The creative brief':'Set the direction.');
  let director=q.direction||q.tone||q.purpose||'Define who this is for and what they should feel at the end. Use the brief to give the whole team one direction.';
  let links=D?keyLine('screen/shade',D.study.length+' shots','Compare the backdrops')+keyLine('visuals/beats',P.beats.length+' beats','Open the storyboard')+keyLine('files/links','Directory','Guide, board and clips'):keyLine('setup/brief','Brief','Set the purpose and scope')+keyLine('visuals/sections','Story','Shape the outline')+keyLine('production/schedule','Crew','Prepare the call sheet');
  let cloud=A?A.rows.filter(t=>t.matched).length:0,detailsMain=D?`<div class="snapshot">
   <div class="orig">${label('Shared edit')} ${pill(cloud===A.rows.length?'Receipts matched':'Pending')}</div>
   <h3>${cloud}<span> / ${A.rows.length}</span></h3><b>Matched media receipts</b><progress value="${cloud}" max="${A.rows.length}"></progress>
   ${p(cloud===A.rows.length?'All current references have sender receipts. Independently test the downloaded media.':`${A.rows.length-cloud} ${A.rows.length-cloud===1?'item still needs':'items still need'} confirmation. A second editor’s playback is a separate check.`)}
   ${p(A.asOf+' · Sender snapshot','tiny')}${stack(btn('go:files/receipts','Check media','right','textbtn'),btn('go:files/verify','Playback test','film','textbtn'))}</div>`:
   `<div class="snapshot"><div class="orig">${label('Team & schedule')}${pill(q.stage)}</div><h3>${P.team.filter(x=>x.owner).length}<span> / ${P.team.length}</span></h3><b>Roles assigned</b>${p(q.lead?'Lead · '+q.lead:'Choose a lead and a backup before splitting the work.')}${q.due?p('Due '+dt(q.due)+(q.time?' at '+q.time:'')+' · '+(q.zone||'local')):''}${stack(btn('go:setup/team','Manage roles','right','textbtn'),btn('go:production/schedule','Call sheet','calendar','textbtn'))}</div>`;
  return `<div class="pageTitle"><div>${tag?`<div class="eyebrow">${tag}</div>`:''}<h1>${e(q.title)}</h1></div><div class="titleRight"><span class="smalltag">${details}</span>${icon('edit:brief','edit','Edit project brief')}</div></div>
   <div class="marquee"><div class="keyframe ${q.picture?'':'fresh'}">${hero}<div class="keybottom">${label(D?'Private screening   /   '+(P.privateReview?.main?q.revision:q.playback):q.stage+'   /   '+q.revision)}
   ${D?(P.privateReview?.main?stack(url(P.privateReview.main,'Watch '+q.revision+' on Drive','btn ivory large'),btn('go:screen','Screening room','film','btn outline')):btn('go:screen','Open screening room','play','btn ivory large')):btn('edit:brief',q.purpose?'Edit the brief':'Write the brief','edit','btn ivory large')}
   ${p(D?(P.privateReview?.main?'Open the new cut on Drive or inspect the stills.':'Current edit stills and an earlier local movie.'):G.starters[q.kind]?.title||'Production guide')}</div></div>
   <div class="director">${label([q.revision,D?'Picture review':'Creative brief'].filter(Boolean).join('   /   '))}<h2>${e(lead)}</h2>${p(director)}<div class="shortcuts">${links}</div></div></div>
   <div class="strip">${D?`<span>${ic('info',15)} ${e(q.revision)} stills come from Resolve. The comparison player uses ${e(q.playback)}. ${e(P.reviewLabels.notice)}</span>${go('files/versions','Version history '+ic('right',15),'textbtn')}`:`<span>${ic('lock',15)} Private working copy. Save the guide to keep or share edits.</span>${go('setup/book','How we work '+ic('right',15),'textbtn')}`}</div>
   <section class="upnext"><div><div class="sectionLead"><h2>Up next</h2>${go('tasks',`${activeTasks().length} open tasks ${ic('right',16)}`,'textbtn')}</div>${nextList()}</div>${detailsMain}</section>
   ${D?`<section class="shelf"><div class="sectionLead"><h2>Review by department</h2>${go('delivery/checks','All checks '+ic('right',15),'textbtn')}</div>
   <div class="showreel">${homeGroups().map(([k,title,n,img])=>go('screen/'+k,`<div>${still(img,title)}<b>${e(n)}</b></div><span>${e(title)}</span>`,'shelfBtn')).join('')}</div></section>`:''}
   <section class="shelf"><div class="sectionLead"><h2>${P.reviewLabels?.sequence||'Story outline'}</h2>${go('visuals/sections','Open outline '+ic('right',16),'textbtn')}</div>${p(q.story,'storyLead')}${count?`<div class="grid three">${P.sections.map((r,i)=>thumbnail('sections',r,i)).join('')}</div>`:empty('Give the project a structure','Outline the first part or start with a picture.',btn('edit:sections','Add section','add'))}</section>
   <section class="shelf"><div class="sectionLead"><h2>Project essentials</h2>${go('files','All links '+ic('right',16),'textbtn')}</div>
   <div class="linklist">${P.links.length?P.links.filter(x=>x.group!=='Archive').slice(0,5).map(x=>linkRow(x,'links')).join('')||p('No active links.'):empty('Keep one directory','Add the current guide, source folder and planning links here.',btn('edit:links','Add link','add'))}</div></section>`
 }
 function briefPage(k){
  const q=b(),isTech=k==='technical',fields=isTech?techFields:briefFields;
  const renderRows=entries=>entries.map(([k,v])=>`<div><dt>${e(v.split('|')[0].replace('*',''))}</dt><dd>${e(k==='date'||k==='due'?dt(q[k]):q[k])||'—'}</dd></div>`).join('');
  let f=Object.entries(fields).filter(([id])=>id!=='picture'),left=f.filter(x=>x[1].includes('|memo')),right=f.filter(x=>!x[1].includes('|memo'));
  return `${header(isTech?'Edit settings':'Project brief',isTech?'Record the shared timeline, format and media location. The guide never changes workstation settings.':'Define the audience, intended feeling and scope before assigning work.',stack(btn('edit:'+k,'Edit '+(isTech?'settings':'brief'),'edit','btn dark'),btn('print','Print','print')))}
  ${isTech&&D?tip('Clocks are tied to this version','The linked review uses the original frame rate, dimensions and start frame. The Edit clock and drop-frame timecode number the same frames differently.'):''}
  <div class="briefgrid"><article>${!isTech&&q.picture?`<div class="briefPic">${still(q.picture,q.title)}</div>`:''}${left.map(([id,desc])=>`<div class="explain">${label(desc.split('|')[0])}${q[id]?p(q[id]):btn('edit:'+k,'Add '+desc.split('|')[0].toLowerCase(),'add','textbtn')}</div>`).join('')}</article><aside class="card fact"><dl>${renderRows(right)}</dl>${isTech&&!isStill()?tip('First frame',`${tm(0)} elapsed · ${tc(0,true)} NDF · ${tc(0)} timeline`):''}</aside></div>`
 }
 function planView(){
  let q=b();return `${header('Planning','What the team needs to know before the next cut.',stack(btn('edit:brief','Edit brief','edit'),btn('print','Print','print')))}
  <div class="briefOverview"><div>${label('Purpose')}<h3>${e(q.purpose||'What should the audience take away?')}</h3>${p(q.story||q.tone)}</div><aside>${label('Audience')}${p(q.audience||'Describe your intended audience in the brief.')}${label('Scope')}${p(q.scope||q.products||'Define the deliverables and boundaries.')}${go('setup/brief','Full brief '+ic('right',16),'textbtn')}</aside></div>
  ${header('Production plan','',stack(btn('edit:phases','Add phase','add')))}${listRows('phases',P.phases)}
  ${header('Working decisions','',stack(btn('go:updates/decisions','All decisions','right')))}${listRows('decisions',P.decisions.slice(0,4))}`
 }
 function logPage(){
  return header('Change log','Changes made in this working copy. Online services maintain their own history.',stack(btn('csv:events','Export CSV','save'),btn('undo','Undo last','back')))+(P.events.length?`<div class="log">${P.events.map(x=>`<article><time>${e(stamp(x.date))}</time><b>${e(x.title)}</b><span>${e(x.revision)}</span></article>`).join('')}</div>`:empty('No local changes yet','Edits, review notes and decisions will appear here.'))
 }
