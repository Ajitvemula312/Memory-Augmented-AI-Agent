'use strict';
const $ = id => document.getElementById(id);
function showPageError(){
  $('issue').textContent='A page control failed. Reload the page to reset this demo.';
  $('notice').hidden=false;
}
window.addEventListener('error',showPageError);
window.addEventListener('unhandledrejection',showPageError);
const paths = {
  file:'M6 3h8l5 5v13H5V3h1M14 3v6h5M9 13h6M9 17h4',
  download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  plane:'M21 3 3 10l7.5 3.5L14 21zM10.5 13.5 21 3',
  code:'M9 21v-3c0-1 .1-1.5.6-2-3.4-.4-6-1.7-6-6.1 0-1.3.5-2.5 1.4-3.4-.2-.5-.6-1.8.1-3.5 0 0 1.3-.3 3.8 1a12 12 0 0 1 6.2 0c2.5-1.3 3.8-1 3.8-1 .7 1.7.3 3 .1 3.5.9.9 1.4 2.1 1.4 3.4 0 4.4-2.6 5.7-6 6.1.5.6.6 1.1.6 2v3M9 19c-5 1.5-4-2-6-2.3',
  panel:'M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M9 4v16',
  plus:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18L18 6',up:'M12 20V4M5 11l7-7 7 7',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  down:'M6 9l6 6 6-6',moon:'M20.5 14.3A9 9 0 0 1 9.7 3.5a9 9 0 1 0 10.8 10.8z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  settings:'M10 3h4l.7 2.3 1.8.9 2.4-.5 2 3.5-1.6 1.7v2.2l1.6 1.7-2 3.5-2.4-.5-1.8.9L14 21h-4l-.7-2.3-1.8-.9-2.4.5-2-3.5 1.6-1.7v-2.2L3.1 9.2l2-3.5 2.4.5 1.8-.9zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  shield:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5zM8.5 12l2.3 2.4 4.7-5',
  bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  model:'M3 13v-2m4 6V7m5 14V3m5 14V7m4 6v-2',
  cpu:'M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
  refresh:'M20 4v6h-6M4 20v-6h6M5 9a7.8 7.8 0 0 1 13-3l2 4m-16 4 2 4a7.8 7.8 0 0 0 13-3',
  name:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-2c0-3 3-5 8-5s8 2 8 5v2',
  location:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  occupation:'M3 7h18v13H3zM8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 11q9 5 18 0M12 13v2',
  language:'M7 7l-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  edit:'M4 16l12-12a2.8 2.8 0 0 1 4 4L8 20l-5 1 1-5zM14 6l4 4',
  dots:'M5 12h.1M12 12h.1M19 12h.1',chat:'M20 14a4 4 0 0 1-4 4H9l-5 3V7a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4z',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l4 2',
  trash:'M3 6h18m-12 0V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  spark:'M10 3l2.2 6.8L19 12l-6.8 2.2L10 21l-2.2-6.8L1 12l6.8-2.2zM19 2v5m-2.5-2.5h5M20 17v4m-2-2h4'
};
function icon(name){
  const ns='http://www.w3.org/2000/svg', s=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  for(const [k,v] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))s.setAttribute(k,v);
  p.setAttribute('d',paths[name]);if(name==='dots')p.setAttribute('stroke-width','3.3');s.append(p);return s;
}
function el(tag,cls='',content=''){const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=content;return e}
function action(text,ico,fn,cls=''){
  const b=el('button',cls);b.type='button';if(ico)b.append(icon(ico));b.append(el('span','',text));b.onclick=fn;return b;
}
function iconBtn(name,title,fn){const b=action('',name,fn,'icon');b.title=title;b.setAttribute('aria-label',title);return b}
document.querySelectorAll('[data-i]').forEach(n=>{n.append(icon(n.dataset.i));if(n.ariaLabel)n.title=n.ariaLabel});
const slotInfo={name:['Name','Alex'],location:['Location','Hyderabad'],occupation:['Occupation','Data scientist'],language:['Programming language','Python']};
const slots=Object.keys(slotInfo), shell=$('shell'), promptBox=$('prompt');
let book=new Research.Book();
let chats=[], active=null, slotValues={}, toastTimer;
const small=matchMedia('(max-width:800px)'), medium=matchMedia('(max-width:1100px)');
let navOpen=!small.matches, memOpen=false;
function panels(){
  const overlay=(small.matches&&navOpen)||(medium.matches&&memOpen);
  shell.classList.toggle('navclosed',!navOpen);shell.classList.toggle('memclosed',!memOpen);
  $('shade').hidden=!overlay;
  $('memToggle').setAttribute('aria-expanded',String(memOpen));
  $('nav').inert=medium.matches&&memOpen;
  $('chat').inert=overlay;
  document.querySelector('header').inert=overlay;
}
function dismiss(){if(small.matches)navOpen=false;if(medium.matches)memOpen=false;panels()}
function memoryView(){memOpen=true;if(small.matches)navOpen=false;panels()}
$('shade').onclick=dismiss;
$('hideNav').onclick=()=>{navOpen=false;panels()};
$('showNav').onclick=()=>{navOpen=true;if(medium.matches)memOpen=false;panels()};
$('memToggle').onclick=()=>{memOpen=!memOpen;panels()};
$('hideMem').onclick=()=>{memOpen=false;panels()};
small.onchange=()=>{navOpen=!small.matches;panels()};
medium.onchange=()=>{memOpen=false;panels()};panels();
function theme(dark){
  document.documentElement.toggleAttribute('data-dark',dark);
  const b=$('theme');b.replaceChildren(icon(dark?'sun':'moon'));
  b.title='Switch to '+(dark?'light':'dark')+' theme';b.setAttribute('aria-label',b.title);
}
$('theme').onclick=()=>theme(!document.documentElement.hasAttribute('data-dark'));
function toast(message){
  clearTimeout(toastTimer);$('toast').textContent=message;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3200);
}
const dialog=$('dialog');let submitDialog=null, saving=false;
function modal(title,items,saveText,saveFn,danger=false){
  dialog.className='';
  $('heading').textContent=title;$('body').replaceChildren(...items);
  $('dialogError').hidden=true;$('back').hidden=!saveFn;
  $('confirm').textContent=saveText||'Done';$('confirm').classList.toggle('danger',danger);
  submitDialog=saveFn;
  if(!dialog.open)dialog.showModal();
  const input=dialog.querySelector('input:not([type=checkbox])');if(input)input.select();
}
function dialogBusy(flag){saving=flag;dialog.querySelectorAll('button,input,select').forEach(x=>x.disabled=flag)}
function closeDialog(){if(!saving)dialog.close()}
$('back').onclick=$('cancel').onclick=closeDialog;
dialog.oncancel=e=>{if(saving)e.preventDefault()};
$('dialogForm').onsubmit=async e=>{
  e.preventDefault();if(saving)return;
  const task=submitDialog;dialogBusy(true);
  try{if(task)await task();if(submitDialog===task)dialog.close()}
  catch(err){$('dialogError').textContent=err.message;$('dialogError').hidden=false}
  finally{dialogBusy(false)}
};
function paragraph(text){return el('p','',text)}
function stat(name,val){const row=el('div','stat');row.append(el('small','',name),el('b','',val));return row}
function label(name,input){const l=el('label','',name);l.append(input);return l}

