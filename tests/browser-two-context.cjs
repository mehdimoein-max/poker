const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=path.resolve(__dirname,'..'),root=path.join(source,'test-results','two-context');fs.mkdirSync(root,{recursive:true});const assets=new Set(['index.html','online-v2.html','i18n.js','offline-i18n.js','online-i18n.js']);
const store={};let connected=false,requests=0,writes=0,externalBlocked=0;
const read=key=>key?key.split('/').filter(Boolean).reduce((o,k)=>o?.[k],store)??null:store;
function set(key,value){assert(key&&!key.includes('..'));const parts=key.split('/').filter(Boolean);let o=store;for(const k of parts.slice(0,-1)){assert(!['__proto__','constructor','prototype'].includes(k));if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k];}const last=parts.at(-1);assert(!['__proto__','constructor','prototype'].includes(last));if(value===null)delete o[last];else o[last]=value;writes++;}
const appModule='export const initializeApp=()=>({});';
const authModule="export const getAuth=()=>({}); export const setPersistence=async()=>{}; export const browserSessionPersistence={}; export async function signInAnonymously(){let id=sessionStorage.getItem('qa-user');if(!id){id='qa-'+crypto.randomUUID();sessionStorage.setItem('qa-user',id)}return {user:{uid:id}}}";
const dbModule=[
"export const getDatabase=()=>({}); export const ref=(db,path='')=>({path});",
"function snapshot(value){return {val:()=>value,exists:()=>value!==null&&value!==undefined,child:key=>snapshot(value?.[key]??null)}}",
"async function api(op,path,value){const u=new URL('/__mock',location.origin);const r=await fetch(u,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,path,value})});if(!r.ok)throw Error('Local mock operation failed');return r.json()}",
"export const get=async r=>snapshot(await api('get',r.path)); export const set=async(r,v)=>api('set',r.path,v); export const update=async(r,data)=>api('update',r.path,data);",
"export const serverTimestamp=()=>Date.now(); export const query=r=>r,orderByChild=x=>x,limitToLast=x=>x;",
"export async function runTransaction(r,fn){let v=fn((await get(r)).val());await set(r,v);return {committed:true,snapshot:snapshot(v)}}",
"export function onValue(r,cb,err){let last='__initial__',active=true,timer;async function poll(){if(!active)return;try{let v=await api('get',r.path),s=JSON.stringify(v);if(active&&s!==last){last=s;cb(snapshot(v))}}catch(e){if(active&&err)err(e)}if(active)timer=setTimeout(poll,60)}poll();return ()=>{active=false;clearTimeout(timer)}}"
].join('\n');
const server=http.createServer(async(req,res)=>{try{
const u=new URL(req.url,'http://127.0.0.1');
if(u.pathname==='/__mock'&&req.method==='POST'){
 requests++;let content='';for await(const c of req)content+=c;const {op,path:key,value}=JSON.parse(content);let answer=null;
 if(op==='get')answer=key==='.info/connected'?connected:key==='.info/serverTimeOffset'?0:read(key);
 else if(!connected){res.writeHead(503);res.end('Mock disconnected');return}
 else if(op==='set'){set(key,value);answer=true}
 else if(op==='update'){for(const[k,v]of Object.entries(value))set([key,k].filter(Boolean).join('/'),v);answer=true}
 else throw Error('unknown mock operation');
 res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(answer));return
}
const name=u.pathname==='/'?'index.html':u.pathname.replace(/^\//,'');
if(name==='firebase-config.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end("export const firebaseConfig={projectId:'demo-poker-qa-local'};");return}
if(!assets.has(name)){res.writeHead(404);res.end('Not found');return}
res.writeHead(200,{'Content-Type':name.endsWith('.html')?'text/html; charset=utf-8':'application/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(fs.readFileSync(path.join(source,name)));
}catch(e){console.error('LOCAL SERVER',e.message);res.writeHead(500);res.end('Local test error')}});
const payload='<img src=x onerror="window.__reportHtmlExecuted=1">',formula='  =1+1,"quoted"';
async function run(){
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({...(process.env.POKER_CHROME_EXECUTABLE?{executablePath:process.env.POKER_CHROME_EXECUTABLE}:{}),headless:true,args:['--disable-sync','--disable-background-networking','--disable-component-update','--no-default-browser-check','--disable-default-apps']});
 console.log('Real Chrome:',browser.version());let errors=[];
 async function context(options={}){
   const c=await browser.newContext({serviceWorkers:'block',acceptDownloads:true,...options});
   await c.route('**/*',async route=>{const u=new URL(route.request().url());if(u.origin===base)return route.continue();
     if(u.hostname==='www.gstatic.com'&&u.pathname.includes('/firebasejs/')){const js={'firebase-app.js':appModule,'firebase-auth.js':authModule,'firebase-database.js':dbModule}[u.pathname.split('/').at(-1)];if(js)return route.fulfill({status:200,body:js,contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}});}
     externalBlocked++;return route.abort();
   });return c;
 }
 function attach(p){p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{p._messages??=[];p._messages.push(d.message());await d.accept()});return p}
 async function textHas(p,selector,part){await p.waitForFunction(([s,t])=>document.querySelector(s)?.textContent.includes(t),[selector,part],{timeout:12000})}
 async function lang(p,l,selector='.poker-languages:not(.poker-fullscreen-control)'){await p.locator(selector).first().locator('button[lang="'+l+'"]').click();assert.equal(await p.locator('html').getAttribute('dir'),l==='en'?'ltr':'rtl')}
 try{
   const c=await context({viewport:{width:1200,height:900}});
   await c.addInitScript(({payload,formula})=>{if(!localStorage.getItem('pokerPlanningReports'))localStorage.setItem('pokerPlanningReports',JSON.stringify([{id:1,timestamp:'2026-12-25',groupName:payload,totalPoints:8,velocity:2,votes:{'موز':8}},{id:2,timestamp:'2026-12-25',groupName:formula,totalPoints:5,velocity:1,votes:{'سیب':5}}]))},{payload,formula});
   const page=attach(await c.newPage());await page.goto(base+'/index.html',{waitUntil:'load'});
   await lang(page,'en');await textHas(page,'a[href="online-v2.html"]','Open online edition');assert.equal(await page.locator('#groupName').getAttribute('placeholder'),'Team name');
   await page.screenshot({path:path.join(root,'local-en.png')});await lang(page,'fa');await page.screenshot({path:path.join(root,'local-fa.png')});
   await page.locator('#tab-reports').click();await textHas(page,'#reportsTableBody',payload);assert.equal(await page.locator('#reportsTableBody img').count(),0);assert.equal(await page.evaluate(()=>window.__reportHtmlExecuted),undefined);
   await lang(page,'en');await page.locator('.view-details-btn[data-id="1"]').click();assert(page._messages.at(-1).includes('Report details'));
   const localDownload=page.waitForEvent('download');await page.locator('#downloadReports').click();const localCsv=fs.readFileSync(await (await localDownload).path(),'utf8');assert(localCsv.includes('"Team name"'));assert(localCsv.includes('"'+"'  =1+1,"+'""quoted"""'));
   await page.locator('#tab-enter').click();await page.locator('#groupName').fill('QA synthetic group');await page.locator('#startButton').click();
   for(let i=0;i<10;i++)await page.locator('.fruit-option').nth(i).click();await page.locator('#nextToInfo').click();await page.locator('#nextToVote').click();
   assert.equal(await page.locator('.story-points-select').count(),10);for(const sel of await page.locator('.story-points-select').all())await sel.selectOption('2');
   await lang(page,'fa');assert.equal(await page.locator('.story-points-select[data-fruit="موز"]').inputValue(),'2');await lang(page,'en');assert.equal(await page.locator('.story-points-select[data-fruit="موز"]').inputValue(),'2');
   await page.locator('#submitVotes').click();await textHas(page,'#totalPoints','20');await page.locator('#velocityInput').fill('3');await page.locator('#saveToStorageButton').click();
   const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('pokerPlanningReports')).at(-1));assert.equal(saved.totalPoints,20);assert.equal(saved.velocity,3);assert.equal(saved.votes['موز'],2);
   console.log('PASS local browser: FA/EN switch + direction + reports + CSV + actual voting/saving');await c.close();
   const hc=await context({viewport:{width:1200,height:900}}),gc=await context({viewport:{width:390,height:844}});const host=attach(await hc.newPage()),guest=attach(await gc.newPage());
   await host.goto(base+'/online-v2.html?lang=fa',{waitUntil:'load'});await host.locator('#chooseCreate').click();await textHas(host,'#connection','در انتظار اتصال');assert(await host.locator('#enter').isDisabled());
   connected=true;await host.waitForFunction(()=>!document.querySelector('#enter').disabled);await host.locator('#name').fill('QA HOST');await host.locator('#groupName').fill('Synthetic QA room');await host.locator('input[value="quick"]').check();await host.locator('#enter').click();await host.locator('#lobby').waitFor({state:'visible'});const code=(await host.locator('#roomCode').textContent()).trim();assert(/^[A-F0-9]{12}$/.test(code));assert(read('activeRoomsV5/'+code+'/meta'));
   await host.reload({waitUntil:'load'});await host.locator('#resumeBox').waitFor({state:'visible'});await host.waitForFunction(()=>!document.querySelector('#resume').disabled);await host.locator('#resume').click();await host.locator('#lobby').waitFor({state:'visible'});assert.equal((await host.locator('#roomCode').textContent()).trim(),code);
   await guest.goto(base+'/online-v2.html?room='+code+'&lang=en',{waitUntil:'load'});await textHas(guest,'#entryTitle','Join the team game');await guest.waitForFunction(()=>!document.querySelector('#enter').disabled);await guest.locator('#name').fill('کاربر QA');await guest.locator('#enter').click();await guest.locator('#lobby').waitFor({state:'visible'});await textHas(host,'#count','2');
   await host.locator('.fruitBtn').nth(0).click();await host.locator('.fruitBtn').nth(1).click();await host.locator('#reference').selectOption('0');await host.locator('#start').click();await guest.locator('#game').waitFor({state:'visible'});
   assert.equal(await guest.locator('html').getAttribute('dir'),'ltr');await textHas(guest,'#fruit','Apple');await guest.screenshot({path:path.join(root,'online-mobile-en.png')});
   await guest.locator('#cards button').filter({hasText:'Question'}).click();await guest.locator('#questionText').fill('QA سؤال?');await lang(guest,'fa','#questionDialog .poker-languages');assert.equal(await guest.locator('#questionText').inputValue(),'QA سؤال?');
   await guest.locator('#sendQuestion').click();await host.locator('#qaList textarea').waitFor({state:'visible'});await guest.locator('#questionStatus').waitFor({state:'visible'});
   await host.locator('#qaList textarea').fill('QA پاسخ');await lang(host,'en','main > header .poker-languages');assert.equal(await host.locator('#qaList textarea').inputValue(),'QA پاسخ');await host.locator('#qaList button').click();await textHas(guest,'#qaList','QA پاسخ');await host.waitForFunction(()=>!document.querySelector('#retry').disabled);await host.locator('#retry').click();
   await textHas(guest,'#round','دور 2');await lang(guest,'en','main > header .poker-languages');await host.locator('#cards button').filter({hasText:/^3$/}).click();await guest.locator('#cards button').filter({hasText:/^5$/}).click();await textHas(host,'#readyCount','2 of 2');
   assert.equal(await guest.locator('#players .voteValue').count(),0);await host.locator('#reveal').click();await guest.waitForFunction(()=>document.querySelectorAll('#players .voteValue').length===2);await host.waitForFunction(()=>document.querySelectorAll('#players .voteValue').length===2);
   await host.locator('#consensus').selectOption('5');await host.locator('#next').click();await textHas(guest,'#total','6 SP');
   const jsonDownload=guest.waitForEvent('download');await guest.locator('#export').click();const result=JSON.parse(fs.readFileSync(await (await jsonDownload).path(),'utf8'));assert.equal(result.room,code);assert.equal(result.language,'en');assert.equal(result.display.reference,'Banana');assert(result.display.results.some(x=>x.item==='Apple'&&x.points===5));assert.equal(result.reference,'موز');
   await lang(guest,'fa','main > header .poker-languages');await guest.screenshot({path:path.join(root,'online-mobile-fa.png')});assert(await guest.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
   console.log('PASS online real browser with shared local stub: connection gate, host/guest, resume, two languages, question/PO, round retry, vote/reveal, consensus, localized JSON, 390px layout');
   await hc.close();await gc.close();assert.deepEqual(errors,[]);console.log('PASS no browser page errors; '+externalBlocked+' third-party resource requests blocked; '+requests+' local stub requests; '+writes+' local in-memory writes; NO production Firebase');
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);server.close();process.exitCode=1});

