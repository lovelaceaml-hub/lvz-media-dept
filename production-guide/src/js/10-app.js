function csvTable(k){
  const list=k==='receipts'&&A?A.rows:P[k]||[];if(!list.length)return toast('No data has been added here yet.');
  let records=list.map((r,i)=>{
   let v={...r};if(num(frameOf(r))){v.elapsed=tm(frameOf(r));v.timecode=tc(frameOf(r))}
   if(k==='tasks')v.prerequisites=depList(r).map(id=>row('tasks',id)?.title).filter(Boolean).join(' | ');
   if(k==='receipts'&&A)v.checked=A.asOf;
   return {order:i+1,...v}
  });
  csv(records,schema[k]?.title||'Change log')
 }
 async function handle(raw){
  let [a,k,id,n]=raw.split(':');
  if(a==='go')return goPage(k);
  if(a==='edit')return editor(k,id);
  if(a==='inspect')return inspect(k,id);
  if(a==='close'){close();return}
  if(a==='confirm'){let fn=nextAction;nextAction=null;if(fn)await fn();return}
  if(a==='undo'){undo();return}
  if(a==='save')return saveMenu();
  if(a==='saveGuide'){close();return downloadApp(P)}
  if(a==='backup'){download(escJSON(P),filePrefix()+' - Project data.json','application/json');toast('Data backup prepared. Keep the matching HTML for its built-in media.');return}
  if(a==='restore')return restoreData();
  if(a==='new')return newWizard();
  if(a==='template'){downloadApp(null,true);return}
  if(a==='print')return printMenu();
  if(a==='paper')return printPackage(k);
  if(a==='resume'&&!P&&recent){
   let q=await recall(recent);if(!q||q.pack)throw Error('The local draft is no longer available. Open a saved copy or backup.');
   P=adoptDraft(q,recent);editionNumber++;storageOK=true;activity='Saved here';goPage('home');return
  }
  if(a==='help')return modal('How it works',`<div class="menuList">${[
   ['01','Start fresh','Choose a starter plan or a blank project. All people, media, links and decisions start empty.'],
   ['02','Plan together','Set the brief, add the crew and assign tasks. Outline the story and add a few reference images.'],
   ['03','Review in context','Choose a local movie, leave time notes and record version decisions. Videos stay separate.'],
   ['04','Keep a current copy','Download a working copy for the project folder. The original template stays reusable. Assign one person to reconcile returned notes.'],
   ['05','Return later','Reopen a saved working copy or load project data from a JSON backup. Browser storage is local to the device and profile.']].map(([i,t,d])=>`<div class="guideLine">${label(i)}<div><b>${e(t)}</b>${p(d)}</div></div>`).join('')}</div>`,btn('close','Get started','right','btn dark'),'narrow');
  if(a==='search')return search();
  if(a==='manual'){goPage('setup/book');let el=$$('.manual details')[+k];if(el){el.open=true;el.scrollIntoView({block:'start'})}return}
  if(a==='sheetRows')return sheetRows();
  if(a==='sheetCopy')return copyDirectory();
  if(a==='sheetCSV')return exportDirectory();
  if(a==='csv')return csvTable(k);
  if(a==='view'){let r=row(k,id);openScreen(r?.view,r?.index,{cue:r?.cue});return}
  if(a==='cue')return openScreen('words',null,{cue:+k});
  if(a==='room')return openScreen(k,Number(id));
  if(a==='seek'){
   if(D){openScreen('',null,{frame:+k,play:true});return}
   goPage('screen');seekMovie(+k);return
  }
  if(a==='mode'){if(k==='study'&&viewer)viewer.pause();if(k==='movie'&&room)room.stop();roomMode=k;draw();return}
  if(a==='pickmovie')return chooseMovie();if(a==='movieNote')return mainNote();
  if(a==='step')return seekMovie(Math.max(0,Math.floor((viewer.currentTime||0)*fps()+.01)+Number(k)));
  if(a==='localSeek')return seekMovie(+k);
  if(a==='annotate'){let r=row(k,id);return noteAt(frameOf(r),r.title)}
  if(a==='earlierNotes'&&D&&earlierNotes.length){
   return confirmAction('Import earlier notes?', 'This adds '+earlierNotes.length+' local notes from '+b().playback+' to the guide. They will be included in working copies and exports. Previous checks stay separate.', 'Include notes',()=>{
    undoPoint();P.review.notes.push(...earlierNotes);earlierNotes=[];if(room)room.refresh();close();changed('Imported earlier time notes')
   })
  }
  if(a==='allNotes')return csv(reviewNotes().concat(P.notes).map(q=>({...q,elapsed:tm(q.frame),timecode:tc(q.frame)})),'Frame notes');
  if(a==='move')return moveRow(k,id,+n);
  if(a==='clearimg'){images[k]='';$('prev_'+k).innerHTML=ic('film',25);$('f_'+k).value='';return}
  if(a==='remove')return erase(k,id);
  if(a==='quicktask')return quickTask(k,id);
  if(a==='done'){close();toggleTask(k);return}
  if(a==='taskmode'){boardMode=k==='grid';draw();return}
  if(a==='kind'){filter.kind=filter.kind===k?'':k;atPage=1;refreshResults();return}
  if(a==='decision')return signDecision(k,id);
  if(a==='submitItem'){let r=row('deliverables',k);return editor('signoff','',{title:r.title,revision:r.revision||b().revision,owner:r.owner||'',url:r.url||'',detail:r.spec||r.detail||''})}
  if(a==='resubmit'){let x=row('signoff',k);return editor('signoff','',{title:x.title,revision:'',owner:x.owner,scope:x.scope,task:x.task})}
  if(a==='clearFilter'){filter={};atPage=1;draw();return}
  if(a==='flip'){atPage=+k;refreshResults();document.querySelector('.filters')?.scrollIntoView({block:'start'});return}
  if(a==='receipt')return receiptDetail(k);
  if(a==='pending'){filter=filter.state==='Pending'?{}:{state:'Pending'};atPage=1;draw();document.querySelector('.filters')?.scrollIntoView();return}
  if(a==='receiptsection'){filter={section:A.sections[+k].title};atPage=1;draw();document.querySelector('.filters')?.scrollIntoView();return}
  if(a==='probe'){let x=A.tests[+k];return editor('verify','',{title:x.title,frame:x.frame,detail:x.detail,date:refreshNow()})}
  if(a==='testmedia'){let r=A.rows.find(x=>x.id===k);return editor('verify','',{title:r.name,frame:r.frame,detail:r.type+' · '+r.id,date:refreshNow()})}
  if(a==='getchecker'){download(A.checker,slug(b().revision)+' - Check downloaded media.html','text/html;charset=utf-8');return toast('Open the checker on the receiving computer and choose its project media folder.')}
  if(a==='importSubs')return importSubs();if(a==='subout')return exportSubs(k);if(a==='flagcaps')return captionFlags()
 }
 document.addEventListener('click',safe(async ev=>{let btn=ev.target.closest('[data-do]');if(btn&&!btn.disabled){ev.preventDefault();await handle(btn.dataset.do)}}));
 document.addEventListener('input',ev=>{let f=ev.target?.dataset?.filter;if(f){filter[f]=ev.target.value;atPage=1;refreshResults()}});
 document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&document.body.classList.contains('inroom')){room?.exit();return}
  if($('modal').open||!P||$('reviewDock')?.shadowRoot?.querySelector('dialog[open]'))return;
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='k'){ev.preventDefault();search()}
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='s'){ev.preventDefault();saveMenu()}
  if((ev.metaKey||ev.ctrlKey)&&ev.key.toLowerCase()==='p'){ev.preventDefault();printMenu()}
 });
 function fromUrl(){let hash=location.hash.slice(2);return /^(?:[a-z]+)(?:\/[a-z]+)?$/.test(hash)?hash:'home'}
 window.addEventListener('popstate',()=>{if(P)goPage(fromUrl(),{fromUrl:true})});
 window.addEventListener('beforeunload',ev=>{if(dirty&&sessionChanged){ev.preventDefault();ev.returnValue=''}});
 async function init(){
  try{db=await connect()}catch{db=null}
  if(!P){
   recent=await recall(historyKey);if(typeof recent!=='string'||!recent.startsWith('lvz.workguide.1.'))recent='';
   draw();return
  }
  const draft=await recall(key(P));fill(P);
  if(draft){
   try{P=adoptDraft(draft,key(P));storageOK=true;activity='Saved here'}
   catch{loadError=true;setSave('Save a copy');toast('This local draft could not be opened. Keep the original and download any new edits separately.',8000)}
  }
  if(D&&!draft&&P.review.notes.length===0&&P.reviewLabels?.previousKey){
   try{
    const cache=JSON.parse(localStorage.getItem(P.reviewLabels.previousKey)||'{}');
    if(Array.isArray(cache.notes)&&cache.notes.length&&cache.notes.length<30000&&cache.notes.every(r=>r&&typeof r.text==='string'&&r.text.length<50000&&Number.isInteger(r.at)&&r.at>=0&&r.at<b().duration)){
     earlierNotes=cache.notes.map(({at,text,subject,kind})=>({at,text,subject:typeof subject==='string'?subject.slice(0,500):'Screening',kind:typeof kind==='string'?kind.slice(0,60):'Notes'}));
     toast('Previous review notes are available in Frame notes. Choose whether to include them in this copy.',7000)
    }
   }catch{}
  }
  goPage(fromUrl(),{fromUrl:true})
 }
 init().catch(err=>{$('page').innerHTML=`<div class="empty"><h2>Could not open the guide</h2>${p(err.message)}${p('Open the original HTML in a full browser. Your downloaded file is unchanged.')}</div>`;console.error(err)})
