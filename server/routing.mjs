import {distance} from './engine.mjs'
const priority={High:3,Medium:2,Low:1}
export function planRoutes(items,matches,points,origin,componentLimits=null){
 const candidates=matches.flatMap(m=>{
  const point=points.filter(p=>p.status==='Confirmed'&&p.orgIds.includes(m.orgId)&&m.handover.includes('Approved collection point')).sort((a,b)=>distance(origin,a)-distance(origin,b))[0]
  if(!point&&!m.handover.includes('Scheduled drop-off')) return []
  const stop=point?{id:'point:'+point.id,name:point.name,locality:point.locality,pointId:point.id,method:'Approved collection point',distance:distance(origin,point)}:{id:'org:'+m.orgId,name:m.orgName,locality:'',pointId:null,method:'Scheduled drop-off',distance:m.distance}
  return [{...m,stop}]
 })
 const make=(strategy)=>{
  const supply=new Map(items.map(i=>[i.id,i.quantity])),demand=new Map(),allocations=[],stops=new Map()
  const available=c=>Math.max(0,Math.min(supply.get(c.itemId)||0,(componentLimits?.[c.requestId]??c.available)-(demand.get(c.requestId)||0),c.available-(demand.get(c.requestId)||0)))
  const take=c=>{const quantity=available(c);if(!quantity)return;supply.set(c.itemId,supply.get(c.itemId)-quantity);demand.set(c.requestId,(demand.get(c.requestId)||0)+quantity);allocations.push({itemId:c.itemId,requestId:c.requestId,orgId:c.orgId,quantity,stopId:c.stop.id});stops.set(c.stop.id,c.stop)}
  if(strategy==='stops'){
   const remaining=[...candidates]
   while(remaining.some(c=>available(c)>0)){
    const groups=new Map()
    for(const c of remaining.filter(c=>available(c)>0)){if(!groups.has(c.stop.id))groups.set(c.stop.id,[]);groups.get(c.stop.id).push(c)}
    const coverage=cs=>new Set(cs.map(c=>c.itemId)).size
    const best=[...groups.values()].sort((a,b)=>coverage(b)-coverage(a)||a[0].stop.distance-b[0].stop.distance||Math.max(...b.map(c=>priority[c.priority]||0))-Math.max(...a.map(c=>priority[c.priority]||0)))[0]
    best.sort((a,b)=>(priority[b.priority]||0)-(priority[a.priority]||0)).forEach(take)
    for(let i=remaining.length-1;i>=0;i--)if(remaining[i].stop.id===best[0].stop.id)remaining.splice(i,1)
   }
  }else{
   const sorted=[...candidates].sort((a,b)=>strategy==='priority'?(priority[b.priority]||0)-(priority[a.priority]||0)||a.stop.distance-b.stop.distance:a.stop.distance-b.stop.distance||(priority[b.priority]||0)-(priority[a.priority]||0))
   sorted.forEach(take)
  }
  return {strategy,allocations,stops:[...stops.values()],unallocated:items.filter(i=>supply.get(i.id)>0).map(i=>({itemId:i.id,quantity:supply.get(i.id)}))}
 }
 return {matches:candidates,plans:['closest','stops','priority'].map(make)}
}
