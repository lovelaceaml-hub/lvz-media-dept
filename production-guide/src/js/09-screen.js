let earlierNotes=[],localMedia=null,localObject=null,selectedVersion='',pendingFrame=null,genericTitle='',roomMode='study',indexCache=null;
 function initScreen(){
  let shell=$('screen');
  if(!$('studioMovie'))shell.innerHTML=`<div class="wrap" id="screenTop"></div><div class="wrap" id="studioMovie"></div><div id="reviewDock"></div>`;
  let x=$('studioMovie'),dock=$('reviewDock');
  const hasMovie=!!P.privateReview?.main;
  if(!D)roomMode='movie';
  if(D&&!room){
   room=window.activateReview(dock,D,{
    get:()=>P.review,
    set:q=>{undoPoint();P.review=q;changed('Updated screening notes and checks',false)},
    focus:on=>{document.body.classList.toggle('inroom',on)}
   })
  }
  $('screenTop').innerHTML=D?`<div class="reviewSwitch"><div class="switcher">${action('mode:study','Compare frames','',`aria-pressed="${roomMode==='study'}"`)}${action('mode:movie','Watch a cut','',`aria-pressed="${roomMode==='movie'}"`)}</div><div>${hasMovie?url(P.privateReview.main,'Watch '+b().revision+' on Drive','textbtn'):go('delivery/deliverables','Check review exports '+ic('right',15),'textbtn')} ${btn('go:updates/notes','All notes','note','textbtn')}</div></div>`:'';
  dock.hidden=roomMode!=='study';x.hidden=roomMode!=='movie';if(!x.hidden)moviePage()
 }
 function moviePage(){
  const x=$('studioMovie'),q=b(),cover=src(q.picture);if(!viewer){
   x.innerHTML=`<div class="heading"><div><h2>Screening room</h2><p class="desc">Choose a local movie. The player keeps the file on this device.</p></div>${stack(btn('pickmovie','Choose movie','folder','btn dark'),btn('go:updates/notes','Review notes','note'))}</div>
   <div class="movieShell"><div class="movieLeft"><div class="movieWell"><video id="localMovie" playsinline preload="metadata" controls aria-label="Local movie"></video><div id="localCover">${cover?still(q.picture,q.title):cropMark}${btn('pickmovie','Choose a local movie','play','btn ivory large')}</div></div>
   <div class="movieTools"><div><time id="movieNow">00:00.000</time><code id="movieTC"></code></div>${stack(icon('step:-1','back','Step back one frame'),icon('step:1','right','Step forward one frame'),btn('movieNote','Note','add','btn ivory'))}</div></div>
   <div class="movieRight"><div>${label('Playback reference')}<h3 id="movieName">No movie selected</h3>${p('Set the version before adding notes. The local file will stay outside the working copy.')}</div><label>Version<input type="text" maxlength="100" id="movieVersion" value="${e(q.revision||'')}"></label>
   <form id="jumpForm"><label for="movieSeek">Find a time or frame</label><div><input id="movieSeek" autocomplete="off" placeholder="0:30.000 or 900"><button class="btn ivory">Go</button></div></form><p id="movieSignal" role="status"></p></div></div>
   <div id="moviePoints"></div>`;
   viewer=$('localMovie');viewer.addEventListener('timeupdate',tickMovie);viewer.addEventListener('seeked',tickMovie);
   viewer.addEventListener('loadedmetadata',()=>{if(!Number.isFinite(viewer.duration)||!viewer.duration)return;
    $('localCover').hidden=true;$('movieName').textContent=genericTitle;
    const warn=[];if(b().duration&&Math.abs(viewer.duration-b().duration/fps())>.35)warn.push('Runtime differs from the master.');if(b().width&&viewer.videoWidth&&viewer.videoWidth!==+b().width)warn.push('Different resolution.');
    $('movieSignal').textContent=[tm(Math.round(viewer.duration*fps())),viewer.videoWidth?viewer.videoWidth+' × '+viewer.videoHeight:'Audio only',...warn].join(' · ');
    if(pendingFrame!=null)seekMovie(pendingFrame);tickMovie()
   });
   viewer.addEventListener('error',()=>{$('movieSignal').textContent='This browser could not play the file. Use a supported local movie.';$('localCover').hidden=false});
   $('jumpForm').onsubmit=safe(event=>{event.preventDefault();let f=clockIn($('movieSeek').value.trim());if(num(f))seekMovie(f)});
   tickMovie()
  }
  moviePoints()
 }
 function tickMovie(){if(!viewer)return;let f=Math.max(0,Math.floor((viewer.currentTime||0)*fps()+.001));$('movieNow').textContent=tm(f);$('movieTC').textContent=isStill()?'':tc(f)+' · f'+f}
 function moviePoints(){
  let rows=P.beats.some(a=>num(a.frame))?P.beats:P.sections.filter(v=>num(v.start)),data=P.privateReview?.movies||[];
  $('moviePoints').innerHTML=(data.length?`${header('Review movies','Open the exact version on Drive or download it for time notes.')}<div class="linklist">${data.map(q=>`<article class="testrow"><code>${e(q.number)}</code><div>${url(q.url,q.title,'filetitle')}${p(q.detail,'muted')}</div>${label(q.revision)}</article>`).join('')}</div>`:'')+header('Review points','Choose a moment or save a note while the film is paused.',stack(btn('edit:beats','Add a moment','add')))+
  (rows.length?`<div class="links">${rows.filter(x=>num(frameOf(x))).map(x=>action('localSeek:'+frameOf(x),`<time>${tm(frameOf(x))}</time><b>${e(x.title)}</b><span>${e(x.watch||x.detail||'')}</span>`,'capLine')).join('')}</div>`:empty('Add a few checkpoints','Give a storyboard frame a time to see it here.',btn('go:visuals/beats','Storyboard','grid')))
 }
 function chooseMovie(){pick('video/*,audio/*,.mov,.mp4,.m4v',file=>{viewer.pause();if(localObject)URL.revokeObjectURL(localObject);localObject=URL.createObjectURL(file);genericTitle=file.name;viewer.src=localObject;viewer.load()})}
 function seekMovie(f){
  if(!viewer||!viewer.src){pendingFrame=f;chooseMovie();return}
  if(!Number.isFinite(viewer.duration)){pendingFrame=f;return}
  pendingFrame=null;viewer.pause();
  if(f<0||f/fps()>=viewer.duration){toast('That point is outside the selected movie.');return}
  viewer.currentTime=(f+.05)/fps();viewer.scrollIntoView({block:'center'})
 }
 function mainNote(){
  viewer.pause();const r=$('movieVersion').value.trim();if(!r){$('movieVersion').focus();return toast('Set the movie version first.')}
  let f=Math.floor((viewer.currentTime||0)*fps()+.001);
  editor('notes','',{title:'Review at '+tm(f),group:'Screening',frame:f,revision:r})
 }
 function openScreen(k='',idx,params={}){
  if(D){roomMode='study';if(viewer)viewer.pause()}
  goPage('screen',{screenNav:true});if(D)room.open(k,idx,params);
  else if(num(params.frame))seekMovie(params.frame)
 }
 function noteAt(f,title){
  if(D)openScreen('',null,{note:true,frame:f,text:title});else editor('notes','',{title,frame:f,revision:b().revision})
 }
 function reviewNotes(){return P.review.notes.map((r,i)=>({id:'r'+i,title:r.subject||'Screening',frame:r.at,group:r.kind,detail:r.text,revision:b().playback||b().revision}))}
 function notePage(){
  const list=reviewNotes(),rows=P.notes;
  return header('Frame notes','Keep a note with its movie version and time. Turn any change into a task.',stack(btn('allNotes','Notes CSV','save'),btn('edit:notes','Add note','add','btn dark')))+
   (D&&earlierNotes.length?tip('Earlier review notes',earlierNotes.length+' notes from '+b().playback+' are available in this browser. These stay separate until you choose to import them.',btn('earlierNotes','Import notes','add','btn')):'')+
   (list.length?`<section>${label('Screening room   /   '+b().playback)}<div class="records">${list.map((q,i)=>`<article class="testrow">${btn('seek:'+q.frame,tm(q.frame),'play','textbtn')}<div>${label(q.group)}<h3>${e(q.title)}</h3>${p(q.detail)}</div>${btn('quicktask:review:'+i,'Make task','add')}</article>`).join('')}</div></section>`:'')+
   `${D?tip('Review notes stay in the guide','The original player retains its CSV export and checks. Notes on a different version are kept below.',btn('go:screen','Screening room','film','textbtn')):''}${filterBar('notes',rows)}<div id="rowResults"></div>`
 }
 function findAll(){
  let index=[];const add=(title,tag,txt,act,other='')=>index.push({title,tag,txt,act,needle:clean([title,tag,txt,other].join(' '))});
  Object.entries(tabs).forEach(([k,t])=>{add(t,'Navigation','','go:'+k);for(let [id,n]of Object.entries(areas[k]||{}))add(n,t,'','go:'+k+'/'+id)});
  for(let k of Object.keys(schema)){
   for(let q of P[k])add(q.title,schema[k].title,[num(frameOf(q))?tm(frameOf(q)):'',q.credit||category(q),q.detail||q.note||q.intention||''].filter(Boolean).join(' · '),'inspect:'+k+':'+q.id,strings(q))
  }
  G.handbook.forEach((q,i)=>add(q.title,'How we work',q.detail,'manual:'+i,q.steps.join(' ')));
  if(D){
   D.cues.forEach(q=>add(q.words,'Cue '+q.n,tm(q.f)+' · '+q.role+' · Section '+q.section,'cue:'+q.n,tc(q.f)+' '+tc(q.f,true)));
   for(let [view,items,tag]of [['shade',D.study,'Backdrop'],['joins',D.transitions,'Transition'],['walls',D.walls,'Edge'],['looks',D.looks,'Color']])items.forEach((q,i)=>add((q.id||'K'+pad(q.number))+' · '+(q.label||q.change||[q.from_clip,q.to_clip].join(' → ')),tag,tm(q.f??q.frame)+' · '+(q.watch||q.why||q.source||''),'room:'+view+':'+i));
   for(let q of A.rows)add(q.name,'Media · '+q.state,[q.type,q.section,tm(q.frame)].join(' · '),'receipt:'+q.id,[q.id,q.mediaId,q.detail].join(' '));
   reviewNotes().forEach(q=>add(q.title,'Review notes',q.detail,'go:updates/notes'))
  }
  return index
 }
 function search(){
  const idx=findAll();
  modal('Find in this project',`<label class="searchBox">${ic('search',20)}<input type="search" id="find" autofocus autocomplete="off" aria-label="Search all project records" placeholder="A name, shot, word, task or time…"></label><div id="hitList"></div>`,'','narrow searchModal',idx.length.toLocaleString()+' entries');
  const refresh=()=>{
   let q=clean($('find').value),words=q.split(/\s+/).filter(Boolean);
   let res=q?idx.filter(z=>words.every(s=>z.needle.includes(s))).sort((x,y)=>(Number(clean(y.title).startsWith(q))-Number(clean(x.title).startsWith(q)))||Number(clean(y.tag)===q)-Number(clean(x.tag)===q)):idx.filter(z=>['go:tasks','go:visuals/beats','go:setup/book','go:screen','go:files/links','go:delivery/signoff','go:production/schedule'].includes(z.act));
   let clock='';if(/^\d{1,3}:[0-5]\d(?:\.\d+)?$/.test(q)){let f=clockIn(q);if(!b().duration||f<b().duration)clock=action('seek:'+f,ic('play')+`<div><b>Find ${tm(f)} in ${e(b().playback||'the movie')}</b><small>${tc(f)}</small></div>`,'hit')}
   $('hitList').innerHTML=label(q?`${res.length} matches`:'Jump to')+clock+res.slice(0,65).map(z=>action(z.act,ic('right',17)+`<div><b>${e(z.title.slice(0,125))}</b><small>${meta(z.tag,z.txt.slice(0,130))}</small></div>`,'hit')).join('')+(!res.length&&!clock?p('No matches. Try a shorter phrase.','muted'):res.length>65?p('Showing the first 65. Narrow your search for more specific results.','footnote'):'')
  };
  $('find').oninput=refresh;$('find').onkeydown=ev=>{if(ev.key==='Enter')$('hitList').querySelector('button')?.click()};refresh()
 }
