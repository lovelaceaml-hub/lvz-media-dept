// Keep these routines independent of the form state and the serialized project.
const lvzPaperTypes=[
 ['brief','Project brief','Purpose, audience, scope, key dates and delivery.','doc'],
 ['call','Call sheet','Local times, meeting points, instructions and team contacts.','calendar'],
 ['shots','Shot list','Numbered setups, framing, owners and continuity notes.','film'],
 ['storyboard','Storyboard','Numbered 16:9 frames with action, time and review cues.','grid'],
 ['tasks','Task list','Assignments, deadlines, priorities and dependencies.','list'],
 ['delivery','Delivery report','Outputs, version decisions, picture, sound, playback and recovery.','check'],
 ['full','Full working guide','A reading copy from the brief to handoff. Includes selected stills and record summaries.','book']
];
function printMenu(){
  const options=lvzPaperTypes.map(([k,title,description,symbol])=>action('paper:'+k,
    ic(symbol,20)+`<span><strong>${e(title)}</strong><small>${e(description)}</small></span>`+ic('right'),'menuItem')).join('');
  modal('Print or save a PDF',header(String(b().title||'Untitled project').slice(0,120),
    'Choose a packet, then select a printer or Save as PDF in the print dialog.','',b().revision||'Working copy')+
    `<div class="menuList">${options}</div>`+
    p('Call sheets can include personal contact details. Share each copy only with its intended readers.','desc'),
    '','narrow','LVZ Media');
}
const lvzPaperBody=(kind)=>{
  const type=lvzPaperTypes.find(x=>x[0]===kind);
  if(!type)throw Error('Choose a print packet from the list.');
  const project=P||{},brief=b(),all=kind==='full';
  const get=k=>Array.isArray(project[k])?project[k]:[];
  const shortList=all?48:300;
  let seq=0,left=all?340:300,budget=260000,shortened=false,imageSpace=24*1024*1024,missed=0;
  const limited=[];
  const filled=x=>x!==undefined&&x!==null&&String(x).trim()!=='';
  const safe=(s,max=4800)=>{
    const str=String(s??'');
    if(str.length<=max)return e(str);
    shortened=true;
    return e(str.slice(0,max))+'…';
  };
  const asDate=s=>filled(s)?dt(String(s)):'';
  const when=r=>[asDate(r.date),r.until&&!r.time?'Until '+r.until:[r.time,r.until].filter(filled).join(' – ')].filter(Boolean).join(' · ');
  const mark=(r,record=false)=>{
    const f=frameOf(r);
    if(isStill()||!num(f))return '';
    const end=num(r.end)&&r.end>f?' – '+tm(r.end):'';
    return tm(f)+end+(record?' · TC '+tc(f):'');
  };
  const tagged=(l,v)=>filled(v)?l+' '+v:'';
  const small=(...a)=>a.filter(filled).map(x=>safe(x,560)).join(' <span class="lp-dot">·</span> ');
  const field=(name,value)=>filled(value)?`<p class="lp-value">${name?`<b>${e(name)}</b>`:''}${safe(value)}</p>`:'';
  const fields=rows=>rows.map(([a,v])=>field(a,v)).join('');
  const strip=(...items)=>{const t=small(...items);return t?`<p class="lp-meta">${t}</p>`:''};
  const place=(r)=>filled(r.section)&&Number(r.section)>0?'Section '+pad(r.section):'';
  const chunk=(name,html,help='')=>!html?'':`<section class="lp-section"><div class="lp-heading"><h2><span>${pad(++seq)}</span>${e(name)}</h2>${help?`<p>${safe(help)}</p>`:''}</div>${html}</section>`;
  const note=(s,lines=0)=>`<div class="lp-note"><p>${e(s)}</p>${'<div class="lp-rule"></div>'.repeat(lines)}</div>`;
  const fillin=(labels,n=2)=>`<div class="lp-fill">${labels.map(l=>`<div><b>${e(l)}</b>${'<div class="lp-rule"></div>'.repeat(n)}</div>`).join('')}</div>`;
  const stats=items=>`<div class="lp-facts">${items.filter(x=>filled(x[1])).map(([label,t])=>`<div><b>${e(label)}</b><p>${safe(t,600)}</p></div>`).join('')}</div>`;
  const status=(value)=>filled(value)?`<span class="lp-state">${safe(value,100)}</span>`:'';
  const images=(r)=>{
    if(!r.picture)return '';
    let image='';
    try{image=src(r.picture)}catch{}
    if(!image||image.length>Math.min(imageSpace,4*1024*1024)||!checkImg(image)){
      missed++;return '';
    }
    imageSpace-=image.length;
    return `<img src="${e(image)}" alt="${safe(r.title,160)}" loading="eager" decoding="sync">`;
  };
  const list=(key,title,render,opts={})=>{
    const items=opts.rows||get(key), output=[];
    if(!items.length)return opts.blank?chunk(title,opts.blank,opts.help):'';
    const limit=Math.min(items.length,opts.limit??shortList,left);
    for(let i=0;i<limit&&budget>0;i++){
      const markup=render(items[i],i);
      budget-=markup.length;
      output.push(markup);
      left--;
    }
    if(output.length<items.length)limited.push([title,output.length,items.length]);
    return chunk(title,output.join(''),opts.help);
  };
  const rowhead=(r,number,state=r.state)=>`<div class="lp-rowhead"><span class="lp-no">${e(number)}</span><h3>${safe(r.title||'Untitled item',700)}</h3>${status(state)}</div>`;
  const line=(r,i,metaText,details,prefix='',state=r.state)=>{
    const slice=rowhead(r,prefix+pad(i+1),state)+metaText+fields(details);
    return `<article class="lp-entry${slice.length>1250||slice.split('\n').length>12?' lp-flow':''}">${slice}</article>`;
  };
  const standard=(r,i)=>line(r,i,strip(r.group||r.category,place(r),r.revision,tagged('Owner',r.owner),
    tagged('Due',asDate(r.due)),when(r),r.time?r.ref:'',mark(r)),[
    ['',r.detail],['Reason',r.reason],['Evidence',r.evidence],['Watch',r.watch],['Next',r.next]
  ]);
  const summary=(items)=>{
    const counts=new Map();
    for(const r of items){const k=String(r.state||'Unspecified').slice(0,60);counts.set(k,(counts.get(k)||0)+1)}
    const bits=Array.from(counts).slice(0,9).map(([name,n])=>n+' '+name);
    if(counts.size>9)bits.push((counts.size-9)+' more states');
    return bits.join(' · ');
  };
  const printed=asDate(refreshNow()||new Date().toISOString().slice(0,10));
  const masthead=`<div class="lp-cover">
    <div class="lp-mast"><b>LVZ Media</b><span>${e(type[1])}</span><span>Printed ${e(printed)}</span></div>
    <h1>${safe(brief.title||'Untitled project',520)}</h1>
    ${brief.subtitle?`<p class="lp-deck">${safe(brief.subtitle,600)}</p>`:''}
    <div class="lp-version">${small(brief.code&&brief.code!==brief.revision?brief.code:'',brief.revision?'Revision '+brief.revision:'Revision not set',brief.stage,brief.privacy||'Access not specified')}</div>
  </div>`;
  const briefCopy=()=>{
    const description=fields([['Purpose',brief.purpose],['Audience',brief.audience],['Story',brief.story],
      ['Tone',brief.tone],['Direction',brief.direction],['Scope',brief.scope],['Delivery',brief.products]]);
    const facts=[['Production',brief.department],['Project lead',brief.lead],['Location',brief.place],
      ['Event or shoot',asDate(brief.date)],['Delivery',[asDate(brief.due),brief.time,brief.due&&brief.time?brief.zone:''].filter(filled).join(' ')],['Languages',brief.language]];
    const body=(brief.tagline?`<p class="lp-quote">${safe(brief.tagline,650)}</p>`:'')+
      (facts.some(x=>filled(x[1]))?stats(facts):'')+(description||fillin(['Purpose and audience','Scope and delivery']));
    return chunk('Creative brief',body);
  };
  const editSettings=()=>{
    const intro=[['Editing project',brief.workspace],['Current timeline',brief.timeline],['Playback version',brief.playback],
      ['Format',brief.format],['Sound',brief.sound],['Ownership',brief.coordination],['Media and backup',brief.storage]];
    const tech=[brief.width&&brief.height?brief.width+' × '+brief.height:'',brief.timebase,
      num(brief.duration)&&!isStill()?tm(brief.duration):''];
    return chunk('Edit settings',strip(...tech)+fields(intro));
  };
  const crew=(contacts=false)=>list('team',contacts?'Crew and contacts':'People and roles',(r,i)=>line(r,i,
    strip(r.group,tagged('Assigned to',r.owner),tagged('Backup',r.backup),contacts?r.contact:''),[['',r.detail]]),
    {blank:contacts?fillin(['Role and name','Contact and backup'],1):''});
  const calls=(contacts=false)=>{
    const order=r=>String(r.date||brief.date||'9999-99-99')+'T'+(r.time||'99:99');
    const rows=get('schedule').slice().sort((a,b)=>order(a).localeCompare(order(b)));
    const facts=[['Event date',asDate(brief.date)],['Meeting point',brief.place],['Project lead',brief.lead]];
    const heading=contacts&&facts.some(x=>filled(x[1]))?stats(facts):'';
    return heading+list('schedule','Call times',(r,i)=>line(r,i,
      strip(r.group,r.location,tagged('Lead',r.owner),contacts?r.contact:''),[['',r.detail],['Backup plan',r.next]],
      '',when(r)||'Time not set'),{rows,help:brief.zone?'Local times in '+brief.zone:'Time zone not set',
      blank:contacts?fillin(['Arrival and meeting point','Setup and rehearsal','Recording and wrap','Backup plan']):''});
  };
  const shots=(optional=false)=>{
    const planned=get('beats').length?'beats':'sections';
    if(!get('shots').length&&!optional&&get(planned).length){
      return list(planned,'Planning references',(r,i)=>line(r,i,strip(r.group,place(r),mark(r,true)),
        [['',r.detail||r.intention],['Watch',r.watch]],'R',''),{
        help:'No camera setups recorded. Use these '+(planned==='beats'?'storyboard moments':'outline sections')+' to plan coverage.'})+
        chunk('Setup notes',fillin(['Camera and owner','Action, movement and sound'],2));
    }
    return list('shots','Shot list',(r,i)=>line(r,i,
    strip(r.group,place(r),r.location,r.role,tagged('Owner',r.owner),r.priority,mark(r,true)),
    [['',r.detail],['Continuity',r.next]],'S'),{blank:optional?'':fillin(['01    Setup, camera and owner','Action, framing and sound','02    Setup, camera and owner','Action, framing and sound'],3)});
  };
  const board=()=>{
    const rows=get('beats').length?get('beats'):get('shots').length?get('shots'):get('sections');
    const cards=[],limit=Math.min(rows.length,120);
    let pair=[];
    const finish=()=>{if(pair.length)cards.push(`<div class="lp-pair">${pair.join('')}</div>`);pair=[]};
    for(let i=0;i<(rows.length?limit:4);i++){
      const item=rows[i]||{},img=images(item),number=pad(i+1);
      const desc=fields([['',item.detail||item.intention],['Watch',item.watch||item.next]]);
      const top=`<div class="lp-cardhead"><b>${number}</b><span>${small(place(item),mark(item))}</span></div>`;
      const words=`<h3>${safe(item.title||'Scene',500)}</h3>${strip(item.group)}${desc||'<div class="lp-rule"></div><div class="lp-rule"></div>'}`;
      const long=words.length>660||words.split('\n').length>6;
      const card=`<article class="lp-card${long?' lp-long':''}">${top}<div class="lp-photo">${img||'<span>Sketch or paste a frame</span>'}</div>${words}</article>`;
      if(long){finish();cards.push(card)}else{pair.push(card);if(pair.length===2)finish()}
    }
    finish();
    if(rows.length>limit)limited.push(['Storyboard',limit,rows.length]);
    const help=get('beats').length?'Story order'+(isStill()?'':'. Times run from the start of the edit.'):
      rows.length?'Built from the '+(get('shots').length?'shot list.':'outline.'):'Use these frames to map the action and note what the viewer should notice.';
    return chunk('Storyboard frames',cards.join(''),help);
  };
  const taskNames=new Map(get('tasks').map(r=>[r.id,r.title]));
  const tasks=()=>{
    const items=get('tasks');
    return list('tasks','Task list',(r,i)=>{
      const ids=String(r.depends||'').split(',').filter(Boolean);
      const refs=ids.slice(0,12).map(id=>String(taskNames.get(id)||'Missing task').slice(0,180)).join(' · ')+(ids.length>12?' and '+(ids.length-12)+' more':'');
      return line(r,i,strip(r.group,r.priority,tagged('Owner',r.owner||r.role),tagged('Backup',r.backup),
        tagged('Due',asDate(r.due)),r.revision,mark(r)),[['',r.detail],['Depends on',refs],['Handoff',r.next]],'',r.state||'Status not set');
    },{help:summary(items),blank:fillin(['Task and priority','Owner and deadline','Prerequisites and handoff'],2)});
  };
  const outputs=(compact=false)=>list('deliverables',compact?'Expected outputs':'Delivery list',(r,i)=>line(r,i,
    strip(r.group,tagged('Version',r.revision),tagged('Owner',r.owner),tagged('Due',asDate(r.due))),
    compact?[['',r.spec||r.detail]]:[['',r.detail],['Specification',r.spec],['Next',r.next]]),
    {blank:compact?'':fillin(['Item, version and destination','Specification and verification'],1)});
  const reviewReference=s=>{
    if(typeof s!=='string'||!validURL(s))return '';
    const dest=new URL(s);
    return dest.search||dest.hash?dest.host+' · Full link in working guide':dest.href;
  };
  const approvals=()=>list('signoff','Version decisions',(r,i)=>line(r,i,
    strip(tagged('Version',r.revision),r.scope,tagged('Submitted by',r.owner),tagged('Reviewer',r.reviewer),asDate(r.date)),
    [['Submission',r.detail],['Decision evidence',r.evidence],['Review file',reviewReference(r.url)],
     ['Delivered by',r.deliveredBy],['Delivery date',asDate(r.deliveredOn)],['Receipt',r.receipt],
     ['Related task',r.task?(taskNames.get(r.task)||'Check the task in the working guide'):'']],'',r.state||'No decision recorded'),
    {blank:note('No version decisions recorded. Confirm the exact item, revision, scope and reviewer before release.',1),
     help:get('signoff').length?'Each decision applies only to its recorded version and scope.':''});
  const media=()=>{
    let body='';
    if(typeof A!=='undefined'&&Array.isArray(A?.rows)&&A.rows.length&&project.pack){
      body+=field('Media snapshot',A.asOf)+field('Saved records',summary(A.rows));
    }
    if(get('receipts').length)body+=field('Project media log',summary(get('receipts')));
    if(body)body+=note('A transfer record does not establish playback. Check the receiving editor’s results separately.');
    for(const [k,title]of [['intake','Media intake'],['clearance','Permissions'],['access','Access checks']])
      if(get(k).length)body+=field(title,summary(get(k)));
    if(get('captions').length)body+=field('Caption draft',get('captions').length+' cues in the guide');
    if(typeof D!=='undefined'&&project.pack&&Array.isArray(D?.cues)&&D.cues.length)
      body+=field('Screening reference',D.cues.length+' timed cues');
    return chunk('Media and captions',body);
  };
  const delivery=()=>outputs()+approvals()+media()+
    list('verify','Playback tests',(r,i)=>line(r,i,strip(r.revision,asDate(r.date),tagged('Tested by',r.owner),
      r.location,mark(r,true)),[['Result',r.detail],['Evidence',r.evidence],['Next',r.next]]),
      {blank:note('No playback results recorded. Note the version, device, reviewer and the first failed check, if any.',1)})+
    list('checks','Picture and quality checks',standard,{blank:all?'':fillin(['Picture, timing and captions'],1)})+
    list('sound','Sound checks',standard,{blank:all||isStill()?'':fillin(['Dialogue, levels and sync'],1)})+
    list('recovery','Backup and recovery',standard,{blank:all?'':fillin(['Archive and restore evidence'],1)});
  const outline=(imagesOn=false)=>list('sections','Story outline',(r,i)=>{
    const image=imagesOn?images(r):'';
    return `<article class="lp-outline"><div class="lp-lead">${image?`<div class="lp-mini">${image}</div>`:''}<div>${rowhead(r,pad(i+1))}${strip(mark(r),r.timeline)}${field('',r.intention)}</div></div>${fields([['Movement',r.arc],['Moments',r.moments],['Watch',r.watch]])}</article>`;
  },{limit:24});
  let html='';
  if(kind==='brief')html=briefCopy()+(!brief.products?outputs(true):'');
  if(kind==='call')html=calls(true)+crew(true)+list('gear','Equipment',(r,i)=>line(r,i,strip(r.group,r.ref,
    tagged('Quantity',r.quantity),tagged('With',r.owner),r.location),[['',r.detail],['Next',r.next]]))+list('stage','Playback cues',standard);
  if(kind==='shots')html=shots();
  if(kind==='storyboard')html=board();
  if(kind==='tasks')html=tasks();
  if(kind==='delivery')html=delivery();
  if(kind==='full'){
    html=briefCopy()+list('phases','Project plan',standard)+crew()+calls()+
      list('field','Production notes',standard)+shots(true)+outline(true)+
      (!get('sections').length?list('beats','Storyboard notes',standard):'')+
      list('songs','Program',(r,i)=>line(r,i,strip(place(r),mark(r),r.credit),[['',r.detail],['Watch',r.watch]]))+
      list('brand','Visual direction',standard)+list('colors','Color references',standard)+list('stage','Playback cues',standard)+editSettings()+
      list('assets','Timelines',standard)+list('versions','Versions',standard)+list('handoff','Editor handoff',standard)+
      tasks()+list('questions','Open questions',standard)+list('decisions','Decisions',standard)+
      list('updates','Team updates',standard)+delivery();
  }
  const alerts=limited.map(([name,n,total])=>name+' includes '+n+' of '+total+' records.');
  if(shortened)alerts.push('Long fields have been shortened.');
  if(missed)alerts.push(missed+' image'+(missed===1?' was':'s were')+' unavailable or too large for this packet.');
  if(alerts.length)alerts.push('See the working guide for the complete material.');
  const tail=`<div class="lp-end">${small('LVZ Media',brief.title||'Untitled project',brief.revision,brief.privacy||'Access not specified')}</div>`;
  return `<div class="lp-paper lp-${e(kind)}">${masthead}${alerts.length?note(alerts.join(' ')):''}${html}${tail}</div>`;
};
let lvzPrintCleanup=null;
async function printPackage(kind){
  const html=lvzPaperBody(kind),target=$('print');
  if(!target)throw Error('The print area is unavailable. Reopen the guide to try again.');
  if(lvzPrintCleanup)lvzPrintCleanup();
  close();
  let timer,delay;
  const cleanup=()=>{
    clearTimeout(timer);clearTimeout(delay);
    window.removeEventListener('afterprint',cleanup);
    if(lvzPrintCleanup!==cleanup)return;
    document.body.classList.remove('lvz-printing');
    target.replaceChildren();
    lvzPrintCleanup=null;
  };
  lvzPrintCleanup=cleanup;
  try{
    target.innerHTML=html;
    const pictures=Array.from(target.querySelectorAll('img'));
    if(pictures.length){
      const wait=pictures.map(image=>typeof image.decode==='function'?image.decode().catch(()=>{}):Promise.resolve());
      await Promise.race([Promise.all(wait),new Promise(resolve=>{delay=setTimeout(resolve,2500)})]);
      clearTimeout(delay);
      if(lvzPrintCleanup!==cleanup)return;
    }
    document.body.classList.add('lvz-printing');
    window.addEventListener('afterprint',cleanup,{once:true});
    window.print();
    if(lvzPrintCleanup===cleanup)timer=setTimeout(cleanup,120000);
  }catch(err){cleanup();throw err}
}
