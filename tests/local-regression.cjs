/* Targeted regression of actual V1 script with a tiny deterministic DOM mock.
 * Not a substitute for the real-browser smoke and staging checks.
 */
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const source = readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const script = source.match(/<script>\s*([\s\S]*?)<\/script>/)[1];

class Element {
  constructor(tag = 'div', id = '') {
    this.id = id; this.tagName = tag.toUpperCase(); this.children = []; this.dataset = {};
    this.value = ''; this.style = {}; this.textContent = ''; this.className = '';
    this.handlers = {}; this._innerHTML = '';
    this.classList = {
      add: (...names) => {this.className = [...new Set([...this.className.split(/\s+/).filter(Boolean), ...names])].join(' ')},
      remove: (...names) => {this.className = this.className.split(/\s+/).filter(n => !names.includes(n)).join(' ')},
      contains: name => this.className.split(/\s+/).includes(name),
    };
  }
  set innerHTML(value) { this._innerHTML = value; this.children = []; }
  get innerHTML() { return this._innerHTML; }
  addEventListener(name, cb) {this.handlers[name] = cb}
  click() {this.handlers.click?.call(this, {target:this})}
  appendChild(el) {this.children.push(el); return el}
  insertCell() {return this.appendChild(new Element('td'))}
  setAttribute(key,value) {this[key] = value}
  removeChild(el) {this.children = this.children.filter(x => x !== el)}
}

function loadApp(reports = [], initialLanguage = 'fa') {
  const elements = new Map();
  for (const match of source.matchAll(/<([a-z][\w-]*)[^>]*?\bid="([^"]+)"[^>]*>/gi)) {
    const el = new Element(match[1], match[2]);
    el.className = match[0].match(/\bclass="([^"]*)"/)?.[1] || '';
    elements.set(el.id, el);
  }
  const body = new Element('body');
  const traverse = nodes => nodes.flatMap(el => [el, ...traverse(el.children)]);
  const nodes = () => traverse([...elements.values(), body]);
  const query = selector => {
    const match = selector.match(/^\.([\w-]+)(?:\[data-([\w-]+)="([^"]+)"\])?$/);
    if (!match) throw new Error('Unexpected selector: '+selector);
    return nodes().filter(n => n.classList.contains(match[1]) && (!match[2] || n.dataset[match[2]] === match[3]));
  };
  const doc = {
    addEventListener: (name, cb) => { assert.equal(name, 'DOMContentLoaded'); cb() },
    getElementById: id => elements.get(id),
    querySelectorAll: query,
    querySelector: s => query(s)[0],
    createElement: tag => new Element(tag),
    body,
  };
  const values = new Map([['pokerPlanningReports', JSON.stringify(reports)]]);
  const localStorage = {getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k)};
  const alerts = [];
  const confirmations = [];
  let download;
  let language = initialLanguage;
  const bindings = new Map();
  const translatedAttributes = [];
  const englishFruits = {'موز':'Banana','سیب':'Apple','بلوبری':'Blueberry','آناناس':'Pineapple','آووکادو':'Avocado','پرتقال':'Orange','توت فرنگی':'Strawberry','سیب سبز':'Green apple','کیوی':'Kiwi','گیلاس':'Cherry','هندوانه':'Watermelon','انگور':'Grape','لیمو':'Lemon','خربزه':'Melon','هلو':'Peach'};
  const I = {
    t: (fa,en) => language === 'en' ? en : fa,
    lang: () => language,
    bind: (element,fa,en) => {
      bindings.set(element,[fa,en]);
      element.textContent = I.t(fa,en);
    },
    attr: (element,name,fa,en) => {
      translatedAttributes.push([element,name,fa,en]);
      element.setAttribute(name,I.t(fa,en));
    },
    fruitEnglish: fa => englishFruits[fa] || fa,
    fruit: fa => I.t(fa,englishFruits[fa] || fa),
  };
  const setLanguage = next => {
    language=next;
    for (const [element,[fa,en]] of bindings) element.textContent=I.t(fa,en);
    for (const [element,name,fa,en] of translatedAttributes) element.setAttribute(name,I.t(fa,en));
  };
  vm.runInNewContext(script, {
    window:{PokerI18n:I}, document:doc, localStorage, alert:x=>alerts.push(x), confirm:x=>(confirmations.push(x),true), setTimeout:()=>0,
    URL:{createObjectURL:blob=>{download=blob; return 'blob:test'}, revokeObjectURL:()=>{}},
    Blob,
  });
  return { get:id=>elements.get(id), query, localStorage, alerts, confirmations, setLanguage, download: () => download };
}

