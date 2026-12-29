let images={},currentForm=null;
 const types={access:accessTypes,priority:priorities,phase:phaseStates,rate:Object.keys(timebases),scope:['Creative review','Render authorization','Final release','Venue use','Other']};
 function field(k,id,labelText,val,record,required=false){
  let [text,type='text']=labelText.split('|'),des=text.replace('*',''),must=text.includes('*')||required,req=must?'required':'',nm='f_'+id;
  const attr=`id="${nm}" name="${id}" ${req}`,ar=`value="${e(val)}"`,lock=D&&immutable.includes(id)&&(k==='technical'||k==='brief'),big=['memo','depends','image','url'].includes(type)||id==='title'||id==='timeline'||id==='task';
  let input='',foot='';
  const tv=blank(val)?'':val;
  if(lock)input=`<input id="${nm}" disabled ${ar}>`;
  else if(types[type]||type==='state'){let entries=type==='state'?schema[k].choices:types[type];input=`<select ${attr}>${makeOpt(unique([...(entries||[]),tv]),tv,(type==='access'&&!tv)?'Choose access':null)}</select>`}
  else if(type==='memo')input=`<textarea ${attr} rows="${['detail','purpose','story','scope'].includes(id)?4:3}" maxlength="${k==='captions'?4096:6000}">${e(tv)}</textarea>`;
  else if(type==='clock'){
   input=`<input ${attr} value="${e(num(tv)?tm(tv):'')}" inputmode="text" placeholder="0:00.000 or frame">`;foot=num(tv)?'Frame '+tv+' · '+tc(tv):'Elapsed time or whole frame number'
  }else if(type==='image'){
   images[id]=tv;input=`<div class="imageField"><div id="prev_${id}">${still(tv,des)||ic('film',25)}</div><div><input type="file" id="${nm}" data-image="${id}" accept="image/jpeg,image/png,image/webp">${btn('clearimg:'+id,'Remove image','close','textbtn')}</div></div>`;foot='A compact preview will travel with the guide. Keep the original in your media folder.'
  }else if(type==='depends'){
   input=`<div class="depends" id="${nm}">${P.tasks.filter(t=>t.id!==record.id).map(t=>`<label><input name="dependency" type="checkbox" value="${e(t.id)}" ${depList(record).includes(t.id)?'checked':''}><span>${e(t.title)}</span></label>`).join('')||p('Add a second task to link dependencies.')}</div>`
  }else if(type==='task'){
   const linked=k==='signoff'&&record.id&&tv;
   input=`<select ${attr} ${linked?'disabled':''}>${makeOpt(P.tasks.map(r=>[r.id,r.title]),tv,'None')}</select>`;
   if(linked)foot='This submission keeps its linked task. Choose a different task when submitting a new version.'
  }else if(type==='section')input=`<select ${attr}>${makeOpt(P.sections.map((r,i)=>[r.section||i+1,pad(i+1)+' · '+r.title]),tv,'Not assigned')}</select>`;
  else if(type==='owner'||type==='person')input=`<input ${attr} ${ar} maxlength="120" ${type==='owner'?'list="people"':''} placeholder="Name" autocomplete="off">`;
  else if(type==='money'||type==='count')input=`<input type="number" ${attr} ${ar} min="0" max="${type==='money'?1e12:1e9}" step="${type==='money'?'.01':'1'}">`;
  else if(type==='currency')input=`<input ${attr} maxlength="3" minlength="3" pattern="[A-Za-z]{3}" placeholder="USD" ${ar} required>`;
  else input=`<input type="${['url','date','time'].includes(type)?type:'text'}" ${attr} ${ar} ${type==='url'?'placeholder="https://…"':''} maxlength="${type==='url'?4000:450}">`;
  return `<div class="field ${big?'wide':''}"><label ${type==='depends'?'':'for="'+nm+'"'}>${e(des)}${must?' <sup>*</sup>':''}${lock?' · Fixed for this cut':''}</label>${input}${foot?`<small>${e(foot)}</small>`:''}</div>`
 }
 async function makeImage(input){
  const field=input.dataset.image,file=input.files?.[0];if(!file)return;
  if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>25000000)throw Error('Choose a JPEG, PNG or WebP up to 25 MB.');
  let f=$('submitForm');if(f)f.disabled=true;
  try{
   const im=await createImageBitmap(file);if(im.width*im.height>80000000){im.close();throw Error('Use an image under 80 megapixels.')}
   const s=Math.min(1,(field==='picture'&&currentForm?.k==='brief'?1600:1120)/Math.max(im.width,im.height));
   const c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));let ctx=c.getContext('2d');ctx.drawImage(im,0,0,c.width,c.height);im.close();
   if(!input.isConnected)return;images[field]=c.toDataURL('image/webp',.88);$('prev_'+field).innerHTML=still(images[field],file.name)
  }finally{if(f)f.disabled=false}
 }
 function editor(k,id='',prefill={}){
  const isBrief=k==='brief'||k==='technical',s=schema[k];
  if(!isBrief&&!s)return;
  let old=isBrief?b():id?row(k,id):null;if(id&&!old)return;
  if(k==='signoff'&&old?.state&&old.state!=='Submitted')return toast('That review is recorded. Make a new submission for a different version.');
  let obj={priority:'Normal',state:s?.choices[0],revision:b().revision,group:k==='links'?'Production':'',date:['updates','decisions','verify','intake','notes'].includes(k)?refreshNow():'',...old,...prefill};
  const fields=isBrief?k==='brief'?briefFields:techFields:s.labels;
  images={};currentForm={k,id};const details=isBrief?'Changes apply to this working guide.':k==='signoff'?'Record an existing submission. This does not send a file or grant approval.':s.desc;
  const title=isBrief?(k==='brief'?'Edit project brief':'Edit technical details'):(id?'Edit ':'Add ')+s.single;
  const content=Object.entries(fields).map(([a,t])=>field(k,a,t,obj[a],obj)).join('');
  modal(title,`<form id="rowForm">${p(details,'desc')}<div class="fields">${content}</div><datalist id="people">${unique([...P.team.flatMap(x=>[x.owner,x.backup]),b().lead]).map(x=>`<option value="${e(x)}"></option>`).join('')}</datalist></form>`,`${old&&!isBrief&&k!=='signoff'?icon('remove:'+k+':'+id,'trash','Delete '+s.single,'ico danger'):''}<span class="spacer"></span>${btn('close','Cancel')}<button type="submit" class="btn dark" form="rowForm" id="submitForm">${id||isBrief?'Save changes':k==='signoff'?'Record submission':'Add '+e(s.single)}</button>`,'form','Working copy');
  $$('input[data-image]',$('rowForm')).forEach(input=>input.onchange=safe(()=>makeImage(input)));
  $('rowForm').onsubmit=safe(ev=>{
   ev.preventDefault();const fd=new FormData(ev.target),x={...old};
   for(let [a,def]of Object.entries(fields)){
    if(D&&isBrief&&immutable.includes(a))continue;
    let [label,type]=def.split('|'),val=String(fd.get(a)||'').trim();
    if(k==='signoff'&&a==='task'&&old?.task)continue;
    if(type==='image')val=images[a]||'';
    if(type==='depends')val=fd.getAll('dependency').join(',');
    if(label.includes('*')&&!val)throw Error('Enter '+label.replace('*','').toLowerCase()+'.');
    if(val&&type==='url'&&!validURL(val))throw Error('Use a complete HTTPS link without a username or password.');
    if(type==='clock')val=clockIn(val);
    if(val!==''&&['money','section','count'].includes(type))val=Number(val);
    if(type==='currency')val=val.toUpperCase();
    x[a]=val
   }
   const f=frameOf(x);if(!isBrief&&num(f)&&num(x.end)&&x.end<=f)throw Error('The end must be after the start.');
   if(!isBrief&&b().duration&&((num(f)&&f>=b().duration)||(num(x.end)&&x.end>b().duration)))throw Error('That time is outside the master. Check the guide duration and elapsed time.');
   if(k==='technical'&&x.duration&&Object.keys(schema).some(t=>P[t].some(r=>frameOf(r)>=x.duration||r.end>x.duration)))throw Error('The duration would put existing entries outside the master. Check their frame numbers first.');
   if(x.zone)try{new Intl.DateTimeFormat('en',{timeZone:x.zone})}catch{throw Error('Enter a time zone such as America/Los_Angeles or UTC.')}
   if(k==='costs'&&!x.currency)throw Error('Add the three-letter currency code.');
   if(k==='captions')captions.write([x],fps(),'vtt');
   if(k==='signoff'){
    if(!x.url&&!x.detail)throw Error('Identify the review file with a link or exact location.');
    if(P.signoff.some(r=>r.id!==id&&[r.title,r.scope,r.revision].join('|').toLowerCase()===[x.title,x.scope,x.revision].join('|').toLowerCase()))throw Error('This version and scope already have a submission. Use a distinct revision.');
    x.state='Submitted';x.submitted=old?.submitted||now()
   }
   if(k==='tasks'){
    const reaches=(target,seen=new Set())=>{if(target===id)return true;if(seen.has(target))return false;seen.add(target);return depList(row('tasks',target)).some(d=>reaches(d,seen))};
    if(depList(x).some(t=>reaches(t)))throw Error('That would make this task depend on itself. Choose a different sequence.');
    if(x.state==='Done'&&blockers(x).some(t=>old?.state!=='Done'||!depList(old).includes(t.id)))throw Error('Complete the prerequisites first or correct the dependency list.');
   }
   if(k==='sections'&&!id)x.section=Math.max(0,...P.sections.map((r,i)=>r.section||i+1))+1;
   if(k==='technical'&&old?.timebase!==x.timebase&&P.captions.length)throw Error('Changing frame rate would retime the subtitle draft. Back it up and remove the draft first.');
   undoPoint();if(isBrief)P.brief=x;else if(id)Object.assign(old,x);else {x.id=uid();if(['questions','updates','notes','decisions','signoff','versions'].includes(k))P[k].unshift(x);else P[k].push(x)}
   if(k==='signoff'&&x.task&&x.task!==old?.task){let t=row('tasks',x.task);if(t&&t.state!=='Done')t.state='In review'}
   if(k==='captions')P.captions.sort((r,t)=>r.frame-t.frame);
   if(k==='schedule')P.schedule.sort((r,t)=>[(r.date||'z'),r.time||'z'].join().localeCompare([(t.date||'z'),t.time||'z'].join()));
   close();filter={};atPage=1;changed((isBrief?'Edited '+(k==='brief'?'the brief':'edit settings'):(id?'Updated ':'Added ')+s.single+' · '+x.title));
   toast(isBrief?'Project details saved.':(id?'Updated ':'Added ')+x.title+'.');
  });
  $('rowForm').querySelector('input:not([disabled]),textarea')?.focus()
 }
 function erase(k,id){
  let x=row(k,id);if(!x||k==='signoff')return;
  if(k==='sections'&&Object.keys(schema).some(n=>n!=='sections'&&P[n].some(r=>r.section===x.section)))return showError(Error('Other records refer to this section. Reassign them before removing it.'));
  if(k==='tasks'&&(P.tasks.some(t=>depList(t).includes(id))||P.signoff.some(r=>r.task===id)))return showError(Error('Linked tasks or reviews still refer to this task. Keep it in the project or update those references first.'));
  confirmAction('Remove '+schema[k].single+'?',x.title+' will be removed from this local guide. The source file and links outside this guide will stay in place.','Remove',()=>{
   undoPoint();P[k]=P[k].filter(t=>t.id!==id);close();changed('Removed '+schema[k].single+' · '+x.title);toast('Removed from this guide. Use Undo to bring it back.')
  })
 }
 function moveRow(k,id,n){let t=P[k],i=t.findIndex(r=>r.id===id);if(i<0||i+n<0||i+n>=t.length)return;undoPoint();let [x]=t.splice(i,1);t.splice(i+n,0,x);changed('Moved '+x.title+' to position '+(i+n+1));inspect(k,id)}
 function quickTask(k,id){
  const r=k==='review'?reviewNotes()[+id]:row(k,id);
  if(!r)return;editor('tasks','',{title:r.title,group:r.group||schema[k]?.title||'Review',detail:[r.detail,r.watch,r.next].filter(Boolean).join('\n'),frame:frameOf(r),revision:r.revision||b().revision,url:r.url||''})
 }
 function signDecision(id,type){
  let x=row('signoff',id);if(!x)return;
  if(type==='Delivered'?x.state!=='Approved'||!['Final release','Venue use'].includes(x.scope):x.state!=='Submitted')return;
  const approved=type==='Approved',delivered=type==='Delivered';
  modal(delivered?'Record delivery':approved?'Record approval':'Record requested changes',`<form id="signForm">${tip(x.title+' · '+x.revision,'Scope · '+x.scope+'. Submitted by '+x.owner+'. This records an existing decision. It cannot grant permission or publish a file.')}
  <div class="fields">${field('signoff','reviewer',delivered?'Delivered by*':'Review coordinator*','',x)}${field('signoff','date',delivered?'Delivery date*|date':'Decision date*|date',refreshNow(),x)}${field('signoff','evidence',delivered?'Recipient, destination and verification*|memo':approved?'Evidence of authorization*|memo':'What needs to change*|memo','',x)}</div>
  <label class="agreed"><input required type="checkbox"> ${delivered?'I verified the approved version reached the intended recipient.':'I confirm this decision came from the authorized reviewer for this exact version.'}</label></form>`,stack(btn('close','Cancel'),'<button type="submit" form="signForm" class="btn dark">Record decision</button>'),'narrow','Version review');
  $('signForm').onsubmit=safe(ev=>{ev.preventDefault();const fd=new FormData(ev.target),person=fd.get('reviewer').trim(),evidence=fd.get('evidence').trim();if(!person||!evidence)throw Error('Enter the person and evidence.');
   if(!delivered&&person.replace(/\s/g,'').toLowerCase()===x.owner.replace(/\s/g,'').toLowerCase())throw Error('Use the independent reviewer who made this decision.');
   const date=fd.get('date');if(date>refreshNow())throw Error('Record an actual decision date, not a future date.');
   if(delivered&&date<x.date)throw Error('Delivery cannot precede the approval date.');
   undoPoint();Object.assign(x,delivered?{deliveredBy:person,deliveredOn:date,receipt:evidence}:{reviewer:person,date,evidence});x.state=type;
   let task=row('tasks',x.task);if(task&&!approved&&!delivered){task.state='In progress';task.next=evidence}
   close();changed(type+' · '+x.title+' · '+x.revision);toast('Recorded locally. No message or file was sent.')
  })
 }
