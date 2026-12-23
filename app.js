'use strict';
const $ = id => document.getElementById(id);
function showPageError(){
  $('issue').textContent='A page control failed. Reload the page to reset this demo.';
  $('notice').hidden=false;
}
window.addEventListener('error',showPageError);
window.addEventListener('unhandledrejection',showPageError);
const paths = {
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
  try{if(task)await task();dialog.close()}
  catch(err){$('dialogError').textContent=err.message;$('dialogError').hidden=false}
  finally{dialogBusy(false)}
};
function paragraph(text){return el('p','',text)}
function stat(name,val){const row=el('div','stat');row.append(el('small','',name),el('b','',val));return row}
function label(name,input){const l=el('label','',name);l.append(input);return l}

dialog.addEventListener('close',()=>{if(!dialog.open){submitDialog=null;$('body').replaceChildren()}});
$('model').onclick=()=> {
  const code=$('source').cloneNode(true);code.removeAttribute('id');code.className='codeLink';
  code.querySelector('span').textContent='Full agent on GitHub';
  modal('About Recall',[
    paragraph('Tell Recall your name, city, occupation or favorite programming language. Start a new chat and ask what it remembers. Change a fact and ask again.'),
    paragraph('This browser demo uses patterns to extract facts and a small text classifier to match questions to saved details. It gives focused replies about your profile.'),
    paragraph('The full project runs Qwen2.5 with Ollama, Mem0, Qdrant and FastAPI. This demo runs independently, with no model server.'),
    code
  ]);
};
$('explain').onclick=()=>modal('How memory works',[
  paragraph('A new chat starts a fresh transcript and keeps your four profile fields. Each field has one current value. Try “I moved to Bangalore” and then ask “Where do I live?”'),
  paragraph('Use the edit button to correct or forget a fact. Earlier messages still appear in chat history, but replies use only the current profile.'),
  paragraph('Deleting one chat keeps its saved facts. Reset demo or reload this page to clear all chats and facts. Use fictional details.')
]);
function resetPage(){
  chats=[];active=null;slotValues={};promptBox.value='';$('search').value='';
  memOpen=false;navOpen=!small.matches;panels();renderSlots();renderHistory();renderThread();
  $('notice').hidden=true;
}
$('settings').onclick=()=>modal('Reset this demo?',[
  paragraph('This clears every chat, draft and saved fact in this tab.')
],'Reset demo',()=>{resetPage();toast('Chats and memory cleared')},true);
function manageThread(t){

  const title=el('input');title.value=t.title;title.maxLength=80;title.required=true;
  const del=action('Delete conversation','trash',()=>{
    modal('Delete this conversation?',[paragraph('Only this transcript will be removed. Saved profile facts will remain.')],'Delete',()=>{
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
  $('length').textContent=promptBox.value.length>1700?promptBox.value.length+'/2000':'';
}
function renderSlots(){
  const fields=$('fields');fields.replaceChildren();
  $('memCount').textContent=Object.keys(slotValues).length;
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
  function insert(text){
    promptBox.value=text;promptBox.focus();promptBox.setSelectionRange(text.length,text.length);resize();
  }
  const empty=!Object.keys(slotValues).length;
  const sample='My name is Alex. I live in Hyderabad and work as a machine learning engineer. My favorite programming language is Python.';
  const check='What do you remember about me?';
  chips.append(
    empty?action('Try an example','chat',()=>suggest(sample)):action(slotValues.name?'Check name':'Introduce myself','name',()=>slotValues.name?suggest('What is my name?'):insert('My name is ')),
    action(slotValues.location?'Update location':'Set location','location',()=>insert(slotValues.location?'I moved to ':'I live in ')),
    action('Check memory','layers',()=>suggest(check))
  );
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
  promptBox.placeholder=talking?'Ask about your profile or change a detail…':'Try “My name is Alex and I live in Hyderabad.”';
  log.replaceChildren();
  for(const m of messages){
    const row=el('article','message'+(m.mine?' mine':''));
    if(m.mine){row.append(el('div','bubble',m.text));log.append(row);continue}
    const img=el('img');img.src='./mark.svg';img.width=25;img.height=25;img.alt='';
    const reply=el('div','reply'),top=el('strong','','Recall');
    if(m.time)top.append(el('small','',new Date(m.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})));
    reply.append(top,el('div','bubble',m.text));
    {
      const tools=el('div','tools');
      for(const [k,v] of Object.entries(m.actions||{})){
        if(!slotInfo[k]||v==='NONE')continue;
        tools.append(action(slotInfo[k][0]+(v==='ADD'?' saved':v==='UPDATE'?' updated':v==='DELETE'?' forgotten':' unchanged'),'layers',memoryView,'action'))
      }
      if(m.used?.length){
        const used=action('Used '+m.used.length+(m.used.length===1?' memory':' memories'),'layers',()=>modal('Memories used',[
          ...m.used.map(k=>paragraph(slotInfo[k][0])),
          paragraph('Only these profile fields were used for this reply. The Memory panel shows the current values.')
        ]),'used');tools.append(used)
      }
      tools.append(iconBtn('copy','Copy answer',async()=>{try{await navigator.clipboard.writeText(m.text);toast('Copied')}catch{toast('Select the answer to copy it manually.')}}));
      reply.append(tools);
    }
    row.append(img,reply);log.append(row)
  }
  refreshActions();
  resize();requestAnimationFrame(()=>{$('chat').scrollTop=talking?$('chat').scrollHeight:0})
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
  if(saved){
    if(last.actions?.location && slotValues.location)offer('Where do I live?', 'Where do I currently live?');
    else if(slotValues.location==='Hyderabad')offer('I moved to Bangalore','I moved to Bangalore.');
    else if(slotValues.language)offer('Write my bio', 'Write a short bio about me.');
    else if(!slotValues.language)offer('I prefer Python','I prefer Python for programming.');
    offer('Recall in a new chat','What do you remember about me?',true);
  }else{
    offer('My name is Alex','My name is Alex.');
    offer('I live in Hyderabad', 'I live in Hyderabad.');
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
  const result=RecallMemory.turn(message,slotValues);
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
window.addEventListener('pageshow',e=>{if(e.persisted)resetPage()});
resetPage();
