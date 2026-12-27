const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../js/app.js'),'utf8');
function calendar(config){
  const ctx=vm.createContext({APP_CFG:{restDays:[0,6],holidays:[],replacementDays:{},...config}});
  vm.runInContext(source.slice(source.indexOf('function daysInMonth('),source.indexOf('const C8_STATE=')),ctx);
  return ctx;
}
test('replacement Saturday and holiday override both exclusions, once only',()=>{
  const c=calendar({holidays:[{date:'2026-10-24',nama:'Cuti'}]});
  const count=c.schoolDays(2026,9).length;
  assert.equal(c.isWeekend(2026,9,24),true);
  assert.equal(c.isHoliday(2026,9,24),true);
  c.APP_CFG.replacementDays['2026-10-24']={nama:'Ganti'};
  assert.equal(c.isWeekend(2026,9,24),false);
  assert.equal(c.isHoliday(2026,9,24),false);
  assert.equal(c.schoolDays(2026,9).length,count+1);
  assert.equal(c.holidayName(2026,9,24),'Sekolah ganti: Ganti');
  delete c.APP_CFG.replacementDays['2026-10-24'];
  assert.equal(c.schoolDays(2026,9).length,count);
});
test('weekday replacement does not double count and Group A weekend works',()=>{
  const c=calendar({restDays:[5,6]});
  const before=c.schoolDays(2026,9).length;
  c.APP_CFG.replacementDays['2026-10-25']={nama:'Ahad'};
  assert.equal(c.schoolDays(2026,9).length,before);
  c.APP_CFG.replacementDays['2026-10-23']={nama:'Jumaat'};
  assert.equal(c.schoolDays(2026,9).length,before+1);
});
test('empty weekend configuration and leap dates',()=>{
  const c=calendar({restDays:[]});
  assert.equal(c.schoolDays(2026,9).length,31);
  assert.equal(c.validCalendarDate('2028-02-29'),true);
  for(const date of ['2026-02-29','2026-13-01','2026-04-31','2026-1-01','invalid'])assert.equal(c.validCalendarDate(date),false,date);
});
const takwim=fs.readFileSync(require('node:path').join(__dirname,'../js/takwim.js'),'utf8');
function kpm(){
  const c=vm.createContext({window:{},TENANT:'skbelukar'});
  vm.runInContext(takwim+source.slice(source.indexOf('const KPM_KALENDAR'),source.indexOf('const MONTHS')),c);
  return c;
}
test('2027 KPM term boundaries, festivals and unique holiday dates',()=>{
  const k=kpm(),holidays=k.schoolHolidays([{date:'2027-03-05',nama:'Manual'}]);
  assert.equal(holidays.length,new Set(holidays.map(h=>h.date)).size);
  const c=calendar({restDays:[5,6],holidays});
  assert.equal(c.holidayName(2027,2,5),'Manual');
  assert.equal(c.schoolDays(2027,0)[0],4);
  assert.equal(c.schoolDays(2027,11).at(-1),2);
  for(const [m,d] of [[2,14],[4,19],[5,5],[8,4],[9,27]])assert.equal(c.isHoliday(2027,m,d),true);
  for(const [m,d] of [[2,15],[5,6],[8,5]])assert.ok(c.schoolDays(2027,m).includes(d));
  c.APP_CFG.replacementDays['2027-03-14']={nama:'Ganti'};
  assert.ok(c.schoolDays(2027,2).includes(14));
  k.TENANT='other';
  assert.equal(k.schoolHolidays([]).length,0);
  const b=calendar({holidays:k.binaCutiKPM(2027,'B',true,'Sarawak')});
  assert.equal(b.isHoliday(2027,9,27),false);
  assert.equal(b.isHoliday(2027,9,28),true);
  assert.equal(b.schoolDays(2027,11).at(-1),3);
});
test('hide previous holiday years without removing report history',()=>{
  const c=vm.createContext({});
  vm.runInContext(source.slice(source.indexOf('function calendarStart('),source.indexOf('let calendarMonth=')),c);
  assert.equal(c.calendarStart(2027,new Date(2026,11,26)),2027);
  assert.equal(c.calendarStart(2026,new Date(2027,0,1)),2027);
  assert.equal(c.calendarStart(2027,new Date(2028,0,1)),2028);
  const all=[{date:'2026-12-11'},{date:'2027-03-14'},{date:'2028-01-01'}];
  assert.deepEqual(c.holidaysForYear(all,2027),[all[1]]);
  assert.equal(all.length,3);
});
test('KPM extra Aidilfitri holiday 18 March 2026 for both groups, without rewriting saved history',()=>{
  const k=kpm();
  for(const group of ['A','B']){
    const dates=k.binaCutiKPM(2026,group,true).map(h=>h.date);
    assert.equal(dates.includes('2026-03-17'),false);
    for(const d of [18,19,20])assert.equal(dates.filter(x=>x==='2026-03-'+d).length,1);
  }
  const saved=[{date:'2026-03-18',nama:'Manual'}];
  assert.deepEqual(k.schoolHolidays(saved).filter(h=>h.date.startsWith('2026')),saved);
});
