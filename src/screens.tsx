import {tr,Localized} from './i18n'
import {useState,useEffect,type ReactNode} from 'react'
import {ArrowLeft,ArrowRight,MapPin,Package,CalendarDays,CheckCircle2,ClipboardList,Plus,HandHeart,BookOpen,Sparkles,Building2,Clock,Trash2,ShieldCheck} from 'lucide-react'
import {type Shared} from './main'
import {CardArt,DriveArt,driveKind,ReceiptArt} from './Art'
import {RoutingReview} from './RoutingReview'
import {needName,conditionsText} from './needs'
import {type Org,type Req,type Item,type Match,type Offer,type Pack,type Event,type RoutedMatch,type RoutePlan,categories,itemCategories,units} from './types'
import {Button,Field,Status,Dialog,Empty,api,formatDate,today,km,dateAfter} from './ui'
type Props=Shared
const go=(p:string)=>{location.hash=p}
function Page({eyebrow,title,desc,children,action}:{eyebrow:string;title:string;desc:string;children:ReactNode;action?:ReactNode}){return <div className="page"><div className="pageHeading"><div><div className="eyebrow"><span className="eyeline"/>{tr(eyebrow)}</div><h1><Localized text={title}/></h1><p className="sub"><Localized text={desc}/></p></div>{action}</div>{children}</div>}
function Notice({children}:{children:ReactNode}){return <div className="notice"><ShieldCheck size={18}/><span>{typeof children==='string'?tr(children):children}</span></div>}
function ErrorText({error}:{error:string}){return error?<p className="error" role="alert">{tr(error)}</p>:null}
function Need({r,onOffer}:{r:Req;onOffer?:()=>void}){
 const remaining=r.quantity-r.received
 return <div className="needRow"><div className="sectionHead"><h3>{remaining>0?needName(r)+' '+tr('still needed'):r.item+' · '+tr('fulfilled')}</h3>{r.status!=='Active'&&<Status>{r.status}</Status>}</div>
 <div className="progressWrap"><progress value={r.received} max={r.quantity} aria-label={r.item+' received'}/><span>{r.received} / {r.quantity} {tr(r.unit)} {tr("received")}</span></div>
 {r.reserved>0&&<p className="detailsLine">{r.reserved} {tr(r.unit)} {tr("reserved")} · {r.quantity-r.received-r.reserved} {tr(r.unit)} {tr("open for offers")}</p>}
 <div className="detailsLine">{tr("Accepts")}: {conditionsText(r.conditions)}{r.size&&' · '+r.size}{r.language&&' · '+r.language}{r.age&&' · '+r.age}</div><div className="detailsLine">{tr("Deadline")} {formatDate(r.deadline)} · {tr("Expires")} {formatDate(r.expiry)} · {tr(r.priority+" priority")}</div>{onOffer&&<Button variant="secondary" onClick={onOffer}>Offer this item <ArrowRight size={16}/></Button>}</div>
}
export function Profile({state,id,locality,geo}:Props&{id:number}){
 const o=state.organizations.find(o=>o.id===id)
 if(!o||o.review==='Unpublished')return <Empty title="Organization not found">Return to Explore Nearby.</Empty>
 const origin=geo||state.localities.find(l=>l.name===locality)||state.localities[0]
 const req=state.requests.filter(r=>r.org_id===id&&r.status!=='Closed')
 const packs=state.packages.filter(p=>p.org_id===id)
 function startItem(r:Req){sessionStorage.removeItem('kb-package');sessionStorage.setItem('kb-request',String(r.id));go('donate')}
 function startPack(p:Pack){sessionStorage.removeItem('kb-request');sessionStorage.setItem('kb-package',String(p.id));go('donate')}
 return <Page eyebrow="ORGANIZATION PROFILE" title={o.name} desc={categories[o.category]+' · '+o.locality} action={<Button variant="secondary" onClick={()=>go('explore')}><ArrowLeft size={16}/> Explore</Button>}>
 <div className="profileGrid"><div><div className="panel profileIntro"><CardArt kind={o.category} variant={o.id}/><div className="pad"><div className="inline"><Status>{o.status==='accepting'?'Accepting':'Paused'}</Status></div><p>{o.description}</p><div className="detailsLine"><MapPin size={15}/> {km(origin,o)<0.05?'In '+o.locality:o.locality+' · '+km(origin,o).toFixed(1)+' km straight-line'}</div><div className="detailsLine">Updated {formatDate(o.updated)}</div></div></div>
 <div className="panel pad"><h2>How we check organisations</h2><div className="detailsLine">Review status · {o.review==='Demo reviewed'?'Reviewed in demo':o.review}</div>{o.review_details?(()=>{const d=JSON.parse(o.review_details!) as {scope:string;by:string;date:string};return <p className="sub">Reviewed {d.scope.toLowerCase()} by {d.by} on {formatDate(d.date)}.</p>})():<p className="sub">No review details recorded.</p>}<div className="detailsLine">Contact role · {o.coordinator_role}</div><div className="detailsLine">Typical response · {o.response_time}</div></div>
 <div className="panel pad"><h2><Localized text="Handover options"/></h2><p className="sub">{JSON.parse(o.handover).join(' · ')}</p><ol className="handoverSteps"><li>Offer your items.</li><li>The coordinator approves the offer.</li><li>The coordinator confirms receipt.</li></ol></div></div>
 <div><div className="sectionHead"><h2>Current priority needs</h2><Button disabled={o.status!=='accepting'} onClick={()=>{sessionStorage.removeItem('kb-package');sessionStorage.removeItem('kb-request');go('donate')}}>Match my items <ArrowRight size={16}/></Button></div>
 {req.length?req.map(r=><Need key={r.id} r={r} onOffer={o.status==='accepting'&&r.status==='Active'&&r.expiry>=today()&&r.deadline>=today()&&r.quantity-r.received-r.reserved>0?()=>startItem(r):undefined}/>):<Empty title="No current requests"><Localized text="Check back later."/></Empty>}
 {packs.length>0&&<><h2 className="spaced"><Localized text="Donation packages"/></h2>{packs.map(p=><div className="panel pad" key={p.id}><h3>{p.name}</h3><p className="sub">{(JSON.parse(p.components) as {requestId:number;quantity:number}[]).map(c=>c.quantity+' '+(state.requests.find(r=>r.id===c.requestId)?.item||'item')).join(' · ')}</p><p className="detailsLine">{p.partial?'Partial packages allowed':'Complete packages only'}</p><Button variant="secondary" disabled={o.status!=='accepting'} onClick={()=>startPack(p)}>Offer this kit <ArrowRight size={16}/></Button></div>)}</>}
 </div></div></Page>
}
const sample='12 Good Hindi storybooks, 5 Good adult sweaters, 8 New notebooks and 3 kg Dry old newspapers'
const blank=():Item=>({id:crypto.randomUUID(),description:'',category:'books',quantity:null,unit:'pieces',condition:'',size:'',language:'',age:''})
function ItemEditor({item,onChange,onRemove}:{item:Item;onChange:(i:Item)=>void;onRemove:()=>void}){
 const update=(key:keyof Item,value:string|number|null)=>onChange({...item,[key]:value})
 return <div className="itemEditor"><div className="sectionHead"><strong>Inventory item</strong><Button variant="ghost" aria-label="Remove item" onClick={onRemove}><Trash2 size={16}/></Button></div><div className="formGrid">
 <Field label="Item description"><input value={item.description} onChange={e=>update('description',e.target.value)} placeholder="e.g. Hindi storybooks"/></Field>
 <Field label="Category"><select value={item.category} onChange={e=>update('category',e.target.value)}>{itemCategories.map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Quantity"><input type="number" min="1" step="1" value={item.quantity??''} onChange={e=>update('quantity',e.target.value?Number(e.target.value):null)}/></Field>
 <Field label="Unit"><select value={item.unit} onChange={e=>update('unit',e.target.value)}><option value="">{tr('Choose unit')}</option>{units.map(u=><option key={u} value={u}>{tr(u)}</option>)}</select></Field>
 <Field label="Condition"><select value={item.condition} onChange={e=>update('condition',e.target.value)}><option value="">{tr('Unknown')}</option>{['New','Like new','Good','Dry'].map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Size"><select value={item.size} onChange={e=>update('size',e.target.value)}><option value="">{tr('Unknown / not applicable')}</option><option value="Adult">{tr('Adult')}</option><option value="Child">{tr('Child')}</option></select></Field>
 <Field label="Language"><select value={item.language} onChange={e=>update('language',e.target.value)}><option value="">{tr('Unknown / not applicable')}</option>{['Hindi','Telugu','English'].map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Age suitability"><input value={item.age} onChange={e=>update('age',e.target.value)} placeholder="Optional"/></Field></div>{(!item.quantity||!item.unit||!item.condition)&&<p className="detailsLine">Missing details · {[!item.quantity?'quantity':null,!item.unit?'unit':null,!item.condition?'condition':null].filter(Boolean).join(', ')}</p>}</div>
}
export function Donate({state,refresh,locality,geo}:Props){
 const [step,setStep]=useState(0),[text,setText]=useState(''),[items,setItems]=useState<Item[]>([]),[mode,setMode]=useState(''),[matches,setMatches]=useState<RoutedMatch[]>([]),[plans,setPlans]=useState<RoutePlan[]>([]),[strategy,setStrategy]=useState<RoutePlan['strategy']|'custom'>('closest'),[clarify,setClarify]=useState<{itemId:string;missing:string[];requestId:number}[]>([]),[alloc,setAlloc]=useState<Record<string,number>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[ids,setIds]=useState<number[]>([])
 const [requestedId,setRequestedId]=useState(0)
 const [packageId,setPackageId]=useState(()=>Number(sessionStorage.getItem('kb-package'))||0)
 useEffect(()=>{
  const requestId=Number(sessionStorage.getItem('kb-request'))||0
  sessionStorage.removeItem('kb-request')
  if(requestId){setRequestedId(requestId);const r=state.requests.find(r=>r.id===requestId);if(r){setItems([{...blank(),description:r.item,category:r.category,unit:r.unit,size:'',language:'',age:''}]);setStep(1);setMode('Requested item · enter your available quantity')}}
  if(!packageId)return
  const p=state.packages.find(p=>p.id===packageId)
  if(p){const comps=JSON.parse(p.components) as {requestId:number;quantity:number}[];setItems(comps.flatMap((c,i)=>{const r=state.requests.find(r=>r.id===c.requestId);return r?[{...blank(),id:String(i),description:r.item,category:r.category,quantity:c.quantity,unit:r.unit,size:'',language:'',age:''}]:[]}));setStep(1);setMode('Package components · review required')}
  sessionStorage.removeItem('kb-package')
 },[]) // package is read once on entry
 async function run(fn:()=>Promise<void>){setError('');setBusy(true);try{await fn()}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 function parse(){void run(async()=>{const res=await api<{mode:string;items:Item[]}>('/interpret',{text});setItems(res.items.map((i,j)=>({...blank(),...i,id:String(j)})));setMode(res.mode);setStep(1)})}
 function manual(){setRequestedId(0);setItems([blank()]);setMode('Manual entry');setPackageId(0);setStep(1)}
 function find(){void run(async()=>{
  if(items.some(i=>!i.description.trim()||!i.quantity||!Number.isSafeInteger(i.quantity)||i.quantity<1||!i.unit))throw Error('Complete descriptions, quantities and units before matching.')
  const res=await api<{matches:RoutedMatch[];plans:RoutePlan[];clarifications:{itemId:string;missing:string[];requestId:number}[]}>('/route',{items,locality,coordinates:geo,packageId,requestId:requestedId})
  setMatches(res.matches);setPlans(res.plans);setClarify(res.clarifications)
  const first=res.plans[0];setAlloc(Object.fromEntries(first.allocations.map(a=>[a.itemId+':'+a.requestId,a.quantity])));setStrategy(first.strategy);setStep(2)
 })}
 function submit(){void run(async()=>{
  const allocations=matches.map(m=>({itemId:m.itemId,requestId:m.requestId,quantity:alloc[m.itemId+':'+m.requestId]||0})).filter(a=>a.quantity>0)
  const routePoints=Object.fromEntries(matches.filter(m=>(alloc[m.itemId+':'+m.requestId]||0)>0).map(m=>[m.orgId,m.stop.pointId]))
  const res=await api<{ids:number[]}>('/offers',{items,allocations,locality,coordinates:geo,packageId,routePoints});setIds(res.ids);await refresh();setStep(3)
 })}
 return <Page eyebrow="DONOR WORKSPACE" title="Match my items" desc="Describe your reusable goods, review the details and choose where to offer them.">
 
 <div className="steps">{['Describe items','Review inventory','Choose matches','Offer submitted'].map((s,i)=><span key={s} className={i<=step?'current':''}><b>{i+1}</b><Localized text={s}/></span>)}</div><ErrorText error={error}/>
 {step===0&&<div className="matchLayout"><div className="panel pad"><div className="categoryTag">{tr(state.aiConfigured?'AI-assisted extraction':'Demo mode · Local interpreter')}</div><h2><Localized text="What would you like to give?"/></h2><p className="sub"><Localized text="Enter a mixed list of physical items. Include condition, size and language when known."/></p><Field label="Your inventory"><textarea rows={5} value={text} onChange={e=>setText(e.target.value)} placeholder="e.g. 12 good Hindi storybooks, 5 adult sweaters"/></Field><div className="inline"><Button disabled={!text.trim()||busy} aria-describedby="interpret-hint" onClick={parse}><Sparkles size={16}/> Interpret items</Button><Button variant="secondary" onClick={manual}>Enter manually</Button><Button variant="ghost" onClick={()=>setText(sample)}>Use example</Button></div><p id="interpret-hint" className="detailsLine"><Localized text={!text.trim()?'Add items to continue':'Check the items before continuing'}/></p></div>
 <aside className="panel pad nearbyNeeds"><h2><Localized text="What organisations near you need now"/></h2>{state.requests.filter(r=>r.status==='Active'&&r.quantity-r.received-r.reserved>0&&state.organizations.some(o=>o.id===r.org_id&&o.status==='accepting'&&o.review!=='Unpublished')).sort((a,b)=>{const origin=geo||state.localities.find(l=>l.name===locality)||state.localities[0];const oa=state.organizations.find(o=>o.id===a.org_id)!,ob=state.organizations.find(o=>o.id===b.org_id)!;return km(origin,oa)-km(origin,ob)||Number(b.priority==='High')-Number(a.priority==='High')}).slice(0,4).map(r=><a className="nearbyNeed" key={r.id} href={'#org/'+r.org_id}><strong>{needName(r,r.quantity-r.received-r.reserved)}</strong><span>{state.organizations.find(o=>o.id===r.org_id)?.name} <ArrowRight size={14}/></span></a>)}</aside></div>}
 {step===1&&<div className="narrow"><div className="sectionHead"><div><h2>Review inventory</h2><p className="sub">{mode} · Edit all details before matching.</p></div></div>{items.map((i,index)=><ItemEditor key={i.id} item={i} onChange={v=>setItems(items.map((x,j)=>j===index?v:x))} onRemove={()=>setItems(items.filter((_,j)=>j!==index))}/>)}<div className="inline"><Button variant="secondary" onClick={()=>setItems([...items,blank()])}><Plus size={16}/> Add item</Button><Button variant="ghost" onClick={()=>{setPackageId(0);setRequestedId(0);setStep(0)}}>Back</Button><Button disabled={!items.length||busy} onClick={find}>Find compatible needs <ArrowRight size={16}/></Button></div></div>}
 {step===2&&<div className="narrow">{clarify.length>0&&<div className="notice warning"><span>Some requests need clarification. {clarify.slice(0,4).map(c=>items.find(i=>i.id===c.itemId)?.description+': '+c.missing.join(', ')).join(' · ')}. Edit inventory to resolve.</span></div>}
 <RoutingReview items={items} matches={matches} plans={plans} alloc={alloc} setAlloc={setAlloc} strategy={strategy} setStrategy={setStrategy} onEdit={()=>setStep(1)} onSubmit={submit} busy={busy}/></div>}
 {step===3&&<div className="panel pad narrow"><CheckCircle2 className="successIcon" size={32}/><h2>Offers submitted</h2><p>Simulated offers {ids.map(i=>'#'+i).join(', ')} are awaiting coordinator review.</p><div className="inline"><Button onClick={()=>go('portal')}>Open organization workspace <ArrowRight size={16}/></Button><Button variant="secondary" onClick={()=>go('giving')}>My Giving</Button></div></div>}
 </Page>
}
export function Giving({state,refresh}:Props){
 const mine=state.offers.filter(o=>o.donor_id==='demo-donor'),confirmed=mine.filter(o=>o.lines.some(l=>l.received>0)),pending=mine.filter(o=>['Submitted','Approved','Handover scheduled','Partially received'].includes(o.status))
 const orgCount=new Set(confirmed.map(o=>o.org_id)).size
 const milestones=[confirmed.length?'First Confirmed Donation':null,confirmed.some(o=>o.lines.some(l=>l.received&&state.requests.find(r=>r.id===l.request_id)?.category==='books'))?'First Book Contribution':null,orgCount>=3?'Three Organizations Supported':null].filter(Boolean)
 return <Page eyebrow="PRIVATE DEMO VIEW" title="My Giving Journey" desc="Your simulated offers and confirmed contributions in one place."><Notice><Localized text="Only coordinator-confirmed receipts count toward giving history."/></Notice>
 <div className="metricGrid">{[['Confirmed donations',confirmed.length],['Pending offers',pending.length],['Organizations supported',orgCount]].map(([k,v])=><div className="panel pad" key={k}><span className="detailsLine">{k}</span><h2>{v}</h2></div>)}</div>
 {milestones.length>0&&<div className="panel pad"><ReceiptArt/><h3><Localized text="Milestones"/></h3><div className="inline">{milestones.map(m=><span className="categoryTag" key={m}>{m}</span>)}</div></div>}
 <h2 className="spaced"><Localized text="Donation timeline"/></h2>{mine.length?mine.map(o=><GivingOffer key={o.id} offer={o} orgName={state.organizations.find(x=>x.id===o.org_id)?.name||''} refresh={refresh}/>):<Empty title="Your giving history starts here">Submit an offer to begin tracking its progress. <a className="textButton" href="#donate">Match my items <ArrowRight size={14}/></a></Empty>}</Page>
}
function GivingOffer({offer,orgName,refresh}:{offer:Offer;orgName:string;refresh:()=>Promise<void>}){
 const [confirm,setConfirm]=useState(false),[error,setError]=useState('')
 async function cancel(){try{await api('/offers/'+offer.id+'/cancel',{});await refresh();setConfirm(false)}catch(e){setError((e as Error).message)}}
 return <OfferCard offer={offer} orgName={orgName}>{['Submitted','Approved','Handover scheduled','Partially received'].includes(offer.status)&&<Button variant="ghost" onClick={()=>setConfirm(true)}><Localized text="Cancel offer"/></Button>}{confirm&&<Dialog title="Cancel simulated offer?" onClose={()=>setConfirm(false)}><p><Localized text="Any unreceived reserved quantities will be released."/></p><ErrorText error={error}/><Button variant="danger" onClick={cancel}><Localized text="Confirm cancellation"/></Button></Dialog>}</OfferCard>
}
function OfferCard({offer:o,orgName,children}:{offer:Offer;orgName:string;children?:ReactNode}){
 const activity=o.activity?.length?o.activity:[{status:'Submitted',created:o.created},...(o.receipts||[]).map(r=>({status:'Received',created:r.created}))]
 return <div className="panel pad offerCard"><div className="sectionHead"><h3>{orgName}</h3><Status>{o.status}</Status></div><div className="detailsLine">Offer #{o.id} · {formatDate(o.created)} · Expires {formatDate(o.expires)}</div>
 {o.lines.map(l=><div className="lineItem" key={l.id}><span>{l.item}</span><strong>{l.quantity} {l.unit} offered · {l.received} {l.unit} received</strong></div>)}
 {o.scheduled&&<p className="detailsLine">{o.handover} · {formatDate(o.scheduled)}</p>}
 <details className="activityDetails"><summary><Localized text="Donation status timeline"/></summary><ol>{activity.map((a,i)=><li key={i}><Status>{a.status}</Status> <span>{formatDate(a.created)}</span></li>)}</ol></details>
 {(o.receipts||[]).map(r=><a key={r.id} className="textButton" href={'#receipt/'+r.id}>View receipt · {formatDate(r.created)} <ArrowRight size={15}/></a>)}{children}</div>
}
export function ReceiptPage({state,id}:Props&{id:number}){
 const offer=state.offers.find(o=>o.receipts?.some(r=>r.id===id)),receipt=offer?.receipts.find(r=>r.id===id)
 if(!offer||!receipt)return <Empty title="Receipt not found"><a href="#giving">Return to My Giving</a></Empty>
 const org=state.organizations.find(o=>o.id===offer.org_id)
 return <div className="receiptPage"><div className="receiptHero"><ReceiptArt/><div className="eyebrow">SIMULATED RECEIPT · #{receipt.id}</div><h1><Localized text="Donation received"/></h1><p className="sub">{org?.name} confirmed this handover on {formatDate(receipt.created)}.</p></div>
 <div className="panel pad"><h2><Localized text="Items received"/></h2>{receipt.lines.filter(l=>l.quantity>0).map(l=>{const line=offer.lines.find(x=>x.id===l.id),req=state.requests.find(r=>r.id===line?.request_id);return <div className="receiptItem" key={l.id}><div className="lineItem"><strong>{line?.item}</strong><strong>{l.quantity} {line?.unit}</strong></div>{req&&<p className="detailsLine">{req.quantity-req.received} {req.unit} still needed · {req.quantity-req.received-req.reserved} open for offers</p>}</div>})}
 <p className="detailsLine">Offer #{offer.id} · {offer.handover}</p></div>
 <div className="inline"><Button onClick={()=>go('giving')}>View My Giving <ArrowRight size={16}/></Button><Button variant="secondary" onClick={()=>go('org/'+offer.org_id)}><Localized text="View updated needs"/></Button></div></div>
}
const driveCategories:Record<string,string>={clothing:'Clothing',books:'Books',school:'School supplies',paper:'Paper recycling',other:'Other'}
const eventKind=(e:Event)=>['clothing','books','school','paper'].includes(e.category)?e.category as 'clothing'|'books'|'school'|'paper':driveKind(e.name)
export function Drives({state,id}:Props&{id?:number}){
 const [category,setCategory]=useState('all'),[range,setRange]=useState('upcoming'),[from,setFrom]=useState(''),[through,setThrough]=useState('')
 const events=state.events.filter(e=>e.status==='Published'),event=events.find(e=>e.id===id)
 const nextWeek=dateAfter(7)
 const filtered=events.filter(e=>(category==='all'||e.category===category)&&(range==='all'||range==='upcoming'&&e.date>=today()||range==='week'&&e.date>=today()&&e.date<=nextWeek||range==='custom'&&(!from||e.date>=from)&&(!through||e.date<=through))).sort((a,b)=>a.date.localeCompare(b.date))
 if(id&&!event)return <Empty title="Drive unavailable"><a href="#drives">Return to donation drives</a></Empty>
 return <Page eyebrow="COMMUNITY CALENDAR" title={event?event.name:'Donation drives'} desc={event?'Collection details for this community event.':'Find upcoming collection events and check what each partner accepts.'} action={event&&<Button variant="secondary" onClick={()=>go('drives')}><ArrowLeft size={16}/> All drives</Button>}>
 {event?<EventDetail event={event} org={state.organizations.find(o=>o.id===event.org_id)!}/>:<>
 <div className="panel pad driveFilters"><Field label="Date range"><select value={range} onChange={e=>setRange(e.target.value)}><option value="upcoming">{tr('Upcoming')}</option><option value="week">{tr('Next 7 days')}</option><option value="all">{tr('All dates')}</option><option value="custom">{tr('Custom dates')}</option></select></Field>
 <Field label="Item category"><select value={category} onChange={e=>setCategory(e.target.value)}><option value="all">{tr('All categories')}</option>{Object.entries(driveCategories).map(([k,v])=><option value={k} key={k}>{tr(v)}</option>)}</select></Field>
 {range==='custom'&&<><Field label="From date"><input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></Field><Field label="Through date"><input type="date" min={from} value={through} onChange={e=>setThrough(e.target.value)}/></Field></>}</div>
 {!filtered.length?<Empty title="No drives found"><Localized text="Try another date range or item category."/></Empty>:<div className="orgGrid">{filtered.map(e=><article className="orgCard" key={e.id}><DriveArt kind={eventKind(e)}/><div className="pad driveCardBody"><span className="categoryTag">{tr(driveCategories[e.category]||'Other')}</span><h3>{e.name}</h3><p className="detailsLine">{state.organizations.find(o=>o.id===e.org_id)?.name}</p><p className="detailsLine"><CalendarDays size={15}/> {formatDate(e.date)} · {e.time}</p><p className="detailsLine"><MapPin size={15}/> {e.location}</p><Button variant="secondary" onClick={()=>go('drive/'+e.id)}>Drive details <ArrowRight size={16}/></Button></div></article>)}</div>}</>}</Page>
}
function EventDetail({event:e,org}:{event:Event;org:Org}){return <div className="panel pad narrow"><DriveArt kind={eventKind(e)}/><h2 className="spaced">{org.name}</h2><p className="detailsLine">{formatDate(e.date)} · {e.time} · {e.location}</p><p className="detailsLine">Status · {e.date>=today()?'Upcoming':'Ended'}</p><h3 className="spaced"><Localized text="Accepted items"/></h3><p>{e.items}</p><h3 className="spaced"><Localized text="Restrictions"/></h3><p>{e.restrictions}</p><h3 className="spaced"><Localized text="Collection instructions"/></h3><p>{e.instructions}</p>{e.category==='paper'&&<Notice>Paper is collected separately for the recycling partner. No recycling outcome has been confirmed.</Notice>}</div>}
const orgIdDefault=1
function RequestForm({initial,orgId,onSave,onClose}:{initial?:Req;orgId:number;onSave:()=>Promise<void>;onClose:()=>void}){
 const future=dateAfter(30)
 const [form,setForm]=useState<Partial<Req>>(initial||{org_id:orgId,item:'',category:'books',quantity:1,unit:'pieces',conditions:'Good,Like new',size:'',language:'',age:'',priority:'Medium',deadline:future,expiry:future,status:'Active'})
 const [error,setError]=useState('')
 const change=(k:keyof Req,v:string|number)=>setForm(f=>({...f,[k]:v}))
 async function save(){try{await api(initial?'/requests/'+initial.id:'/requests',{...form,orgId},initial?'PATCH':'POST');await onSave();onClose()}catch(e){setError((e as Error).message)}}
 return <Dialog title={initial?'Edit material request':'Create material request'} onClose={onClose}><Field label="Item"><input value={form.item||''} onChange={e=>change('item',e.target.value)}/></Field><div className="formGrid">
 <Field label="Category"><select value={form.category} onChange={e=>change('category',e.target.value)}>{itemCategories.map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Required quantity"><input type="number" min="1" value={form.quantity} onChange={e=>change('quantity',Number(e.target.value))}/></Field>
 <Field label="Unit"><select value={form.unit} onChange={e=>change('unit',e.target.value)}>{units.map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Accepted conditions"><input value={form.conditions||''} onChange={e=>change('conditions',e.target.value)} placeholder="Good,Like new"/></Field>
 <Field label="Size"><input value={form.size||''} onChange={e=>change('size',e.target.value)}/></Field><Field label="Language"><input value={form.language||''} onChange={e=>change('language',e.target.value)}/></Field><Field label="Age suitability"><input value={form.age||''} onChange={e=>change('age',e.target.value)}/></Field>
 <Field label="Priority"><select value={form.priority} onChange={e=>change('priority',e.target.value)}>{['High','Medium','Low'].map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field>
 <Field label="Deadline"><input type="date" value={form.deadline} onChange={e=>change('deadline',e.target.value)}/></Field><Field label="Expiry"><input type="date" value={form.expiry} onChange={e=>change('expiry',e.target.value)}/></Field>
 <Field label="Status"><select value={form.status==='Expired'?'Paused':form.status} onChange={e=>change('status',e.target.value)}>{['Active','Paused','Closed'].map(c=><option key={c} value={c}>{tr(c)}</option>)}</select></Field></div>
 <ErrorText error={error}/><Button onClick={save}>Confirm and publish changes</Button></Dialog>
}
function ActionDialog({offer:o,action,methods,points,onClose,refresh}:{offer:Offer;action:string;methods:string[];points:Props['state']['collectionPoints'];onClose:()=>void;refresh:()=>Promise<void>}){
 const availablePoints=points.filter(p=>p.status==='Confirmed'&&p.orgIds.includes(o.org_id))
 const allowed=methods.filter(m=>m!=='Approved collection point'||availablePoints.length>0)
 const [method,setMethod]=useState(o.collection_point_id&&allowed.includes('Approved collection point')?'Approved collection point':allowed[0]||'Scheduled drop-off'),[pointId,setPointId]=useState(o.collection_point_id||availablePoints[0]?.id||0),[date,setDate]=useState(today()),[quantities,setQuantities]=useState<Record<number,number>>(()=>Object.fromEntries(o.lines.map(l=>[l.id,l.quantity-l.received]))),[token]=useState(()=>crypto.randomUUID()),[error,setError]=useState('')
 const s=action==='schedule',r=action==='receive'
 async function confirm(){try{
  const result=await api<{receiptId?:number}>('/offers/'+o.id+'/'+action,s?{method,date,pointId}:r?{token,lines:o.lines.map(l=>({id:l.id,quantity:quantities[l.id]||0}))}:{})
  await refresh();onClose();if(r&&result.receiptId)go('receipt/'+result.receiptId)
 }catch(e){setError((e as Error).message)}}
 return <Dialog title={s?'Schedule handover':r?'Confirm simulated receipt':action==='approve'?'Approve offer':'Decline offer'} onClose={onClose}>
 {s?<><Field label="Handover method"><select value={method} onChange={e=>setMethod(e.target.value)}>{allowed.map(m=><option key={m}>{m}</option>)}</select></Field>
 {method==='Approved collection point'&&<Field label="Confirmed collection point"><select value={pointId} onChange={e=>setPointId(Number(e.target.value))}>{availablePoints.map(p=><option key={p.id} value={p.id}>{p.name} · {p.locality}</option>)}</select></Field>}
 <Field label="Handover date"><input type="date" min={today()} max={o.expires} value={date} onChange={e=>setDate(e.target.value)}/></Field></>:r?<><p>Enter only the quantities actually received in this simulated handover.</p>{o.lines.map(l=><Field key={l.id} label={l.item+' · '+l.unit+' remaining '+(l.quantity-l.received)}><input type="number" min="0" max={l.quantity-l.received} value={quantities[l.id]} onChange={e=>setQuantities({...quantities,[l.id]:Number(e.target.value)})}/></Field>)}</>:<p>{action==='approve'?'Approval reserves the requested quantities.':'The donor will see this offer as declined.'}</p>}
 <ErrorText error={error}/><Button onClick={confirm}>{r?'Confirm receipt':s?'Save handover':action==='approve'?'Approve offer':'Decline offer'}</Button></Dialog>
}
export function Portal({state,refresh}:Props){
 const [orgId,setOrgId]=useState(orgIdDefault),[tab,setTab]=useState('Offers'),[edit,setEdit]=useState<Req|true|null>(null),[action,setAction]=useState<{offer:Offer;action:string}|null>(null),[error,setError]=useState(''),[notice,setNotice]=useState(''),[editingOrg,setEditingOrg]=useState(false),[packDialog,setPackDialog]=useState(false),[aiDialog,setAiDialog]=useState(false)
 const org=state.organizations.find(o=>o.id===orgId)!,reqs=state.requests.filter(r=>r.org_id===orgId),offers=state.offers.filter(o=>o.org_id===orgId)
 const [orgName,setOrgName]=useState(''),[orgDesc,setOrgDesc]=useState(''),[orgStatus,setOrgStatus]=useState('accepting'),[orgLocality,setOrgLocality]=useState(''),[orgHandover,setOrgHandover]=useState<string[]>([])
 async function changeReq(r:Req,status:string){try{await api('/requests/'+r.id,{...r,orgId,status},'PATCH');await refresh();setNotice('Request updated.');setError('')}catch(e){setError((e as Error).message)}}
 async function saveOrg(){try{await api('/organizations/'+orgId,{name:orgName,description:orgDesc,status:orgStatus,locality:orgLocality,handover:orgHandover},'PATCH');await refresh();setEditingOrg(false);setNotice('Organization updated.')}catch(e){setError((e as Error).message)}}
 return <Page eyebrow="COORDINATOR WORKSPACE · DEMO" title="Organization Portal" desc="Manage material needs and coordinate simulated handovers.">
 <Notice>Demo workspace · Select a fictional organization to act as its coordinator.</Notice>
 <div className="panel pad"><div className="sectionHead"><Field label="Organization"><select value={orgId} onChange={e=>{setOrgId(Number(e.target.value));setNotice('');setError('')}}>{state.organizations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></Field><Button variant="secondary" onClick={()=>{setOrgName(org.name);setOrgDesc(org.description);setOrgStatus(org.status);setOrgLocality(org.locality);setOrgHandover(JSON.parse(org.handover));setEditingOrg(true)}}><Localized text="Edit organization"/></Button></div><Status>{org.status==='accepting'?'Accepting':'Paused'}</Status></div>
 <div className="tabs">{['Offers','Material needs','Packages'].map(t=><button key={t} className={tab===t?'selected':''} onClick={()=>setTab(t)}>{t}</button>)}</div>
 <ErrorText error={error}/>{notice&&<p className="notice" role="status">{notice}</p>}
 {tab==='Offers'&&<><h2><Localized text="Donation offers"/></h2>{!offers.length&&<Empty title="No offers yet">Submit a simulated donation to this organization to review it here.</Empty>}{offers.map(o=><OfferCard key={o.id} offer={o} orgName={org.name}><div className="inline">
 {o.status==='Submitted'&&<><Button onClick={()=>setAction({offer:o,action:'approve'})}>Approve</Button><Button variant="secondary" onClick={()=>setAction({offer:o,action:'decline'})}>Decline</Button></>}
 {o.status==='Approved'&&<Button onClick={()=>setAction({offer:o,action:'schedule'})}><Localized text="Schedule handover"/></Button>}
 {['Handover scheduled','Partially received'].includes(o.status)&&<Button onClick={()=>setAction({offer:o,action:'receive'})}>Confirm receipt</Button>}</div></OfferCard>)}</>}
 {tab==='Material needs'&&<><div className="sectionHead"><h2>Outstanding needs</h2><div className="inline"><Button variant="secondary" onClick={()=>setAiDialog(true)}><Sparkles size={16}/> Draft with AI</Button><Button onClick={()=>setEdit(true)}><Plus size={16}/> New request</Button></div></div>
 {reqs.map(r=><div key={r.id}><Need r={r}/><div className="inline rowActions"><Button variant="secondary" onClick={()=>setEdit(r)}>Edit</Button>{r.status==='Active'&&<Button variant="ghost" onClick={()=>void changeReq(r,'Paused')}>Pause</Button>}{r.status==='Paused'&&<Button variant="ghost" onClick={()=>void changeReq(r,'Active')}>Resume</Button>}{!['Closed','Expired'].includes(r.status)&&<Button variant="ghost" onClick={()=>void changeReq(r,'Closed')}>Close request</Button>}</div></div>)}</>}
 {tab==='Packages'&&<><div className="sectionHead"><h2><Localized text="Donation packages"/></h2><Button onClick={()=>setPackDialog(true)}><Plus size={16}/> Create package</Button></div>{state.packages.filter(p=>p.org_id===orgId).map(p=><div className="panel pad" key={p.id}><h3>{p.name}</h3><p>{(JSON.parse(p.components) as {requestId:number;quantity:number}[]).map(c=>c.quantity+' '+reqs.find(r=>r.id===c.requestId)?.item).join(' · ')}</p><p className="detailsLine">{p.partial?'Partial allowed':'Complete only'}</p></div>)}</>}
 {edit&&<RequestForm initial={edit===true?undefined:edit} orgId={orgId} onSave={refresh} onClose={()=>setEdit(null)}/>}
 {action&&<ActionDialog offer={action.offer} action={action.action} methods={JSON.parse(org.handover)} points={state.collectionPoints} refresh={refresh} onClose={()=>setAction(null)}/>}
 {editingOrg&&<Dialog title="Edit organization" onClose={()=>setEditingOrg(false)}><Field label="Name"><input value={orgName} onChange={e=>setOrgName(e.target.value)}/></Field><Field label="Description"><textarea value={orgDesc} onChange={e=>setOrgDesc(e.target.value)}/></Field><Field label="Acceptance"><select value={orgStatus} onChange={e=>setOrgStatus(e.target.value)}><option value="accepting">Accepting</option><option value="paused">Paused</option></select></Field><Field label="General locality"><select value={orgLocality} onChange={e=>setOrgLocality(e.target.value)}>{state.localities.map(l=><option key={l.name}>{l.name}</option>)}</select></Field><div className="inline">{['Scheduled drop-off','Approved collection point'].map(m=><label className="checkFilter" key={m}><input type="checkbox" checked={orgHandover.includes(m)} onChange={e=>setOrgHandover(e.target.checked?[...orgHandover,m]:orgHandover.filter(x=>x!==m))}/> {m}</label>)}</div><ErrorText error={error}/><Button onClick={saveOrg}>Save organization</Button></Dialog>}
 {packDialog&&<PackageDialog orgId={orgId} reqs={reqs} refresh={refresh} onClose={()=>setPackDialog(false)}/>}
 {aiDialog&&<DraftDialog orgId={orgId} refresh={refresh} onClose={()=>setAiDialog(false)}/>}
 </Page>
}
function PackageDialog({orgId,reqs,refresh,onClose}:{orgId:number;reqs:Req[];refresh:()=>Promise<void>;onClose:()=>void}){
 const [name,setName]=useState(''),[components,setComponents]=useState<Record<number,number>>({}),[partial,setPartial]=useState(false),[error,setError]=useState('')
 async function save(){try{await api('/packages',{orgId,name,components:Object.entries(components).filter(([,q])=>q>0).map(([id,quantity])=>({requestId:Number(id),quantity})),partial});await refresh();onClose()}catch(e){setError((e as Error).message)}}
 return <Dialog title="Create donation package" onClose={onClose}><Field label="Package name"><input value={name} onChange={e=>setName(e.target.value)}/></Field><p className="sub">Set component quantities. Leave unused items at zero.</p>{reqs.filter(r=>r.status==='Active').map(r=><Field label={r.item+' · '+r.unit} key={r.id}><input type="number" min="0" value={components[r.id]||0} onChange={e=>setComponents({...components,[r.id]:Number(e.target.value)})}/></Field>)}<label className="checkFilter"><input type="checkbox" checked={partial} onChange={e=>setPartial(e.target.checked)}/> Allow partial packages</label><ErrorText error={error}/><Button onClick={save}>Create package</Button></Dialog>
}
function DraftDialog({orgId,refresh,onClose}:{orgId:number;refresh:()=>Promise<void>;onClose:()=>void}){
 const [text,setText]=useState(''),[drafts,setDrafts]=useState<{description:string;category:string;quantity:number;unit:string;condition:string;size:string;language:string;age:string}[]>([]),[error,setError]=useState(''),[mode,setMode]=useState('')
 async function interpret(){try{const r=await api<{mode:string;drafts:typeof drafts}>('/interpret',{text,mode:'request'});setDrafts(r.drafts);setMode(r.mode);setError('')}catch(e){setError((e as Error).message)}}
 async function publish(){try{
  const date=dateAfter(30)
  await api('/request-drafts/publish',{orgId,drafts:drafts.map(d=>({item:d.description,category:d.category,quantity:d.quantity,unit:d.unit,conditions:d.condition,size:d.size,language:d.language,age:d.age,priority:'Medium',deadline:date,expiry:date,status:'Active'}))})
  await refresh();onClose()
 }catch(e){setError((e as Error).message)}}
 return <Dialog title="Draft material requests" onClose={onClose}><Field label="Describe your needs"><textarea rows={4} value={text} onChange={e=>setText(e.target.value)} placeholder="We need 20 Hindi storybooks and 15 school bags in good condition."/></Field><Button disabled={!text.trim()} onClick={interpret}>Generate editable drafts</Button>
 {drafts.length>0&&<><p className="detailsLine">{mode} · Review all fields before publishing. Default priority is Medium and dates are 30 days ahead.</p>{drafts.map((d,i)=><div className="itemEditor" key={i}>{(['description','category','quantity','unit','condition','size','language','age'] as const).map(k=><Field key={k} label={k}><input type={k==='quantity'?'number':'text'} value={d[k]??''} onChange={e=>setDrafts(drafts.map((v,j)=>i===j?{...v,[k]:k==='quantity'?Number(e.target.value):e.target.value}:v))}/></Field>)}</div>)}<Button onClick={publish}>Confirm and publish drafts</Button></>}
 <ErrorText error={error}/></Dialog>
}
function EventEditor({event,orgId,organizations,refresh,onClose}:{event?:Event;orgId:number;organizations:Org[];refresh:()=>Promise<void>;onClose:()=>void}){
 const [form,setForm]=useState<Partial<Event>>(event||{org_id:orgId,category:'other',name:'',date:today(),time:'10:00–12:00',location:'',items:'',restrictions:'',instructions:'',status:'Draft'}),[error,setError]=useState('')
 async function save(){try{await api(event?'/events/'+event.id+'/edit':'/events',form);await refresh();onClose()}catch(e){setError((e as Error).message)}}
 return <Dialog title={event?'Edit drive':'Create drive'} onClose={onClose}>{(['name','date','time','location','items','restrictions','instructions'] as const).map(k=><Field key={k} label={k}><input type={k==='date'?'date':'text'} value={form[k]||''} onChange={e=>setForm({...form,[k]:e.target.value})}/></Field>)}<Field label="Organizer"><select value={form.org_id} onChange={e=>setForm({...form,org_id:Number(e.target.value)})}>{organizations.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></Field><Field label="Item category"><select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{Object.entries(driveCategories).map(([k,v])=><option key={k} value={k}>{tr(v)}</option>)}</select></Field><Field label="Publication status"><select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}>{['Draft','Published','Cancelled'].map(s=><option key={s}>{s}</option>)}</select></Field><ErrorText error={error}/><Button onClick={save}>Save drive</Button></Dialog>
}
export function Admin({state,refresh}:Props){
 const [error,setError]=useState(''),[note,setNote]=useState(''),[review,setReview]=useState<{type:string;id:number;name:string}|null>(null),[reset,setReset]=useState(false),[confirm,setConfirm]=useState(''),[event,setEvent]=useState<Event|true|null>(null),[msg,setMsg]=useState('')
 async function act(path:string,body:unknown){try{await api(path,body);await refresh();setMsg('Demo changes saved.');setError('');return true}catch(e){setError((e as Error).message);return false}}
 return <Page eyebrow="ADMINISTRATIVE WORKSPACE · DEMO" title="Admin Demo" desc="Review fictional applications, listings, reports and community drives.">
 <Notice>Reviews record coordinator decisions only. KindBridge does not independently verify real organizations.</Notice><ErrorText error={error}/>{msg&&<p role="status" className="notice">{msg}</p>}
 {(['applications','reports'] as const).map(type=><section key={type}><h2 className="spaced">{type==='applications'?'Organization applications':'Listing reports'}</h2>{state[type].map(r=><div className="panel pad" key={r.id}><div className="sectionHead"><h3>{r.name||state.organizations.find(o=>o.id===r.org_id)?.name}</h3><Status>{r.status}</Status></div><p>{r.locality||r.reason}</p>{r.review_note&&<p className="detailsLine">Review note · {r.review_note}</p>}{r.status==='Pending'&&<Button variant="secondary" onClick={()=>{setReview({type,id:r.id,name:r.name||r.reason||''});setNote('')}}>Record review</Button>}</div>)}</section>)}
 <h2 className="spaced">Listing publication</h2>{state.organizations.map(o=><div className="panel pad" key={o.id}><div className="sectionHead"><div><h3>{o.name}</h3><p className="detailsLine">{o.review}</p></div><Button variant="secondary" onClick={()=>void act('/listings/'+o.id,{published:o.review==='Unpublished'})}>{o.review==='Unpublished'?'Publish listing':'Unpublish listing'}</Button></div></div>)}
 <div className="sectionHead spaced"><h2>Drive management</h2><Button onClick={()=>setEvent(true)}>Create drive</Button></div>{state.events.map(e=><div className="panel pad" key={e.id}><div className="sectionHead"><h3>{e.name}</h3><Status>{e.status}</Status></div><Button variant="secondary" onClick={()=>setEvent(e)}>Edit drive</Button></div>)}
 <div className="panel pad spaced"><h2>Reset demo data</h2><p className="sub">Restore the fictional seed records and remove all demo changes.</p><Button variant="danger" onClick={()=>{setReset(true);setConfirm('')}}>Reset demo</Button></div>
 {review&&<Dialog title="Record review" onClose={()=>setReview(null)}><p>{review.name}</p><Field label="What was reviewed?"><textarea value={note} onChange={e=>setNote(e.target.value)}/></Field><div className="inline">{['Reviewed','Declined'].map(status=><Button key={status} disabled={!note.trim()} onClick={async()=>{if(await act('/admin/'+review.type+'/'+review.id,{status,note}))setReview(null)}}>{status}</Button>)}</div><ErrorText error={error}/></Dialog>}
 {reset&&<Dialog title="Confirm demo reset" onClose={()=>setReset(false)}><p>This permanently removes all simulated offers and edits from this demo database.</p><Field label="Type RESET DEMO to confirm"><input value={confirm} onChange={e=>setConfirm(e.target.value)}/></Field><Button variant="danger" disabled={confirm!=='RESET DEMO'} onClick={async()=>{if(await act('/reset',{confirm}))setReset(false)}}>Confirm reset</Button><ErrorText error={error}/></Dialog>}
 {event&&<EventEditor event={event===true?undefined:event} orgId={state.organizations[0].id} organizations={state.organizations} refresh={refresh} onClose={()=>setEvent(null)}/>}
 </Page>
}
export function Guide({state}:Props){
 const latest=state.offers.find(o=>o.donor_id==='demo-donor'&&o.org_id===1)
 const steps=[
  ['Open Explore Nearby','Browse fictional organizations and their current needs.','#explore'],
  ['Open a care organization','Visit Sakshi Children’s Home and review its priority requests.','#org/1'],
  ['Enter mixed inventory','Open Match my items and choose Use example.','#donate'],
  ['Review extracted items','Choose Interpret items and review each condition, quantity and language.','#donate'],
  ['Find compatible recommendations','Choose Find compatible needs to see the ranked matches.','#donate'],
  ['Submit an offer','Keep the suggested allocations or edit them, then submit simulated offers.','#donate'],
  ['Open the organization workspace','Select Sakshi Children’s Home in the coordinator workspace.','#portal'],
  ['Approve the offer','Review the submitted items and approve to reserve their quantities.','#portal'],
  ['Schedule a handover','Choose an available method and a date within the offer period.','#portal'],
  ['Confirm simulated receipt','Record the quantities actually received. Partial receipts are supported.','#portal'],
  ['Review updated needs and giving','Check the organization’s available quantities and your confirmed giving timeline.','#giving']
 ]
 return <Page eyebrow="FICTIONAL DEMO WALKTHROUGH" title="Guided demo" desc="Follow the complete donor-to-coordinator journey. Keep the Match my items tab open while completing its review and submission steps.">
 <Notice>All records and handovers in this walkthrough are simulated. {latest?'Latest care offer #'+latest.id+' · '+latest.status:'No care offer submitted yet.'}</Notice>
 <div className="narrow">{steps.map(([title,desc,href],i)=><div className="panel pad guideStep" key={title}><span className="stepNumber">{i+1}</span><div><h3>{title}</h3><p className="sub"><Localized text={desc}/></p><a className="textButton" href={href}>{i===10?'Open giving history':'Open workspace'} <ArrowRight size={15}/></a></div></div>)}
 <Button variant="secondary" onClick={()=>go('org/1')}>Check updated organization needs <ArrowRight size={16}/></Button></div></Page>
}
