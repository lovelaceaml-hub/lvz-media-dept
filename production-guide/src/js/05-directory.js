const directoryColumns=['Section','Item','Link','Purpose','Verified','Location'];
 const directoryPlan=[
  ['Start here','Working guide','','Brief, outline, storyboard and current assignments.'],
  ['Production','Planning','','Schedule, people, permissions and equipment.'],
  ['Media','Originals','','Preserve source names and camera card folders.'],
  ['Edit','Current edit','','Open the current project, timeline and handoff instructions.'],
  ['Review','Review version','','Record the revision, audience and feedback location.'],
  ['Delivery','Approved files','','Link only the versions approved for this audience.'],
  ['Archive','Earlier versions','','Preserve earlier edits and exports with their dates.']
 ];
 function cellText(v){
  const x=String(v??'').replace(/[\u0000-\u001f\u007f\u0085\u2028\u2029]/g,' ').trim();
  return /^[=+@\-\uFF1D\uFF0B\uFF0D\uFF20]/.test(x.normalize('NFKC').replace(/^[\s\u200B-\u200F\uFEFF]+/,''))?"'"+x:x
 }
 function rowsForDirectory(mode){
  if(mode==='plan')return directoryPlan.map(row=>[...row,'','']);
  const from=mode==='directory'?filterRows('links',P.links):mode==='handoff'?[...P.handoff,...P.deliverables,...P.versions]:P.clips;
  const found=new Set(),rows=[];
  for(const r of from){
   if(!validURL(r.url)||found.has(r.url))continue;
   if(mode==='handoff'&&r.state==='Archive')continue;
   found.add(r.url);
   let label=r.title,usage=r.note||r.detail||r.next||r.spec||'';
   if(r.revision&&!label.includes(r.revision))label+=' · '+r.revision;
   if(r.access)usage=[r.access,usage].filter(Boolean).join('. ');
   rows.push([r.group||'Project',label,r.url,usage,mode==='directory'?r.date||'':'',mode==='directory'&&validURL(r.parent)?r.parent:''])
  }
  return rows
 }
 function sheetRows(){
  const modes=[['directory','Directory with current filters'],['handoff','Current versions, outputs and handoff'],['media','Linked media'],['plan','Starter rows for a new sheet']];
  let mode=P.links.length?'directory':'plan';
  modal('Prepare directory rows',`<p class="desc">Paste into an empty range in the project’s root spreadsheet.</p>
  <div class="sheetControls"><div class="field"><label for="rowKind">Source</label><select id="rowKind">${makeOpt(modes,mode)}</select></div><label><input type="checkbox" id="rowLabels"> Include headings</label></div>
  <p class="sheetHint" id="sheetHint"></p>
  <div id="sheetCards"></div><details id="rawRows"><summary>View tab-separated text</summary><div class="field"><label for="sheetText">Columns A to F</label><textarea id="sheetText" rows="7" readonly wrap="off" spellcheck="false"></textarea></div></details>
  <div id="sheetSignal" role="status"></div>
  ${tip('Check access before pasting','Private links belong in a restricted sheet. The preview contains plain text and exact links. Leave existing formulas and file previews in place. Fill Verified only after checking access.')}`,
  `<span id="sheetCount"></span><span class="spacer"></span>${btn('close','Close')}${btn('sheetCSV','CSV','save')}${btn('sheetCopy','Copy rows','copy','btn dark')}`,'','Project directory');
  const hdr=$('rowLabels'),area=$('sheetText'),hint=$('sheetHint'),msg=$('sheetSignal');
  const reset=()=>{mode=$('rowKind').value;hdr.checked=mode==='plan';renderRows()};
  function renderRows(){
   const rows=rowsForDirectory(mode),all=hdr.checked?[directoryColumns,...rows]:rows;
   $('sheetCount').textContent=rows.length+(rows.length===1?' row':' rows');
   hint.textContent=mode==='plan'?'Start in A1 with headings. Add URLs in C and optional folder links in F.':rows.length?'Each exact link appears once. Expand a row to check its fields.':'No linked rows here. Add a link first or choose a different source.';
   const cards=$('sheetCards');cards.scrollTop=0;
   cards.innerHTML=rows.slice(0,100).map((r,i)=>'<details><summary><span>'+pad(i+1)+'</span>'+e(r[1])+'</summary><dl>'+directoryColumns.map((key,j)=>'<dt>'+key+'</dt><dd>'+e(r[j]||'—')+'</dd>').join('')+'</dl></details>').join('')+(rows.length>100?p('Showing the first 100 rows. Open the text view to see the full selection.'):'');
   $('rawRows').open=false;
   area.value=all.map(r=>r.map(cellText).join('\t')).join('\n');msg.textContent='';
   const copy=document.querySelector('[data-do="sheetCopy"]'),save=document.querySelector('[data-do="sheetCSV"]');
   copy.disabled=save.disabled=!rows.length;
  }
  $('rowKind').onchange=reset;hdr.onchange=renderRows;reset();
 }
 function exportDirectory(){
  const plain=$('sheetText').value;if(!plain)return;
  const text=plain.split('\n').map(x=>x.split('\t').map(csvQuote).join(',')).join('\r\n');
  download('\ufeff'+text+'\r\n',filePrefix()+' - Directory rows.csv','text/csv;charset=utf-8');$('sheetSignal').textContent='CSV prepared with the visible rows.'
 }
 async function copyDirectory(){
  const area=$('sheetText'),msg=$('sheetSignal');if(!area.value)return;
  const previous=$('rawRows').open;$('rawRows').open=true;area.focus({preventScroll:true});area.select();let sent=false;
  try{sent=document.execCommand('copy')}catch{}
  if(!sent&&navigator.clipboard?.writeText)try{await navigator.clipboard.writeText(area.value);sent=true}catch{}
  $('rawRows').open=previous||!sent;if(!sent)area.scrollIntoView({block:'center'});
  msg.textContent=sent?'Rows copied. Paste into an empty range in the project directory.':'The rows are selected. Use Copy on your device or choose CSV.'
 }
