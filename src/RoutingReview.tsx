import {ArrowRight,MapPin,Route} from 'lucide-react'
import type {Item,RoutedMatch,RoutePlan} from './types'
import {Button,Empty,Field} from './ui'
import {Localized,tr} from './i18n'
type Strategy=RoutePlan['strategy']
const names:Record<Strategy,string>={closest:'Closest suitable requests',stops:'Fewest handover stops',priority:'Higher-priority needs'}
const descriptions:Record<Strategy,string>={closest:'Prefers shorter straight-line distances from your locality.',stops:'Groups items at shared confirmed collection points where possible.',priority:'Prefers higher-priority requests, then closer handovers.'}
export function RoutingReview({items,matches,plans,alloc,setAlloc,strategy,setStrategy,onEdit,onSubmit,busy}:{items:Item[];matches:RoutedMatch[];plans:RoutePlan[];alloc:Record<string,number>;setAlloc:(a:Record<string,number>)=>void;strategy:Strategy|'custom';setStrategy:(s:Strategy|'custom')=>void;onEdit:()=>void;onSubmit:()=>void;busy:boolean}){
 const selected=matches.filter(m=>(alloc[m.itemId+':'+m.requestId]||0)>0)
 const stops=[...new Map(selected.map(m=>[m.stop.id,m.stop])).values()]
 const used:Record<string,number>={},demand:Record<number,number>={}
 for(const m of selected){const q=alloc[m.itemId+':'+m.requestId];used[m.itemId]=(used[m.itemId]||0)+q;demand[m.requestId]=(demand[m.requestId]||0)+q}
 const invalid=Object.values(alloc).some(q=>!Number.isSafeInteger(q)||q<0)||items.some(i=>(used[i.id]||0)>(i.quantity||0))||selected.some(m=>demand[m.requestId]>m.available)
 function choose(p:RoutePlan){setAlloc(Object.fromEntries(p.allocations.map(a=>[a.itemId+':'+a.requestId,a.quantity])));setStrategy(p.strategy)}
 return <div className="routingReview">
 <h2><Localized text="Recommended allocations"/></h2><p className="sub"><Localized text="Compare routes and edit or reject any allocation before submitting."/></p>
 {!matches.length?<Empty title="No suitable allocation">No current request matches these items and confirmed handover options. Edit the inventory to try again.</Empty>:<>
 <div className="routeChoices" role="group" aria-label="Routing preference">{plans.map(p=><button key={p.strategy} className={'routeChoice '+(strategy===p.strategy?'selected':'')} aria-pressed={strategy===p.strategy} onClick={()=>choose(p)}>
 <strong><Localized text={names[p.strategy]}/></strong><span><Localized text={descriptions[p.strategy]}/></span><small>{p.stops.length} {p.stops.length===1?'stop':'stops'} · {p.unallocated.length} {tr('items with unallocated quantity')}</small></button>)}</div>
 <div className="panel pad routeSummary"><div className="sectionHead"><h3><Route size={18}/> <Localized text="Handover summary"/></h3><span className="categoryTag">{stops.length} {stops.length===1?'stop':'stops'}</span></div>
 {stops.length?stops.map((stop,i)=><div className="routeStop" key={stop.id}><span className="stepNumber">{i+1}</span><div><strong>{stop.name}</strong><p className="detailsLine"><MapPin size={14}/> {stop.locality||stop.method} · {stop.distance.toFixed(1)} km straight-line</p>
 {selected.filter(m=>m.stop.id===stop.id).map(m=><p className="routeLine" key={m.itemId+':'+m.requestId}>{alloc[m.itemId+':'+m.requestId]} {m.unit} {m.item} <ArrowRight size={13}/> {m.orgName}</p>)}</div></div>):<p className="sub">No handovers selected.</p>}
 {items.filter(i=>(i.quantity||0)-(used[i.id]||0)>0).map(i=><p className="detailsLine" key={i.id}>{(i.quantity||0)-(used[i.id]||0)} {i.unit} {i.description} unallocated</p>)}</div>
 <details className="panel pad allocationEditor" open><summary><Localized text="Edit allocations"/></summary><p className="sub"><Localized text="Set a quantity to zero to reject a suggestion."/></p>
 {matches.map(m=>{const key=m.itemId+':'+m.requestId;return <div className="allocationRow" key={key}><div><strong>{m.item} · {m.orgName}</strong><p className="detailsLine">{tr(m.priority)} · {m.stop.name} · {m.available} {tr(m.unit)} {tr("open")}</p><p className="detailsLine"><Localized text="Item, unit and required details match this request."/> · {m.distance.toFixed(1)} km {tr("straight-line")}</p></div><Field label={'Allocate '+m.unit}><input type="number" min="0" max={m.available} value={alloc[key]||0} onChange={e=>{setAlloc({...alloc,[key]:Number(e.target.value)});setStrategy('custom')}}/></Field></div>})}</details>
 </>}
 {invalid&&<p className="error" role="alert">Allocations exceed available inventory or request quantities.</p>}
 <div className="inline"><Button variant="secondary" onClick={onEdit}>Edit inventory</Button><Button disabled={busy||invalid||!selected.length} onClick={onSubmit}>Submit simulated offers</Button></div>
 </div>
}
