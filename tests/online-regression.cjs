/* Executes the actual online module using a deterministic local DOM/Firebase/i18n
 * adapter. Nothing here contacts Firebase; it is not a browser or rules test. */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const test = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '..', 'online-v2.html'), 'utf8');
const code = html.split('<script type="module">')[1].split('</script>')[0].replace(/^import .*;\n/gm, '');
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor;

class El {
  constructor(tag='div') {
    this.tagName=tag.toUpperCase(); this.children=[]; this.attrs={}; this.dataset={};
    this.style={}; this.hidden=false; this.disabled=false; this.value=''; this._text='';
    this.classes=new Set(); this.classList={
      add:x=>this.classes.add(x), toggle:(x,b)=>b?this.classes.add(x):this.classes.delete(x)
    };
  }
  set textContent(x){this.children=[];this._text=String(x)}
  get textContent(){return this._text+this.children.map(c=>typeof c==='string'?c:c.textContent).join('')}
  append(...x){this.children.push(...x)}
  replaceChildren(...x){this.children=x;this._text='';if(this.tagName==='SELECT')this.value=x[0]?.value??''}
  setAttribute(k,v){this.attrs[k]=String(v)}
  focus(){} blur(){} select(){} contains(){return false}
  querySelectorAll(){return []}
  createTHead(){const h=new El('thead');this.append(h);return h}
  createTBody(){const h=new El('tbody');this.append(h);return h}
  insertRow(){const r=new El('tr');this.append(r);return r}
  insertCell(){const r=new El('td');this.append(r);return r}
  close(){this.open=false} showModal(){this.open=true} click(){return this.onclick?.()}
}
class Opt extends El {
  constructor(t,v){super('option');this.textContent=t;this.value=String(v)}
}
const flush=async()=>{for(let i=0;i<30;i++)await Promise.resolve()};

