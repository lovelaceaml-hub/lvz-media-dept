#!/usr/bin/env node
'use strict';
/*
 * Synthetic, in-memory save and reopen check. Run with
 *   node checks/template_roundtrip.cjs
 * Optional argument: a local, empty template HTML file to check instead of the
 * synthetic shell. Only the local save functions execute. No browser, network,
 * storage APIs, project files or downloaded copies are needed.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const root = path.join(__dirname, '..');
const base = fs.existsSync(path.join(root,'src','layout.html'))?path.join(root,'src'):root;
const read = name => fs.readFileSync(path.join(base, name), 'utf8');
const modules = ['01-core.js','02-catalog.js','03-save.js'].map(name=>read('js/'+name));
const starters = JSON.parse(read('post/starters.json'));
const handbook = JSON.parse(read('sources/handbook.json'));
const globals = JSON.stringify({starters,handbook}).replaceAll('<','\\u003c');
const template = read('layout.html').replace('DOCUMENTTITLE','New project · LVZ Media')
  .replace('/*CSS*/','body{color:navy}')
  .replace('<!--BUNDLES-->',()=>'<script id="globals" type="application/json">'+globals+'</script>'+
    '<script type="application/json" id="project">null</script>'+
    '<script id="application">(()=>{\n'+modules.join('\n')+'\n})();</script>');

function only(html, pattern) {
  const all=Array.from(html.matchAll(pattern));
  assert.equal(all.length,1,'Expected one '+pattern.toString());
  return all[0][0];
}
function readPage(html) {
  assert.doesNotMatch(html,/<(?:script|template)\b[^>]*\bid="(?:library|room-script|room-template)"/i);
  const tags=Array.from(html.matchAll(/<script\b[^>]*>[\s\S]*?<\/script>/gi),m=>m[0]);
  assert.equal(tags.length,3);
  const map={
    base:{outerHTML:only(html,/<template id="base">[\s\S]*?<\/template>/gi),content:{cloneNode:()=>({})}},
    style:{outerHTML:only(html,/<style id="style">[\s\S]*?<\/style>/gi)},
    toast:{hidden:true}
  };
  for(const id of ['globals','project','application']){
    const matches=tags.filter(s=>s.slice(0,s.indexOf('>')).includes('id="'+id+'"'));
    assert.equal(matches.length,1);
    const outerHTML=matches[0];
    map[id]={outerHTML,textContent:outerHTML.slice(outerHTML.indexOf('>')+1,-9)};
  }
  const noscript={outerHTML:only(html,/<noscript>[\s\S]*?<\/noscript>/gi)};
  const metas=Array.from(html.matchAll(/<meta\b[^>]*>/gi),m=>({outerHTML:m[0]}));
  assert.ok(metas.some(m=>m.outerHTML.includes('Content-Security-Policy')));
  const app=map.application.textContent;
  // Do not evaluate arbitrary code from an HTML argument.
  for(const script of modules)assert.ok(app.includes(script),'Template differs from the local save functions');
  new vm.Script(app);
  let blob=null,saved=null;
  class LocalURL extends URL {
    static createObjectURL(file){blob=file;return 'blob:synthetic'}
    static revokeObjectURL(){}
  }
  const document={
    body:{prepend(){},append(){}},
    getElementById(id){return map[id]||null},
    querySelector(selector){assert.equal(selector,'noscript');return noscript},
    querySelectorAll(selector){assert.equal(selector,'head meta');return metas},
    createElement(tag){
      assert.equal(tag,'a');
      return {click(){assert.equal(this.href,'blob:synthetic');saved={name:this.download,blob}},remove(){}};
    }
  };
  const api=vm.runInNewContext(modules.join('\n')+
    '\n({project:()=>P,create:o=>P=newProject(o),save:()=>downloadApp(P),blank:()=>downloadApp(null,true),validate})',
    {document,location:{pathname:'/template.html'},Blob,URL:LocalURL,crypto:webcrypto,structuredClone,setTimeout:()=>0,clearTimeout(){}},{timeout:1200});
  return {api,map,async download(clean=false){
    saved=null;
    if(clean)api.blank();else api.save();
    assert.ok(saved?.blob);
    assert.match(saved.blob.type,/text\/html/);
    const result={name:saved.name,html:await saved.blob.text()};
    saved=null;
    return result;
  }};
}
async function roundtrip(html,kind) {
  const fresh=readPage(html);
  assert.equal(fresh.api.project(),null);
  const name='Example · '+kind+' <Demo> & “Draft”';
  const marker='Round trip only </script><script>alert(1)</script> & \u2028 ★';
  const q=fresh.api.create({kind,title:name,revision:'a1',timebase:kind==='design'?'Still images':'29.97 DF'});
  assert.equal(q.pack,'');
  for(const [key,source] of [['tasks','tasks'],['checks','checks'],['deliverables','deliverables'],['team','roles'],['sections','outline']]){
    const n=kind==='blank'?0:starters.base[source].length+starters[kind][source].length;
    assert.equal(q[key].length,n,key+' count');
  }
  q.brief.purpose=marker;
  if(q.tasks.length)q.tasks[0].state='In progress';
  q.notes.push({id:'synthetic-note',title:'Synthetic note',detail:marker,frame:0,state:'Open'});
  const initial=JSON.stringify(q);
  const first=await fresh.download();
  assert.match(first.name,/a1 - Working guide\.html$/);
  assert.equal(JSON.stringify(q),initial,'Downloading changed the active model');
  assert.ok(!first.html.includes(marker),'Raw script delimiter in HTML');
  assert.match(first.html,/&lt;Demo&gt; &amp; “Draft”/);
  const reopened=readPage(first.html);
  const loaded=reopened.api.project();
  assert.equal(reopened.api.validate(loaded).id,q.id);
  assert.notEqual(loaded.edition,q.edition);
  assert.deepEqual({...structuredClone(loaded),edition:q.edition},structuredClone(q));
  assert.equal(reopened.map.application.outerHTML,fresh.map.application.outerHTML);
  assert.equal(reopened.map.globals.textContent,fresh.map.globals.textContent);
  loaded.brief.revision='a2';
  const second=await reopened.download();
  const later=readPage(second.html);
  assert.equal(later.api.project().brief.revision,'a2');
  assert.equal(later.api.project().notes[0].detail,marker);
  assert.notEqual(later.api.project().edition,loaded.edition);
  assert.equal(later.api.project().id,q.id);
  const clean=await later.download(true);
  assert.equal(clean.name,'LVZ Media - Project template.html');
  assert.equal(readPage(clean.html).api.project(),null);
  for(const text of [q.id,loaded.edition,'Round trip only','synthetic-note',name])assert.ok(!clean.html.includes(text));
}
(async()=>{
  const input=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):template;
  const kinds=['blank','live','interview','film','design','social'];
  for(const kind of kinds)await roundtrip(input,kind);
  console.log('PASS · six synthetic projects, two HTML save and reopen cycles each, clean template reset, model identity, escaping and starter counts.');
})().catch(err=>{console.error(err);process.exitCode=1});
