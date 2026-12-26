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
test('missing MyKid checks name, gender and class, without archiving',async()=>{
  const c=setup([{...row,id:'a',mykid:''}]);
  assert.equal((await c.importStudents([{...row,nama:' test  A '},{...row,kelasId:'q'}])).added,1);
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