async function loadGame({initialLang='fa',online=true,records={},href='http://127.0.0.1/online-v2.html',session=null,mode='standard',confirmCancel=false}={}) {
  const els={};
  for(const m of html.matchAll(/<([\w-]+)[^>]*\sid="([^"]+)"/g)) els[m[2]]=new El(m[1]);
  const $=id=>els[id]; $('timerSelect').value='0';$('capacity').value='20';
  const document={getElementById:$,createElement:t=>new El(t),querySelector:()=>({value:mode}),activeElement:null,fonts:{ready:Promise.resolve()},documentElement:{clientWidth:900}};
  let lang=initialLang;
  const bindings=new Map();
  const I={
    lang:()=>lang,t:(f,e)=>lang==='fa'?f:e,
    apply(el,slot,f,n){if(slot==='text')el.textContent=I.t(f,n);else el.setAttribute(slot,I.t(f,n))},
    bindSlot(el,slot,f,n){if(!bindings.has(el))bindings.set(el,new Map());bindings.get(el).set(slot,[f,n]);I.apply(el,slot,f,n);return el},
    bind(el,f,n){return I.bindSlot(el,'text',f,n)},
    text(f,e){return I.bind(new El('text'),f,e)},attr(el,n,f,v){return I.bindSlot(el,n,f,v)},
    localizeStatic(){},
    error(f,e){return Object.assign(new Error(I.t(f,e)),{i18nPair:[f,e]})},
    errorPair(e){return e.i18nPair||['خطا','Error: '+e.message]},
    fruitEnglish:f=>({'موز':'Banana','سیب':'Apple','خربزه':'Melon'}[f]||f),
    switch(v){lang=v;for(const [el,props] of bindings)for(const [slot,[f,n]] of props)I.apply(el,slot,f,n)}
  };
  let listeners=[],writes=[],reads=[];
  const locate=path=>path.split('/').filter(Boolean);
  const val=path=>locate(path).reduce((o,k)=>o?.[k],records);
  const snapshot=v=>({val:()=>structuredClone(v),exists:()=>v!==undefined&&v!==null,child:k=>snapshot(v?.[k])});
  function emit(changed){
    for(const l of listeners)if(changed===l.path||changed.startsWith(l.path+'/')||l.path.startsWith(changed+'/')||changed===''){
      queueMicrotask(()=>{if(listeners.includes(l))l.cb(snapshot(l.path==='.info/connected'?online:l.path==='.info/serverTimeOffset'?0:val(l.path)))});
    }
  }
  function assign(path,value){let a=locate(path),k=a.pop();let parent=a.reduce((o,key)=>o[key]??={},records);if(value===null)delete parent[k];else parent[k]=structuredClone(value)}
  function set(r,v){writes.push(['set',r.path,v]);assign(r.path,v);emit(r.path);return Promise.resolve()}
  function update(r,v){writes.push(['update',r.path,v]);for(const [k,x] of Object.entries(v))assign([r.path,k].filter(Boolean).join('/'),x);emit(r.path);return Promise.resolve()}
  const ref=(_d,p='')=>({path:p});
  const onValue=(r,cb)=>{let l={path:r.path,cb};listeners.push(l);queueMicrotask(()=>cb(snapshot(r.path==='.info/connected'?online:r.path==='.info/serverTimeOffset'?0:val(r.path))));return()=>{listeners=listeners.filter(x=>x!==l)}};
  const get=r=>{reads.push(r.path);return Promise.resolve(snapshot(val(r.path)))};
  const query=(r)=>r;
  const storage=new Map();
  if(session)storage.set('pmpiranPokerSession',JSON.stringify(session));
  const sessionStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k),removeItem:k=>storage.delete(k)};
  const location={href,pathname:'/online-v2.html'};
  const window={PokerI18n:I};
  let downloads=[];class DownloadURL extends URL { static createObjectURL(blob){downloads.push(blob);return 'blob:mock'} static revokeObjectURL(){} }
  const args={
    window,document,Option:Opt,location,sessionStorage,URL:DownloadURL,Blob,initializeApp:()=>({}),getAuth:()=>({}),
    signInAnonymously:async()=>({user:{uid:'host'}}),setPersistence:async()=>{},browserSessionPersistence:{},
    getDatabase:()=>({}),ref,set,get,update,onValue,serverTimestamp:()=>99,runTransaction:()=>{},query,orderByChild:x=>x,
    limitToLast:x=>x,firebaseConfig:{},setInterval:()=>{},setTimeout:()=>{},navigator:{},confirm:()=>confirmCancel,crypto:{getRandomValues:x=>x.fill(1)}
  };
  await new AsyncFunction(...Object.keys(args),code)(...Object.values(args));
  await flush();
  return {$,I,records,writes,reads,storage,downloads,async connect(v){online=v;emit('.info/connected');await flush()}};
}
test('actual online module: bilingual create, vote, reveal and consensus without changing data or active state',async()=>{
  const {$,I,records,writes,storage,downloads}=await loadGame({});
  assert.equal($('enter').disabled,false);
  I.switch('en');assert.match($('connection').textContent,/Connected/);
  $('chooseCreate').click();assert.equal($('enter').textContent,'Create game');
  $('name').value='علی';$('groupName').value='گروه فارسی';await $('enter').click();await flush();
  let room=Object.keys(records.activeRoomsV5)[0];
  assert.equal(records.activeRoomsV5[room].meta.groupName,'گروه فارسی');
  assert.equal(records.activeRoomsV5[room].members.host,'علی');
  assert.match($('lobbyText').textContent,/Share the invitation/);
  $('fruitGrid').children[0].click();$('fruitGrid').children[1].click();$('reference').value='0';$('reference').onchange();
  assert.equal($('start').disabled,false);
  const before=writes.length;I.switch('fa');assert.equal($('reference').value,'0');
  assert.match($('selectedCount').textContent,/میوه انتخاب شده/);
  assert.equal(writes.length,before);I.switch('en');
  assert.match($('selectedCount').textContent,/2 fruits selected/);
  await $('start').click();await flush();
  assert.equal(records.activeRoomsV5[room].meta.phase,'playing');assert.match($('fruit').textContent,/Prepare Apple/);
  await $('cards').children[1].click();await flush();
  assert.equal(records.votingRecordsV5[room].rounds['1'].votes.host.points,2);
  assert.equal(records.votingRecordsV5[room].rounds['1'].votes.host.fruitId,1);
  assert.equal($('reveal').disabled,false);
  await $('reveal').click();await flush();assert.equal(records.activeRoomsV5[room].meta.revealed,true);
  $('consensus').value='3';const revealWrites=writes.length;I.switch('fa');
  assert.equal($('consensus').value,'3');assert.equal(writes.length,revealWrites);I.switch('en');
  await $('next').click();await flush();
  assert.equal(records.activeRoomsV5[room].meta.phase,'done');assert.match($('total').textContent,/Total estimate: 4 SP/);
  I.switch('fa');assert.match($('total').textContent,/مجموع تخمین: 4 SP/);
  assert.equal(JSON.parse(storage.get('pmpiranPokerSession')).name,'علی');
  I.switch('en');await $('export').click();await flush();
  const json=JSON.parse(await downloads.at(-1).text());
  assert.equal(json.language,'en');assert.equal(json.groupName,'گروه فارسی');assert.equal(json.reference,'موز');
  assert.equal(json.display.reference,'Banana');assert.equal(json.results[1].fruit,'سیب');assert.equal(json.display.results[1].item,'Apple');
  $('csv').click();assert.match(await downloads.at(-1).text(),/"Item","Story Point"\r\n"Banana","1"/);
  I.switch('fa');$('csv').click();assert.match(await downloads.at(-1).text(),/"آیتم","استوری پوینت"\r\n"موز","1"/);
});
test('actual online module: disconnect blocks entry and resume; reconnection supports guest join without altering the URL code',async()=>{
  const room='AABBCCDDEEFF',records={activeRoomsV5:{[room]:{meta:{owner:'other',index:0,round:1,revealed:false,phase:'lobby',gameMode:'standard',createdAt:99,groupName:'Team'},members:{other:'Guest'}}}};
  const g=await loadGame({initialLang:'en',online:false,records,href:'http://127.0.0.1/online-v2.html?room='+room,session:{uid:'host',code:room,name:'Resume me'}});
  const {$,I,writes}=g;
  assert.equal($('enter').disabled,true);assert.equal($('resume').disabled,true);assert.equal($('code').value,room);
  assert.match($('connection').textContent,/Waiting for connection/);
  I.switch('fa');assert.match($('connection').textContent,/در انتظار اتصال/);assert.equal($('code').value,room);
  await g.connect(true);assert.equal($('enter').disabled,false);assert.equal($('resume').disabled,false);
  I.switch('en');$('name').value='نام من';$('code').value='BAD';await $('enter').click();await flush();
  assert.equal(writes.length,0);assert.match($('status').textContent,/valid invitation code/);
  $('code').value=room;await $('enter').click();await flush();
  assert.equal(records.activeRoomsV5[room].members.host,'نام من');
  assert.match($('lobbyText').textContent,/Wait for the host/);
  assert.equal($('roomCode').textContent,room);
});
test('actual online module: resumed session preserves the original player label and stored room code',async()=>{
  const room='AABBCCDDEEFF',records={activeRoomsV5:{[room]:{meta:{owner:'host',index:0,round:1,revealed:false,phase:'lobby',gameMode:'standard',createdAt:99,groupName:'گروه'},members:{host:'نام بازیکن'}}}};
  const {$,records:state,writes,I,storage}=await loadGame({records,session:{uid:'host',code:room,name:'نام بازیکن'}});
  assert.equal($('resumeBox').hidden,false);I.switch('en');await $('resume').click();await flush();
  assert.equal(state.activeRoomsV5[room].members.host,'نام بازیکن');assert.equal($('roomCode').textContent,room);
  const n=writes.length;I.switch('fa');assert.equal(writes.length,n);assert.equal(JSON.parse(storage.get('pmpiranPokerSession')).code,room);
});

