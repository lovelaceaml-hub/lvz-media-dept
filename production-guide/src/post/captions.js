const captions=(()=>{
  'use strict';
  const MAX_INPUT=4*1024*1024, MAX_ROWS=10000, MAX_TEXT=4096, LIMIT_MS=360000000;
  const clock=/^((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{1,3})[ \t]*-->[ \t]*((?:\d{1,2}:)?\d{2}:\d{2}[.,]\d{1,3})(?:[ \t]+(.*))?$/;
  const entities={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',lrm:'\u200e',rlm:'\u200f',colon:':'};
  const validateRate=fps=>{
    if(!Number.isFinite(fps)||fps<1||fps>240)throw Error('Use a numeric frame rate from 1 to 240 fps.');
  };
  function milliseconds(text){
    const [time,decimal]=text.split(/[.,]/);
    const values=time.split(':').map(Number), s=values.pop(), m=values.pop(), h=values.pop()||0;
    if(s>59||m>59)return NaN;
    return ((h*60+m)*60+s)*1000+Number(decimal.padEnd(3,'0'));
  }
  function timestamp(time,separator){
    const pad=n=>String(n).padStart(2,'0');
    return [Math.floor(time/3600000), Math.floor(time/60000)%60, Math.floor(time/1000)%60]
      .map(pad).join(':')+separator+String(time%1000).padStart(3,'0');
  }
  function percent(s){
    return /^(?:\d{1,3}(?:\.\d{1,8})?|\.\d{1,8})%$/.test(s)&&parseFloat(s)<=100;
  }
  function settings(text,warn){
    if(!text)return '';
    if(text.length>256){warn('Dropped overly long WebVTT settings');return '';}
    const kept=[], seen=new Set();
    for(const token of text.trim().split(/\s+/)){
      const pair=token.split(':'), [key,value]=pair;
      if(key==='region'){warn('Omitted WebVTT region placement');continue;}
      const [v,align,...extra]=(value||'').split(',');
      let ok=false;
      if(pair.length===2 && !extra.length && !seen.has(key)){
        if(key==='align')ok=/^(?:left|right|center|start|end)$/.test(value);
        if(key==='vertical')ok=/^(?:lr|rl)$/.test(value);
        if(key==='size')ok=percent(value);
        if(key==='line')ok=(v==='auto'||/^-?\d{1,6}$/.test(v)||percent(v))
          &&(align===undefined||/^(?:start|center|end)$/.test(align));
        if(key==='position')ok=(v==='auto'||percent(v))
          &&(align===undefined||/^(?:line-left|center|line-right|auto)$/.test(align));
      }
      if(!ok){warn('Dropped invalid or unsupported WebVTT settings');continue;}
      kept.push(token);
      seen.add(key);
    }
    return kept.join(' ');
  }
  function decodeEntities(text){
    const pattern=/&(#(?:[xX][\da-fA-F]{1,7}|\d{1,8})|amp|lt|gt|quot|apos|nbsp|lrm|rlm|colon);/g;
    return text.replace(pattern,(_,key)=>{
      if(key[0]!=='#')return entities[key];
      const code=/^#x/i.test(key)?parseInt(key.slice(2),16):Number(key.slice(1));
      return code<=0||code>0x10ffff||(code>=0xd800&&code<=0xdfff)?'\ufffd':String.fromCodePoint(code);
    });
  }
  // Keep plain text only. Caption text is still untrusted and must be shown with textContent.
  function plain(value,warn){
    let text=value.replace(/\r\n?/g,'\n').replace(/[\u2028\u2029]/g,'\n');
    const before=text;
    text=text.replace(/[\x00-\x08\x0b-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'')
      .replace(/<(script|style|iframe|object|embed|svg|math)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
      .replace(/<br\s*\/?>/gi,'\n')
      .replace(/<!--[\s\S]*?(?:-->|$)|<\/?(?:[a-z][^<>\n]*|(?:\d{2}:)?\d{2}:\d{2}[.,]\d+)>/gi,'')
      .replace(/\{\\[^}\n]*\}/g,'')
      .replace(/\b(?:(?:java|vb)script\s*:|data\s*:\s*(?:text|application|image|video|audio)\/)\S*/gi,'');
    if(before!==text)warn('Removed formatting or unsafe text');
    return text.split('\n').map(line=>line.trim()).filter(Boolean).join('\n');
  }
  function parse(sourceText,numericFPS){
    validateRate(numericFPS);
    if(typeof sourceText!=='string'||sourceText.length>MAX_INPUT)
      throw Error('Choose an SRT or WebVTT text file under 4,194,304 characters.');
    if(sourceText.includes('\0'))throw Error('Use an SRT or WebVTT file saved as UTF-8 text.');
    const lines=sourceText.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n',100001);
    if(lines.length>100000)throw Error('Split tracks longer than 100,000 lines before importing.');
    const rows=[], notices=new Map();
    let i=0, outOfOrder=false;
    const report=(label,line)=>{
      const prev=notices.get(label);
      if(prev)prev.n++;
      else notices.set(label,{n:1,line});
    };
    const hasTime=s=>s!==undefined && s.includes('-->');
    while(i<lines.length&&!lines[i].trim())i++;
    const vtt=i<lines.length && /^WEBVTT(?:[ \t]|$)/.test(lines[i].trim());
    if(vtt){
      i++;
      while(i<lines.length&&lines[i].trim()&&!hasTime(lines[i])){
        const text=lines[i].trim();
        if(/^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(text)||hasTime(lines[i+1]))break;
        report(/^X-TIMESTAMP-MAP/i.test(text)?'Ignored timestamp map and kept local times':
          /^Region:/i.test(text)?'Ignored WebVTT regions':'Ignored WebVTT header metadata',i+1);
        i++;
      }
    }
    let count=0;
    while(i<lines.length){
      if(!lines[i].trim()){i++;continue;}
      const first=i+1, head=lines[i].trim();
      const metadata=/^(NOTE|STYLE|REGION)(?:\s|$)/.exec(head);
      if(metadata){
        report({NOTE:'Ignored comments',STYLE:'Ignored WebVTT styles',REGION:'Ignored WebVTT regions'}[metadata[1]],first);
        while(i<lines.length&&lines[i].trim())i++;
        continue;
      }
      if(++count>MAX_ROWS)throw Error('Split tracks with more than 10,000 cues before importing.');
      const warnings=new Set();
      const warn=label=>warnings.add(label);
      const skip=label=>report(label,first);
      if(!hasTime(head)&&hasTime(lines[i+1])){
        if(!/^\d+$/.test(head))warn('Replaced custom cue identifiers with sequence numbers');
        i++;
      }
      const timing=clock.exec(lines[i++].trim());
      const start=i;
      while(i<lines.length&&lines[i].trim()){
        if(clock.test(lines[i].trim())||(/^\d+$/.test(lines[i].trim())&&hasTime(lines[i+1]))){
          warn('Recovered cues with a missing blank separator');
          break;
        }
        i++;
      }
      if(!timing){skip('Skipped malformed cues');continue;}
      const a=milliseconds(timing[1]), b=milliseconds(timing[2]);
      if(!Number.isFinite(a)||!Number.isFinite(b)||b<=a||b>=LIMIT_MS){
        skip('Skipped invalid or reversed time ranges');continue;
      }
      let frame=Math.round(a*numericFPS/1000);
      let end=Math.round(b*numericFPS/1000);
      if(end<=frame){
        // Center a sub-frame interval on its nearest visible frame instead of shifting both ends late.
        frame=Math.floor((a+b)*numericFPS/2000);
        end=frame+1;
        warn('Extended short cues to one frame');
      }
      if(Math.round(end*1000/numericFPS)>=LIMIT_MS){
        skip('Skipped cues at or beyond 100 hours');continue;
      }
      const body=lines.slice(start,i).join('\n');
      if(body.length>MAX_TEXT*6){skip('Skipped cues longer than 4,096 characters');continue;}
      const decoded=decodeEntities(body);
      if(decoded.length>MAX_TEXT){skip('Skipped cues longer than 4,096 characters');continue;}
      const detail=plain(decoded,warn);
      if(!detail){skip('Skipped empty cues');continue;}
      const placement=settings(timing[3],warn);
      if(rows.length && frame<rows[rows.length-1].frame)outOfOrder=true;
      rows.push({title:'',group:'Caption',frame,end,detail,...(placement?{placement}:{})});
      for(const w of warnings)report(w,first);
    }
    if(!rows.length)throw Error('No usable captions. Choose an SRT or WebVTT file with increasing start and end times and text below each time range.');
    if(outOfOrder)rows.sort((a,b)=>a.frame-b.frame);
    let overlaps=0,lastEnd=-1;
    rows.forEach((row,n)=>{
      row.title='Cue '+String(n+1).padStart(3,'0');
      if(row.frame<lastEnd)overlaps++;
      lastEnd=Math.max(lastEnd,row.end);
    });
    const warnings=Array.from(notices,([why,{n,line}])=>
      why+(n>1?' ('+n+' occurrences, first at line '+line+')':' at line '+line)+'.');
    if(outOfOrder)warnings.push('Sorted cues by their start time.');
    if(overlaps)warnings.push('Kept '+overlaps+' overlapping '+(overlaps===1?'cue':'cues')+'. Review them together.');
    return {rows,warnings};
  }
  function write(rows,numericFPS,format){
    validateRate(numericFPS);
    if(format!=='srt' && format!=='vtt')throw Error('Choose srt or vtt for the caption format.');
    if(!Array.isArray(rows)||!rows.length||rows.length>MAX_ROWS)
      throw Error('Choose a track containing 1 to 10,000 caption cues.');
    const vtt=format==='vtt', separator=vtt?'.':',';
    const parts=vtt?['WEBVTT\n\n']:[];
    let size=vtt?8:0, lines=vtt?2:0;
    const clean=[];
    rows.forEach((row,index)=>{
      const fail=reason=>{throw Error('Cue '+(index+1)+' '+reason+'.');};
      if(!row||!Number.isSafeInteger(row.frame)||!Number.isSafeInteger(row.end)
        ||row.frame<0||row.end<=row.frame||Math.round(row.end*1000/numericFPS)>=LIMIT_MS)
        fail('needs a nonnegative start frame and a later end frame below 100 hours');
      if(typeof row.detail!=='string'||!row.detail.trim()||row.detail.length>MAX_TEXT)
        fail('needs plain text of 1 to 4,096 characters');
      if(/\n[ \t]*\n/.test(row.detail.replace(/\r\n?/g,'\n').trim()))
        fail('has an empty line between words. Use one line break or split the cue');
      const safe=plain(row.detail,()=>fail('contains formatting or unsafe text. Use plain text'));
      if(!safe)fail('needs readable text');
      const escaped=vtt?safe.replace(/&/g,'&amp;'):safe.replace(/&(?=(?:#(?:[xX][\da-fA-F]{1,7}|\d{1,8})|[A-Za-z]+);)/g,'&amp;');
      const text=escaped.replace(/</g,'&lt;').replace(/>/g,'&gt;');
      if(vtt&&row.placement!=null&&typeof row.placement!=='string')fail('needs valid WebVTT placement');
      const pos=vtt?settings(row.placement,()=>fail('contains unsupported WebVTT placement')):'';
      const start=timestamp(Math.round(row.frame*1000/numericFPS),separator);
      const end=timestamp(Math.round(row.end*1000/numericFPS),separator);
      const body=start+' --> '+end+(pos?' '+pos:'')+'\n'+text+'\n\n';
      size+=body.length+(vtt?0:String(index+1).length+1);
      lines+=(vtt?3:4)+text.split('\n').length-1;
      if(size>MAX_INPUT||lines>=100000)throw Error('Split the track before exporting. The text exceeds the file limits.');
      clean.push({frame:row.frame,body});
    });
    if(clean.length!==rows.length)throw Error('The caption list contains a missing row.');
    clean.sort((a,b)=>a.frame-b.frame);
    clean.forEach(({body},n)=>parts.push((vtt?'':(n+1)+'\n')+body));
    return parts.join('');
  }
  return {parse,write};
})();
