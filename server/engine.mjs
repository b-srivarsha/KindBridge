import {day,transaction} from './db.mjs'
export class Problem extends Error {constructor(message,status=400){super(message);this.status=status}}
const fail=(m,s)=>{throw new Problem(m,s)}
export function distance(a,b){const rad=n=>n*Math.PI/180;const dlat=rad(b.lat-a.lat),dlng=rad(b.lng-a.lng);const h=Math.sin(dlat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dlng/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))}
export const localities=[['Indiranagar',12.9784,77.6408],['Jayanagar',12.925,77.5938],['Koramangala',12.9352,77.6245],['Malleshwaram',13.0035,77.5644],['HSR Layout',12.911,77.6388],['Whitefield',12.9698,77.7499],['Basavanagudi',12.9416,77.5733],['Ulsoor',12.981,77.626]].map(([name,lat,lng])=>({name,lat,lng}))
export function validateInventory(items){
 if(!Array.isArray(items)||!items.length||items.length>100) fail('Add at least one inventory item.')
 return items.map((i,index)=>{
  if(!i||typeof i.description!=='string'||!i.description.trim()||typeof i.category!=='string'||!i.category||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>100000||!i.unit) fail('Each item needs a description, category, positive whole quantity and unit.')
  return {...i,id:String(i.id??index)}
 })
}
export function matchItems(items,requests,orgs,origin){
 items=validateInventory(items)
 const matches=[],clarifications=[]
 for(const item of items){
  for(const r of requests){
   const org=orgs.find(o=>o.id===r.org_id)
   if(!org||org.review==='Unpublished'||org.status!=='accepting'||r.status!=='Active'||r.expiry<day()||r.deadline<day()||r.quantity-r.received-r.reserved<=0) continue
   if(item.category!==r.category||item.description.trim().toLowerCase()!==r.item.toLowerCase()) continue
   const missing=[]
   for(const key of ['condition','size','language','age']) {
    const required=key==='condition'?r.conditions:r[key]
    if(!required) continue
    if(!item[key]) missing.push(key)
    else if(!String(required).split(',').map(x=>x.trim().toLowerCase()).includes(String(item[key]).toLowerCase())) {missing.push('incompatible '+key)}
   }
   if(item.unit!==r.unit) missing.push('unit')
   if(missing.length){clarifications.push({itemId:item.id,requestId:r.id,missing});continue}
   const km=distance(origin,{lat:org.lat,lng:org.lng})
   const available=r.quantity-r.received-r.reserved
   const handover=JSON.parse(org.handover)
   const score=(r.priority==='High'?20:r.priority==='Medium'?12:5)+Math.min(available,20)-km+(handover.includes('Approved collection point')?2:0)
   matches.push({itemId:item.id,requestId:r.id,orgId:org.id,orgName:org.name,item:r.item,unit:r.unit,available,quantity:Math.min(item.quantity,available),distance:Math.round(km*10)/10,priority:r.priority,handover:JSON.parse(org.handover),score,reason:`${r.priority} priority · ${km.toFixed(1)} km straight-line · ${available} ${r.unit} still needed`})
  }
 }
 return {matches:matches.sort((a,b)=>b.score-a.score),clarifications}
}
export function expireOffers(db){return transaction(db,()=>{
 const rows=db.prepare("SELECT * FROM offers WHERE status IN ('Submitted','Approved','Handover scheduled','Partially received') AND expires < ?").all(day())
 for(const o of rows){if(o.status!=='Submitted') release(db,o.id);db.prepare("UPDATE offers SET status='Expired' WHERE id=?").run(o.id);db.prepare('INSERT INTO offer_activity(offer_id,status,created) VALUES(?,?,?)').run(o.id,'Expired',day())}
 db.prepare("UPDATE requests SET status='Expired' WHERE status='Active' AND (expiry < ? OR deadline < ?)").run(day(),day())
})}
function release(db,id){for(const l of db.prepare('SELECT * FROM offer_lines WHERE offer_id=?').all(id)){db.prepare('UPDATE requests SET reserved=reserved-? WHERE id=?').run(l.quantity-l.received,l.request_id)}}
function getOffer(db,id){const o=db.prepare('SELECT * FROM offers WHERE id=?').get(id);if(!o) fail('Offer not found.',404);return o}
export function submitOffers(db,inventory,allocations,origin,packageId=0,routePoints={}){
 const items=validateInventory(inventory)
 if(new Set(items.map(i=>i.id)).size!==items.length) fail('Duplicate inventory identifiers.')
 if(!Array.isArray(allocations)||!allocations.length) fail('Choose at least one allocation.')
 if(packageId){
  const pack=db.prepare('SELECT * FROM packages WHERE id=?').get(packageId)
  if(!pack) fail('Package not found.')
  const components=JSON.parse(pack.components), totals=new Map()
  for(const a of allocations){if(!components.some(c=>c.requestId===a.requestId)) fail('Package allocations must use its components.');totals.set(a.requestId,(totals.get(a.requestId)||0)+a.quantity)}
  if(components.some(c=>(totals.get(c.requestId)||0)>c.quantity||(!pack.partial&&(totals.get(c.requestId)||0)!==c.quantity))) fail('Package quantities do not satisfy the package rules.')
 }
 return transaction(db,()=>{
 const requests=db.prepare('SELECT * FROM requests').all(), orgs=db.prepare('SELECT * FROM organizations').all()
 const {matches}=matchItems(items,requests,orgs,origin), used=new Map(), demands=new Map(), groups=new Map()
 for(const a of allocations){
  const m=matches.find(m=>m.itemId===String(a.itemId)&&m.requestId===a.requestId)
  if(!m||!Number.isSafeInteger(a.quantity)||a.quantity<1) fail('An allocation is no longer compatible.')
  used.set(m.itemId,(used.get(m.itemId)||0)+a.quantity); demands.set(m.requestId,(demands.get(m.requestId)||0)+a.quantity)
  if(used.get(m.itemId)>items.find(i=>i.id===m.itemId).quantity||demands.get(m.requestId)>m.available) fail('Allocation exceeds inventory or remaining demand.')
  if(!groups.has(m.orgId)) groups.set(m.orgId,[])
  groups.get(m.orgId).push({...m,quantity:a.quantity})
 }
 const ids=[]
 for(const [orgId,lines] of groups){
  const expiry=lines.map(l=>requests.find(r=>r.id===l.requestId).expiry).concat(lines.map(l=>requests.find(r=>r.id===l.requestId).deadline),day(7)).sort()[0]
  const pointId=routePoints?.[orgId]||null
  const org=orgs.find(o=>o.id===orgId), methods=JSON.parse(org.handover)
  if(pointId){if(!methods.includes('Approved collection point')||!db.prepare("SELECT p.id FROM collection_points p JOIN organization_collection_points l ON l.point_id=p.id WHERE l.org_id=? AND p.id=? AND p.status='Confirmed'").get(orgId,pointId)) fail('Collection point is not confirmed for this organization.')}
  else if(!methods.includes('Scheduled drop-off')) fail('Choose a confirmed collection point.')
  const id=Number(db.prepare("INSERT INTO offers(org_id,status,created,expires,collection_point_id) VALUES(?,'Submitted',?,?,?)").run(orgId,day(),expiry,pointId).lastInsertRowid)
  db.prepare('INSERT INTO offer_activity(offer_id,status,created) VALUES(?,?,?)').run(id,'Submitted',day())
  const q=db.prepare('INSERT INTO offer_lines(offer_id,request_id,item,quantity,unit) VALUES(?,?,?,?,?)')
  lines.forEach(l=>q.run(id,l.requestId,l.item,l.quantity,l.unit));ids.push(id)
 }
 return ids
 })
}
export function transition(db,id,action,body={}){return transaction(db,()=>{
 let receiptId=null
 const o=getOffer(db,id), lines=db.prepare('SELECT * FROM offer_lines WHERE offer_id=?').all(id)
 if(action==='approve'){
  if(o.status!=='Submitted'||o.expires<day()) fail('Only current submitted offers can be approved.')
  const totals=new Map();for(const l of lines) totals.set(l.request_id,(totals.get(l.request_id)||0)+l.quantity)
  for(const [rid,qty] of totals){
   const r=db.prepare('SELECT r.*,o.status org_status,o.review org_review FROM requests r JOIN organizations o ON o.id=r.org_id WHERE r.id=?').get(rid)
   if(r.org_review==='Unpublished'||r.status!=='Active'||r.org_status!=='accepting'||r.expiry<day()||r.deadline<day()||r.quantity-r.received-r.reserved<qty) fail('Request is unavailable or has insufficient remaining quantity.')
   db.prepare('UPDATE requests SET reserved=reserved+? WHERE id=?').run(qty,rid)
  }
  db.prepare("UPDATE offers SET status='Approved' WHERE id=?").run(id)
 }else if(action==='decline'||action==='cancel'){
  if(!['Submitted','Approved','Handover scheduled','Partially received'].includes(o.status)) fail('This offer cannot be changed.')
  if(o.status!=='Submitted') release(db,id)
  db.prepare('UPDATE offers SET status=? WHERE id=?').run(action==='decline'?'Declined':'Cancelled',id)
 }else if(action==='schedule'){
  if(o.status!=='Approved') fail('Approve the offer first.')
  const org=db.prepare('SELECT handover FROM organizations WHERE id=?').get(o.org_id)
  if(!JSON.parse(org.handover).includes(body.method)||!body.date||body.date<day()||body.date>o.expires) fail('Choose an available handover method and a date within the offer period.')
  const pointId=body.method==='Approved collection point'?(body.pointId||o.collection_point_id):null
  if(body.method==='Approved collection point'&&(!pointId||!db.prepare("SELECT p.id FROM collection_points p JOIN organization_collection_points l ON l.point_id=p.id WHERE l.org_id=? AND p.id=? AND p.status='Confirmed'").get(o.org_id,pointId))) fail('Choose a confirmed collection point.')
  db.prepare("UPDATE offers SET status='Handover scheduled',handover=?,scheduled=?,collection_point_id=? WHERE id=?").run(body.method,body.date,pointId,id)
 }else if(action==='receive'){
  if(typeof body.token!=='string'||!body.token) fail('Receipt reference required.')
  const existing=db.prepare('SELECT id,offer_id FROM receipts WHERE token=?').get(body.token)
  if(existing){if(existing.offer_id!==id) fail('Receipt reference already used.');return {duplicate:true,receiptId:existing.id}}
  if(!['Handover scheduled','Partially received'].includes(o.status)) fail('Schedule a handover before confirming receipt.')
  if(!Array.isArray(body.lines)||!body.lines.length||new Set(body.lines.map(l=>l.id)).size!==body.lines.length) fail('Select receipt quantities.')
  let total=0
  for(const entry of body.lines){
   const l=lines.find(l=>l.id===entry.id)
   if(!l||!Number.isSafeInteger(entry.quantity)||entry.quantity<0||entry.quantity>l.quantity-l.received) fail('Invalid receipt quantity.')
   total+=entry.quantity
   db.prepare('UPDATE offer_lines SET received=received+? WHERE id=?').run(entry.quantity,l.id)
   db.prepare('UPDATE requests SET reserved=reserved-?,received=received+? WHERE id=?').run(entry.quantity,entry.quantity,l.request_id)
  }
  if(!total) fail('Confirm at least one item.')
  receiptId=Number(db.prepare('INSERT INTO receipts(offer_id,token,created,details) VALUES(?,?,?,?)').run(id,body.token,day(),JSON.stringify(body.lines)).lastInsertRowid)
  const remaining=db.prepare('SELECT sum(quantity-received) n FROM offer_lines WHERE offer_id=?').get(id).n
  db.prepare('UPDATE offers SET status=? WHERE id=?').run(remaining?'Partially received':'Received',id)
 }else fail('Unknown action.')
 const status=getOffer(db,id).status
 if(status!==o.status||action==='receive') db.prepare('INSERT INTO offer_activity(offer_id,status,created) VALUES(?,?,?)').run(id,status,day())
 return {ok:true,receiptId}
})}
