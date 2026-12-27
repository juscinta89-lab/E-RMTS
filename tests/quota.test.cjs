const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=require('node:fs').readFileSync('js/app.js','utf8');
test('shared school feeds, confirmed updates, server validation and logout',async()=>{
  let watches=0, stops=0, send, fail;
  const col={
    onSnapshot(opts,next,error){watches++; send=next;fail=error;return ()=>stops++;},
    async get(opts){assert.equal(opts.source,'server');return snap(8);}
  };
  const snap=n=>({docs:[{id:'a',data:()=>({n})}],metadata:{}});
  const ctx={fbDB:{collection:()=>col},setTimeout,clearTimeout};
  vm.runInNewContext(src.slice(src.indexOf('const schoolFeeds='),src.indexOf('const DB =')),ctx);
  let updates=0;ctx.refreshStudentScreens=()=>updates++;
  const read=()=>ctx.schoolRows('students');
  const requests=Array.from({length:30},read);
  send(snap(1));
  (await Promise.all(requests))[0][0].n=9;
  assert.equal((await read())[0].n,1);
  send({...snap(2),metadata:{hasPendingWrites:true}});
  assert.equal(updates,0);
  send(snap(2));
  send(snap(2));
  assert.equal(updates,1);
  assert.equal((await read())[0].n,2);
  assert.equal((await ctx.schoolRows('students',true))[0].n,8);
  assert.equal(watches,1);
  ctx.closeSchoolFeeds();
  assert.equal(stops,1);
  const retry=read();
  fail(Error('Quota exceeded.'));
  await assert.rejects(retry,ctx.quotaError);
  assert.ok(ctx.quotaError({code:'resource-exhausted'}));
  assert.equal(watches,2);
});
test('dashboard initially reads only one attendance document per class',async()=>{
  const calls=[];
  const DB={getStudents:()=>[],getUsers:()=>[],getClasses:()=>Array.from({length:16},(_,id)=>({id})),
    getAttDoc:id=>{calls.push(id);return {records:{}};}};
  const ctx={DB,onPage:()=>false,studentView:()=>({active:[]}),aktifHariIni:()=>true};
  vm.runInNewContext(src.slice(src.indexOf('async function pageDashboard('),src.indexOf('function stat(')),ctx);
  await ctx.pageDashboard({});
  assert.equal(calls.length,16);
  assert.equal(new Set(calls).size,16);
});
test('live change refreshes open totals, defers during edit and clears QR cache',async()=>{
  let tick,calls=[];
  const ctx={CURRENT:{},location:{hash:'#murid'},SCAN:{students:[{}],classes:[{}]},checkingCopies:false,
    $:id=>id==='#modal-back'?{classList:{contains:()=>ctx.editing}}:null,
    document:{},editing:true,setTimeout:f=>{tick=f;},clearTimeout(){},
    pageMurid:async()=>calls.push('murid'),pageDashboard:async()=>calls.push('dashboard'),pageKelas:async()=>calls.push('kelas')};
  vm.runInNewContext(src.slice(src.indexOf('const schoolFeeds='),src.indexOf('const DB =')),ctx);
  ctx.refreshStudentScreens();
  tick();
  assert.equal(ctx.SCAN.students,null);
  assert.equal(calls.length,0);
  ctx.editing=false;tick();
  for(const page of ['kelas','dashboard','kehadiran']){
    ctx.location.hash='#'+page;
    ctx.refreshStudentScreens();tick();
  }
  assert.deepEqual(calls,['murid','kelas','dashboard']);
});