dialog.addEventListener('close',()=>{if(!dialog.open){submitDialog=null;$('body').replaceChildren()}});
$('model').onclick=()=> {
  const code=$('source').cloneNode(true);code.removeAttribute('id');code.className='codeLink';
  code.querySelector('span').textContent='Project on GitHub';
  modal('Research notebook',[
    paragraph('Add a study or paste a finding. Ask a question across all your notes, or mention IDs like S1 and S3 to narrow the comparison.'),
    paragraph('Recall ranks passages by word overlap using BM25. It shows exact excerpts and calculates changes from explicit before-and-after values. It can miss paraphrases.'),
    paragraph('The browser runs without a model server. Your text stays in this tab. Save a notebook file to return later.'),code]);
};
$('explain').onclick=()=>modal('How memory works',[
  paragraph('Sources and profile details carry over to new chats in this tab. Uncheck a source to exclude it from new answers. Open a citation to see the passage in context.'),
  paragraph('Editing or removing a note leaves earlier replies in the chat. Outdated citations are marked. Clear session to remove all transcripts and sources.'),
  paragraph('Saving a notebook exports its sources as plain text in a JSON file. Chats and your personal profile stay out of that file.')
]);
function resetPage(){
  session++;
  book=new Research.Book();chats=[];active=null;slotValues={};promptBox.value='';$('search').value='';
  memOpen=false;navOpen=!small.matches;panels();renderSlots();renderHistory();renderThread();
  $('notice').hidden=true;
}
$('settings').onclick=()=>modal('Clear this session?',[
  paragraph('This clears every chat, source, draft and saved fact in this tab.')
],'Clear session',()=>{resetPage();toast('Session cleared')},true);
function manageThread(t){

  const title=el('input');title.value=t.title;title.maxLength=80;title.required=true;
  const del=action('Delete conversation','trash',()=>{
    modal('Delete this conversation?',[paragraph('Only this transcript will be removed. Sources and profile facts will remain.')],'Delete',()=>{
      chats=chats.filter(c=>c!==t);if(active===t)active=null;
      renderHistory();renderThread();toast('Conversation deleted');
    },true)
  },'aux danger');
  modal('Edit conversation',[label('Title',title),del],'Save',()=>{
    if(!title.value.trim())throw Error('Enter a title.');t.title=title.value.trim();renderHistory();renderThread();
  });
}
function renderHistory(){
  const q=$('search').value.trim().toLowerCase(), list=$('history');list.replaceChildren();
  const visible=chats.filter(t=>!q||t.title.toLowerCase().includes(q)||t.messages.some(m=>m.text.toLowerCase().includes(q)));
  $('count').textContent=chats.length||'';
  if(!visible.length)list.append(el('p','zero',q?'No matching chats.':'No conversations yet.'));
  let last='';
  for(const t of visible){
    const today=new Date(),day=new Date(t.time),same=day.toDateString()===today.toDateString();
    const group=same?'Today':day.toLocaleDateString(undefined,{month:'short',day:'numeric',year:day.getFullYear()===today.getFullYear()?undefined:'numeric'});
    if(group!==last)list.append(el('div','group',group));last=group;
    const row=el('div','historyItem'+(active===t?' active':''));
    const choose=action(t.title,'chat',()=>{active=t;promptBox.value='';renderHistory();renderThread();dismiss()});choose.title=t.title;
    row.append(choose,iconBtn('dots','Edit '+t.title,()=>manageThread(t)));
    
    list.append(row);
  }
}
function newChat(){
  const alreadyEmpty=!active && !promptBox.value;
  active=null;
  promptBox.value='';$('search').value='';
  renderHistory();renderThread();dismiss();promptBox.focus();
  if(alreadyEmpty)toast('New chat ready');
}
$('new').onclick=newChat;$('search').oninput=renderHistory;
document.addEventListener('keydown',e=>{
  if(dialog.open)return;
  if(e.key==='Escape')dismiss();
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();newChat()}
});
if((navigator.platform||'').includes('Mac'))$('shortcut').textContent='⌘ K';

