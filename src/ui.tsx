import {Localized,tr} from './i18n'
import {Children,useEffect, useRef, type ReactNode, type ButtonHTMLAttributes} from 'react'
import {X, CheckCircle2, Circle, AlertCircle} from 'lucide-react'
export function Button({children,variant='primary',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'secondary'|'ghost'|'danger'}){return <button className={'btn '+variant} {...props}>{Children.map(children,c=>typeof c==='string'&&c.trim()?<Localized text={c.trim()}/>:c)}</button>}
export function Field({label,children,hint}:{label:string;children:ReactNode;hint?:string}){return <label className="field"><span><Localized text={label}/></span>{children}{hint&&<small>{hint}</small>}</label>}
export function Status({children}:{children:string}){const good=['Accepting','Received','Approved','Published','Active','Demo reviewed'].includes(children), bad=['Declined','Cancelled','Expired','Closed','Paused'].includes(children);return <span className={'status '+(good?'good':bad?'muted':'pending')}>{good?<CheckCircle2 size={13}/>:bad?<AlertCircle size={13}/>:<Circle size={10}/>} {tr(children)}</span>}
export function Dialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const dialog=useRef<HTMLElement>(null),close=useRef(onClose)
 close.current=onClose
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null
  const focusable=()=>Array.from(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]')||[])
  focusable()[0]?.focus()
  const handler=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){close.current();return}
   if(e.key==='Tab'){const elements=focusable(),first=elements[0],last=elements[elements.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus()}}
  }
  document.addEventListener('keydown',handler)
  return()=>{document.removeEventListener('keydown',handler);previous?.focus()}
 },[])
 return <div className="overlay" onMouseDown={onClose}><section ref={dialog} role="dialog" aria-modal="true" aria-label={tr(title)} className="dialog" onMouseDown={e=>e.stopPropagation()}><div className="sectionHead"><h2>{tr(title)}</h2><Button variant="ghost" onClick={onClose} aria-label={tr("Close dialog")}><X size={20}/></Button></div>{children}</section></div>
}
export function Empty({title,children}:{title:string;children:ReactNode}){return <div className="empty"><h3>{tr(title)}</h3><p>{children}</p></div>}
export async function api<T=unknown>(path:string,body?:unknown,method='POST'):Promise<T>{
 const res=await fetch('/api'+path,body===undefined?undefined:{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const data=await res.json();if(!res.ok)throw Error(data.error||'Something went wrong.');return data
}
export const formatDate=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})
export const dateAfter=(days=0)=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+days*86400000))
export const today=()=>dateAfter()
export function km(a:{lat:number;lng:number},b:{lat:number;lng:number}){const r=(n:number)=>n*Math.PI/180;const h=Math.sin(r(b.lat-a.lat)/2)**2+Math.cos(r(a.lat))*Math.cos(r(b.lat))*Math.sin(r(b.lng-a.lng)/2)**2;return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h))}
