'use strict';
// All visitor state is passed in by the current document. The index below contains only example questions.
const RecallMemory = (() => {
  const fields = ['name','location','occupation','language'];
  const labels = {name:'name', location:'location', occupation:'occupation', language:'favorite programming language'};
  const examples = {
    name:['what is my name','what should you call me','how am i called','my first name','by what name do you know me','how do you address me','what is my full name'],
    location:['where do i live','where am i located','which city am i in','where am i based','which place do i call home','my current location','where is my home','where did i move to','what town do i live in','where is my residence','where do i stay','what is my city','where am i living now'],
    occupation:['what do i do for a living','what do i do','what is my job','what is my occupation','what is my career','my profession','what is my role','what do i work as','how do i earn a living','what do i do for work','my job title','what field am i in'],
    language:['which programming language do i use','what is my favorite programming language','what is my favourite language','what language do i code in','what programming language do i prefer','what do i program in','what do i like to code in','which coding language do i like best','what do i use for coding'],
    profile:['what do you remember about me','what do you know about me','who am i','what have you learned about me','what have i told you','show me everything you remember','tell me about myself','show my profile','summarize my profile','what are my saved facts','list my memories','what did i tell you about myself','what do you remember','what do you know','do you remember me','what is in your memory','tell me everything about me','describe me','what have you saved about me'],
    bio:['write my bio','introduce me','give me an introduction','write a short bio about me','create a first person introduction','write a brief biography for me','help me introduce myself','write my professional summary']
  };
  const terms = s => s.toLowerCase().replace(/\b(what|where|who)'s\b/g,'$1 is')
    .replace(/favourite/g,'favorite').match(/[\p{L}\p{N}]+/gu)||[];
  function features(text) {
    const words = terms(text);
    return [...new Set([...words,...words.slice(1).map((word,i)=>words[i]+' '+word)])];
  }
  const docs=Object.entries(examples).flatMap(([key,values])=>values.map(s=>({key,tokens:features(s)})));
  const df = new Map();
  for (const doc of docs) for (const t of doc.tokens) df.set(t,(df.get(t)||0)+1);
  // Binary term frequency, smoothed inverse document frequency, cosine k-nearest neighbors.
  function vector(tokens) {
    const v=new Map(), weights=[];
    for (const t of tokens) {
      const w=1+Math.log((docs.length+1)/(1+(df.get(t)||0)));
      weights.push(w);
      if(df.has(t))v.set(t,w);
    }
    const norm=Math.hypot(...weights)||1;
    for(const [t,w] of v)v.set(t,w/norm);
    return v;
  }
  for (const d of docs) d.v=vector(d.tokens);
  function classify(query){
    const q=vector(features(query));
    const scored=docs.map(({key,v})=>{
      let score=0;
      for(const [t,w] of v)score+=w*(q.get(t)||0);
      return {key,score};
    }).sort((a,b)=>b.score-a.score);
    const votes={};
    for (const vote of scored.slice(0,3)) {
      if(vote.score<0.26)continue;
      votes[vote.key]=(votes[vote.key]||0)+vote.score**2;
    }
    if(scored[0].score<.38)return null;
    return Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0]||null;
  }

  const cues = {
    name:/\b(?:my (?:first |full )?name|name do i|what (?:should|do|would) you call me|how (?:am i called|do you address me))\b/i,
    location:/\b(?:location|city|residence|town|hometown|live|living in|moved? to|currently based|based in|reside|where (?:am i|do i stay|i live|i stay|i am based))\b/i,
    occupation:/\b(?:job|occupation|profession|job title|role|career|work as|for (?:work|a living)|what do i do)\b/i,
    language:/\b(?:language|coding|programming|code in|program in|code with)\b/i
  };
  const rules=[
    ['name',/^(?:my (?:full |first )?name(?: is|'s|:)|call me|i go by|i'm called|i am called|this is)\s*(.+)$/i],
    ['location',/^(?:i (?:currently |now |still |recently )?(?:live|reside|stay|am (?:now )?(?:living|based|located)) in|i'm (?:(?:now|currently) )?(?:living|based|located) in|i(?:'m| am) (?:now |currently )?in|i(?:'ve| have)? (?:(?:just|recently|now) )?(?:moved|relocated|shifted) (?:from .+? )?(?:back )?to|my (?:current )?(?:location|city|home)(?: is|:)|i(?:'m| am) from)\s+(.+)$/i],
    ['occupation',/^(?:i (?:now |currently )?work as|i(?:'m| am) (?:(?:now|currently) )?(?:working as|an?\b)|my (?:current )?(?:occupation|job|job title|profession|role)(?: is|:)|i (?:just )?became)\s+(.+)$/i],
    ['language',/^(?:my (?:favou?rite|preferred|go-to|fav) (?:programming |coding )?language(?: is|:)|i (?:usually |mostly |mainly |now )?(?:code|program) (?:in|with)|i (?:prefer|use|like|love) (.+?) (?:for (?:coding|programming)|as my (?:programming |coding )?language))\s*(.*)$/i],
    ['language',/^(.+?) is my (?:favou?rite|preferred|go-to) (?:programming|coding) language$/i],
    ['language',/^i (?:now )?(?:prefer|use|love|like) (python|javascript|ruby|typescript|java|kotlin|c\+\+|c#|go|rust|php|swift|scala|c|r|sql|julia|dart|haskell|elixir|lua|zig|matlab|fortran)$/i],
    ['occupation',/^i(?:'m| am) (?:now )?((?:[\p{L}-]+ ){0,3}(?:scientist|developer|student|engineer|professor|teacher|designer|artist|doctor|nurse|architect|manager|analyst|researcher|programmer))$/iu],
    ['name',/^i(?:'m| am) ((?!(?:a|an|in|from|at|not|now|currently|based|living|working|moving|going|looking|feeling|happy|here|interested|planning|thinking|learning|using|doing|fine|good|tired|sorry|testing|new|ready|trying|visiting)\b)[\p{Lu}][\p{L}'-]*(?: [\p{Lu}][\p{L}'-]*){0,3})$/u]
  ];
  const edits=/^(?:please )?(?:change|update|set|correct|switch) (?:my )?(?:current )?(name|location|city|job|occupation|profession|(?:favou?rite |preferred )?(?:programming |coding )?language) (?:to|is|as) (.+)$/i;
  function splitClauses(s) {
    return s.replace(/\b((?:[Ii]'m|[Ii] am|[Mm]y name is|[Ii] work as) (?:(?!\band\b)[^,.;!?\n]){1,64}?) (?:from|in) (?=\p{Lu})/gu,
        (phrase,left)=>/\b(?:based|located|living|from|in|moving|visiting|staying|interested|working|studying|coding|born|not|going|traveling|learning|currently)\b/i.test(left)?phrase:left+' and I live in ')
      .replace(/\b(i(?:'m| am) [^,.;!?]{1,40}?) (?:who is )?(?:based|living|located) in /gi,'$1 and I live in ')
      .replace(/,\s*(an? [^,.;!?]+?)\s+(?:based in|living in|located in|from|in) /gi,', I am $1 and I live in ')
      .split(/(?:[.!;?\n]+(?:\s+|$)|(?:,\s*(?:and\s+)?|\s+(?:and|but)\s+)(?=(?:i\b|my\b|call me\b|work as\b|live in\b|moved to\b|code in\b|prefer\b|an? \w+|actually\b|what\b|where\b|now i\b)))/i)
      .map(t=>t.trim().replace(/^(?:(?:hi|hello|hey)(?: recall)?|actually|correction|now|also|and|please|remember(?: that)?|save(?: that)?|note that|for the record)[,:\s]+/i,'').replace(/^(?:(?:actually|remember that|now)[,:\s]+)+/i,'')
        .replace(/^(?=(?:work as|live in|moved to|code in|prefer)\s)/i,'I ').replace(/^(?=an? \w)/i,'I am ').replace(/^I\b/,'i').replace(/[.!?;,\s]+$/,'')).filter(Boolean);
  }
  function cleanValue(key,value){
    let val=value.trim().replace(/^(?:(?:now|currently|actually)\s+)+/i,'').replace(/\s+(?:now|instead|currently|these days|as of today|last (?:week|month|year)|recently|yesterday|today|please|anymore)$/i,'').replace(/,\s*not .+$/i,'').trim();
    if(key==='occupation')val=val.replace(/^(?:an?|the) /i,'');
    if(key==='language')val=val.replace(/\s+(?:instead of|rather than|for|over) .+$/i,'');
    if(key==='location')val=val.replace(/\s+(?:since |for \d+ ).+$/i,'');
    if(!val || val.length>(key==='name'?81:120)||/^(?:not|no longer|unknown|what|where|a|an|now|is|none|null|maybe|going to)\b/i.test(val))return null;
    if(/\b(?:would|might|could|if|next week|next month|tomorrow|used to|but|and i|and my)\b|[?<>={}\n]/i.test(val))return null;
    if(key==='name' && (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(val)||val.split(/\s+/).length>5))return null;
    if(key==='location' && (!/^[\p{L}\p{M}\d][\p{L}\p{M}\d ,.'-]*$/u.test(val)||val.split(/\s+/).length>7))return null;
    if(key==='language'&& val.split(/\s+/).length>4)return null;
    return val;
  }
  function extract(message){
    const values={};
    if(/\b(?:if i|suppose|imagining|imagine|hypothetically|pretend|don't save|do not save|don't remember|do not remember|might move|planning to|for example|someone said|a friend|my friend)\b/i.test(message))return values;
    for(let clause of splitClauses(message)){
      if(/^(?:what|where|when|why|who|how|which|tell|do |can |did |is |am |have |will |would |could )/i.test(clause))continue;
      const edit=clause.match(edits);
      if(edit){
        const key=/language/i.test(edit[1])?'language':/job|profession|occupation/i.test(edit[1])?'occupation':/city|location/i.test(edit[1])?'location':'name';
        const v=cleanValue(key,edit[2]);if(v)values[key]=v;
        continue;
      }
      for(const [key,pattern] of rules){
        const match=clause.match(pattern);if(!match)continue;
        const v=cleanValue(key,match[1]||match[2]||'');if(v)values[key]=v;
        break;
      }
    }
    return values;
  }
  function describe(p,keys,bio=false){
    const a=bio?'I':'You', b=bio?'I’m':'You’re', c=bio?'My':'Your';
    const has=k=>keys.includes(k)&&p[k];
    let first='';
    const job=has('occupation')?(/^(?:[aeiou]|ml\b|hr\b|mba\b)/i.test(p.occupation)&&!/^u(?:ser|niversity|x|i\b)/i.test(p.occupation)?'an ':'a ')+p.occupation:'';
    if(has('name'))first=b+' '+p.name+(job?', '+job:'');
    else if(job)first=b+' '+job;
    if(has('location'))first+=(first?(!job?' and '+(bio?'I':'you')+' live in ':' based in '):a+' live in ')+p.location;
    const parts=first?[first+'.']:[];
    if(has('language'))parts.push(c+' favorite programming language is '+p.language+'.');
    return parts.join(' ');
  }
  function turn(text,p){
    const s=text.trim().normalize('NFC').replace(/[’‘]/g,"'").replace(/[ \t]+/g,' ')
      .replace(/^(?:can|could|would|will) you (?:please )?(?:remember|save|note) (?:that )?(.+?)\??$/i,'$1');
    const q=s.toLowerCase();
    const keys=fields.filter(k=>p[k]);
    const empty='I don’t have any saved details yet. Try “My name is Alex and I live in Hyderabad.”';
    const actions={};
    if(/^(?:please )?(?:forget|delete|remove|clear|erase)\b/i.test(q)){
      const toForget=fields.filter(k=>cues[k].test(s)||new RegExp('\\b'+k+'\\b').test(q));
      if(/\b(?:everything|all|profile|memories|history)\b/i.test(q))return {text:'Use Clear session in the sidebar to clear this tab, or edit one detail under Sources → Personal profile.'};
      if(!toForget.length)return {text:'Which fact should I forget? Try “Forget my location” or open Memory to remove it.'};
      for(const k of toForget)if(p[k]){delete p[k];actions[k]='DELETE'}
      const removed=Object.keys(actions);
      return {text:removed.length?'I’ve forgotten your '+removed.map(k=>labels[k]).join(' and ')+'. Earlier messages are still visible in the chat.':'Those details are already empty.',actions};
    }
    if(/^(?:hello|hey|hi|good (?:morning|afternoon|evening))(?: recall)?[!?.\s]*$/.test(q))return {text:'Hi'+(p.name?', '+p.name:'')+'! '+(keys.length?'Ask what I remember, or tell me what’s changed.':'Tell me your name, city, job or favorite programming language.'),used:p.name?['name']:[]};
    const values=/\?$/.test(s)?extract(s.slice(0,Math.max(0,s.lastIndexOf('. '),s.lastIndexOf('! ')))):extract(s);
    const writes=Object.keys(values);
    if(writes.length){
      const replies=[];
      for(const k of writes){
        const was=p[k],v=values[k];
        if(was&&was.toLowerCase()===v.toLowerCase()){actions[k]='NONE';continue}
        actions[k]=was?'UPDATE':'ADD';p[k]=v;
        if(was)replies.push('I changed your '+labels[k]+' from '+was+' to '+v+'.');
      }
      const added=writes.filter(k=>actions[k]==='ADD');
      if(added.length)replies.push(describe(p,added));
      if(!replies.length)replies.push('I already have that saved. '+describe(p,writes));
      else if(added.length)replies.push('I’ll remember '+(added.length>1?'these details':'that')+' in new chats in this tab.');
      return {text:replies.join(' '),actions};
    }
    if(/^(?:help|how (?:does (?:this|recall|it|memory)|do you work|can you help)|(?:what|which) (?:can|do) you (?:do|save|store)|what can you remember|(?:who|what) are you)\b/i.test(q)&&!/\b(?:about me|my|am i|do i)\b/.test(q))return {text:'I remember four details between chats in this tab. Tell me your name, location, occupation or favorite programming language, then start a new chat and ask “What do you remember about me?”'};
    if(/\b(?:might|maybe|if i|tomorrow|plan(?:ning)? to|next (?:week|month|year)|used to|pretend|imagine|my friend|my brother|my sister|my wife|my husband)\b/i.test(q))return {text:'I left your profile unchanged. Tell me about a current detail in your own words, such as “I moved to Berlin.”'};
    if(/\b(?:previous|before|old location|used to|last city|former|first city)\b/i.test(q))return {text:'I keep only the current value of each fact. The earlier details may still be in your chat history.'};
    if(/\b(?:don’t|don't|do not|no longer|didn't|can't|cannot|never|not)\b/i.test(q))return {text:'I left your profile unchanged. Give me the new value or ask me to forget the field.'};
    if(/\b(?:favou?rite (?!programming|coding|language)|age|old am i|birthday|birth|pet|color|colour|food|hobby|hobbies|email|phone|school|degree|college|password|mother|father|car|movie|salary|speak|spoken|country|nationality|born|sports?|music|book|drink|address|where do i work|company|employer|where am i from)\b/i.test(q)&&!/address me/.test(q))return {text:'I don’t know that. This question falls outside your personal profile. Add a source to keep other information in your research notebook.'};
    const kind=classify(q);
    const bio=kind==='bio'||/\b(?:bio|biography|introduce me|introduction)\b/.test(q);
    const selected=fields.filter(k=>cues[k].test(q));
    const all=bio||(!selected.length&&(kind==='profile'||/\b(?:my profile|memories|memory|about me|remember about|who am i|know about me|remember me|about myself|remember everything|saved facts)\b/.test(q)));
    if(!all&&!selected.length&&fields.includes(kind))selected.push(kind);
    const request=all?keys:selected;
    if(all||request.length){
      if(!keys.length&&all)return {text:empty};
      const used=request.filter(k=>p[k]),missing=request.filter(k=>!p[k]);
      const reply=describe(p,used,bio);
      const unknown=missing.length?'I don’t know your '+missing.map(k=>labels[k]).join(' or ')+' yet.':'';
      return {text:[reply,unknown].filter(Boolean).join(' '),used};
    }
    return {text:'I can help with your profile. Try “I work as a designer”, “Where do I live?” or “Write my bio.”'};
  }
  return Object.freeze({turn});
})();
if (typeof module!=='undefined' && module.exports)module.exports=RecallMemory;
