import test from 'node:test'
import assert from 'node:assert/strict'
import {openDatabase,seed,day} from '../server/db.mjs'
import {distance,localities,matchItems,submitOffers,transition,expireOffers,validateInventory} from '../server/engine.mjs'
import {localParse,validateProviderOutput,interpret} from '../server/ai.mjs'
const setup=()=>{const db=openDatabase(':memory:');seed(db);return db}
const item=(over={})=>({id:'a',description:'Hindi storybooks',category:'books',quantity:12,unit:'pieces',condition:'Good',language:'Hindi',size:'',age:'',...over})
const rows=db=>db.prepare('SELECT * FROM requests').all()
const orgs=db=>db.prepare('SELECT * FROM organizations').all()
const req=(db,id=1)=>db.prepare('SELECT * FROM requests WHERE id=?').get(id)
const submit=(db,quantity=12)=>submitOffers(db,[item({quantity})],[{itemId:'a',requestId:1,quantity}],localities[0])[0]
const schedule=(db,id)=>{transition(db,id,'approve');transition(db,id,'schedule',{method:'Scheduled drop-off',date:day()})}
test('seed includes fictional organizations, requests, drives and packages',()=>{
 const db=setup();assert.equal(orgs(db).length,8);assert.equal(rows(db).length,20);assert.equal(db.prepare('SELECT count(*) n FROM events').get().n,4);assert.equal(db.prepare('SELECT count(*) n FROM packages').get().n,2);db.close()
})
test('compatible matching and distance sorting',()=>{
 const db=setup(), result=matchItems([item()],rows(db),orgs(db),localities[0])
 assert.equal(result.matches[0].requestId,1);assert.equal(result.matches[0].distance,0);assert.equal(result.matches.length,1)
 assert.equal(distance(localities[0],localities[0]),0);assert.ok(distance(localities[0],localities[1])>7);db.close()
})
test('incompatible size and unknown required details need clarification',()=>{
 const db=setup(), sweater={...item(),description:'Adult sweaters',category:'clothing',size:'Child',language:''}
 const r=matchItems([sweater],rows(db),orgs(db),localities[0]);assert.equal(r.matches.length,0);assert.ok(r.clarifications[0].missing.includes('incompatible size'))
 const unknown=matchItems([item({language:'',condition:''})],rows(db),orgs(db),localities[0]);assert.deepEqual(unknown.clarifications[0].missing,['condition','language']);db.close()
})
test('expired requests and paused organizations cannot receive offers',()=>{
 const db=setup();db.prepare('UPDATE requests SET expiry=? WHERE id=1').run(day(-1))
 assert.equal(matchItems([item()],rows(db),orgs(db),localities[0]).matches.length,0)
 assert.throws(()=>submit(db));db.prepare("UPDATE requests SET expiry=? WHERE id=1").run(day(5))
 db.prepare("UPDATE organizations SET status='paused' WHERE id=1").run()
 assert.throws(()=>submit(db));db.close()
})
test('missing quantities and units are rejected',()=>{
 assert.throws(()=>validateInventory([item({quantity:null})]));assert.throws(()=>validateInventory([item({quantity:-1})]));assert.throws(()=>validateInventory([item({unit:''})]))
 const db=setup();assert.equal(matchItems([item({unit:'kg'})],rows(db),orgs(db),localities[0]).clarifications[0].missing[0],'unit');db.close()
})
test('no suitable match is an empty result',()=>{
 const db=setup();assert.equal(matchItems([item({description:'Unlisted item'})],rows(db),orgs(db),localities[0]).matches.length,0);db.close()
})
test('inventory and demand cannot be oversubscribed',()=>{
 const db=setup()
 assert.throws(()=>submitOffers(db,[item({quantity:5})],[{itemId:'a',requestId:1,quantity:6}],localities[0]))
 const a=submit(db,20),b=submit(db,20);transition(db,a,'approve');assert.equal(req(db).reserved,20)
 assert.throws(()=>transition(db,b,'approve'));assert.equal(req(db).reserved,20);db.close()
})
test('cancellation and expiration release only reservations',()=>{
 const db=setup(),a=submit(db);transition(db,a,'approve');assert.equal(req(db).reserved,12)
 transition(db,a,'cancel');assert.equal(req(db).reserved,0)
 const b=submit(db),c=submit(db);transition(db,b,'approve')
 db.prepare('UPDATE offers SET expires=? WHERE id IN (?,?)').run(day(-1),b,c)
 expireOffers(db);assert.equal(req(db).reserved,0);assert.equal(db.prepare('SELECT status FROM offers WHERE id=?').get(c).status,'Expired');db.close()
})
test('partial receipts update quantities and duplicate references are idempotent',()=>{
 const db=setup(),id=submit(db);schedule(db,id)
 const line=db.prepare('SELECT * FROM offer_lines WHERE offer_id=?').get(id)
 const body={token:'receipt-one',lines:[{id:line.id,quantity:5}]}
 transition(db,id,'receive',body);assert.equal(req(db).received,11);assert.equal(req(db).reserved,7)
 assert.equal(db.prepare('SELECT status FROM offers WHERE id=?').get(id).status,'Partially received')
 assert.equal(transition(db,id,'receive',body).duplicate,true);assert.equal(req(db).received,11)
 assert.throws(()=>transition(db,id,'receive',{token:'too-many',lines:[{id:line.id,quantity:8}]}))
 transition(db,id,'receive',{token:'receipt-two',lines:[{id:line.id,quantity:7}]})
 assert.equal(req(db).received,18);assert.equal(req(db).reserved,0);assert.equal(db.prepare('SELECT status FROM offers WHERE id=?').get(id).status,'Received');db.close()
})
test('partial cancellation releases the remaining reservation',()=>{
 const db=setup(),id=submit(db);schedule(db,id);const l=db.prepare('SELECT * FROM offer_lines WHERE offer_id=?').get(id)
 transition(db,id,'receive',{token:'partial',lines:[{id:l.id,quantity:3}]});transition(db,id,'cancel')
 assert.equal(req(db).reserved,0);assert.equal(req(db).received,9);db.close()
})
test('package components must match package rules and cannot be counted twice',()=>{
 const db=setup(),inventory=[item({id:'b',description:'School bags',category:'bags',quantity:1,language:''}),item({id:'n',description:'Notebooks',category:'stationery',quantity:5,condition:'New',language:''})]
 const allocations=[{itemId:'b',requestId:2,quantity:1},{itemId:'n',requestId:3,quantity:5}]
 assert.throws(()=>submitOffers(db,inventory,allocations.slice(0,1),localities[0],1))
 assert.throws(()=>submitOffers(db,inventory,[...allocations,allocations[0]],localities[0],1))
 assert.equal(submitOffers(db,inventory,allocations,localities[0],1).length,1);db.close()
})
test('local parsing retains unknown details and provider output is validated',()=>{
 const parsed=localParse('12 Good Hindi storybooks, 5 Good adult sweaters, 3 kg Dry old newspapers')
 assert.equal(parsed[0].description,'Hindi storybooks');assert.equal(parsed[1].size,'Adult');assert.equal(parsed[2].unit,'kg')
 assert.ok(localParse('Hindi storybooks')[0].missing.includes('quantity'))
 assert.throws(()=>validateProviderOutput({items:[{description:'Books',category:'books',quantity:-1,unit:'pieces'}]}))
 assert.throws(()=>validateProviderOutput({items:[{description:'Books',category:'unknown',quantity:1,unit:'pieces'}]}))
 assert.ok(validateProviderOutput({items:[{description:'Books',category:'books',quantity:1,unit:'pieces'}]})[0].missing.includes('condition'))
})
test('provider failures return a useful error',async()=>{
 const oldKey=process.env.AI_API_KEY,oldModel=process.env.AI_MODEL,original=globalThis.fetch
 try{process.env.AI_API_KEY='test';process.env.AI_MODEL='test';globalThis.fetch=async()=>{throw Error('offline')};await assert.rejects(()=>interpret('12 books'),/provider could not/)}
 finally{globalThis.fetch=original;if(oldKey===undefined)delete process.env.AI_API_KEY;else process.env.AI_API_KEY=oldKey;if(oldModel===undefined)delete process.env.AI_MODEL;else process.env.AI_MODEL=oldModel}
})
test('equal-priority recommendations prefer the nearer organization',()=>{
 const db=setup(),base=req(db),organizations=orgs(db)
 const requests=[{...base,id:101,org_id:1},{...base,id:102,org_id:2}]
 const result=matchItems([item()],requests,organizations,localities[0])
 assert.deepEqual(result.matches.map(m=>m.requestId),[101,102]);assert.ok(result.matches[0].distance<result.matches[1].distance);db.close()
})
test('configured provider returns validated editable inventory',async()=>{
 const saved={key:process.env.AI_API_KEY,model:process.env.AI_MODEL,fetch:globalThis.fetch}
 try{
  process.env.AI_API_KEY='test';process.env.AI_MODEL='test'
  globalThis.fetch=async()=>({ok:true,json:async()=>({choices:[{message:{content:JSON.stringify({items:[{description:'Hindi storybooks',category:'books',quantity:4,unit:'pieces',condition:'Good',language:'Hindi'}]})}}]})})
  const result=await interpret('4 good Hindi storybooks');assert.equal(result.mode,'live AI');assert.equal(result.items[0].quantity,4);assert.equal(result.items[0].id,'0')
 }finally{globalThis.fetch=saved.fetch;for(const [key,value] of [['AI_API_KEY',saved.key],['AI_MODEL',saved.model]]){if(value===undefined)delete process.env[key];else process.env[key]=value}}
})
