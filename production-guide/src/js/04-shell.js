const masthead=()=>`<div class="bar wrap">${action(P?'go:home':'intro',heart+`<strong>LVZ</strong><span>Media Department</span>`,'brand')}${P?`<span class="barRule"></span><span class="smalltag code">${e(b().code||b().revision)}</span><div class="rightSide">${action('search',ic('search')+'<span>Find in guide</span><kbd>⌘ K</kbd>','quickfind','aria-label="Search the guide"')}${action('go:setup/storage',`<i></i><span id="svlabel">${e(activity||'Local copy')}</span>`,'saved','id="svbtn" aria-label="Local save status"')}<span class="barRule"></span>${action('undo',ic('back'),'ico undobtn',`title="Undo last change" aria-label="Undo last change" id="undoButton" ${undoStore.length?'':'disabled'}`)}${btn('new','New project','add','btn lite newbtn')}${btn('save','Save & share','save','btn dark savebtn')}</div>`:`<div class="rightSide">${action('restore',ic('folder')+'<span>Open backup</span>','btn lite')}${btn('help','How it works','book','btn')}</div>`}</div>
 ${!P?'':`<div class="primary"><nav class="wrap" id="nav" aria-label="Project">${Object.entries(tabs).map(([a,t])=>action('go:'+a,(a==='screen'?ic('film',16):'')+t,'navitem',a===page?'aria-current="page"':'')).join('')}</nav></div>`}`;
 function setTitle(){
  let prefix=P?(b().title+' · '+tabs[page]):'New project';document.title=prefix+' · LVZ Media';
  $('top').innerHTML=masthead();$('top').classList.toggle('clean',!P);if(P&&['Draft conflict','Save a copy'].includes(activity))setSave(activity);
  $('foot').innerHTML=`<span>${ic('lock',14)} ${e(b().privacy||'Private working copy')} <i>·</i> ${e(b().revision||'LVZ Media')}</span><span>${P?btn('go:setup/book','How we work','book','textbtn'):''}${btn('template','Clean template','copy','textbtn')}${P?btn('print','Print','print','textbtn'):''}</span>`
 }
 function nav2(tab){
  const collection=areas[tab];if(!collection)return '';
  return `<nav class="secondary" aria-label="${e(tabs[tab])}">${Object.entries(collection).map(([k,t])=>action('go:'+tab+'/'+k,e(t),'subitem',k===sub?'aria-current="page"':'')).join('')}</nav>`
 }
 function goPage(dest,opts={}){
  if(!P)return;let [t,s]=String(dest).split('/');if(!Object.hasOwn(tabs,t))t='home';
  const area=areas[t];s=area?(Object.hasOwn(area,s)?s:Object.keys(area)[0]):'';
  if(t==='screen'&&D&&dest.includes('/')){roomMode='study';if(viewer)viewer.pause()}
  if(room&&t!=='screen')room.stop();if(viewer&&t!=='screen')viewer.pause();
  if($('modal').open)close();page=t;sub=s;atPage=1;focusId='';filter={};if(t==='tasks'&&opts.filter)filter={...opts.filter};
  if(!opts.fromUrl){let hash='#/'+t+(s?'/'+s:'');if(location.hash!==hash){try{history.pushState(null,'',hash)}catch{}}}
  draw();window.scrollTo({top:0,behavior:'instant'});
  if(!opts.screenNav&&t==='screen'&&dest.includes('/'))room?.open(dest.split('/')[1]);
  if(opts.id)inspect(opts.k||sub,opts.id)
 }
 function draw(){
  setTitle();let pg=$('page'),sc=$('screen');let homeScreen=P&&page==='screen';pg.hidden=homeScreen;sc.hidden=!homeScreen;
  if(!P){pg.innerHTML=wizard(false);wireWizard();return}
  if(homeScreen){
   pg.innerHTML='';initScreen()
  }else{
   let body=page==='home'?home():page==='tasks'&&sub==='tasks'?tasksView():page==='visuals'&&sub==='plan'?planView():page==='setup'&&sub==='book'?handbook():page==='setup'&&sub==='storage'?storageBlock():['brief','technical'].includes(sub)?briefPage(sub):sub==='events'?logPage():sub==='receipts'&&A?receiptView():sub==='notes'?notePage():collectionView(sub);
   pg.innerHTML=nav2(page)+`<div class="path ${page}" id="current">${body}</div>`;
  }
  if($('rowResults'))refreshResults();for(let nav of $$('#nav,.secondary')){let item=nav.querySelector('[aria-current]');if(item){let rect=item.getBoundingClientRect(),x=nav.getBoundingClientRect();if(rect.right>x.right||rect.left<x.left)nav.scrollLeft+=rect.left-x.left-22}}
 }
 const cropMark=`<svg class="coverArt" width="900" height="510" viewBox="0 0 900 510" role="img" aria-label="A viewfinder framing a sunrise above rolling hills" preserveAspectRatio="xMidYMid slice">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#213c52"/><stop offset=".54" stop-color="#9b766e"/><stop offset="1" stop-color="#f6b576"/></linearGradient><linearGradient id="land" x2=".85" y2=".35"><stop stop-color="#4e6875"/><stop offset="1" stop-color="#283d4a"/></linearGradient><linearGradient id="sun" x2="0" y2="1"><stop stop-color="#ffebc0"/><stop offset="1" stop-color="#f4c08c"/></linearGradient></defs>
 <rect width="900" height="510" fill="url(#sky)"/><circle cx="583" cy="224" r="86" fill="url(#sun)"/>
 <g stroke="#fff4cf" opacity=".32" fill="none"><circle cx="583" cy="224" r="106"/><circle cx="583" cy="224" r="128"/><circle cx="583" cy="224" r="159"/></g>
 <path fill="#c29380" d="M0 336 182 185 248 230 378 173 412 191 471 178 539 250 593 250 710 196 747 212 900 141V510H0Z"/>
 <path fill="#9d7771" d="M0 194 86 227 133 202 203 235 303 217 415 283 506 241 654 277 803 192 900 221V510H0Z"/>
 <path fill="#755d61" d="M0 350 124 277 166 268 250 226 311 271 370 259 479 305 629 239 661 246 822 157 900 215V510H0Z"/>
 <path fill="url(#land)" d="M0 180 171 263 239 251 347 313 493 343 570 328 731 286 825 237 900 230V510H0Z"/>
 <path fill="#1b3442" d="M0 227Q146 255 272 343T595 366Q725 311 900 280V510H0Z"/>
 <path fill="#102332" d="M0 312Q197 389 357 406T768 359L900 306V510H0Z"/>
 <g stroke="#f8e4c6" opacity=".69" stroke-width="2" fill="none"><path d="M43 83V43H87m726 0h44v40m0 344v40h-44M87 467H43v-40"/><path d="M439 255h22m-11-11v22" opacity=".6"/></g>
 </svg>`;
 function wizard(inModal=false){
  const forms=`<form id="wizard" data-create="${inModal?'file':'here'}">
  <div class="field big"><label for="pn">Project name</label><input id="pn" name="title" placeholder="Name your production" required maxlength="110" autocomplete="off"></div>
  <fieldset class="presets"><legend>Choose a starting plan</legend><div class="presetGrid">${Object.entries(G.starters).filter(([k])=>k!=='base').map(([k,o],i)=>`<label class="preset"><input type="radio" name="kind" value="${k}" ${i===0?'checked':''}><span>${e(o.title)}</span></label>`).join('')}</div></fieldset>
  <div id="starterInfo" class="starterInfo"></div>
  <div class="fields"><div class="field"><label for="prate">Frame rate</label><select id="prate" name="timebase">${makeOpt(Object.keys(timebases),'29.97 DF')}</select></div><div class="field"><label for="code">Code <small>Optional</small></label><input id="code" name="code" placeholder="Project initials" maxlength="32"></div>
  <div class="field"><label for="event">Event or shoot date <small>Optional</small></label><input type="date" name="date" id="event"></div><div class="field"><label for="dd">Delivery date <small>Optional</small></label><input type="date" name="due" id="dd"></div></div>
  <div class="actions wizardEnd"><button class="btn dark large" type="submit">${inModal?'Download new guide':'Create project'}${ic('right')}</button>${inModal?btn('template','Or save a clean template','copy','textbtn'):recent?btn('resume','Reopen local draft','folder','textbtn'):''}</div>
  <p class="footnote">${inModal?'Your current project stays open. The new file starts with no previous media, notes, people, links or decisions.':'This guide works locally. No account is required. Save a working copy to keep or share the project.'}</p></form>`;
  if(inModal)return forms;
  return `<section class="welcome"><div class="welcomeSide"><div class="art">${cropMark}</div><div class="preface">${label('Production guide   /   New project')}<h1>From the first idea<br>to the final frame.</h1><p>Plan the story, assign the work and review each cut in one place. Keep the next handoff clear for everyone on the team.</p></div></div><div class="welcomeMain"><div class="kicker">${label('LVZ Media')}${pill('New project')}</div><h2>Start a project</h2>${forms}</div></section>
  <section class="afterWelcome"><div>${label('01   /   Prepare')}<h3>Plan the day</h3><p>Brief, crew, schedule, equipment and permissions.</p></div><div>${label('02   /   Create')}<h3>Build the story</h3><p>Outline, script, storyboard, image comparisons and time notes.</p></div><div>${label('03   /   Deliver')}<h3>Close the loop</h3><p>Review each version, check the handoff and prove the archive.</p></div></section>`
 }
 function wireWizard(){
  let f=$('wizard');if(!f)return;
  const update=()=>{let k=f.elements.kind.value,p=G.starters[k];$('starterInfo').innerHTML=p.detail?`${p.tasks.length?`<strong>${G.starters.base.tasks.length+p.tasks.length} tasks · ${G.starters.base.checks.length+p.checks.length} checks · ${p.deliverables.length+G.starters.base.deliverables.length} outputs</strong> `:''}${e(p.detail)}`:'';if(k==='design')$('prate').value='Still images';else if($('prate').value==='Still images')$('prate').value=k==='film'?'24':k==='social'?'30':'29.97 DF'};
  $$('input[name=kind]',f).forEach(n=>n.onchange=update);update();
  f.onsubmit=safe(async ev=>{ev.preventDefault();const obj=Object.fromEntries(new FormData(f));obj.title=obj.title.trim();if(!obj.title){$('pn').focus();return toast('Add a project name.')}
   const q=newProject({...obj,zone:Intl.DateTimeFormat().resolvedOptions().timeZone||''});
   if(f.dataset.create==='file'){close();downloadApp(q);return}
   P=q;editionNumber++;activeDraft='';started=true;sessionChanged=true;dirty=true;unsent=true;flush();goPage('home');toast('Guide created. Edit the brief or assign the first task, then save your own copy.')
  })
 }
 function newWizard(){modal('Start a new project',wizard(true),'','narrow','Clean working guide');wireWizard();$('pn').focus()}
 function handbook(){
  return `${header('How we work','Ten short guides for the person taking the next step. Open one for the actions and a way to confirm it worked.',stack(btn('print','Print','print'),btn('template','Clean template','copy')))}
  <div class="manual">${G.handbook.map((o,i)=>`<details ${i===0?'open':''}><summary><span>${pad(i+1)}</span><div>${label(o.group)}<h3>${e(o.title)}</h3></div>${ic('down')}</summary><div>${p(o.detail)}<ol>${o.steps.map(x=>`<li>${e(x)}</li>`).join('')}</ol>${tip('How to verify',o.proof)}</div></details>`).join('')}</div>`
 }
