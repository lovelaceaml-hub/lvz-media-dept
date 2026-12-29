#!/usr/bin/env node
'use strict';
// Isolated, synthetic writer tests. Model serialized read-write transactions and
// cross-tab locks entirely in memory. Do not open an actual browser storage area.
const path=require('node:path');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
const source=['01-core','02-catalog','03-save'].map(n=>fs.readFileSync(path.join(__dirname,'../src/js/',n+'.js'),'utf8')).join('\n');
const seed={id:'project-one',edition:'edition-one',format:'lvz.media/1',pack:'',brief:{title:'Title',timebase:'30',duration:200,offset:0},events:[],review:{notes:[],checks:{}},updated:'same'};
const k='lvz.workguide.1.project-one.edition-one';
function fake(){
 const map=new Map();let writes=0,locked=Promise.resolve(),next=Promise.resolve(),failed=false;
 const db={transaction(table,mode){
  assert.equal(table,'drafts');
  let pending=[],aborted=false,request=null,readkey='';
  const store={
    get(key){readkey=key;return request={}},
    put(value,key){assert.equal(mode,'readwrite');pending.push([key,structuredClone(value)])}
  };
  const tx={abort(){aborted=true},objectStore(){return store}};
  next=next.then(()=>new Promise(res=>setImmediate(()=>{
   if(failed){tx.onabort();return res()}
   request.result=structuredClone(map.get(readkey));request.onsuccess?.();
   if(aborted)tx.onabort();
   else{for(const [key,val] of pending){map.set(key,val);writes++}tx.oncomplete()}res()
  })));
  return tx
 }};
 const storage={setItem(key,value){map.set(key,value);writes++},getItem(key){return map.get(key)??null}};
 const navigator={locks:{request(key,f){return locked=locked.then(f)}}};
 return {db,storage,navigator,map,writes:()=>writes,fail:()=>failed=true}
}
function tab(back,mode='db',p=seed){
 const mock={toast:{},base:{content:{cloneNode(){return{}}}},globals:{textContent:'{}'},project:{textContent:JSON.stringify(p)}};
 const document={getElementById:id=>mock[id]||null,body:{prepend(){}}};
 const suffix='\ndb=mockDB;({state:()=>({title:P?.brief.title,activity,dirty,storageOK}),get:()=>P,startBlank:v=>{P=fill(v);return flush()},recall,validate,adoptDraft,async reopen(k){let x=await recall(k);if(x)P=adoptDraft(x,k);return !!x},write(title){P.brief.title=title;dirty=true;sessionChanged=true;return flush()},list:()=>recall(historyKey)})';
 return vm.runInNewContext(source+suffix,{document,location:{pathname:'/test'},crypto:webcrypto,structuredClone,Blob,URL,clearTimeout(){},setTimeout(){return 1},mockDB:mode==='db'?back.db:null,navigator:mode==='locked'?back.navigator:{},localStorage:back.storage})
}
(async()=>{
 for(let mode of ['db','locked']){
  const state=fake(),a=tab(state,mode),b=tab(state,mode);
  await Promise.all([a.write('A'),b.write('B')]);
  assert.equal(a.state().activity,'Saved here');assert.equal(b.state().activity,'Draft conflict');
  assert.equal(b.state().title,'B');assert.equal(b.state().dirty,true);
  assert.equal((await b.recall(k)).brief.title,'A');assert.equal(state.writes(),1);
  const c=tab(state,mode),d=tab(state,mode);await Promise.all([c.reopen(k),d.reopen(k)]);
  await Promise.all([c.write('C'),d.write('D')]);
  assert.equal(c.state().activity,'Saved here');assert.equal(d.state().activity,'Draft conflict');
  assert.equal((await d.recall(k)).brief.title,'C');assert.equal(d.state().title,'D');assert.equal(state.writes(),2);
  await Promise.all([c.write('one'),c.write('two'),c.write('last')]);
  assert.equal((await c.recall(k)).brief.title,'last');
  state.map.delete(k);
  await c.write('our latest');
  assert.equal(c.state().activity,'Draft conflict');assert.equal(state.map.has(k),false);
  console.log(mode,'pass for concurrent writes, fresh and resumed, same timestamp, serialized edits, removed draft')
 }
 const failedShortcut=fake(),shortcutTab=tab(failedShortcut,'locked',null);
 const setValue=failedShortcut.storage.setItem;
 failedShortcut.storage.setItem=(k,x)=>{if(k.startsWith('lvz.recent.'))throw Error('Quota');setValue(k,x)};
 await shortcutTab.startBlank(structuredClone(seed));assert.equal(shortcutTab.state().activity,'Save a copy');assert.equal(shortcutTab.state().dirty,true);
 failedShortcut.storage.setItem=setValue;
 await shortcutTab.write('Quota cleared');assert.equal(shortcutTab.state().activity,'Saved here');assert.equal(await shortcutTab.list(),k);
 const resumeTab=tab(failedShortcut,'locked',null);await resumeTab.reopen(await resumeTab.list());assert.equal(resumeTab.state().title,'Quota cleared');await resumeTab.write('Resumed');assert.equal(resumeTab.state().activity,'Saved here');
 console.log('pass for shortcut quota, recovery, reopen from template and continuing edits');
 const fallback=fake(),lockedOut=tab(fallback,'none');await lockedOut.write('open');assert.equal(lockedOut.state().activity,'Save a copy');assert.equal(lockedOut.state().dirty,true);assert.equal(fallback.writes(),0);
 const failed=fake(),blocked=tab(failed);failed.fail();await blocked.write('open');assert.equal(blocked.state().activity,'Save a copy');assert.equal(failed.writes(),0);
 const invalid=fake(),m=tab(invalid);for(const v of [{id:1},{edition:3},{brief:{title:'A',timebase:'30',width:'wide'}},{review:{notes:[{at:-1,text:'test'}],checks:{}}},{events:[{title:'safe',date:{}}]},{links:[{id:'a',title:'Entry',size:'abc'}]},{review:{notes:[],checks:[]}}, {links:[{id:'a',title:'Entry',unexpectedField:23}]},{notes:Array(30001).fill({})}]){
  assert.throws(()=>m.validate({...structuredClone(seed),...v},true))
 }
 assert.throws(()=>m.adoptDraft(seed,'lvz.workguide.1.unknown.edition'));
 const pkg={...structuredClone(seed),pack:'first',reviewLabels:{text:'Expected'},privateReview:{main:'Expected'}},pkgState=fake(),q=tab(pkgState,'db',pkg);
 pkgState.map.set(k,{...structuredClone(pkg),privateReview:{main:'Other'},reviewLabels:{text:'Other'}});
 await q.reopen(k);assert.equal(q.get().privateReview.main,'Expected');assert.equal(q.get().reviewLabels.text,'Expected');
 await q.write('after refresh');assert.equal(q.state().activity,'Saved here');
 assert.throws(()=>q.validate({...pkg,brief:{...pkg.brief,duration:201}},true));
 assert.throws(()=>q.validate({...pkg,id:'other'},true));
 console.log('pass for blocked storage, incompatible clocks, ID and typed restore, constrained metadata')
})().catch(e=>{console.error(e);process.exitCode=1})