test('actual online module: question pause and Product Owner response preserve drafts and stored user text through language switching',async()=>{
  const {$,I,records,writes}=await loadGame({initialLang:'en'});
  $('chooseCreate').click();$('name').value='میزبان';await $('enter').click();await flush();
  const room=Object.keys(records.activeRoomsV5)[0];
  $('fruitGrid').children[0].click();$('fruitGrid').children[1].click();$('reference').value='0';$('reference').onchange();
  await $('start').click();await flush();
  $('cards').children[9].click();assert.equal($('questionDialog').open,true);
  $('questionText').value='سؤال من / My question';
  I.switch('fa');assert.equal($('questionText').value,'سؤال من / My question');I.switch('en');
  await $('sendQuestion').click();await flush();
  assert.equal(records.activeRoomsV5[room].questions['1'].host,'سؤال من / My question');
  assert.equal($('reveal').hidden,true);assert.match($('questionStatus').textContent,/Voting is paused/);
  assert.match($('qaList').children[0].textContent,/سؤال من \/ My question/);
  let item=$('qaList').children[0],draft=item.children[2],button=item.children[3];draft.value='پاسخ من / My answer';
  const n=writes.length;I.switch('fa');assert.equal(draft.value,'پاسخ من / My answer');assert.equal(writes.length,n);
  assert.equal(button.textContent,'ارسال پاسخ برای همه');I.switch('en');assert.equal(button.textContent,'Send answer to everyone');
  await button.click();await flush();
  assert.equal(records.activeRoomsV5[room].answers['1'].host,'پاسخ من / My answer');
  assert.match($('qaProgress').textContent,/All questions are resolved/);assert.equal($('retry').disabled,false);
  await $('retry').click();await flush();assert.equal(records.activeRoomsV5[room].meta.round,2);
  assert.equal(records.activeRoomsV5[room].questions['1'].host,'سؤال من / My question');
});

