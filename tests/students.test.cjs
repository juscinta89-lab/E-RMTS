const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../js/app.js'),'utf8');
const row={nama:'Test A',kelasId:'k',tahun:1,jantina:'L',statusRMT:'Aktif',mykid:'180101015511'};
function setup(students=[]){
  const ctx=vm.createContext({DEMO:{students},USE_FIREBASE:false,saveDemo(){},uid:()=>String(students.length)});
  vm.runInContext('this.DB={'+src.slice(src.indexOf('  async getStudents('),src.indexOf('  async delStudent('))+'};\n'+src.slice(src.indexOf('const studentText='),src.indexOf('function studentModal(')),ctx);
  return ctx;
}
test('same file twice, repeated rows and different MyKid for same name',async()=>{
  const c=setup();
  const rows=[row,{...row,mykid:'180101-01 5511'},{...row,mykid:'180101015512'}];
  assert.equal((await c.importStudents(rows)).added,2);
  assert.equal((await c.importStudents(rows)).added,0);
  assert.equal((await c.DB.getStudents()).length,2);
});
test('missing MyKid requires review across classes, without archiving',async()=>{
  const c=setup([{...row,id:'a',mykid:''}]);
  const result=await c.importStudents([{...row,nama:' test  A '},{...row,kelasId:'q'}]);
  assert.equal(result.added,0);
  assert.equal(result.review,2);
  assert.equal(c.DEMO.students[0].duplicateOf,undefined);
});
test('keep ID with attendance, archive only unused copy',async()=>{
  const c=setup(['a','b'].map(id=>({...row,id})));
  c.DEMO.attendance={jan:{records:{b:{1:'H'}}}};
  assert.equal((await c.importStudents([row,row])).archived,1);
  assert.equal((await c.DB.getStudents())[0].id,'b');
  assert.equal((await c.importStudents([row])).archived,0);
});
test('protect forms, roster and conflicting records',async()=>{
  const c=setup(['a','b','c'].map(id=>({...row,id})));
  c.DEMO.forms={f:{records:{a:{tov:2},b:{ar:4}}}};
  c.DEMO.rosters={past:{students:{c:row}}};
  assert.equal((await c.importStudents([row])).archived,0);
  const d=setup([{...row,id:'a'},{...row,id:'b',statusRMT:'Tamat'}]);
  assert.equal((await d.importStudents([row])).archived,0);
});
test('page cleanup handles four copies plus five with a missing class, without CSV',async()=>{
  const students=Array.from({length:9},(_,i)=>({...row,id:String(i),mykid:i<4?row.mykid:'180101015522',kelasId:i===8?'gone':'k'}));
  const c=setup(students);
  c.DEMO.attendance={jan:{records:{2:{1:'H'},6:{3:'X'}}}};
  assert.equal(c.studentGroups(students).length,2);
  assert.equal(await c.cleanStudentCopies(students,[{id:'k'}]),7);
  const left=await c.DB.getStudents();
  assert.deepEqual(left.map(s=>s.id),['2','6']);
  assert.equal(await c.cleanStudentCopies(left,[{id:'k'}]),0);
});
test('do not archive distinct classes, conflicting dates, different names or linked copies',async()=>{
  const students=[{...row,id:'a'},{...row,id:'b'},{...row,id:'c',kelasId:'q'},{...row,id:'d',mula:'2026-01-01'},{...row,id:'e',nama:'Other'}];
  const c=setup(students);
  c.DEMO.attendance={jan:{records:{a:{1:'H'},b:{2:'X'}}}};
  assert.equal(await c.cleanStudentCopies(students,[{id:'k'},{id:'q'}]),0);
  assert.equal(c.studentGroups(students)[0].length,4);
});
test('transaction skips a record changed after scan',async()=>{
  const c=setup();
  c.USE_FIREBASE=true;
  c.fbDB={collection:()=>({doc:id=>id}),runTransaction:fn=>fn({get:async id=>({exists:true,data:()=>({...row,nama:id==='b'?'Changed':row.nama})}),update:()=>assert.fail()})};
  assert.equal(await c.archiveStudentCopy({...row,id:'a'},{...row,id:'b'}),false);
});
function rosterContext(){
  const c=vm.createContext({});
  vm.runInContext(src.slice(src.indexOf('const studentText='),src.indexOf('function studentMatch('))+src.slice(src.indexOf('function rosterPlan('),src.indexOf('async function syncRoster2027(')),c);
  return c;
}
test('complete roster preserves linked IDs and archives absent records without reimporting',()=>{
  const c=rosterContext();
  const rows=Array.from({length:186},(_,i)=>({nama:'Test '+i,mykid:String(100000000000+i),kelas:i<181?'2 ILTIZAM':'PPKI'}));
  const students=[{...rows[0],id:'a',jantina:'L',statusRMT:'Aktif'},{...rows[0],id:'b',statusRMT:'Aktif'},{id:'c',statusRMT:'Aktif',mykid:'999999999999'}];
  const classes=[{id:'k',nama:'Iltizam',tahun:2}];
  let n=0;
  const plan=c.rosterPlan(rows,students,classes,()=>String(++n),new Set(['b']));
  assert.equal(plan.archived,2);
  assert.equal(plan.added,185);
  assert.equal(plan.created.length,1);
  assert.equal(plan.updates.find(r=>r.id==='b').jantina,'L');
  assert.equal(plan.updates.filter(r=>r.statusRMT==='Aktif').length,186);
  assert.equal(plan.updates.filter(r=>r.tahun===0).length,5);
  assert.equal(c.rosterPlan(rows,plan.updates,classes.concat(plan.created),()=>String(++n),new Set(['b'])).updates.length,0);
  assert.throws(()=>c.rosterPlan(rows.slice(1),students,classes));
  assert.throws(()=>c.rosterPlan([...rows.slice(1),rows[1]],students,classes));
});
test('dashboard, active list and class totals use the same pupils across dates and duplicates',async()=>{
  const c=setup();
  const active=Array.from({length:202},(_,i)=>({...row,id:'p'+i,mykid:String(100000000000+i),nama:'Murid '+i,kelasId:i%2?'a':'b'}));
  active[201].mula='2027-01-04';
  const copies=active.slice(0,15).map((s,i)=>({...s,id:'z'+i,kelasId:i?'b':'gone'}));
  const all=[...copies,...active,{...row,id:'end',statusRMT:'Tamat'},{...row,id:'off',statusRMT:'Tidak Aktif'}];
  const classes=[{id:'a'},{id:'b'}];
  const result=c.studentView(all,classes);
  assert.equal(result.active.length,202);
  assert.equal(result.extra.size,15);
  assert.equal(result.unassigned,0);
  for(const cls of classes)assert.equal(result.active.filter(s=>s.kelasId===cls.id).length,101);
  assert.equal(c.studentView(active.slice(0,186),classes).active.length,186);
  assert.equal(c.studentView(active,[]).unassigned,202);
  assert.equal(all.length,219);
});

