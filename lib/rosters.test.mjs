import test from 'node:test'
import assert from 'node:assert/strict'
import { validateRoster, teamForRosterWeek, rosterWeekStart } from './rosters.mjs'
import { registryIdentity } from './registry.mjs'
const person={id:'member-1',name:'Nome Real',whatsapp:'41999999999',roles:['Segurança'],availability:['Domingo'],createdAt:'2026-12-28T03:00:00Z'}
const operations={teamStatuses:{[registryIdentity(person)]:{status:'active'}}}
const value={kind:'security',template:1,status:'finalized',date:'2026-12-31',eventId:'',entries:[{memberId:person.id,role:'Segurança',posts:['Revista','Apoio','Apoio'],entry:'22:00',exit:'07:00'}]}
test('roster preserves source identity, multiple posts and next-year overnight exit',()=>{
 const result=validateRoster(value,[person],operations,[])
 assert.equal(result.entries[0].exitDate,'2027-01-01')
 assert.deepEqual(result.entries[0].posts,['Revista','Apoio'])
 assert.equal(result.entries[0].name,'Nome Real')
})
test('roster validates unknown posts, malformed rows, event date and inactive members',()=>{
 for(const entries of [[null],[{...value.entries[0],posts:['Unknown']}],[{...value.entries[0],entry:'24:00'}]]) assert.throws(()=>validateRoster({...value,entries},[person],operations,[]),e=>e.status===400)
 assert.throws(()=>validateRoster({...value,eventId:'event'},[person],operations,[{id:'event',date:'2026-12-30'}]),e=>e.status===400)
 assert.throws(()=>validateRoster(value,[person],{teamStatuses:{}},[]),e=>e.status===409)
 assert.equal(validateRoster({...value,entries:[],status:'draft'},[],operations,[]).entries.length,0)
})
test('roster week runs Monday through Sunday across month and year boundaries',()=>{
 assert.equal(rosterWeekStart('2027-01-03'),'2026-12-28')
 assert.equal(rosterWeekStart('2027-01-04'),'2027-01-04')
 for (const date of ['',null,'invalid','2026-02-30','2026-13-01']) {
  assert.equal(rosterWeekStart(date),'')
  assert.throws(()=>teamForRosterWeek([],date),e=>e.status===400)
 }
})
test('weekly selection uses Sao Paulo boundaries and groups only after filtering',()=>{
 const records=[
  {...person,id:'before',createdAt:'2026-12-28T02:59:59.999Z'},
  {...person,id:'first',createdAt:'2026-12-28T03:00:00Z',roles:['Bar']},
  {...person,id:'last',createdAt:'2027-01-04T02:59:59.999Z'},
  {...person,id:'next',createdAt:'2027-01-04T03:00:00Z',roles:['Caixa']},
  {...person,id:'other',name:'Outro Nome',createdAt:'2026-12-30T12:00:00Z'},
  {...person,id:'invalid',createdAt:'invalid'},
  {...person,id:'missing',createdAt:undefined},
 ]
 const weekly=teamForRosterWeek(records,'2027-01-03')
 assert.deepEqual(weekly.map(row=>row.id),['last','other'])
 assert.deepEqual(weekly[0].roles,['Segurança'])
 assert.deepEqual(teamForRosterWeek(records,'2027-01-04').map(row=>row.id),['next'])
 assert.deepEqual(teamForRosterWeek(records,'2027-02-01'),[])
 assert.equal(records.length,7)
})
test('saving drafts and finalized rosters rejects registrations outside the selected week',()=>{
 for(const status of ['draft','finalized']) {
  for(const createdAt of ['2026-12-28T02:59:59Z','2027-01-04T03:00:00Z','invalid',undefined]) {
   assert.throws(()=>validateRoster({...value,status},[{...person,createdAt}],operations,[]),e=>e.status===409 && e.message.includes('semana'))
  }
  assert.equal(validateRoster({...value,status},[person],operations,[]).entries[0].memberId,person.id)
 }
})
