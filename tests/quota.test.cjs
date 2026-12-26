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
  const read=()=>ctx.schoolRows('students');
  const requests=Array.from({length:30},read);
  send(snap(1));
  (await Promise.all(requests))[0][0].n=9;
  assert.equal((await read())[0].n,1);
  send(snap(2));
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
