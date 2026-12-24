import test from 'node:test'
import assert from 'node:assert/strict'
import {planRoutes} from '../server/routing.mjs'
import {openDatabase,seed,day} from '../server/db.mjs'
import {submitOffers,transition,localities} from '../server/engine.mjs'
import {localParse,interpret,validateProviderOutput} from '../server/ai.mjs'
const origin={lat:12.9784,lng:77.6408}
const items=[{id:'a',quantity:5},{id:'b',quantity:3}]
const match=(itemId,requestId,orgId,priority,distance=2)=>({itemId,requestId,orgId,orgName:'Org '+orgId,priority,distance,available:10,unit:'pieces',handover:['Approved collection point']})
const points=[
 {id:1,name:'Shared desk',locality:'Shared',lat:12.99,lng:77.64,status:'Confirmed',orgIds:[1]},
 {id:2,name:'Near desk',locality:'Near',lat:12.98,lng:77.64,status:'Confirmed',orgIds:[2]},
 {id:3,name:'Other desk',locality:'Other',lat:12.981,lng:77.64,status:'Confirmed',orgIds:[3]}
]
test('routing compares distance, shared stops and priority without exceeding supply',()=>{
 const matches=[match('a',11,1,'High'),match('b',12,1,'High'),match('a',21,2,'Low'),match('b',31,3,'Low')]
 const {plans}=planRoutes(items,matches,points,origin)
 assert.equal(plans[0].stops.length,2);assert.equal(plans[1].stops.length,1);assert.equal(plans[2].stops.length,1)
 for(const p of plans)for(const i of items)assert.ok(p.allocations.filter(a=>a.itemId===i.id).reduce((s,a)=>s+a.quantity,0)<=i.quantity)
})
test('unconfirmed or absent collection points produce no invented handover',()=>{
 const {matches,plans}=planRoutes(items,[match('a',1,1,'High')],[{...points[0],status:'Pending'}],origin)
 assert.equal(matches.length,0);assert.equal(plans[0].allocations.length,0);assert.equal(plans[0].unallocated.length,2)
})
test('routing respects shared request demand and package limits',()=>{
 const {plans}=planRoutes(items,[match('a',1,1,'High'),match('b',1,1,'High')],points,origin,{1:4})
 for(const p of plans)assert.equal(p.allocations.reduce((s,a)=>s+a.quantity,0),4)
})
test('confirmed point selection, activity and receipt dates persist',()=>{
 const db=openDatabase(':memory:');seed(db)
 const inventory=[{id:'a',description:'Hindi storybooks',category:'books',quantity:3,unit:'pieces',condition:'Good',language:'Hindi'}]
 const allocation=[{itemId:'a',requestId:1,quantity:3}]
 assert.throws(()=>submitOffers(db,inventory,allocation,origin,0,{1:999}))
 const point=db.prepare('SELECT point_id FROM organization_collection_points WHERE org_id=1').get().point_id
 const id=submitOffers(db,inventory,allocation,origin,0,{1:point})[0]
 transition(db,id,'approve')
 assert.throws(()=>transition(db,id,'schedule',{method:'Approved collection point',pointId:999,date:day()}))
 transition(db,id,'schedule',{method:'Approved collection point',pointId:point,date:day()})
 const line=db.prepare('SELECT id FROM offer_lines WHERE offer_id=?').get(id)
 const result=transition(db,id,'receive',{token:'test-receipt',lines:[{id:line.id,quantity:2}]})
 assert.ok(result.receiptId);assert.equal(db.prepare('SELECT created FROM receipts WHERE id=?').get(result.receiptId).created,day())
 assert.deepEqual(db.prepare('SELECT status FROM offer_activity WHERE offer_id=? ORDER BY id').all(id).map(a=>a.status),['Submitted','Approved','Handover scheduled','Partially received'])
 assert.equal(db.prepare('SELECT reserved FROM requests WHERE id=1').get().reserved,1);db.close()
})
test('local extraction does not invent a subtype, size or condition',()=>{
 const item=localParse('12 Hindi books')[0]
 assert.equal(item.description,'Hindi books');assert.equal(item.size,'');assert.equal(item.condition,'');assert.ok(item.missing.includes('condition'))
})
test('local request drafts exclude explicitly rejected items',async()=>{
 const key=process.env.AI_API_KEY,model=process.env.AI_MODEL
 try{delete process.env.AI_API_KEY;delete process.env.AI_MODEL
 const r=await interpret('20 good Hindi storybooks and 15 good school bags, cannot accept books','request')
 assert.equal(r.drafts.length,2)
 }finally{if(key!==undefined)process.env.AI_API_KEY=key;if(model!==undefined)process.env.AI_MODEL=model}
})
test('provider validation preserves unknown attributes for review',()=>{
 const [i]=validateProviderOutput({items:[{description:'Blankets',category:'bedding',quantity:2,unit:'pieces'}]})
 assert.equal(i.size,'');assert.equal(i.language,'');assert.ok(i.missing.includes('condition'))
})