test('first click enters vote tab; final total is saved; changing selection resets grid', () => {
  const app = loadApp();
  app.get('groupName').value='Test team';
  app.get('startButton').click();
  for (const option of app.query('.fruit-option').slice(0,10)) option.click();
  app.get('nextToInfo').click();
  app.get('nextToVote').click();
  assert.equal(app.get('tab-content-vote').classList.contains('hidden'), false);
  assert.equal(app.query('.story-points-select').length,10);
  for (const select of app.query('.story-points-select')) select.value='2';
  app.get('submitVotes').click();
  assert.equal(app.get('totalPoints').textContent,20);
  app.get('velocityInput').value='3';
  app.get('saveToStorageButton').click();
  const report = JSON.parse(app.localStorage.getItem('pokerPlanningReports')).at(-1);
  assert.equal(report.groupName,'Test team');
  assert.equal(report.totalPoints,20);
  assert.equal(report.velocity,3);
  app.query('.fruit-option')[0].click();
  app.query('.fruit-option')[10].click();
  app.get('nextToInfo').click();
  app.get('nextToVote').click();
  assert.equal(app.query('.story-points-select[data-fruit="موز"]').length,0);
  assert.equal(app.query('.story-points-select[data-fruit="هندوانه"]').length,1);
});

test('stored report renders literal text and CSV formula-like cell is quoted', async () => {
  const payload='<img src=x onerror="window.__reportHtmlExecuted=1">';
  const formula='  =1+1,"quoted"';
  const app=loadApp([
    {id:1,timestamp:'2026-12-25',groupName:payload,totalPoints:8,velocity:2,votes:{'موز':8}},
    {id:2,timestamp:'2026-12-25',groupName:formula,totalPoints:5,velocity:1,votes:{'سیب':5}},
  ]);
  app.get('tab-reports').click();
  const row = app.get('reportsTableBody').children[1];
  assert.equal(row.children[1].textContent,payload);
  assert.equal(row.innerHTML,'');
  row.children[3].children[0].click();
  assert.match(app.alerts.at(-1), /^جزئیات گزارش:/);
  app.get('downloadReports').click();
  const csv=await app.download().text();
  assert.ok(csv.includes('"\'  =1+1,""quoted"""'));
});


