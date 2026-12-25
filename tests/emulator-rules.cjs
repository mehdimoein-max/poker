const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {initializeTestEnvironment,assertSucceeds,assertFails}=require('@firebase/rules-unit-testing');
const projectId='demo-poker-qa-local';
const address=process.env.FIREBASE_DATABASE_EMULATOR_HOST;
if(!address || !/^127\.0\.0\.1:\d+$/.test(address))throw Error('Refusing to run: local loopback Emulator host is required');
if(process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT!==projectId)throw Error('Refusing to run: project ID must be synthetic demo-poker-qa-local');
const port=Number(address.split(':')[1]);
const root=path.resolve(__dirname,'..');
const rules=fs.readFileSync(path.join(root,'database.rules.json'),'utf8');
const room='ABCDEF000001',lateRoom='ABCDEF000002',teamRoom='ABCDEF000003',abandoned='ABCDEF000004',qaRoom='ABCDEF000005';
const now=Date.now()-1000;
const meta=(mode='quick',phase='playing')=>({owner:'host',index:1,round:1,revealed:false,phase,createdAt:now,fruits:[0,1],results:{0:1},groupName:'Synthetic QA',gameMode:mode,po:'po',timerSeconds:0,deadline:0,...(mode==='team'?{tasks:['QA Task A','QA Task B']}:{})});
const done=(mode='quick')=>({...meta(mode,'done'),index:2,round:2,revealed:false,revealedRounds:{1:true},results:{0:1,1:5}});
const members={host:'Host',po:'PO',alice:'Alice',bob:'Bob'};
const vote=(player,points=3)=>({points,fruitId:1,referenceId:0,player,timestamp:Date.now()-1000});
const vroot=code=>'votingRecordsV5/'+code+'/rounds/1/votes';
const troot=code=>'activeRoomsV5/'+code+'/privateRounds/1/votes';
const rroot=code=>'activeRoomsV5/'+code;
let passes=0,risks=0;
async function allow(label,operation){const result=await assertSucceeds(operation());passes++;console.log('PASS ALLOW '+label);return result}
async function deny(label,operation){await assertFails(operation());passes++;console.log('PASS DENY '+label)}
async function risk(label,operation){const result=await assertSucceeds(operation());risks++;console.log('CONFIRMED RISK '+label);return result}
async function run(){
 const env=await initializeTestEnvironment({projectId,database:{host:'127.0.0.1',port,rules}});
 try{
  await env.withSecurityRulesDisabled(async ctx=>{
   const db=ctx.database();
   await db.ref().set({activeRoomsV5:{
    [room]:{meta:meta(),members,ready:{1:{alice:true}}},
    [lateRoom]:{meta:done(),members},
    [teamRoom]:{meta:done('team'),members,privateRounds:{1:{votes:{alice:vote('Alice')}}}},
    [abandoned]:{meta:{owner:'host',index:0,round:1,revealed:false,phase:'lobby',createdAt:1000,gameMode:'quick',groupName:'Abandoned QA'},members:{host:'Host'}},
    [qaRoom]:{meta:meta(),members,questions:{1:{alice:'QA question'}}},
   },votingRecordsV5:{
    [room]:{rounds:{1:{votes:{alice:vote('Alice')}}}},
    [lateRoom]:{rounds:{1:{votes:{alice:vote('Alice')}}}},
   }});
  });
  const host=env.authenticatedContext('host').database(),alice=env.authenticatedContext('alice').database(),bob=env.authenticatedContext('bob').database(),po=env.authenticatedContext('po').database(),rogue=env.authenticatedContext('rogue').database(),anon=env.unauthenticatedContext().database();
  // Negative read/write tests and approved role workflows against actual rules.
  await deny('unauthenticated room metadata',()=>anon.ref(rroot(room)+'/meta').once('value'));
  await deny('host cannot read member vote before reveal (direct)',()=>host.ref(vroot(room)+'/alice').once('value'));
  await deny('host cannot read votes collection before reveal',()=>host.ref(vroot(room)).once('value'));
  await deny('other member cannot read hidden vote',()=>bob.ref(vroot(room)+'/alice').once('value'));
  const own=await allow('voter can read own vote',()=>alice.ref(vroot(room)+'/alice').once('value'));assert.equal(own.val().points,3);
  await deny('member cannot impersonate another voter',()=>bob.ref(vroot(room)+'/alice').set(vote('Alice',5)));
  await deny('nonmember cannot submit own vote',()=>rogue.ref(vroot(room)+'/rogue').set(vote('rogue',5)));
  await deny('member cannot change owner metadata',()=>bob.ref(rroot(room)+'/meta/owner').set('bob'));
  await deny('member cannot reveal votes',()=>bob.ref(rroot(room)+'/meta').update({revealed:true,'revealedRounds/1':true}));
  await allow('member valid own vote',()=>bob.ref(vroot(room)+'/bob').set(vote('Bob',5)));
  await allow('host reveal current round',()=>host.ref(rroot(room)+'/meta').update({revealed:true,'revealedRounds/1':true}));
  const shown=await allow('member may read revealed collection',()=>bob.ref(vroot(room)).once('value'));assert.equal(shown.val().bob.points,5);
  await deny('nonmember cannot read revealed votes before joining',()=>rogue.ref(vroot(room)).once('value'));
  await deny('voter cannot change vote after reveal',()=>bob.ref(vroot(room)+'/bob').set(vote('Bob',8)));
  await deny('unauthorized member cannot answer PO question',()=>bob.ref(rroot(qaRoom)+'/answers/1/alice').set('Unauthorized answer'));
  await allow('designated PO can answer',()=>po.ref(rroot(qaRoom)+'/answers/1/alice').set('QA authorized answer'));
  await deny('host cannot reveal while question round exists (must advance)',()=>host.ref(rroot(qaRoom)+'/meta').update({revealed:true,'revealedRounds/1':true}));
  // Known-code and retention risks. These outcomes are findings, not acceptance.
  const known=await risk('authenticated nonmember with room code can read metadata',()=>rogue.ref(rroot(room)+'/meta').once('value'));assert.equal(known.val().groupName,'Synthetic QA');
  await risk('known-code participant can self-join AFTER game done',()=>rogue.ref(rroot(lateRoom)+'/members/rogue').set('Late QA'));
  const historical=await risk('new late member can read already revealed historical votes',()=>rogue.ref(vroot(lateRoom)).once('value'));assert.equal(historical.val().alice.points,3);
  const teamMeta=await risk('authenticated nonmember with Team room code can read task text',()=>rogue.ref(rroot(teamRoom)+'/meta').once('value'));assert.equal(teamMeta.val().tasks[0],'QA Task A');
  await deny('normal member cannot delete finished room',()=>alice.ref(rroot(teamRoom)).remove());
  await deny('owner cannot clean up an abandoned lobby',()=>host.ref(rroot(abandoned)).remove());
  // Retention semantics of room cleanup (no TTL is implemented in these rules).
  await allow('owner can clean up a finished private Team room',()=>host.ref(rroot(teamRoom)).remove());
  await allow('owner can clean up finished educational room',()=>host.ref(rroot(lateRoom)).remove());
  await env.withSecurityRulesDisabled(async ctx=>{
    const db=ctx.database();
    assert.equal((await db.ref(rroot(teamRoom)).once('value')).exists(),false);
    assert.equal((await db.ref(vroot(lateRoom)+'/alice').once('value')).exists(),true);
    assert.equal((await db.ref(rroot(abandoned)).once('value')).exists(),true);
    console.log('CONFIRMED RETENTION: Team room/private votes removed on manual cleanup; learning votes persist after room cleanup; old abandoned lobby remains and owner cleanup denied');
  });
  console.log('SUMMARY acceptance checks='+passes+' confirmed risk behaviors='+risks+' project='+projectId+' emulator='+address+'; no production data');
 }finally{await env.cleanup()}
}
run().catch(err=>{console.error(err);process.exitCode=1});