function controls(){
  $('send').disabled=!promptBox.value.trim();
  $('length').textContent=promptBox.value.length>2000?promptBox.value.length+'/60000':'';
}
function renderSlots(){
  const fields=$('fields');fields.replaceChildren();
  renderBook();
  $('who').textContent=slotValues.name||'Guest profile';
  $('avatar').textContent=$('who').textContent.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  for(const slot of slots){
    const entry=slotValues[slot], name=slotInfo[slot][0];
    const row=el('div','field '+slot+(entry?'':' empty')), badge=el('span','tag'), val=el('div','val');
    badge.append(icon(slot));val.append(el('small','',name),el('strong','',entry||'Not set'));
    row.append(badge,val,iconBtn(entry?'edit':'plus',(entry?'Edit ':'Add ')+name.toLowerCase(),()=>editSlot(slot)));
    fields.append(row)
  }

  const chips=$('examples');chips.replaceChildren();
  const has=book.sources.length>0;
  document.querySelector('.subtitle').textContent=has?selectionLabel():'Compare findings across notes and check each claim against its source.';
  if(has){
    chips.append(action('Compare findings','layers',()=>suggest('Compare the findings.')),
      action('Study design','file',()=>suggest('Compare the methods.')),
      action('Limitations','search',()=>suggest('What are the limitations?')));
  }else{
    chips.append(action('Try a comparison','layers',demo),
      action('Open notebook','bookmark',()=>$('bookFile').click()),
      action('How it works','info',$('model').onclick));
  }
  controls();
}
function editSlot(chosen){

  const select=el('select'),input=el('input');
  input.required=true;input.spellcheck=false;input.autocomplete='off';
  for(const id of slots){const opt=el('option','',id==='language'?'Favorite programming language':slotInfo[id][0]);opt.value=id;select.append(opt)}
  select.value=chosen||slots.find(id=>!slotValues[id])||'name';
  const del=action('Forget this memory','trash',()=>{
    const s=select.value;
    modal('Forget '+slotInfo[s][0].toLowerCase()+'?',[paragraph('This removes the active value from your profile. Old chat messages may still mention it.')],'Forget',()=>{
      delete slotValues[s];renderSlots();refreshActions();toast('Removed from memory')
    },true)
  },'aux danger');
  function change(){
    const s=select.value;
    input.value=slotValues[s]||'';input.maxLength=s==='name'?81:120;
    input.placeholder='e.g. '+slotInfo[s][1];del.hidden=!slotValues[s];
  }
  change();select.onchange=change;
  modal(chosen&&slotValues[chosen]?'Edit memory':'Save a memory',
    [label('Profile field',select),label('Value',input),paragraph('This field is shared across all chats in this tab.'),del],
    'Save memory',()=>{
      const s=select.value,value=input.value.trim();if(!value)throw Error('Enter a value.');
      const same=slotValues[s]===value;slotValues[s]=value;renderSlots();refreshActions();toast(same?'Already saved':'Memory saved')
    })
}
$('save').onclick=()=>editSlot();
function resize(){
  promptBox.style.height='auto';
  promptBox.style.height=promptBox.scrollHeight+'px';controls();
}
promptBox.oninput=resize;
promptBox.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();void sendMessage()}};
function renderThread(){
  const log=$('thread'), messages=active?.messages||[];
  const talking=Boolean(messages.length);$('intro').hidden=talking;log.hidden=!talking;
  $('chat').classList.toggle('talking',talking);promptBox.rows=talking?1:2;
  promptBox.placeholder=talking?'Ask about a result or add another finding…':'Ask about your research or paste a finding…';
  log.replaceChildren();
  for(const m of messages){
    const row=el('article','message'+(m.mine?' mine':''));
    if(m.mine){row.append(el('div','bubble',m.text));log.append(row);continue}
    const img=el('img');img.src='./mark.svg';img.width=25;img.height=25;img.alt='';
    const reply=el('div','reply'),top=el('strong','','Recall');
    if(m.time)top.append(el('small','',new Date(m.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})));
    reply.append(top);
    if(m.refs?.length)renderEvidence(reply,m);
    else reply.append(el('div','bubble',m.text));
    {
      const tools=el('div','tools');
      if(m.refs?.length)tools.append(action('Save brief','download',()=>download('recall-brief.md',Research.markdown(m.query,m,book)),'used'));
      if(m.stored)tools.append(action('Review sources','layers',memoryView,'used'));
      if(m.offerSave)tools.append(action('Save as a source','file',()=>editor(null,m.query),'used'));
      for(const [k,v] of Object.entries(m.actions||{})){
        if(!slotInfo[k]||v==='NONE')continue;
        tools.append(action(slotInfo[k][0]+(v==='ADD'?' saved':v==='UPDATE'?' updated':v==='DELETE'?' forgotten':' unchanged'),'layers',memoryView,'action'))
      }
      if(m.used?.length){
        const used=action('Used '+m.used.length+(m.used.length===1?' memory':' memories'),'layers',()=>modal('Memories used',[
          ...m.used.map(k=>paragraph(slotInfo[k][0])),
          paragraph('Only these profile fields were used for this reply. Open Sources and expand Personal profile for current values.')
        ]),'used');tools.append(used)
      }
      tools.append(iconBtn('copy','Copy answer',async()=>{try{await navigator.clipboard.writeText(m.refs?.length?Research.markdown(m.query,m,book):m.text);toast('Copied')}catch{toast('Select the answer to copy it manually.')}}));
      reply.append(tools);
    }
    row.append(img,reply);log.append(row)
  }
  refreshActions();
  resize();requestAnimationFrame(()=>{
    const chat=$('chat');
    chat.scrollTop=talking?chat.scrollHeight:0;
    const row=log.querySelector('.message:last-of-type');
    if(talking&&row){
      const offset=row.getBoundingClientRect().top-chat.getBoundingClientRect().top;
      if(offset<0)chat.scrollTop+=offset-12;
    }
  })
}