test('new finished-room entrant is blocked; existing participant can resume without public metadata lookup',async()=>{
  const room='AABBCCDDEEFF',records={activeRoomsV5:{[room]:{meta:{owner:'other',index:2,round:2,revealed:false,phase:'done',gameMode:'quick',createdAt:99,groupName:'Team',fruits:[0,1],results:{0:1,1:5}},members:{other:'Guest'}}}};
  const first=await loadGame({initialLang:'en',records,href:'http://127.0.0.1/online-v2.html?room='+room});
  first.$('name').value='Late QA';await first.$('enter').click();await flush();
  assert.match(first.$('status').textContent,/only existing participants may resume/);
  assert.equal(first.writes.length,0);
  assert.ok(first.reads.includes('activeRoomsV5/'+room+'/meta/phase'));
  assert.ok(!first.reads.includes('activeRoomsV5/'+room+'/meta'));
  records.activeRoomsV5[room].members.host='Authorized QA';
  const prior=await loadGame({initialLang:'en',records,href:'http://127.0.0.1/online-v2.html?room='+room,session:{uid:'host',code:room,name:'Authorized QA'}});
  await prior.$('resume').click();await flush();
  assert.equal(prior.$('roomCode').textContent,room);
  assert.match(prior.$('total').textContent,/6 SP/);
});
test('explicit owner cancellation of unstarted lobby returns to entry and forgets old session',async()=>{
  const {$,records,storage}=await loadGame({initialLang:'en',confirmCancel:true});
  $('chooseCreate').click();$('name').value='QA Owner';await $('enter').click();await flush();
  const room=Object.keys(records.activeRoomsV5)[0];assert.ok(room);
  await $('cancelLobby').click();await flush();
  assert.equal(records.activeRoomsV5[room],undefined);assert.equal(storage.has('pmpiranPokerSession'),false);
  assert.equal($('entry').hidden,false);assert.equal($('lobby').hidden,true);
  assert.match($('status').textContent,/lobby was cancelled or closed/);
});
