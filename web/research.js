'use strict';
// The notebook indexes literal passages. A citation always addresses a specific revision.
const Research = (() => {
  const maxSources=40, maxLength=60000;
  const clean=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
  const common=new Set(('a all an and any are as at about across after before by can could did do does each for from has have how i if in into is it me most my of on or our per please so than that the their them there these they this those to us was we were what when where which who why will with would you your vs between both give tell show compare comparing summarize summarise summary comparison key list find report reported reports shows showed showing compare three paper main result results finding findings source sources paper papers study studies research note notes evidence claim claims data conclusion conclusions explain suggest suggest based according say says said answer answers write look see supports support different difference differences differ same agreement agree disagree disagreement contradict contradictions conflicting conflict conflicts biggest change changes changed overall taken together brief synthesis synthesize takeaways takeaways using used use').split(' '));
  const generic=new Set([
    'about','across','affect','affecting','affects','also','among','analyse','analyze',
    'any','article','articles','better','biggest','cases','caused','common','compare',
    'conclusions','condition','conditions','consistent','contrast','demonstrated','differed','differences','differing',
    'directions','disagree','disagreed','discuss','doing','drop','during','effect','effectiveness',
    'evidence','finds','first','found','gap','gaps','generally','get','greatest',
    'happen','happened','highest','impact','impacts','important','improve','improvements','inconsistent',
    'key','largest','latest','limitation','lowest','magnitude','major','many','matrix',
    'mean','measure','measured','measures','method','more','much','negative','noted',
    'numbers','observations','observed','off','offs','other','outcome','outcomes','overview',
    'performance','please','point','points','positive','problems','provide','regarding','regards',
    'related','reported','reporting','respect','sample','says','second','setting','settings',
    'showing','similarities','strongest','suggest','summarise','summarize','summarized','table','takeaway',
    'taken','terms','their','there','trade','trend','trends','two','under',
    'us','versus','vs','why','work',
  ]);
  const expand = new Map();
  for (const group of [
    'accuracy accuracies accurate correctness', 'delay delays latency speed runtime timing timings',
    'improve improved improvement improves gain gains increase increases increased increasing higher rose rise better boost boosted help helps helped',
    'drop dropped drops decrease decreased decreases declining decline declined reduce reduces reduced reduction fell fall worse lower',
    'limitation limits limit limitations caveat caveats weakness weaknesses biases bias shortcoming shortcomings generalize excluded excludes',
    'method setup design designs methods methodology protocol experiment experiments experimental approach approaches datasets dataset',
    'sample participants participant subjects samples size cohort enrolled enrollment',
    'switch switching switched switches', 'blur blurred blurring', 'risk risks', 'cost costs',
    'camera cameras', 'rain rainy rainfall', 'night nighttime', 'day daylight daytime', 'model models'
  ]) { const words=group.split(' '); for(const t of words)expand.set(t,words[0]); }
  const words=s=>(clean(s).replace(/response time|inference time/g,'latency').match(/[\p{L}\d]+(?:\.\d+)?/gu)||[]).filter(w=>!common.has(w)&&!/^(?:s\d+|s)$/.test(w)).map(w=>expand.get(w)||w);
  function index(body){
    const parts=[];
    body.split('\n').forEach((line,n)=>{
      if(!line.trim())return;
      // Keep decimals, abbreviations and the original offsets intact.
      let start=0;
      function push(end){
        while(start<end){
          let next=Math.min(start+700,end);
          if(next<end){const space=line.lastIndexOf(' ',next);if(space>start+350)next=space}
          const raw=line.slice(start,next),quote=raw.trim();
          if(quote)parts.push({quote,line:n+1,column:start+raw.indexOf(quote),terms:words(quote)});
          start=next;
        }
      }
      for(const m of line.matchAll(/[.!?](?=\s+[\p{Lu}\d])/gu)){
        if(!/\b(?:Dr|Prof|Mr|Ms|al|vs|Fig|Eq|e\.g|i\.e|[A-Z])\.$/.test(line.slice(Math.max(0,m.index-9),m.index+1)))push(m.index+1);
      }
      push(line.length);
    });
    if(!parts.length||parts.length>1800)throw Error('Use a nonempty note with up to 1,800 passages.');
    return parts;
  }
  function prepare(raw){
    if(!raw||typeof raw.title!=='string'||typeof raw.body!=='string'||(raw.url!=null&&typeof raw.url!=='string'))throw Error('Each source needs a title and text.');
    const title=raw.title.trim(),body=raw.body.replace(/\r\n?/g,'\n'),url=(raw.url||'').trim();
    if(!title||title.length>120||/[\n\r]/.test(title)||!body.trim()||body.length>maxLength||body.includes('\0'))throw Error('Use a title up to 120 characters and 1–60,000 characters of plain text.');
    if(url){
      let link;try{link=new URL(url)}catch{}
      if(!link||!['http:','https:'].includes(link.protocol)||link.username||link.password||url.length>1500)throw Error('Enter a public http or https link without login details.');
    }
    return {title,body,url,sample:raw.sample===true,passages:index(body)};
  }
  class Book{
    constructor(){this.sources=[];this.next=1}
    addMany(rows){
      if(!Array.isArray(rows)||!rows.length||rows.length+this.sources.length>maxSources)throw Error('Choose at least one note. Each notebook holds up to 40 sources.');
      const added=rows.map(prepare);
      const existing=new Set(this.sources.map(s=>clean(s.body)));
      for(const s of added){
        if(existing.has(clean(s.body)))throw Error('That text is already in this notebook. Duplicate evidence was skipped.');
        existing.add(clean(s.body));
      }
      for(const s of added){s.id='S'+this.next++;s.rev=1;s.enabled=true;this.sources.push(s)}
      return added;
    }
    edit(id,raw){
      const prev=this.get(id);if(!prev)throw Error('Source no longer available.');
      const updated=prepare({...raw,sample:prev.sample});
      if(this.sources.some(s=>s!==prev&&clean(s.body)===clean(updated.body)))throw Error('That text is already saved under another source.');
      Object.assign(prev,updated,{rev:prev.rev+1});return prev;
    }
    remove(id){this.sources=this.sources.filter(s=>s.id!==id)}
    get(id){return this.sources.find(s=>s.id===id)}
    current(ref){return this.get(ref.id)?.rev===ref.rev}
    dump(){return JSON.stringify({format:'recall-notes-1',sources:this.sources.map(({id,rev,title,body,url,sample,enabled})=>({id,rev,title,body,url,sample,enabled}))},null,2)}
    restore(text){
      let raw;try{raw=JSON.parse(text)}catch{}
      if(raw?.format!=='recall-notes-1')throw Error('Choose a notebook saved by Recall.');
      const pristine=this.next===1;
      const rows=raw.sources;
      if(!Array.isArray(rows)||rows.length>maxSources)throw Error('Invalid notebook.');
      const identifiers=new Set();
      for(const r of rows){
        if(r?.id===undefined)continue;
        if(typeof r.id!=='string'||!/^S[1-9]\d{0,8}$/.test(r.id)||identifiers.has(r.id)||
          !Number.isSafeInteger(r.rev)||r.rev<1||r.rev>1e9)throw Error('Invalid notebook source or revision.');
        identifiers.add(r.id);
      }
      if(identifiers.size&&identifiers.size!==rows.length)throw Error('Incomplete source IDs.');
      const added=this.addMany(rows);
      added.forEach((s,i)=>{
        s.enabled=rows[i].enabled!==false;
        if(pristine&&identifiers.size){s.id=rows[i].id;s.rev=rows[i].rev;this.next=Math.max(this.next,Number(s.id.slice(1))+1)}
      });
      return added;
    }
    ask(query,previous=[]){return retrieve(query,this.sources.filter(s=>s.enabled),previous)}
  }
  // Only compare explicit, named before/after pairs. Do not subtract values from separate papers.
  const metricPattern=/\b(accuracy|precision|recall|f1(?: score)?|sensitivity|specificity|error rate|success rate|response time|latency|completion rate|conversion rate|failure rate|mortality|retention|auc|auroc|throughput|mae|rmse)\b/gi;
  const pairPattern=/\bfrom\s+(\d+(?:\.\d+)?)\s*(%|ms|seconds?|s|fps)?\s+to\s+(\d+(?:\.\d+)?)\s*(%|ms|seconds?|s|fps)?(?![\w%])/i;
  function delta(quote){
    const metrics=[...quote.matchAll(metricPattern)];
    if(metrics.length!==1||quote.match(/\bfrom\s+\d/gi)?.length!==1)return null;
    const name=metrics[0][0].toLowerCase();
    const m=quote.slice(metrics[0].index+name.length).match(pairPattern);
    if(!m||/\b(?:ranging|varying|vary|range|ranged|ranges|varied|between|confidence interval|ci|may|might|could|hypothes\w*|expected|target|projected|not|never|simulated range)\b/i.test(quote))return null;
    const unit=(m[4]||'').toLowerCase();
    if(['s','sec','seconds','second','ms'].includes(unit)&&!['response time','latency'].includes(name))return null;
    if(unit==='fps'&&name!=='throughput')return null;
    if(!unit&&/\d\s+[a-z]+\s+to/i.test(m[0]))return null;
    if((m[2]&&m[2].toLowerCase()!==unit)||(!unit&&!/^(auc|auroc|mae|rmse|f1|f1 score)$/.test(name)))return null;
    const a=Number(m[1]),b=Number(m[3]);
    if(!Number.isFinite(a+b)||(unit==='%'&&Math.max(a,b)>100))return null;
    const d=Number((b-a).toFixed(6));
    const units=unit==='%'?'pp':unit;
    return {name:name==='response time'?'latency':name,units,a,b,d,label:(d>0?'+':'')+d+(units?' '+units:'')};
  }
  function opposing(refs){
    const groups=new Map();
    for(const r of refs){
      const hits=[...r.quote.matchAll(metricPattern)];
      if(hits.length!==1||r.kind!=='Finding'||/\b(?:not|no|could|might|may|without|expected|predict\w*|would|but|unclear|whether|uncertain|hypoth\w*)\b/i.test(r.quote))continue;
      const metric=hits[0][0].toLowerCase();
      const up=/\b(?:rose|increased|higher|gained|improved)\b/i.test(r.quote);
      const down=/\b(?:fell|decreased|lower|declined|dropped|reduced)\b/i.test(r.quote);
      if(up===down||(/improved/i.test(r.quote)&&!/^(accuracy|recall|precision|sensitivity|specificity|f1|success rate|auc|auroc)$/.test(metric)))continue;
      const signs=groups.get(metric)||{metric};
      signs[up?'up':'down']=r.id;
      if(signs.up&&signs.down&&signs.up!==signs.down)return signs;
      groups.set(metric,signs);
    }
  }
  function category(quote){
    if(/\b(?:limitation|caveat|excluded|only (?:included|tested|assessed|studied|one)|did not (?:test|evaluate|include)|limited to|not assessed|small sample|not generaliz|single.site|unmeasured|bias)\w*\b/i.test(quote))return 'Limits';
    if(/\b(?:from \d|found|observed|concluded|improved|fell|rose|reported|finding|result|no (?:effect|change|difference|improvement)|unchanged|worsened|higher|lower|better|worse|gained|dropped|declined|reduced|declined|increased|decreased|outperform|scored|achieved|associated|correlated)\w*\b|\d\s*%/i.test(quote))return 'Finding';
    if(/\b(?:setup|method\w*|sample|(?:we )?(?:tested|replayed|evaluated|surveyed|interviewed)|participants|subjects|trials|patients|protocol|scenes|dataset|randomized|recordings|enrolled|n\s*=)\b/i.test(quote))return 'Method';
    return 'Passage';
  }
  const noMatch='I couldn’t find a passage that answers that in the selected notes. Try a specific term from the paper or add another source.';
  function retrieve(query,selected,previous){
    if(query.length>2000)return {text:'Try a shorter question or use Add source to save this passage.',refs:[]};
    const q=clean(query),ids=[...new Set((q.match(/\bs\d+\b/g)||[]).map(t=>t.toUpperCase()))];
    if(ids.some(id=>!selected.some(s=>s.id===id)))return {text:'One of those source IDs is missing or unchecked. Review the selection in Sources.',refs:[]};
    let sources=ids.length?selected.filter(s=>ids.includes(s.id)):selected;
    if(!sources.length)return {text:'Add a source or select at least one note in Sources before asking a research question.',refs:[]};
    const mode=/\b(?:limitation\w*|caveats?|weakness\w*|gaps?|limits?|bias\w*)\b/.test(q)?'Limits':/\b(?:samples?|sample sizes?|designs?|method\w*|cohort|participants|subjects|setup|datasets?|how many|protocol|n\s*=)\b/.test(q)?'Method':'Finding';
    const compare=/\b(?:compar\w*|vs|versus|contrast|synthesis|summari\w*|brief|differences?|differ|disagree\w*|agree\w*|conflict\w*|contradict\w*|findings?|results?|across|studies|papers|notes|sources|overview|common|takeaways?)\b/.test(q);
    const follow=/\b(?:they|their|these|them|those|both|that|same|also|what about|how about|it)\b/.test(q);
    if(!ids.length&&follow&&previous.length){
      const focus=sources.filter(s=>previous.some(p=>p.id===s.id&&p.rev===s.rev));
      if(!focus.length)return {text:'Those citations were edited, removed or unchecked. Ask a fresh question about the current sources.',refs:[]};
      sources=focus;
    }
    const matrix=/\b(?:matrix|side[ -]by[ -]side|table)\b/.test(q);
    const queryTerms=[...new Set(words(q.replace(/side[ -]by[ -]side/g,' ')).filter(t=>!generic.has(t)))];
    if(matrix){
      // Each cell is an actual passage. Missing methods or limitations stay blank.
      const matrixRows=[],refs=[];
      for(const source of sources.slice(0,8)){
        const cells={};
        for(const kind of ['Method','Finding','Limits']){
          const task=kind==='Method'?'Compare methods':kind==='Limits'?'List limitations':'Compare findings '+queryTerms.join(' ');
          const ref=retrieve(task,[source],[]).refs.find(r=>r.kind===kind||(kind==='Finding'&&r.kind==='Passage'));
          if(ref){cells[kind]=ref;refs.push(ref)}
        }
        matrixRows.push({id:source.id,title:source.title,cells});
      }
      if(!refs.length||queryTerms.length&&!matrixRows.some(row=>row.cells.Finding))return {text:noMatch,refs:[]};
      return {heading:'Study matrix',mode:'Matrix',matrixRows,refs,
        text:'Open a cell to check its source. A dash means no matching passage was identified.'+
             (sources.length>8?' Showing the first 8 selected sources.':'')};
    }
    if(queryTerms.length>64)return {text:'Try a shorter question or use Add source to save this passage.',refs:[]};
    if(!queryTerms.length&&!compare&&mode==='Finding'&&!ids.length&&!follow)return {text:noMatch,refs:[]};
    const entries=sources.flatMap(source=>source.passages.map(p=>({p,source})));
    const length=entries.reduce((s,e)=>s+e.p.terms.length,0)/entries.length||1;
    const df=new Map(queryTerms.map(t=>[t,entries.filter(e=>e.p.terms.includes(t)).length]));
    const titles=new Map(sources.map(s=>[s.id,words(s.title)]));
    const required=[...q.matchAll(metricPattern)].map(m=>words(m[0])[0]);
    const hasFinding=new Set(sources.filter(s=>s.passages.some(x=>category(x.quote)==='Finding')).map(s=>s.id));
    // A condition such as "in snow" must be present in the note, even when the
    // other words in the question match a result for different conditions.
    const qualifiers=Array.from(new Set([...q.matchAll(/\b(?:in|on|under|during|with|for|among|using)\s+([^?,.;]+)/g)]
      .flatMap(m=>words(m[1])).filter(t=>queryTerms.includes(t))));
    const context=new Map();
    if(qualifiers.length)for(const s of sources){
      context.set(s.id,new Set([...titles.get(s.id),...s.passages.flatMap(p=>p.terms)]));
    }
    const candidates=[];
    for(const {p,source} of entries){
      if(qualifiers.some(term=>!context.get(source.id).has(term)))continue;
      const kind=category(p.quote);
      if(mode!=='Finding'&&kind!==mode)continue;
      if(required.length&&!required.some(t=>p.terms.includes(t)))continue;
      const change=delta(p.quote);
      let score=0,matched=0;
      for(const term of queryTerms){
        let tf=0;for(const t of p.terms)if(t===term)tf++;
        if(tf){
          const idf=Math.log(1+(entries.length-df.get(term)+.5)/(df.get(term)+.5));
          score+=idf*tf*2.2/(tf+1.2*(.25+.75*p.terms.length/length));
          matched++;
        }else if(titles.get(source.id).includes(term)){score+=.25;matched++}
      }
      if(queryTerms.length&&matched<Math.max(1,Math.ceil(queryTerms.length*.55)))continue;
      if(!queryTerms.length&&mode==='Finding'&&kind!=='Finding'&&hasFinding.has(source.id))continue;
      if(mode==='Finding'&&queryTerms.length&&matched===0)continue;
      if(/^\s*#/.test(p.quote)&&p.quote.length<60)continue;
      score+=matched*1.25+(kind===mode?.8:0)+(change?.name?.includes('accuracy')&&queryTerms.includes('accuracy')?.6:0);
      candidates.push({id:source.id,rev:source.rev,title:source.title,url:source.url,sample:source.sample,
        quote:p.quote,line:p.line,column:p.column,kind,change,score});
    }
    candidates.sort((a,b)=>b.score-a.score||a.line-b.line);
    const refs=[],seen=new Set();
    for(const r of candidates){
      if(seen.has(r.id))continue;
      seen.add(r.id);refs.push(r);
      if(refs.length===8)break;
    }
    if(!refs.length)return {text:noMatch,refs};
    if(refs.length===1&&!compare&&mode==='Finding'){
      for(const r of candidates)if(r.id===refs[0].id&&r!==refs[0]&&r.score>=refs[0].score*.75&&refs.length<3)refs.push(r);
    }
    const groups=new Map();
    for(const r of refs){
      const v=r.change;if(!v)continue;
      const key=v.name+'|'+v.units;
      if(!groups.has(key))groups.set(key,new Map());
      groups.get(key).set(r.id,r);
    }
    const group=[...groups.values()].sort((a,b)=>b.size-a.size)[0];
    const comparable=group&&group.size>1?[...group.values()]:[];
    const count=seen.size;
    let text='',heading=mode==='Limits'?'Reported limitations':mode==='Method'?'Study design':'Source comparison';
    const contrast=count>1&&mode==='Finding'?opposing(refs):null;
    if(comparable.length){
      const {name,units}=comparable[0].change;
      const positive=comparable.some(r=>r.change.d>0),negative=comparable.some(r=>r.change.d<0),flat=comparable.some(r=>!r.change.d);
      heading=positive&&negative?'Mixed directions':flat&&(positive||negative)?'Different outcomes':positive?'Reported increases':negative?'Reported decreases':'No measured change';
      if(/\b(?:largest|greatest|biggest|highest|most)\b/.test(q))comparable.sort((a,b)=>b.change.d-a.change.d);
      const nameLabel=name.length<=4?name.toUpperCase():name[0].toUpperCase()+name.slice(1);
      text=nameLabel+' '+comparable.map(r=>{
        const d=r.change.d;
        return (d===0?'was unchanged':(d>0?'rose':'fell')+' by '+Math.abs(d)+(units==='pp'?' percentage point'+(Math.abs(d)===1?'':'s'):units?' '+units:''))+' ['+r.id+']';
      }).join(', ')+'.';
      text+=' Check the study conditions before combining these results.';
    }else if(contrast){
      const {metric,up,down}=contrast;
      heading='Possible disagreement';
      text='The wording suggests a rise in '+metric+' ['+up+'] and a fall ['+down+']. Check the conditions and what each study compared.';
    }else if(count===1){
      heading=mode==='Finding'?'From your notes':heading;
      text=compare?'Only one selected source has a matching passage. A comparison needs a second source.':'';
    }else{
      text=mode==='Limits'?'These are the limits the authors mention.':mode==='Method'?'Compare the study populations and test conditions.':'These passages are relevant, but I couldn’t verify a shared before-and-after measure. Compare the wording directly.';
    }
    const missing=sources.filter(s=>!seen.has(s.id));
    if(missing.length)text+=(text?' ':'')+'No passage shown for '+missing.map(s=>s.id).join(', ')+'.';
    return {heading,text,refs,mode,compared:comparable.map(r=>r.id)};
  }
  function markdown(question,result,book){
    const escape=s=>String(s).replace(/[\\\x60*_[\]<>#|!]/g,'\\$&').replace(/[\r\n]+/g,' ');
    const lines=['# '+escape(question),'',result.heading||'Evidence','',result.text,''];
    if(result.refs.some(r=>r.sample))lines.push('Includes fictional example data.','','');
    for(const r of result.refs){
      lines.push('## '+r.id+' · '+escape(r.title)+' (line '+r.line+', revision '+r.rev+')','');
      if(book&&!book.current(r))lines.push('Earlier citation. This source has changed or was removed.','');
      if(result.mode==='Matrix')lines.push(r.kind==='Limits'?'Limitation':r.kind,'');
      if(r.url)lines.push(escape(r.url),'');
      lines.push('> '+escape(r.quote),'');
      if(r.change)lines.push(escape(r.change.name)+' · '+r.change.label+'','');
    }
    return lines.join('\n');
  }
const demoSources=[
  {title:'Daylight · Front camera blur',sample:true,body:'Setup: We tested camera switching on 240 daytime driving scenes with a blurred front view.\nFinding: With camera switching, answer accuracy rose from 68% to 80% under front-camera blur.\nMedian response time increased from 310 ms to 365 ms.\nLimitation: We excluded rain and glare.'},
  {title:'Night · Rain and reflections',sample:true,body:'Setup: We replayed 120 rainy night scenes with reflections across all camera views.\nFinding: Enabling camera switching reduced answer accuracy from 64% to 60% in rain.\nMedian response time rose from 340 ms to 430 ms.\nLimitation: All clips came from a single intersection.'},
  {title:'Occlusion · Alternate views',sample:true,body:'Setup: We used 96 simulated scenes with an occluded front view and a clear side view.\nFinding: Camera switching increased answer accuracy from 52% to 76% when the side view was clear.\nMedian response time rose from 325 ms to 415 ms.\nLimitation: The occlusion was simulated and the side camera was always clear.'}
];
  return Object.freeze({Book,markdown,delta,index,demoSources});
})();
if(typeof module!=='undefined')module.exports=Research;
