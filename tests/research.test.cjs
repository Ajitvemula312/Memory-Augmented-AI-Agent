'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {Book,delta,markdown,demoSources}=require('../web/research.js');

function notebook(rows=demoSources){
  const b=new Book();
  b.addMany(rows);
  return b;
}
function notes(...bodies){
  return notebook(bodies.map((body,i)=>({title:'Trial '+i,body})));
}
const ids=r=>r.refs.map(x=>x.id).sort();

test('compare changes in each study, never across papers',()=>{
  const b=notebook(),r=b.ask('Does camera switching improve accuracy across the three studies?');
  assert.equal(r.heading,'Mixed directions');
  assert.deepEqual(ids(r),['S1','S2','S3']);
  assert.deepEqual(r.refs.map(x=>x.change.d).sort((a,b)=>a-b),[-4,12,24]);
  for(const ref of r.refs){
    assert.ok(ref.sample);
    assert.equal(b.get(ref.id).body.split('\n')[ref.line-1],ref.quote);
    assert.ok(r.text.includes('['+ref.id+']'));
  }
});
test('side-by-side cells resolve to the right lines',()=>{
  const r=notebook().ask('Show the study matrix.');
  assert.equal(r.matrixRows.length,3);
  for(const row of r.matrixRows){
    assert.deepEqual(['Method','Finding','Limits'].map(k=>row.cells[k].line),[1,2,4]);
  }
  const mixed=notes('Method: Tested on one dataset.','Accuracy improved.').ask('Show the study matrix.');
  assert.equal(mixed.matrixRows[0].cells.Finding,undefined);
  assert.equal(mixed.matrixRows[1].cells.Limits,undefined);
});
test('latency alias and scope persist through a follow-up',()=>{
  const b=notebook();
  const r=b.ask('Compare latency across S2 and S3');
  assert.deepEqual(ids(r),['S2','S3']);
  assert.equal(r.refs[0].change.label,'+90 ms');
  assert.deepEqual(ids(b.ask('What are their limitations?',r.refs)),['S2','S3']);
  b.get('S2').enabled=false;
  assert.deepEqual(b.ask('Compare S2 and S3').refs,[]);
  assert.deepEqual(ids(b.ask('Compare study designs')),['S1','S3']);
});
test('missing evidence and absent metrics',()=>{
  const b=notebook();
  for(const q of ['How did mortality change with camera switching?','What about glaciers?','Compare S9 and S1']){
    assert.equal(b.ask(q).refs.length,0);
  }
  b.sources.forEach(s=>s.enabled=false);
  assert.equal(b.ask('Compare findings').refs.length,0);
});
test('do not manufacture a change from different settings, units or ranges',()=>{
  for(const quote of ['Accuracy ranged from 10% to 30%.','Accuracy and precision went from 10% to 90%.',
    'Latency fell from 2 s to 50 ms.','Accuracy rose from 9% to 300%.','Accuracy could rise from 1% to 2%.',
    'Accuracy did not rise from 10% to 20%.','Accuracy went from 55 ms to 90 ms.']){
    assert.equal(delta(quote),null,quote);
  }
  const r=notes('Accuracy was 78%.','Accuracy was 83%.').ask('Compare accuracy');
  assert.equal(r.compared.length,0);
  assert.equal(delta('Accuracy rose from 86.1% to 86.4%.').label,'+0.3 pp');
});
test('distinguish possible opposing language from numeric measurements',()=>{
  const a=notes('Accuracy increased in fog.','Accuracy dropped in daylight.');
  assert.equal(a.ask('Compare accuracy').heading,'Possible disagreement');
  assert.notEqual(notes('Accuracy increased.','Accuracy did not decline.').ask('Compare accuracy').heading,'Possible disagreement');
});
test('original whitespace, sentence and line offsets are stable',()=>{
  const body='\n  Notes by Dr. Jones. Accuracy rose from 72.2% to 74.3%.';
  const b=notes(body),r=b.ask('Compare accuracy').refs[0];
  assert.equal(r.line,2);
  assert.equal(r.quote,'Accuracy rose from 72.2% to 74.3%.');
  assert.equal(body.split('\n')[r.line-1].slice(r.column),r.quote);
});
test('export identifies revisions and edits invalidate stale citations',()=>{
  const b=notebook(),q='Compare S2 accuracy',r=b.ask(q),old=r.refs[0];
  assert.ok(b.current(old));
  b.edit('S2',{title:'New title',body:'Accuracy improved.'});
  assert.ok(!b.current(old));
  const text=markdown(q,r,b);
  assert.match(text,/Earlier citation/);
  assert.match(text,/fictional example/);
  assert.match(text,/line 2, revision 1/);
  b.remove('S2');
  assert.equal(b.ask('Compare S2 accuracy').refs.length,0);
});
test('save and reopen after deletion preserves source IDs and exclusions',()=>{
  const b=notebook();
  b.remove('S1');b.get('S2').enabled=false;
  b.edit('S3',{title:'Clean',body:'Accuracy rose from 22% to 51%.'});
  const c=new Book();
  c.restore(b.dump());
  assert.equal(c.dump(),b.dump());
  assert.deepEqual(ids(c.ask('Compare accuracy')),['S3']);
  assert.equal(c.addMany([{title:'Independent',body:'A new note'}])[0].id,'S4');
});
test('bulk import rejects unsafe or duplicate data without partial additions',()=>{
  const b=notebook();
  for(const url of ['javascript:alert(1)','https://user:pass@example.org/','data:text/plain,foo']){
    assert.throws(()=>b.addMany([{title:'Study',body:'Fine',url}]));
  }
  assert.throws(()=>b.addMany([{title:'New',body:'New'},demoSources[0]]));
  assert.throws(()=>b.restore('{"format":"recall-notes-1","sources":[{}]}'));
  assert.throws(()=>b.addMany([{title:'Long',body:'a'.repeat(60001)}]));
  assert.equal(b.sources.length,3);
});
test('tab isolation and URLs in the Markdown export',()=>{
  const b=notebook([{title:'A',url:'https://example.org/b',body:'Accuracy fell from 82% to 80%.'}]);
  const c=new Book();
  assert.equal(c.ask('Compare accuracy').refs.length,0);
  const q='Compare accuracy';
  assert.match(markdown(q,b.ask(q),b),/https:\/\/example\.org\/b/);
});
test('an unseen condition cannot inherit an effect from another setting',()=>{
  const b=notebook();
  assert.equal(b.ask('Does camera switching improve accuracy in snow?').refs.length,0);
  assert.deepEqual(ids(b.ask('What happened to accuracy at night in S2?')),['S2']);
  assert.deepEqual(ids(b.ask('Show the study matrix for S1 and S3?')).filter((v,i)=>i%3===0),['S1','S3']);
});
