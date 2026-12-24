/* Shared localization engine test. No browser/network/data writes. */
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '..', 'i18n.js'), 'utf8');

class Node {
  constructor(tag, text = '') {
    this.tagName = tag; this._text = text; this.children = [];
    this.attrs = {}; this.listeners = {}; this.isConnected = true;
    this.value = ''; this.className = '';
    this.classList = {add: s => {this.className += ' ' + s}};
  }
  set textContent(value) { this._text = value; for (const c of this.children) c.isConnected=false; this.children=[]; }
  get textContent() { return this._text + this.children.map(c=>c.textContent).join(''); }
  set nodeValue(value) { this._text = value; }
  get nodeValue() { return this._text; }
  appendChild(node) {node.parentElement = this; this.children.push(node); return node;}
  insertBefore(node, before) { node.parentElement=this; this.children.unshift(node); }
  setAttribute(key, val) { this.attrs[key]=String(val); }
  getAttribute(key) { return this.attrs[key] ?? null; }
  addEventListener(name, cb) { this.listeners[name]=cb; }
  closest() {return null}
  get firstChild() {return this.children[0] || null}
}
function boot({saved='fa', query='', storageFails=false}={}) {
  const html=new Node('HTML'), head=html.appendChild(new Node('HEAD')), body=html.appendChild(new Node('BODY'));
  const label=body.appendChild(new Node('P')), literal=label.appendChild(new Node(undefined,'  سلام '));
  const input=body.appendChild(new Node('INPUT')); input.setAttribute('placeholder','نام شما'); input.value='سلام';
  const secret=body.appendChild(new Node('SCRIPT')); const script=secret.appendChild(new Node(undefined,'سلام'));
  const nodes = [literal,script];
  let i=0; const document = {
    documentElement:html, head, body, readyState:'complete',
    createTreeWalker:()=>({nextNode:()=>nodes[i++] ?? null}),
    querySelectorAll:()=>[input],
    createElement: tag=>new Node(tag.toUpperCase()),
    createTextNode: value=>new Node(undefined,value),
    querySelector:()=>null, getElementById:()=>null,
  };
  const storage = new Map([['pmpiranPokerLanguage', saved]]);
  const historyCalls=[];
  const window = {
    document, location:{href:'https://example.test/online-v2.html'+query},
    localStorage:{
      getItem:key=>{if(storageFails)throw Error('denied');return storage.get(key)},
      setItem:(key,v)=>{if(storageFails)throw Error('denied');storage.set(key,v)},
    },
    history:{state:{},replaceState:(state,title,url)=>historyCalls.push(url)},
    console:{error:()=>{}},
  };
  vm.runInNewContext(source,{window,URL});
  const I=window.PokerI18n;
  I.initialize({'سلام':'Hello','نام شما':'Your name'});
  return {I,document,storage,historyCalls,literal,input,script,body};
}

test('initial locale, static text/attributes, direction, persist; user content is untouched', () => {
  const {I,document,storage,literal,input,script,body}=boot({saved:'en'});
  assert.equal(I.lang(),'en');
  assert.equal(document.documentElement.dir,'ltr');
  assert.equal(literal.nodeValue,'  Hello ');
  assert.equal(input.getAttribute('placeholder'),'Your name');
  assert.equal(input.value,'سلام');
  assert.equal(script.nodeValue,'سلام');
  const dynamic=body.appendChild(new Node('P'));
  I.bind(dynamic,'مرجع: موز','Reference: Banana');
  const nested=body.appendChild(I.text('امتیاز','Points'));
  const notify=[]; I.onChange(lang=>notify.push(lang));
  I.setLanguage('fa');
  assert.equal(document.documentElement.lang,'fa');
  assert.equal(document.documentElement.dir,'rtl');
  assert.equal(storage.get('pmpiranPokerLanguage'),'fa');
  assert.equal(literal.nodeValue,'  سلام ');
  assert.equal(input.getAttribute('placeholder'),'نام شما');
  assert.equal(input.value,'سلام');
  assert.equal(dynamic.textContent,'مرجع: موز');
  assert.equal(nested.nodeValue,'امتیاز');
  assert.deepEqual(notify,['fa']);
  I.setLanguage('en');
  assert.equal(dynamic.textContent,'Reference: Banana');
  assert.equal(nested.nodeValue,'Points');
  assert.equal(I.fruit('موز'),'Banana');
  assert.equal(I.fruitEnglish('کار سفارشی'),'کار سفارشی');
  assert.equal(I.error('خطا','Mistake').message,'Mistake');
});

test('explicit language overrides stored language and changing it preserves room invite ', () => {
  const {I,historyCalls,storage}=boot({saved:'fa',query:'?room=ABCDEF123456&lang=en&other=value'});
  assert.equal(I.lang(),'en');
  assert.equal(storage.get('pmpiranPokerLanguage'),'en');
  I.setLanguage('fa');
  const url = new URL(historyCalls.at(-1));
  assert.equal(url.searchParams.get('room'),'ABCDEF123456');
  assert.equal(url.searchParams.get('other'),'value');
  assert.equal(url.searchParams.get('lang'),'fa');
});

test('language change still works when browser storage is blocked', () => {
  const {I,document}=boot({storageFails:true});
  assert.equal(I.lang(),'fa');
  assert.equal(boot({storageFails:true,query:'?lang=en'}).I.lang(),'en');
  I.setLanguage('en');
  assert.equal(document.documentElement.dir,'ltr');
  assert.equal(I.t('الف','A'),'A');
});