function refreshActions(){
  document.querySelector('#thread .follow')?.remove();
  if(!active)return;
  const next=el('div','follow');
  function offer(label,question,fresh=false){
    const btn=action(label,null,()=>suggest(question,fresh));
    btn.title=question;next.append(btn);
  }
  const last=active.messages.at(-1), saved=Object.keys(slotValues).length;
  if(book.sources.length && !last.used && !last.actions){
    const scope=last.refs?.length&&last.query?.match(/\bS\d+\b/gi)?.join(' and ')||'';
    const scopeQuestion=q=>scope?q.replace(/[.?]$/,'')+' for '+scope+'?':q;
    if(last.mode!=='Matrix')offer('Study matrix',scopeQuestion('Show the study matrix.'));
    if(last.mode!=='Finding')offer('Compare findings',scopeQuestion('Compare the findings.'));
    if(last.mode!=='Method')offer('Compare methods',scopeQuestion('Compare the methods.'));
    if(last.mode!=='Limits')offer('Check limitations',scopeQuestion('What are the limitations?'));
    next.append(action('Add source','plus',()=>editor()));
  }else if(saved){
    offer('Check memory','What do you remember about me?',true);
    next.append(action('Add source','plus',()=>editor()));
  }else{
    next.append(action('Add source','plus',()=>editor()),action('Try a comparison','layers',demo));
  }
  $('thread').append(next);
}
function suggest(question,fresh=false){
  if(promptBox.value.trim()){toast('Send or clear your draft first.');promptBox.focus();return}
  if(fresh)newChat();
  promptBox.value=question;sendMessage();
}
function sendMessage(){
  const message=promptBox.value.trim();if(!message)return;
  let result;
  try{result=route(message)}catch(err){toast(err.message);return}
  publishTurn(message,result);
}
function publishTurn(message,result){
  result.query=message;
  const now=Date.now();
  if(!active)active={title:message.replace(/\s+/g,' ').slice(0,80),messages:[]};
  active.time=now;
  active.messages.push({mine:true,text:message},{...result,time:now});
  chats=[active,...chats.filter(c=>c!==active)];
  $('search').value='';promptBox.value='';
  renderSlots();renderHistory();renderThread();
  if(!small.matches)promptBox.focus({preventScroll:true});
}
$('send').onclick=sendMessage;
$('form').onsubmit=e=>{e.preventDefault();sendMessage()};
function demo(){
  if(promptBox.value.trim()){toast('Send or clear your draft first.');return}
  if(book.sources.length){toast('Use an empty notebook for the example.');return}
  book.addMany(Research.demoSources);
  suggest('Does camera switching improve accuracy across the three studies?');
}
function selectionLabel(){
  const n=book.sources.filter(s=>s.enabled).length;
  return n===0?'Select a source to begin.':n+' of '+book.sources.length+' sources selected. Ask a question or compare their findings.';
}
function route(message){
  const q=message.trim();
  if(/^(?:hello|hi|hey|help|how (?:does (?:this|recall|it)|do you work)|what can you (?:do|remember))[.!? ]*$/i.test(q)){
    return {text:'Add a source or import a text file, then ask “Where do the studies disagree?” Try “Show the study matrix” to check methods and limitations. I can also remember personal details across chats in this tab.'};
  }
  const isQuestion=/\?$|^(?:what|when|where|who|how|can |could |did |is |does |are |why|which|would |compare\b|contrast\b|summari[sz]e\b|find\b|show\b|list\b|give\b|explain\b|tell me|search\b|write\b)/i.test(q);
  const profile=/^(?:(?:hi|hey|hello)[, ]+)?(?:my name|i live |i moved |i work as |my favou?rite (?:programming )?language|i prefer |i code |i am |i'm |i’m |call me |(?:please )?forget (?:my )?(?:name|location|occupation|language)\b)/i.test(q)||
    /(?:about me\b|my (?:name|profile|job|occupation|location|favou?rite programming language)\b|where do i (?:currently )?live|who am i|write my bio|what do i do for)/i.test(q);
  const explicit=/^(?:note|source|paper|study|finding|remember|save)\b/i.test(q)&&!isQuestion&&!/^(?:study (?:matrix|design)|sources?|findings?)[. ]*$/i.test(q);
  const academic=/^(?:i am|i'm|i’m) (?:studying|researching|exploring|comparing|evaluating|testing|investigating|analy[sz]ing)\b/i.test(q);
  if(!academic&&!explicit&&q.length<=2000&&(profile||(!book.sources.length&&!q.includes('\n')))){
    const reply=RecallMemory.turn(q,slotValues);
    if(reply.actions||reply.used||profile||/^(hi|hello|hey)[!. ]*$/i.test(q))return reply;
  }
  if(!isQuestion&&(explicit||q.includes('\n')||/^(?:we (?:tested|found|observed|measured)|i (?:found|observed|measured)|[^:\n]{2,60}: )/i.test(q)||/\d\s*(?:%|ms\b)|\b(?:increased|decreased|reported|showed|outperformed|improved|found that|indicated)\b/i.test(q))){
    const split=q.match(/^([^\n:]{2,100}):\s+([\s\S]+)$/);
    const title=split&&!/^(note|remember|save|finding)$/i.test(split[1])?split[1]:q.replace(/^(?:remember that|remember|note:|save) /i,'').split('\n')[0].slice(0,60).trim()||'Research note';
    const body=split?split[2]:q.replace(/^(?:remember that|remember|save) /i,'');
    const [s]=book.addMany([{title,body}]);
    return {stored:true,text:'Saved as '+s.id+' · '+s.title+'. You can ask about this finding from another chat or compare it with another source.'};
  }
  if(!book.sources.length)return {text:'Add a source to start. Paste a study excerpt, import a text file or try the example comparison.',offerSave:!isQuestion};
  const prior=active?.messages.at(-1)?.refs;
  const result=book.ask(q,prior);
  if(!result.refs.length&&!isQuestion)result.offerSave=true;
  return result;
}
function renderBook(){
  const list=$('sourceList'),drawer=$('book');list.replaceChildren();drawer.replaceChildren();
  const selected=book.sources.filter(s=>s.enabled);
  $('memCount').textContent=selected.length;$('sourceCount').textContent=book.sources.length;
  $('compare').disabled=!selected.length;
  if(!book.sources.length){
    list.append(action('Add a research note','file',()=>editor(),'emptyNote'));
    drawer.append(el('p','zero','Paste an excerpt or import a .txt or .md file.'));
  }
  for(const s of book.sources){
    const item=action(s.title,null,()=>reader(s),'sourceRow');
    item.prepend(el('small','srcId',s.id));item.title=s.title;
    if(!s.enabled)item.classList.add('faded');
    list.append(item);
    const line=el('div','sourceLine'),checkbox=el('input');checkbox.type='checkbox';checkbox.checked=s.enabled;
    checkbox.setAttribute('aria-label','Include '+s.id+' '+s.title);
    checkbox.onchange=()=>{s.enabled=checkbox.checked;renderSlots();refreshActions();};
    const link=action(s.title,null,()=>reader(s),'drawerTitle');
    link.prepend(el('small','',s.id+'  ·  '+(s.sample?'Fictional example':'Revision '+s.rev)));
    line.append(checkbox,link,iconBtn('edit','Edit '+s.id,()=>editor(s)));drawer.append(line);
  }
}
function rerender(){renderSlots();renderThread();renderHistory()}
function reader(s,ref){
  const box=el('div','readerText');
  let focal;
  s.body.split('\n').forEach((line,i)=>{
    const row=el('div','passage');
    row.append(el('span','',String(i+1)));
    const prose=el('div');
    if(ref&&ref.line===i+1&&line.slice(ref.column,ref.column+ref.quote.length)===ref.quote){
      focal=el('mark','',ref.quote);prose.append(document.createTextNode(line.slice(0,ref.column)),focal,document.createTextNode(line.slice(ref.column+ref.quote.length)));
    }else prose.textContent=line;
    row.append(prose);box.append(row);
  });
  const meta=el('div','readerMeta',s.id+' · Revision '+s.rev+(s.sample?' · Fictional example':''));
  if(s.url){const anchor=el('a','', 'Open original');anchor.href=s.url;anchor.target='_blank';anchor.rel='noopener noreferrer';meta.append(anchor)}
  const bar=el('div','readerBar');
  const remove=action('Remove','trash',()=>modal('Remove '+s.id+'?',[paragraph('New answers will exclude this source. Quotes in earlier chats stay visible until you clear the session.')],'Remove',()=>{book.remove(s.id);rerender()},true),'aux danger');
  bar.append(action('Edit note','edit',()=>editor(s),'aux'),remove);
  modal(s.title,[meta,box,bar]);dialog.className='wide';
  if(focal)requestAnimationFrame(()=>{box.scrollTop=Math.max(0,focal.offsetTop-box.clientHeight/3)});
}
function editor(s=null,initial=''){
  const title=el('input'),url=el('input'),body=el('textarea');
  title.placeholder='Paper title or a short label';title.required=true;title.maxLength=120;
  url.placeholder='https://doi.org/…';url.type='url';url.maxLength=1500;
  body.placeholder='Paste the method, findings and limitations. Separate paragraphs help pinpoint a citation.';
  body.required=true;body.maxLength=60000;body.rows=8;
  title.value=s?.title||'';url.value=s?.url||'';body.value=s?.body||initial;
  for(const field of [title,url,body]){field.spellcheck=false;field.autocomplete='off'}
  const urlLabel=label('Source link (optional)',url);
  const items=[label('Title',title),label('Research notes',body),urlLabel,paragraph(s?'Earlier quotes will be marked as outdated.':'Only pasted text is searched. Links are saved for reference.')];
  modal(s?'Edit '+s.id:'Add a source',items,s?'Save changes':'Save source',()=>{
    const raw={title:title.value,body:body.value,url:url.value};
    const row=s?book.edit(s.id,raw):book.addMany([raw])[0];
    rerender();toast(row.id+' saved');
  });
  dialog.className='wide';
}
function renderEvidence(reply,m){
  const answer=el('section','evidence');
  if(m.refs.some(r=>r.sample))answer.append(el('div','fiction','Fictional example data'));
  answer.append(el('h3','',m.heading));
  if(m.text)answer.append(el('p','analysisText',m.text));
  function citation(r,compact=false){
    const current=book.current(r),source=book.get(r.id);
    const card=el('button','excerpt');card.type='button';
    const head=el('span','excerptHeader');
    if(!compact)head.append(el('b','srcId',r.id),el('strong','',r.title));
    head.append(el('small','',current?'Line '+r.line:source?'Edited':'Removed'));
    if(r.change)head.append(el('b','measure',r.change.label));
    const quote=el('span','quotation',r.quote);
    card.append(head,quote);
    card.title=current?'Read this passage in context':'View the quoted revision';
    card.onclick=()=>{
      if(book.current(r))reader(book.get(r.id),r);
      else modal('Earlier citation',[paragraph(r.id+' · '+r.title+' · Revision '+r.rev+' · Line '+r.line),paragraph(r.quote),paragraph('This source changed or was removed. Ask again for current evidence.')]);
    };
    return card;
  }
  if(m.matrixRows){
    const grid=el('div','matrix'),labels={Method:'Method',Finding:'Finding',Limits:'Limitation'};
    for(const row of m.matrixRows){
      const study=el('section','study');
      const heading=el('h4','',row.title);heading.prepend(el('span','srcId',row.id+' '));study.append(heading);
      for(const [key,label] of Object.entries(labels)){
        const cell=el('div','cell');
        cell.append(el('small','',label),row.cells[key]?citation(row.cells[key],true):el('span','missing','—'));
        study.append(cell);
      }
      grid.append(study);
    }
    answer.append(grid);
  }else{
    const rows=el('div','citations');
    for(const r of m.refs)rows.append(citation(r));
    answer.append(rows);
  }
  if(m.refs.some(r=>r.change?.units==='pp'))answer.append(el('small','unitKey','pp = percentage points within a study'));
  reply.append(answer);
}
function download(name,text){
  const a=el('a');a.download=name;
  a.href=URL.createObjectURL(new Blob([text],{type:name.endsWith('.json')?'application/json':'text/markdown;charset=utf-8'}));
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
}
function notebookFiles(){
  const save=action('Save notebook','download',()=>download('recall-notebook.json',book.dump()),'aux');
  save.disabled=!book.sources.length;
  modal('Notebook files',[paragraph('Save your sources to a plain JSON file on this device. Opening a file adds its notes to this session. Chat history and profile fields stay out of the file.'),save,
    action('Open notebook','bookmark',()=>{dialog.close();$('bookFile').click()},'aux'),
    action('Import text or Markdown','file',()=>{dialog.close();$('noteFiles').click()},'aux')]);
}
let session=0;
async function readFiles(event,restore){
  const files=Array.from(event.target.files),epoch=session;event.target.value='';
  if(!files.length)return;
  try{
    if(files.length>40||files.some(f=>f.size>(restore?11000000:250000)))throw Error('Use up to 40 text files of 60,000 characters each, or one saved notebook.');
    if(!restore&&files.some(f=>!/\.(txt|md|markdown)$/i.test(f.name)))throw Error('Use plain text or Markdown. For a PDF, paste an excerpt into Add source.');
    const rows=await Promise.all(files.map(async f=>({title:f.name.replace(/\.[^.]+$/,'').slice(0,120),body:await f.text()})));
    if(session!==epoch)return;
    const added=restore?book.restore(rows[0].body):book.addMany(rows);
    rerender();toast('Added '+added.length+(added.length===1?' source':' sources'));
  }catch(e){if(session===epoch)modal('Couldn’t import notes',[paragraph(e.message)])}
}
$('upload').onclick=()=>$('noteFiles').click();
$('files').onclick=$('drawerFiles').onclick=notebookFiles;
$('noteFiles').onchange=e=>readFiles(e,false);
$('bookFile').onchange=e=>readFiles(e,true);
$('showBook').onclick=memoryView;
$('addSource').onclick=$('plusSource').onclick=$('drawerAdd').onclick=()=>editor();
$('compare').onclick=()=>{dismiss();suggest('Compare the findings.')};

window.addEventListener('pageshow',e=>{if(e.persisted)resetPage()});
resetPage();