// Simulate optimistic transaction retries when a competing save wins.
function cloud(){
  const c=setup(),data=new Map();
  let next=0;
  Object.assign(c,{TENANT:'test',crypto:require('node:crypto').webcrypto,TextEncoder,USE_FIREBASE:true,
    fbDB:{
      collection:()=>({doc:(id='p'+(++next))=>({id})}),
      async runTransaction(fn){
        for(let retry=0;retry<5;retry++){
          const reads=new Map(),writes=new Map();
          await fn({
            get:async({id})=>{
              const value=data.get(id);
              reads.set(id,value);
              return {exists:!!value,data:()=>value};
            },
            set:({id},value)=>writes.set(id,value)
          });
          if([...reads].some(([id,v])=>data.get(id)!==v))continue;
          for(const [id,v] of writes)data.set(id,{...data.get(id),...v});
          return;
        }
        throw Error('too many retries');
      }
    }});
  return {c,data};
}
test('concurrent add, same MyKid under different names, only one pupil',async()=>{
  const {c,data}=cloud();
  const results=await Promise.allSettled([row,{...row,nama:'Other',mykid:'180101-01 5511'}].map(r=>c.DB.saveStudent(r)));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);
  assert.equal(results.find(r=>r.status==='rejected').reason.code,'duplicate-student');
  assert.equal([...data.values()].filter(r=>!r.duplicateOf).length,1);
  assert.equal([...data.keys()].some(id=>id.includes(row.mykid)),false);
});
test('same name with distinct IDs, edited ID collision, stale form, and preserving QR',async()=>{
  const {c,data}=cloud();
  const id=await c.DB.saveStudent(row),old={...data.get(id),id};
  const second=await c.DB.saveStudent({...row,mykid:'180101015512'});
  assert.notEqual(second,id);
  await assert.rejects(c.DB.saveStudent({...old,mykid:'180101015512'},old),{code:'duplicate-student'});
  await c.DB.saveStudent({...old,kelasId:'q',mykid:'180101015513'},old);
  await assert.rejects(c.DB.saveStudent({...old,nama:'stale'},old),/sudah berubah/);
  assert.equal(data.get(id).kelasId,'q');
  await assert.rejects(c.DB.saveStudent({...row,mykid:'180101015513'}),{code:'duplicate-student'});
  await assert.rejects(c.DB.saveStudent({...row,mykid:'123'}),/12 digit/);
});
test('conflicting names for one MyKid count once but are not automatically archived',async()=>{
  const all=[{...row,id:'old'},{...row,id:'conflict',nama:'Other',jantina:''},{...row,id:'unique',mykid:'180101015512'}];
  const c=setup(all);
  assert.equal(c.studentView(all,[{id:'k'}]).active.length,2);
  assert.equal(await c.cleanStudentCopies(all,[{id:'k'}]),0);
});
