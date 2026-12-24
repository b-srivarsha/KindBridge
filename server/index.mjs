import express from 'express'
import {openDatabase,seed,day,transaction} from './db.mjs'
import {Problem,localities,matchItems,submitOffers,transition,expireOffers,distance} from './engine.mjs'
import {interpret,aiConfigured} from './ai.mjs'
import {planRoutes} from './routing.mjs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createServer as createHttpServer} from 'node:http'
const app=express(), db=openDatabase()
seed(db)
app.use(express.json({limit:'1mb'}))
const all=sql=>db.prepare(sql).all()
const originFrom=b=>{const c=b?.coordinates;if(c&&Number.isFinite(c.lat)&&Number.isFinite(c.lng)&&Math.abs(c.lat)<=90&&Math.abs(c.lng)<=180)return {lat:c.lat,lng:c.lng};return localities.find(l=>l.name===b?.locality)||localities[0]}
function collectionPoints(){return all('SELECT * FROM collection_points').map(p=>({...p,orgIds:db.prepare('SELECT org_id FROM organization_collection_points WHERE point_id=?').all(p.id).map(x=>x.org_id)}))}
function offerDetails(o){return {...o,lines:db.prepare('SELECT * FROM offer_lines WHERE offer_id=?').all(o.id),receipts:db.prepare('SELECT id,created,details FROM receipts WHERE offer_id=? ORDER BY id').all(o.id).map(r=>({...r,lines:JSON.parse(r.details)})),activity:db.prepare('SELECT status,created FROM offer_activity WHERE offer_id=? ORDER BY id').all(o.id)}}
function snapshot(){
 expireOffers(db)
 return {organizations:all('SELECT * FROM organizations'),requests:all('SELECT * FROM requests'),packages:all('SELECT * FROM packages'),events:all('SELECT * FROM events'),offers:all('SELECT * FROM offers ORDER BY id DESC').map(offerDetails),applications:all('SELECT * FROM applications'),reports:all('SELECT * FROM reports'),localities,collectionPoints:collectionPoints(),aiConfigured:aiConfigured()}
}
app.get('/healthz',(_q,r)=>{db.prepare('SELECT 1').get();r.json({status:'ok'})})
app.get('/api/state',(_q,r)=>r.json(snapshot()))
app.post('/api/interpret',async(q,r)=>r.json(await interpret(q.body.text,q.body.mode)))
app.post('/api/match',(q,r)=>{expireOffers(db);r.json(matchItems(q.body.items,all('SELECT * FROM requests'),all('SELECT * FROM organizations'),originFrom(q.body)))})
app.post('/api/route',(q,r)=>{
 expireOffers(db)
 const {matches,clarifications}=matchItems(q.body.items,all('SELECT * FROM requests'),all('SELECT * FROM organizations'),originFrom(q.body))
 const pack=q.body.packageId?db.prepare('SELECT components FROM packages WHERE id=?').get(q.body.packageId):null
 if(q.body.packageId&&!pack) throw new Problem('Package not found.')
 const limits=pack?Object.fromEntries(JSON.parse(pack.components).map(c=>[c.requestId,c.quantity])):null
 const scoped=q.body.requestId?matches.filter(m=>m.requestId===Number(q.body.requestId)):matches
 const filtered=limits?scoped.filter(m=>Object.hasOwn(limits,m.requestId)):scoped
 r.json({...planRoutes(q.body.items,filtered,collectionPoints(),originFrom(q.body),limits),clarifications})
})
app.post('/api/offers',(q,r)=>{expireOffers(db);r.json({ids:submitOffers(db,q.body.items,q.body.allocations,originFrom(q.body),q.body.packageId,q.body.routePoints)})})
app.post('/api/offers/:id/:action',(q,r)=>{expireOffers(db);r.json(transition(db,Number(q.params.id),q.params.action,q.body))})
app.post('/api/reset',(q,r)=>{if(q.body.confirm!=='RESET DEMO') throw new Problem('Confirm the demo reset.');seed(db,true);r.json({ok:true})})
app.patch('/api/organizations/:id',(q,r)=>{
 const {name,description,status,locality,handover}=q.body
 if(!name?.trim()||!description?.trim()||!['accepting','paused'].includes(status)||!localities.some(l=>l.name===locality)||!Array.isArray(handover)||!handover.length||handover.some(m=>!['Scheduled drop-off','Approved collection point'].includes(m))) throw new Problem('Enter a name, description and valid status.')
 const loc=localities.find(l=>l.name===locality)
 db.prepare('UPDATE organizations SET name=?,description=?,status=?,updated=?,locality=?,lat=?,lng=?,handover=? WHERE id=?').run(name.trim(),description.trim(),status,day(),locality,loc.lat,loc.lng,JSON.stringify(handover),Number(q.params.id));r.json({ok:true})
})
app.post('/api/requests',(q,r)=>saveRequest(q,r))
app.patch('/api/requests/:id',(q,r)=>saveRequest(q,r))
function requestValues(b){
 if(!b.item?.trim()||!['books','bags','stationery','clothing','bedding','paper','other'].includes(b.category)||!Number.isSafeInteger(b.quantity)||b.quantity<1||!['pieces','pairs','kg'].includes(b.unit)||!b.conditions?.trim()||!['Active','Paused','Closed'].includes(b.status)||!/^\d{4}-\d{2}-\d{2}$/.test(b.deadline)||!/^\d{4}-\d{2}-\d{2}$/.test(b.expiry)||!['High','Medium','Low'].includes(b.priority)) throw new Problem('Complete the required request fields.')
 return [b.item.trim(),b.category,b.quantity,b.unit,b.conditions,b.size||null,b.language||null,b.age||null,b.priority,b.deadline,b.expiry,b.status]
}
const insertRequest=db.prepare('INSERT INTO requests(org_id,item,category,quantity,unit,conditions,size,language,age,priority,deadline,expiry,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
function saveRequest(q,r){
 const b=q.body, id=Number(q.params.id||0),vals=requestValues(b)
 if(id){const old=db.prepare('SELECT * FROM requests WHERE id=?').get(id);if(!old||b.quantity<old.received+old.reserved) throw new Problem('Quantity cannot be below received and reserved amounts.')
  if((old.received||old.reserved)&&['item','category','unit'].some(k=>old[k]!==b[k])) throw new Problem('Create a new request to change items or units with recorded quantities.')
  db.prepare('UPDATE requests SET item=?,category=?,quantity=?,unit=?,conditions=?,size=?,language=?,age=?,priority=?,deadline=?,expiry=?,status=? WHERE id=?').run(...vals,id)
 }else {if(!db.prepare('SELECT id FROM organizations WHERE id=?').get(b.orgId)) throw new Problem('Organization required.');insertRequest.run(b.orgId,...vals)}
 r.json({ok:true})
}
app.post('/api/request-drafts/publish',(q,r)=>{
 const {orgId,drafts}=q.body
 if(!db.prepare('SELECT id FROM organizations WHERE id=?').get(orgId)||!Array.isArray(drafts)||!drafts.length||drafts.length>100) throw new Problem('Choose an organization and reviewed drafts.')
 const values=drafts.map(requestValues)
 transaction(db,()=>values.forEach(v=>insertRequest.run(orgId,...v)))
 r.json({ok:true})
})
app.post('/api/packages',(q,r)=>{
 const {orgId,name,components,partial}=q.body
 if(!name?.trim()||!Array.isArray(components)||!components.length||new Set(components.map(c=>c.requestId)).size!==components.length||components.some(c=>!Number.isSafeInteger(c.quantity)||c.quantity<1||!db.prepare('SELECT id FROM requests WHERE id=? AND org_id=?').get(c.requestId,orgId))) throw new Problem('Choose distinct requests belonging to this organization.')
 db.prepare('INSERT INTO packages(org_id,name,components,partial) VALUES(?,?,?,?)').run(orgId,name,JSON.stringify(components),partial?1:0);r.json({ok:true})
})
app.post('/api/listings/:id',(q,r)=>{
 if(typeof q.body.published!=='boolean') throw new Problem('Choose publication status.')
 db.prepare('UPDATE organizations SET review=?,updated=?,review_details=? WHERE id=?').run(q.body.published?'Demo reviewed':'Unpublished',day(),JSON.stringify({scope:'Listing publication status',by:'Demo administrator',date:day()}),Number(q.params.id));r.json({ok:true})
})
function saveEvent(q,r){
 const b=q.body,id=Number(q.params.id||0)
 if(!['clothing','books','school','paper','other'].includes(b.category)||!b.name?.trim()||!b.date||!b.time||!b.location||!b.items||!b.restrictions||!b.instructions||!['Draft','Published','Cancelled'].includes(b.status)||!db.prepare('SELECT id FROM organizations WHERE id=?').get(b.org_id)) throw new Problem('Complete all drive fields.')
 const vals=[b.name,b.org_id,b.date,b.time,b.location,b.items,b.restrictions,b.instructions,b.status,b.category]
 if(id) db.prepare('UPDATE events SET name=?,org_id=?,date=?,time=?,location=?,items=?,restrictions=?,instructions=?,status=?,category=? WHERE id=?').run(...vals,id)
 else db.prepare('INSERT INTO events(name,org_id,date,time,location,items,restrictions,instructions,status,category) VALUES(?,?,?,?,?,?,?,?,?,?)').run(...vals)
 r.json({ok:true})
}
app.post('/api/events',saveEvent)
app.post('/api/events/:id/edit',saveEvent)
app.post('/api/events/:id',(q,r)=>{
 const b=q.body
 if(!['Published','Draft','Cancelled'].includes(b.status)) throw new Problem('Invalid event status.')
 db.prepare('UPDATE events SET status=? WHERE id=?').run(b.status,Number(q.params.id));r.json({ok:true})
})
app.post('/api/admin/:type/:id',(q,r)=>{
 const {type,id}=q.params, {status,note}=q.body
 if(!['applications','reports'].includes(type)||!['Reviewed','Declined'].includes(status)||!note?.trim()) throw new Problem('Record the review decision and note.')
 db.prepare(`UPDATE ${type} SET status=?,review_note=? WHERE id=?`).run(status,note,Number(id));r.json({ok:true})
})
app.use('/api',(e,_q,r,_next)=>{console.error(e.message);r.status(e.status||500).json({error:e instanceof Problem?e.message:'Unable to complete the action.'})})
const httpServer=createHttpServer(app)
if(process.env.NODE_ENV==='development'){
 const {createServer}=await import('vite')
 const vite=await createServer({server:{middlewareMode:true,hmr:{server:httpServer}},appType:'spa'})
 app.use(vite.middlewares)
}else{
 app.use(express.static(resolve('dist')))
 app.get('/{*path}',(_q,r)=>r.sendFile(resolve('dist/index.html')))
}
const port=Number(process.env.PORT||5173)
httpServer.listen(port,'0.0.0.0',()=>console.log('KindBridge listening on http://localhost:'+port))
