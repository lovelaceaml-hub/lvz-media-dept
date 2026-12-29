'use strict';
// Synthetic fixtures only. Run node --test checks/captions.test.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const code=fs.readFileSync(path.join(__dirname,'../src/post/captions.js'),'utf8');
const scope=Object.create(null);
const {parse,write}=vm.runInNewContext(code+'\ncaptions;',scope,{timeout:1000});
const normal=x=>JSON.parse(JSON.stringify(x));
const cue=(frame,end,detail='Text')=>({frame,end,detail});
const warnings=(p,re)=>assert.match(p.warnings.join('\n'),re);
const srt='1\n00:00:00,000 --> 00:00:01,000\nFirst\nSecond\n\n2\n00:00:01,000 --> 00:00:02,200\nNext';
const vtt='WEBVTT\n\n00:02.200 --> 00:04.100 line:91%,end position:74.5%,center size:39% align:center\nOne &amp; two\nNext\n';
test('The utility does not install globals or require a browser',()=>{
  assert.deepEqual(Object.keys(scope),[]);
  assert.equal(typeof parse,'function');
  assert.equal(typeof write,'function');
  assert.doesNotMatch(code,/<\/script[\s>]|document\.|window\.|globalThis\.|require\(|\beval\(|\bfetch\(/i);
});
test('BOM, CRLF, CR, adjacent cues, zero origin and exclusive out',()=>{
  for(const newline of ['\r','\n','\r\n']){
    const p=normal(parse('\uFEFF'+srt.replaceAll('\n',newline),25));
    assert.deepEqual(p,{rows:[
      {title:'Cue 001',group:'Caption',frame:0,end:25,detail:'First\nSecond'},
      {title:'Cue 002',group:'Caption',frame:25,end:55,detail:'Next'}
    ],warnings:[]});
    assert.equal(write(p.rows,25,'srt').trimEnd(),srt);
  }
});
test('Positioned VTT stays positioned in VTT and exports as plain SRT',()=>{
  const p=parse(vtt,30);
  assert.equal(p.warnings.length,0);
  assert.equal(p.rows[0].detail,'One & two\nNext');
  assert.equal(p.rows[0].placement,'line:91%,end position:74.5%,center size:39% align:center');
  const out=write(p.rows,30,'vtt');
  assert.match(out,/^WEBVTT\n\n00:00:02\.200 --> 00:00:04\.100 line:/);
  assert.deepEqual(normal(parse(out,30)),normal(p));
  const plain=write(p.rows,30,'srt');
  assert.doesNotMatch(plain,/WEBVTT|align:|size:|position:|line:/);
  assert.equal(parse(plain,30).rows[0].detail,p.rows[0].detail);
});
test('Valid WebVTT setting variants survive',()=>{
  for(const setting of ['line:-1,start position:50%,line-left size:100% align:left vertical:rl',
    'line:0%,center position:100%,line-right size:0% align:right vertical:lr',
    'line:auto position:auto align:end','line:5 align:start']){
    const input='WEBVTT example\n\n00:02.000 --> 00:03.000 '+setting+'\nWords';
    const p=parse(input,25);
    assert.equal(p.warnings.length,0);
    assert.equal(p.rows[0].placement,setting);
    assert.equal(parse(write(p.rows,25,'vtt'),25).rows[0].placement,setting);
  }
});
test('Region, style, comments, custom IDs and a timestamp map produce explicit warnings',()=>{
  const source=[
    'WEBVTT\nX-TIMESTAMP-MAP=LOCAL:00:00:00.000,MPEGTS:900000\nRegion: id=one',
    'NOTE a comment\nnot cue text',
    'STYLE\n::cue { color: red }',
    'REGION\nid:one\nwidth:20%',
    'note-a\n00:00.200 --> 00:01.900 region:one align:start\n<v Speaker>hello</v>'
  ].join('\n\n');
  const p=parse(source,30);
  assert.equal(p.rows.length,1);
  assert.equal(p.rows[0].detail,'hello');
  assert.equal(p.rows[0].frame,6);
  assert.equal(p.rows[0].placement,'align:start');
  for(const pattern of [/regions/i,/region placement/i,/styles/i,/timestamp map/i,/comments/i,/identifiers/i,/formatting/i])warnings(p,pattern);
});
test('Malformed, reversed and empty cues are skipped while valid cues survive',()=>{
  const p=parse(['bad input','2\n00:65:00,000 --> 00:66:00,000\nA',
    '3\n00:00:05,000 --> 00:00:05,000\nB',
    '4\n00:00:01,000 --> 00:00:00,000\nC',
    '5\n00:00:01,000 --> 00:00:02,000',
    '6\n00:00:01,000 --> 00:00:02,000\nD'].join('\n\n'),25);
  assert.equal(p.rows.length,1);
  assert.equal(p.rows[0].detail,'D');
  warnings(p,/malformed/);warnings(p,/reversed/);warnings(p,/empty/);
});
test('Missing cue separators recover adjacent numbered or unnumbered cues',()=>{
  const p=parse(srt.replace('\n\n','\n')+'\n00:00:02,200 --> 00:00:03,000\nLast',25);
  assert.deepEqual(normal(p.rows.map(r=>r.detail)),['First\nSecond','Next','Last']);
  warnings(p,/missing blank/);
});
test('Overlaps remain present after stable sorting. Nested overlaps count separately',()=>{
  const source=['00:00:01,000 --> 00:00:02,000\nB','00:00:00,000 --> 00:00:08,000\nA',
    '00:00:02,500 --> 00:00:04,000\nC','00:00:02,500 --> 00:00:03,000\nD'].join('\n\n');
  const p=parse(source,24);
  warnings(p,/Sorted/);warnings(p,/3 overlapping/);
  assert.deepEqual(normal(p.rows.map(r=>r.detail)),['A','B','C','D']);
  assert.equal(p.rows[0].end,192);
  const input=Object.freeze([Object.freeze(cue(2,9,'B')),Object.freeze(cue(1,3,'A'))]);
  assert.equal(parse(write(input,24,'srt'),24).rows[0].detail,'A');
  assert.equal(input[0].detail,'B');
});
test('Sub-frame cues have a visible duration and a warning',()=>{
  const p=parse('00:00:00,001 --> 00:00:00,002\nQuick',24);
  assert.equal(p.rows[0].frame,0);assert.equal(p.rows[0].end,1);warnings(p,/one frame/);
});
test('Plain multilingual text, entities, music symbols and tags',()=>{
  const p=parse('WEBVTT\n\n00:00.000 --> 00:02.000\n<c.ok>¡Hola! 你好</c><br>♪ &#x266a; &lt; 9 &amp; 8 &gt; 2\n{\\an8}<b>مرحبا</b>',24);
  assert.equal(p.rows[0].detail,'¡Hola! 你好\n♪ ♪ < 9 & 8 > 2\nمرحبا');
  warnings(p,/formatting/);
  for(const format of ['srt','vtt'])assert.equal(parse(write(p.rows,24,format),24).rows[0].detail,p.rows[0].detail);
});
test('Source millisecond boundaries stay within one frame, including very short cues',()=>{
  const stamp=t=>[Math.floor(t/3600000),Math.floor(t/60000)%60,Math.floor(t/1000)%60].map(v=>String(v).padStart(2,'0')).join(':')+','+String(t%1000).padStart(3,'0');
  for(const fps of [1,23.976,24,25,30000/1001,29.97,50,60000/1001,60,120,240]){
    const samples=[[25,26],[1,42],[1000,1001],[18003599,18103600],[185319099,185319104]];
    for(let a=1;a<=100;a+=3)samples.push([a,a+1]);
    for(const [a,b]of samples){
      const [r]=parse(stamp(a)+' --> '+stamp(b)+'\nText',fps).rows;
      assert.ok(Math.abs(r.frame-a*fps/1000)<=1+1e-7 && Math.abs(r.end-b*fps/1000)<=1+1e-7,
        'More than one frame drift at '+fps+' fps for '+a+' to '+b+' ms');
      assert.ok(r.end>r.frame);
    }
  }
});
test('Round trips keep frames exactly, including long durations at fractional rates',()=>{
  for(const rate of [1,10,24000/1001,23.976,24,25,29.97,30000/1001,30,48,50,59.94,60000/1001,60,120,240]){
    const rows=[cue(0,1),cue(2,4),cue(35,50,'one\ntwo'),cue(59,70),cue(Math.floor(3600*rate),Math.floor(3600*rate)+1),cue(Math.floor(350000*rate),Math.floor(350000*rate)+3,'last')];
    for(const f of ['srt','vtt']){
      const p=normal(parse(write(rows,rate,f),rate));
      assert.deepEqual(p.rows.map(({frame,end,detail})=>({frame,end,detail})),rows);
      assert.equal(p.warnings.length,0);
    }
  }
});
test('Only allowlisted placement survives. No script or style payloads are emitted',()=>{
  const unsafe='WEBVTT\n\n00:02.000 --> 00:03.000 position:120% line:0%,url(x) size:-99% align:center align:end onclick:foo\n'+
    '<img src=x onerror="test()">Safe<script>hidden</script> &lt;svg&gt;unwanted&lt;/svg&gt; &#106;avascript:run data:text/html,bad';
  const p=parse(unsafe,25);
  assert.equal(p.rows[0].detail,'Safe');
  assert.equal(p.rows[0].placement,'align:center');
  warnings(p,/settings/);warnings(p,/unsafe/);
  for(const f of ['srt','vtt'])assert.doesNotMatch(write(p.rows,25,f),/script|data:|hidden|unwanted|onclick|url\(|<img|svg/i);
  for(const text of ['<b>title</b>','javascript:run()','data:text/html,unsafe','\u0000test','<iframe>contents</iframe>'])
    assert.throws(()=>write([cue(0,1,text)],25,'vtt'),/plain text/);
  for(const placement of ['region:foo','position:101%','line:-8,end\n\nSTYLE\n','size:10vw','align:start bad:abc',{}])
    assert.throws(()=>write([{...cue(0,5),placement}],25,'vtt'),/placement/);
});
test('Reject invalid formats, unsafe dimensions, bad frame numbers and blank files',()=>{
  for(const fps of [undefined,null,'24',-1,0,0.5,241,Infinity,NaN]){
    assert.throws(()=>parse(srt,fps),/frame rate/);
    assert.throws(()=>write([cue(0,10)],fps,'srt'),/frame rate/);
  }
  for(const bad of ['',null,'\u0000',{},'WEBVTT\n\nSTYLE\nfoo','bad document','00:72.000 --> 00:00.010\ntext','00:00.000 --> 00:02.100\n<script>hidden</script>'])
    assert.throws(()=>parse(bad,25),/caption|file|text/i);
  for(const bad of [cue(-1,1),cue(1,1),cue(0,1.5),cue(0,9e10),cue('0',2),cue(1,2,''),cue(1,3,'\n '),cue(1,3,'A\n\nB'),null])
    assert.throws(()=>write([bad],25,'srt'),/Cue 1/);
  assert.throws(()=>write([],25,'vtt'));
  assert.throws(()=>write(new Array(2),25,'srt'));
  assert.throws(()=>write([cue(1,2)],25,'ass'),/srt or vtt/);
});
test('File, cue, text and output limits are enforced without cutting text silently',()=>{
  assert.throws(()=>parse('x'.repeat(4*1024*1024+1),25),/4,194,304/);
  assert.throws(()=>parse('\n'.repeat(100001),25),/100,000/);
  assert.throws(()=>write(Array(10001).fill(cue(0,2)),25,'srt'),/10,000/);
  assert.throws(()=>parse('00:00.000 --> 00:01.000\ntext\n\n'.repeat(10001),25),/10,000/);
  assert.throws(()=>write([cue(0,2,'y'.repeat(4097))],25,'vtt'),/4,096/);
  const p=parse(srt+'\n\n00:00.000 --> 00:01.000\n'+'a'.repeat(4097),25);
  warnings(p,/4,096/);
  assert.equal(p.rows.length,2);
  const text='&'.repeat(4096);
  assert.equal(parse(write([cue(0,2,text)],25,'vtt'),25).rows[0].detail,text);
  assert.throws(()=>write(Array(225).fill(cue(0,2,text)),25,'vtt'),/limits/);
});
test('Warnings are aggregated even for many invalid blocks',()=>{
  const p=parse('bad\n\n'.repeat(500)+srt,25);
  assert.equal(p.warnings.length,1);
  warnings(p,/500/);
});
test('A full 10,000-cue track is stable and ends at the intended exclusive frame',()=>{
  const high=Array.from({length:10000},(_,i)=>cue(i*37,i*37+33,'Line '+i));
  const text=write(high,30000/1001,'vtt');
  const out=parse(text,30000/1001);
  assert.equal(out.warnings.length,0);
  assert.equal(out.rows.length,10000);
  assert.equal(out.rows[9999].title,'Cue 10000');
  assert.equal(out.rows[9999].end,high[9999].end);
  assert.equal(write(out.rows,30000/1001,'vtt'),text);
});
test('Time-like caption lines and mathematical symbols do not create new cues on round trip',()=>{
  const detail='01:15:01,000 --> 01:16:02,150\n3 < 7 and 9 > 1\nSalt & pepper';
  for(const format of ['srt','vtt']){
    const text=write([cue(10,35,detail)],24,format);
    const p=parse(text,24);
    assert.equal(p.rows.length,1);
    assert.equal(p.rows[0].detail,detail);
    assert.equal(p.warnings.length,0);
    if(format==='srt')assert.match(text,/Salt & pepper/);
  }
});
test('An invalid cue cannot swallow the following valid row',()=>{
  const p=parse('WEBVTT\n\n00:03.000 --> bad\nWrong text\n\n00:05.000 --> 00:06.000\nEnd\n',24);
  assert.equal(p.rows.length,1);
  assert.equal(p.rows[0].detail,'End');
  warnings(p,/malformed/);
});
