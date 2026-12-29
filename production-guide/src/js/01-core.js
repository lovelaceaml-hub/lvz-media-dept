const $=id=>document.getElementById(id), $$=(q,root=document)=>Array.from(root.querySelectorAll(q)), C=(key)=>JSON.parse($(key).textContent);
 document.body.prepend($('base').content.cloneNode(true));
 const G=C('globals'),START=C('project'),LIB=$('library')?C('library'):null,D=LIB?.footage,A=LIB?.cloud;
 let P=START?structuredClone(START):null,room=null,page='home',sub='',filter={},focusId='',atPage=1,activity='',pendingSave=0,storageOK=false,dirty=false,unsent=false,saveTimer,alertTimer,lastAction=0,db,viewer=null,nextAction=null,dialogPrev=null,started=false,loadError=false,sessionDirty=false;
 const e=t=>String(t??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v])), pad=(s,n=2)=>String(s).padStart(n,'0'), uid=()=>crypto.randomUUID?.()||[...crypto.getRandomValues(new Uint8Array(16))].map(x=>pad(x.toString(16))).join(''), now=()=>new Date().toISOString();
 const b=()=>P?.brief||{},blank=x=>x==null||x==='',num=x=>typeof x==='number'&&Number.isFinite(x),unique=a=>[...new Set(a.filter(x=>!blank(x)))],slug=s=>String(s||'Project').replace(/[/\\:*?"<>|\u0000-\u001f]+/g,' ').trim().slice(0,100)||'Project';
 const dt=(v,options={day:'numeric',month:'short',year:'numeric'})=>{if(!v)return '';let d=new Date(v.length===10?v+'T12:00:00':v.replace(' UTC','Z').replace(' ','T'));return Number.isFinite(+d)?new Intl.DateTimeFormat('en-US',options).format(d):v};
 const stamp=v=>v?.includes('UTC')?v:v?dt(v,{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'}):'';
 const refreshNow=()=>{if(!P)return '';let f;try{f=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:b().zone||undefined}).formatToParts(new Date())}catch{f=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date())}return ['year','month','day'].map(i=>f.find(q=>q.type===i).value).join('-')};
 const timebases={'23.976':24000/1001,'24':24,'25':25,'29.97 DF':30000/1001,'29.97 NDF':30000/1001,'30':30,'48':48,'50':50,'59.94 DF':60000/1001,'59.94 NDF':60000/1001,'60':60,'Still images':1};
 const fps=()=>timebases[b().timebase]||30,isStill=()=>b().timebase==='Still images';
 function tm(f,dec=3){if(!num(f))return '';const t=Math.round(f/fps()*10**dec),sec=Math.floor(t/10**dec);return (sec>=3600?pad(Math.floor(sec/3600))+':':'')+pad(Math.floor(sec/60)%60)+':'+pad(sec%60)+(dec?'.'+pad(t%10**dec,dec):'')}
 function tc(f,forceNdf=false){if(!num(f))return '';let n=f+(+b().offset||0),r=Math.round(fps()),df=b().timebase?.endsWith(' DF')&&!forceNdf;if(df){let drop=Math.round(r*.06666667),ten=r*600-9*drop;n+=drop*(9*Math.floor(n/ten)+Math.max(0,Math.floor(((n%ten)-drop)/(r*60-drop))))}return pad(Math.floor(n/3600/r))+':'+pad(Math.floor(n/60/r)%60)+':'+pad(Math.floor(n/r)%60)+(df?';':':')+pad(n%r)}
 function clockIn(s){
  if(!s)return '';s=String(s).trim();if(/^(\d+)f?$/i.test(s))return parseInt(s,10);
  if(!/^(?:\d+:)?\d+:[0-5]\d(?:\.\d{1,4})?$/.test(s))throw Error('Use elapsed M:SS.mmm or a whole frame number.');
  return Math.round(s.split(':').reduce((v,x)=>v*60+Number(x),0)*fps())
 }
 const bytes=v=>v>=1e9?(v/1e9).toFixed(2)+' GB':v>=1e6?(v/1e6).toFixed(1)+' MB':v>=1000?Math.ceil(v/1000)+' KB':v+' B';
 const validURL=s=>{try{let u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!/\s/.test(s)}catch{return false}};
 const checkImg=s=>typeof s==='string'&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(s);
 function src(key){
  if(!key||typeof key!=='string')return '';if(key.startsWith('data:'))return checkImg(key)?key:'';
  if(!D)return '';
  let [k,n]=key.split(':');return (k==='photo'?D.photos[n]:k==='chapter'?D.chapters[n]?.image:k==='title'?D.titles[n]?.image:k==='shot'?D.study[n]?.live:k==='look'?D.looks[n]?.live:k==='base'?D.looks[n]?.base:'')||''
 }
 function still(key,alt='',cl=''){let s=src(key);return s?`<img class="${cl}" alt="${e(alt)}" src="${s}" loading="lazy" decoding="async">`:''}
 const iconPaths={
  search:'<circle cx="10.5" cy="10.5" r="7.2"/><path d="m16 16 5 5"/>',save:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',open:'<path d="M8 16 19 5M8 5h11v11"/>',right:'<path d="M3 12h17m-6-6 6 6-6 6"/>',back:'<path d="M21 12H4m6-6-6 6 6 6"/>',add:'<path d="M4 12h16m-8-8v16"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',play:'<path d="M6 4v16l14-8Z" fill="currentColor" stroke="none"/>',check:'<path d="m4 12 5 5L20 6"/>',edit:'<path d="M4 20h5L21 8l-5-5L4 15ZM13 6l5 5M5 19l-1 1"/>',down:'<path d="m6 9 6 6 6-6"/>',up:'<path d="m6 15 6-6 6 6"/>',folder:'<path d="M2 6a2 2 0 0 1 2-2h6l3 3h7c1.1 0 2 .9 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/>',doc:'<path d="M5 3h10l4 4v14H5ZM14 3v6h5M8 13h8m-8 4h5"/>',link:'<path d="M13 7l2-2a4.4 4.4 0 0 1 6 6l-5 5a4 4 0 0 1-6-1m1 2-2 2a4.4 4.4 0 0 1-6-6l5-5a4 4 0 0 1 6 1"/>',print:'<path d="M6 8V3h12v5M6 18H3V8h18v10h-3M6 14h12v7H6zM17 11h1"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',grid:'<path d="M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>',plus:'<circle cx="12" cy="12" r="9"/><path d="M8 12h8m-4-4v8"/>',lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 1 1 10 0v3M12 14v3"/>',film:'<rect x="3" y="4" width="18" height="16" rx="1.5"/><path d="m10 9 5 3-5 3Z" fill="currentColor"/>',book:'<path d="M12 6C7 3 4 4 2 5v14c4-1 6-1 10 1 4-2 6-2 10-1V5c-2-1-5-2-10 1Zm0 0v14"/>',note:'<path d="M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5"/>',calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v5m10-5v5M3 11h18"/>',dot:'<circle cx="12" cy="12" r="4" fill="currentColor"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.1"/>',trash:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',time:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
 };
 const ic=(name,size=17)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${iconPaths[name]||''}</svg>`;
 const heart=`<svg class="heart" aria-hidden="true" width="59" height="26" viewBox="0 0 72 30" fill="none"><path d="M1 19 Q26 15 36 24 C58 7 41 3 36 13 C31 3 14 7 36 24 Q46 15 71 19" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>`;
 const action=(a,t,c='btn',extra='')=>`<button type="button" data-do="${e(a)}" class="${c}" ${extra}>${t}</button>`, go=(dest,t,c='rowlink')=>action('go:'+dest,t,c),
 btn=(a,t,ico='',c='btn')=>action(a,(ico?ic(ico):'')+`<span>${e(t)}</span>`,c), icon=(a,name,title,c='ico')=>action(a,ic(name),c,`aria-label="${e(title)}" title="${e(title)}"`),
 url=(href,t,cl='anchor')=>validURL(href)?`<a href="${e(href)}" class="${cl}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${e(t)}${ic('open',15)}</a>`:'',
 label=t=>`<span class="eyebrow">${e(t)}</span>`,meta=(...a)=>a.filter(v=>!blank(v)).map(e).join(' <span aria-hidden="true" class="divider">·</span> '),p=(s,c='')=>s?`<p class="${c}">${e(s)}</p>`:'',stack=(...arr)=>`<div class="actions">${arr.join('')}</div>`,
 tone=s=>['Complete','Approved','Delivered','Done','Ready','Received','Confirmed','Passed','Cleared','Verified'].includes(s)?'green':['Changes requested','High','Blocked','Waiting','Pending','Missing','Failed','Overdue'].includes(s)?'rose':['Needs review','In review','In progress','Submitted','Requested','Review'].includes(s)?'amber':'neutral',pill=(s,c)=>s?`<span class="pill ${c||tone(s)}">${e(s)}</span>`:'',
 tip=(title,text,act='',c='')=>`<aside class="tip ${c}">${ic('info',19)}<div><strong>${e(title)}</strong>${p(text)}</div>${act}</aside>`,
 header=(title,desc='',actions='',pre='')=>`<div class="heading"><div>${pre?label(pre):''}<h2>${e(title)}</h2>${p(desc,'desc')}</div>${actions}</div>`,
 empty=(title,msg,act='')=>`<section class="empty">${ic('book',28)}<h3>${e(title)}</h3>${p(msg)}${act}</section>`,makeOpt=(a,sel,blankTitle=null)=>(blankTitle!=null?`<option value="">${e(blankTitle)}</option>`:'')+a.map(x=>{let[v,t]=Array.isArray(x)?x:[x,x];return `<option value="${e(v)}" ${String(v)===String(sel)?'selected':''}>${e(t)}</option>`}).join(''),
 filePrefix=()=>slug([b().code,b().title].filter(Boolean).join(' - ')),category=(r)=>r.group||r.category||r.role||'', frameOf=r=>num(r.frame)?r.frame:r.start;
 function toast(msg,time=4200){clearTimeout(alertTimer);$('toast').hidden=false;$('toast').textContent=msg;alertTimer=setTimeout(()=>$('toast').hidden=true,time)}
 function close(){if($('modal').open)$('modal').close();nextAction=null;dialogPrev=null}
 function modal(title,body,extra='',cls='',eyebrow=''){let m=$('modal');m.className=cls;m.innerHTML=`<div class="dialogHead"><div>${label(eyebrow||'LVZ Media')}<h2 id="modal-title">${e(title)}</h2></div>${icon('close','close','Close')}</div><div class="dialogBody">${body}</div>${extra?`<div class="dialogFoot">${extra}</div>`:''}`;if(!m.open)m.showModal();m.scrollTop=0;m.querySelector('.dialogBody').scrollTop=0;let f=m.querySelector('[autofocus]');if(f)f.focus()}
 function confirmAction(title,copy,txt,fn,more=''){modal(title,p(copy)+more,stack(btn('close','Cancel'),btn('confirm',txt,'','btn dark')),'narrow','Confirm');nextAction=fn}
 function safe(fn){return async(...args)=>{try{return await fn(...args)}catch(ex){showError(ex)}}}
 function showError(ex){const t=String(ex?.message||ex);if($('modal').open){let f=$('modal').querySelector('.formError')||document.createElement('p');f.className='formError';f.setAttribute('role','alert');f.textContent=t;if(!f.isConnected)$('modal').querySelector('.dialogBody').prepend(f);f.scrollIntoView({block:'nearest'})}else toast(t,7000)}
 function download(parts,name,type){let u=URL.createObjectURL(new Blob(Array.isArray(parts)?parts:[parts],{type}));let a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
 function escJSON(o){return JSON.stringify(o).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029')}
 function csvQuote(s){let t=String(s??'');if(/^\s*[=+\-@\t\r]/.test(t))t="'"+t;return '"'+t.replace(/"/g,'""')+'"'}
 function csv(rows,tag,keys=null){
  if(!rows.length)return toast('Nothing to export yet.');
  const cols=keys||unique(rows.flatMap(x=>Object.keys(x))).filter(k=>!['picture','before','view','index','route'].includes(k));
  const text=[cols,...rows.map(r=>cols.map(k=>r[k]??''))].map(a=>a.map(csvQuote).join(',')).join('\r\n');
  download('\ufeff'+text+'\r\n',filePrefix()+' - '+slug(tag)+'.csv','text/csv;charset=utf-8')
 }
 function pick(accept,fn){let input=$('picker');input.accept=accept;input.value='';input.onchange=safe(async()=>{if(input.files?.[0])await fn(input.files[0])});input.click()}
