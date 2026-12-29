const key=p=>'lvz.workguide.1.'+p.id+'.'+p.edition,historyKey='lvz.recent.1.'+location.pathname;
 const draftKey=/^lvz\.workguide\.1\.[A-Za-z0-9_-]{1,120}\.[A-Za-z0-9_-]{1,120}$/;
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(x);
 const maxBackupBytes=64000000;
 let saveSerial=Promise.resolve(),activeDraft='',undoStore=[],recent='',editionNumber=0,sessionChanged=false;
 function connect(){
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('lvz-project-guides-v1',1);
   let blocked=false;
   req.onupgradeneeded=()=>req.result.createObjectStore('drafts');
   req.onerror=req.onblocked=()=>{blocked=true;reject()};
   req.onsuccess=()=>{
    const db=req.result;
    if(blocked){db.close();return}
    db.onversionchange=()=>db.close();
    resolve(db)
   }
  })
 }
 // Compare the original record, including legacy drafts, before applying defaults or replacing package metadata.
 // Timestamps alone cannot distinguish two first edits made during the same millisecond.
 function draftText(v){
  const data=JSON.stringify(v);
  if(!data||data.length>maxBackupBytes||(data.length*3>maxBackupBytes&&new Blob([data]).size>maxBackupBytes))throw Error('This draft exceeds 64 MB. Save a working copy and reduce its images before restoring.');
  return data
 }
 function readLocal(k){
  const raw=localStorage.getItem(k);
  if(raw===null)return undefined;
  if(raw.length>maxBackupBytes)throw Error('Draft too large.');
  return JSON.parse(raw)
 }
 function readStored(k){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts','readonly'),req=tx.objectStore('drafts').get(k);
   tx.oncomplete=()=>resolve(req.result);
   tx.onerror=tx.onabort=()=>reject(tx.error)
  })
 }
 async function recall(k){
  if(k!==historyKey&&!draftKey.test(k))return null;
  try{
   const v=db?await readStored(k):readLocal(k);
   if(k===historyKey)return typeof v==='string'&&draftKey.test(v)?v:null;
   if(v===undefined)return null;
   if(!v||typeof v!=='object'||Array.isArray(v))throw Error('Invalid draft.');
   return v
  }catch{
   // A failed read is never permission to replace a prior draft or switch stores mid-session.
   if(k!==historyKey&&P){loadError=true;setSave('Save a copy');toast('The local draft is unavailable. Download any new edits as a separate working copy.',8000)}
   return null
  }
 }
 function adoptDraft(v,k){
  if(!draftKey.test(k)||!v||key(v)!==k)throw Error('This draft belongs to a different working copy.');
  const original=draftText(v),q=validate(v,true);
  activeDraft=original;
  return q
 }
 function commitDraft(k,x,text,expected){
  const matches=current=>current===undefined?expected==='':expected!==''&&JSON.stringify(current)===expected;
  if(!db){
   // Without a cross-tab lock localStorage cannot safely implement compare-and-set.
   if(!globalThis.navigator?.locks?.request)throw Error('Exclusive storage unavailable.');
   return navigator.locks.request(k,()=>{
    if(!matches(readLocal(k)))return false;
    localStorage.setItem(k,text);
    // A full quota can reject the shortcut after committing the draft itself.
    if(!START)try{localStorage.setItem(historyKey,JSON.stringify(k))}catch{return 'missing shortcut'}
    return true
   })
  }
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts'),req=store.get(k);
   let saved=false;
   tx.oncomplete=()=>resolve(saved);
   tx.onerror=tx.onabort=()=>reject(tx.error);
   req.onsuccess=()=>{
    try{
     if(!matches(req.result))return;
     store.put(x,k);
     if(!START)store.put(k,historyKey);
     saved=true
    }catch{tx.abort()}
   }
  })
 }
 function setSave(text){activity=text;if($('svlabel'))$('svlabel').textContent=text;if($('svbtn'))$('svbtn').classList.toggle('warn',text==='Save a copy' ||text==='Draft conflict')}
 function flush(){
  if(!P)return;
  const x=structuredClone(P),token=++pendingSave,k=key(x),copy=editionNumber;
  const current=()=>P&&key(P)===k&&editionNumber===copy;
  setSave('Saving…');
  saveSerial=saveSerial.then(async()=>{
   if(!current()||token!==pendingSave)return;
   try{
    if(loadError||!validId(x.id)||!validId(x.edition))throw Error('Cannot replace this draft.');
    const text=draftText(x),ok=await commitDraft(k,x,text,activeDraft);
    if(!current())return;
    if(!ok){storageOK=false;dirty=true;setSave('Draft conflict');toast('Another copy changed this draft. Your edits are still open. Save a separate HTML working copy before closing this tab.',9000);return}
    activeDraft=text;
    if(ok==='missing shortcut'){storageOK=false;dirty=true;setSave('Save a copy');toast('The draft was saved, but the browser could not save its reopening shortcut. Download the working copy before leaving.',9000);return}
    storageOK=true;
    if(token===pendingSave){dirty=false;setSave('Saved here')}
   }catch{if(current()){storageOK=false;dirty=true;setSave('Save a copy');toast('This browser could not safely save the draft. Download your working copy before leaving.',8000)}}
  });return saveSerial
 }
 const undoPoint=()=>{if(!P)return;let cost=JSON.stringify(P).length;if(cost>12000000){undoStore=[];return}while(undoStore.length>=Math.max(1,Math.min(12,Math.floor(15000000/cost))))undoStore.shift();undoStore.push(structuredClone(P))};
 function changed(note,redraw=true){P.updated=now();P.events.unshift({date:P.updated,title:note,revision:b().revision||''});dirty=true;sessionChanged=true;unsent=true;flush();if(redraw)draw();else if($('undoButton'))$('undoButton').disabled=!undoStore.length}
 function undo(){if(!undoStore.length)return;let old=P.events[0]?.title;P=undoStore.pop();if(room)room.refresh();close();changed('Undid '+(old||'last change'));toast('Last change undone.')}
 const isRecord=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
 const boundedString=(x,n=65536)=>typeof x==='string'&&x.length<=n;
 const frameNumber=x=>Number.isSafeInteger(x)&&x>=0;
 const shortList=(a,n=30000)=>Array.isArray(a)&&a.length<=n;
 const safeField=k=>k!=='__proto__'&&k!=='prototype'&&k!=='constructor'&&k.length<=256;
 function validFields(r,allowed,source=[]){
  if(!isRecord(r))return false;
  return Object.entries(r).every(([k,x])=>{
   if(!safeField(k)||!allowed.has(k))return false;
   if(x===null||x==='')return true;
   if(['picture','before'].includes(k))return typeof x==='string'&&(checkImg(x)||(START?.pack&&/^(?:photo|chapter|title|shot|look|base):[A-Za-z0-9_-]+$/.test(x)));
   if(['url','guide','parent'].includes(k))return boundedString(x,8192)&&validURL(x);
   if(['start','frame','end','size','offset','duration','width','height','index','cue','quantity'].includes(k))return frameNumber(x);
   if(['plan','actual'].includes(k))return num(x)&&x>=0;
   if(k==='section'&&frameNumber(x))return true;
   if(k==='route')return boundedString(x,128)&&/^[a-z]+(\/[a-z]+)?$/.test(x);
   if(boundedString(x))return true;
   // Packaged guides can carry additional scalar reference columns from the original edition.
   return (num(x)||typeof x==='boolean')&&source.some(o=>typeof o[k]===typeof x)
  })
 }
 function validate(v,restore=false){
  if(!isRecord(v)||v.format!=='lvz.media/1'||!validId(v.id)||!validId(v.edition)||!isRecord(v.brief)||!boundedString(v.brief.title)||!v.brief.title.trim()||!boundedString(v.brief.timebase,64)||!Object.hasOwn(timebases,v.brief.timebase))throw Error('Choose a working guide JSON backup created by this template.');
  if((v.pack!==undefined&&!boundedString(v.pack,256))||(restore&&P&&v.id!==P.id)||(v.pack||'')!==(START?.pack||'')||(v.pack&&v.id!==START.id))throw Error('This belongs to a different project. Use that guide to restore its data, or open a clean template for an independent project.');
  if(v.pack&&immutable.some(k=>v.brief[k]!==START.brief[k]))throw Error('The clocks or cut version differ from this media package.');
  for(let k of Object.keys(v))if(!Object.hasOwn(schema,k)&&!['format','id','edition','pack','privateReview','reviewLabels','brief','events','review','created','updated'].includes(k))throw Error('This backup contains an unknown collection.');
  if([v.created,v.updated].some(x=>x!=null&&!boundedString(x,128)))throw Error('Invalid project date.');
  const fields=new Set([...Object.keys(briefFields),...Object.keys(techFields),'kind',...Object.keys(v.pack?START.brief:{})]);
  if(!validFields(v.brief,fields,v.pack?[START.brief]:[]))throw Error('Invalid brief.');
  const review=v.review;
  if(!isRecord(review)||Object.keys(review).some(k=>!['notes','checks'].includes(k))||!shortList(review.notes)||!isRecord(review.checks)||Object.keys(review.checks).length>30000||Object.entries(review.checks).some(([k,x])=>!safeField(k)||typeof x!=='boolean'))throw Error('Invalid review data.');
  const eventFields=new Set(['title','date','revision']);
  if(!shortList(v.events)||v.events.some(x=>!validFields(x,eventFields)||!boundedString(x.title)))throw Error('Invalid change log.');
  const noteFields=new Set(['at','subject','kind','text']);
  for(let r of review.notes)if(!isRecord(r)||!frameNumber(r.at)||!boundedString(r.text)||Object.entries(r).some(([k,x])=>!noteFields.has(k)||(k!=='at'&&!boundedString(x))))throw Error('Check the imported time notes.');
  for(let k of Object.keys(schema)){
   if(v[k]==null)continue;
   if(!shortList(v[k]))throw Error('Check the size of '+schema[k].title+'.');
   const source=v.pack&&Array.isArray(START[k])?START[k]:[];
   const ids=new Set(),allowed=new Set(['id',...schema[k].keys,...Object.keys(common),'start','size','guide','index','view','cue','route','comparison','submitted','reviewer','deliveredBy','deliveredOn','receipt']);
   for(let original of source)for(let name of Object.keys(original))allowed.add(name);
   for(let r of v[k]){
    if(!validFields(r,allowed,source)||!validId(r.id)||ids.has(r.id)||!boundedString(r.title)||!r.title.trim())throw Error('Check the rows in '+schema[k].title+'.');
    ids.add(r.id);
    if(k==='captions'&&(!boundedString(r.detail)||!frameNumber(r.frame)||!frameNumber(r.end)||r.frame>=r.end))throw Error('Invalid subtitle cue.');
   }
  }
  if(v.pack&&START){v.reviewLabels=structuredClone(START.reviewLabels);v.privateReview=structuredClone(START.privateReview)}
  else{delete v.reviewLabels;delete v.privateReview}
  return fill(v)
 }
 // Keep these four declarations identical to the static shell. Never copy live browser metadata.
 const guideMetadata=`<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; media-src file: blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'; object-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'">`;
 function downloadApp(project,asTemplate=false){
  const q=project?structuredClone(project):null;if(q)q.edition=uid();
  const title=q?q.brief.title+' · Working guide':'New project · LVZ Media';
  const intro='<!doctype html>\n<html lang="en"><head>\n'+guideMetadata+'\n<title>'+e(title)+'</title>'+$('style').outerHTML+'</head><body>'+$('base').outerHTML+document.querySelector('noscript').outerHTML;
  const jsonTag=(id,txt)=>['<script type="application/json" id="'+id+'">',txt,'</scr'+'ipt>'];
  let parts=[intro,...jsonTag('globals',$('globals').textContent)];
  if(q?.pack){if(!LIB||q.pack!==START?.pack)throw Error('A guide with the original media is required to save this version.');parts.push($('room-template').outerHTML,$('room-script').outerHTML,...jsonTag('library',$('library').textContent))}
  parts.push(...jsonTag('project',escJSON(q)),$('application').outerHTML,'</body></html>');
  const name=q?slug(q.brief.title)+(q.brief.revision?' - '+slug(q.brief.revision):'')+' - Working guide.html':'LVZ Media - Project template.html';
  download(parts,name,'text/html;charset=utf-8');
  if(project===P&&!asTemplate)unsent=false;
  toast(asTemplate?'Clean template prepared. No project information included.':'Open the downloaded HTML in a browser. Your original file stays unchanged.',5800);
 }
 function saveMenu(){
  modal('Save & share',`<p class="lede">Your edits stay in this browser. To hand them off, save a working copy and place it in the team’s restricted project folder.</p>
  <div class="menuList">${menuItem('saveGuide','save','Save working copy','A standalone HTML guide with your edits, notes and embedded images. Local videos stay separate.')}
  ${menuItem('backup','doc','Save project data','A JSON backup for this project. Built-in media and any local movie stay in the original guide.')}
  ${menuItem('restore','folder','Restore project data','Preview a compatible backup before applying it here.')}
  ${menuItem('print','print','Print or save a PDF','Choose a brief, call sheet, shot list, check report or the working guide.')}
  ${menuItem('new','plus','Start another project','Create a new working file with its own plan and no material from this one.')}
  ${menuItem('template','copy','Download clean template','Reusable setup, five starter plans and a blank option.')}</div>
  ${tip('One current guide','Name a single editor for the shared copy. Reconcile feedback, check links and update the root directory before replacing it. This file does not post changes to other services.')}`,'','narrow','Local working copy')
 }
 function menuItem(k,ico,t,msg){return action(k,ic(ico,20)+`<span><strong>${e(t)}</strong><small>${e(msg)}</small></span>`+ic('right'),'menuItem')}
 function restoreData(){
  pick('.json,application/json',async file=>{
   if(file.size>maxBackupBytes)throw Error('Choose a JSON backup smaller than 64 MB.');
   let v;try{v=JSON.parse(await file.text())}catch{throw Error('That file is not a valid project backup.')}
   validate(v,true);
   confirmAction('Restore '+v.brief.title+'?',`This backup contains ${v.tasks.length} tasks, ${v.beats.length} storyboard frames and ${v.notes.length+v.review.notes.length} time notes. It was last saved ${stamp(v.updated)}.`,'Restore backup',async()=>{
    if(P){download(escJSON(P),filePrefix()+' - Before restore.json','application/json');undoPoint();v.edition=P.edition}
    else {v.edition=uid();editionNumber++;activeDraft=''}
    P=v;if(room)room.refresh();close();goPage('home');changed('Restored project data');toast('Project data restored. Check the version and attachments before handoff.')
   },P?tip('Protect the current draft','A separate JSON backup of the current data will download before this draft is replaced.'):'')
  })
 }
 function newProject(obj){
  const kind=obj.kind,t=G.starters[kind],empty=kind==='blank',base=G.starters.base;
  let q=fill({format:'lvz.media/1',id:uid(),edition:uid(),pack:'',brief:{...obj,department:obj.department||'',stage:'Planning',privacy:'Production team',revision:obj.revision||'01',width:kind==='design'?0:kind==='social'?1080:1920,height:kind==='design'?0:kind==='social'?1920:1080,offset:0},events:[],review:{notes:[],checks:{}},created:now(),updated:now()});
  const list=name=>empty?[]:[...base[name],...t[name]];
  for(let k of ['tasks','checks','deliverables'])q[k]=list(k).map(x=>({...x,id:uid(),state:k==='tasks'?'To do':'Planned'}));
  q.team=list('roles').map(x=>({...x,id:uid()}));
  q.sections=list('outline').map((x,i)=>({...x,id:uid(),section:i+1}));
  if(!empty){
   q.phases=[['Brief','Define the audience, result and decision maker.'],['Plan','Confirm the people, locations, timing and permissions.'],['Create','Collect the media and check every copy.'],['Edit','Build the sequence or design, check it and prepare a version for review.'],['Review','Record changes and approvals against a specific version.'],['Deliver','Verify the package, confirm access and test the archive.']].map(([title,detail])=>({id:uid(),title,detail,state:'Planned'}));
   q.recovery=archiveStart();
  }
  return q
 }
 const archiveStart=()=>[
  ['Preserve the approved version','Record the project checkpoint, version, date, file list and where the source media lives.'],
  ['Prove the restore','Open an isolated copy without the original working drive. Check required media, graphics, captions, sound and output settings.'],
  ['Confirm the handoff','Keep only current material at the project root. Preserve old versions and update the same directory links. Test access as a recipient.']
 ].map(([title,detail])=>({title,detail,group:'Archive',id:uid(),state:'Planned'}));
 function storageBlock(){
  return `${header('Copies & data','How this guide moves between people.',stack(btn('save','Save & share','save','btn dark')))}
 ${tip(activity||'Local working copy','Edits are stored in this browser when local storage is available. Download the HTML after each handoff. Your old file and live services stay unchanged.',btn('backup','Data backup','save'))}
 <div class="grid two">${[['Working copy','One file contains the guide and its embedded reference images. Open the file in a full browser after download. The movie must be chosen separately. A copied guide can contain names and private notes. Check access each time.'],['One editor at a time','Agree on a keeper for the shared guide. Share a version for feedback, collect time notes and reconcile them before replacing the current file. Independent downloads do not merge.'],['JSON backup','Restore data to the same project. Built-in review frames stay with the matching original HTML. A clean template can open a backup created by a standalone project.'],['Local privacy','Use a trusted profile. Browser data can persist on the device. Files are ordinary documents, so restrict permission on downloaded copies as well as the Drive folder.'],['LVZ Media','Use the project’s tasks for assignments, Visuals & Assets for the plan, Updates for discussion and Setup for membership. Record exact guide and spreadsheet links in Directory.'],['Project identity','Keep one current working copy and mark older ones as Archive. A new project starts empty of prior team names, media, approvals and links.']].map(([t,d])=>`<article class="card">${label(t)}${p(d)}</article>`).join('')}</div>
 ${stack(btn('saveGuide','Working copy','save'),btn('restore','Restore JSON','folder'),btn('new','New project','add'),btn('template','Clean template','copy'))}
 <div class="footnote">Local project ID &nbsp; <code>${e(P.id)}</code></div>`
 }