test('English and Persian switch keeps selected fruit keys, vote values, report data and details', async () => {
  const app = loadApp([], 'en');
  app.get('startButton').click();
  assert.equal(app.get('alertMessage').textContent, 'Enter your team name.');
  app.get('groupName').value='QA تیم';
  app.get('startButton').click();
  assert.equal(app.get('displayGroupName').textContent, 'Team: QA تیم');
  assert.equal(app.query('.fruit-option')[0].children[1].textContent, 'Banana');
  for (const option of app.query('.fruit-option').slice(0,10)) option.click();
  assert.equal(app.get('selectionCount').textContent, '10 of 10 fruits selected');
  app.get('nextToInfo').click();
  app.get('nextToVote').click();
  const select=app.query('.story-points-select[data-fruit="موز"]')[0];
  assert.equal(select['aria-label'],'Story points for Banana');
  for (const item of app.query('.story-points-select')) item.value='2';
  app.setLanguage('fa');
  assert.equal(app.get('displayGroupName').textContent, 'نام گروه: QA تیم');
  assert.equal(select.value,'2');
  assert.equal(select['aria-label'],'امتیاز موز');
  app.get('submitVotes').click();
  assert.equal(app.get('totalPoints').textContent,20);
  app.setLanguage('en');
  assert.equal(app.get('finalResultsContainer').children[0].children[1].textContent,'Banana');
  app.get('velocityInput').value='0';
  app.get('saveToStorageButton').click();
  const report=JSON.parse(app.localStorage.getItem('pokerPlanningReports'))[0];
  assert.equal(report.groupName,'QA تیم');
  assert.equal(report.votes['موز'],2);
  assert.equal(Object.keys(report.votes).length,10);
  assert.equal(report.velocity,0);
  assert.match(report.createdAt,/^\d{4}-\d{2}-\d{2}T/);
  assert.equal(app.alerts.at(-1),'Results saved to reports.');
  app.get('tab-reports').click();
  const row=app.get('reportsTableBody').children[0];
  assert.equal(row.children[1].textContent,'QA تیم');
  assert.equal(row.children[3].children[0].textContent,'View details');
  row.children[3].children[0].click();
  assert.match(app.alerts.at(-1),/Report details: QA تیم/);
  assert.match(app.alerts.at(-1),/Banana: 2 points/);
  assert.match(app.alerts.at(-1),/Salads \(velocity example\): 0/);
  app.get('downloadReports').click();
  let csv=await app.download().text();
  assert.ok(csv.includes('"Date","Team name","Total points","Number of salads"'));
  assert.ok(csv.includes('"QA تیم","20","0"'));
  app.setLanguage('fa');
  assert.equal(row.children[3].children[0].textContent,'مشاهده جزئیات');
  app.get('downloadReports').click();
  csv=await app.download().text();
  assert.ok(csv.includes('"تاریخ","نام گروه","امتیاز کل","تعداد سالاد"'));
});

test('empty reports and report read failures are bilingual; no data overwritten', () => {
  const app=loadApp([], 'en');
  app.get('tab-reports').click();
  assert.equal(app.get('reportsTableBody').children[0].children[0].textContent,'No reports found.');
  app.setLanguage('fa');
  assert.equal(app.get('reportsTableBody').children[0].children[0].textContent,'هیچ گزارشی یافت نشد.');
  app.localStorage.setItem('pokerPlanningReports','broken-json');
  app.get('tab-reports').click();
  assert.equal(app.localStorage.getItem('pokerPlanningReports'),'broken-json');
  assert.equal(app.get('reportsTableBody').children[0].children[0].textContent,'گزارش‌ها در دسترس نیستند.');
});


test('every Persian static label in the local V1 HTML has an English catalogue entry', () => {
  let catalog;
  vm.runInNewContext(readFileSync(path.join(__dirname,'..','offline-i18n.js'),'utf8'),{
    PokerI18n:{initialize: x => {catalog=x;}}
  });
  const normalize = text => text.replace(/\s+/gu,' ').trim();
  const html = source.replace(/<!--[^]*?-->/gu,'').replace(/<script\b[^]*?<\/script>/giu,'').replace(/<style\b[^]*?<\/style>/giu,'').replace(/<noscript\b[^]*?<\/noscript>/giu,'');
  const labels=[];
  const tokens=html.match(/<[^>]*>|[^<]+/gu)||[];
  for (const token of tokens) {
    if (token.startsWith('<')) {
      for (const match of token.matchAll(/(?:placeholder|aria-label|title|alt|content)="([^"]+)"/giu)) labels.push(normalize(match[1]));
    } else labels.push(normalize(token));
  }
  const relevant=labels.filter(text=>/[\u0600-\u06ff]/u.test(text));
  for (const key of relevant) {
    assert.ok(typeof catalog[key]==='string' && catalog[key].trim(), 'Missing offline translation: '+key);
  }
  assert.ok(relevant.length>60);
});
