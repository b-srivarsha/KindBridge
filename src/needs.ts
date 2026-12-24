import type {Req} from './types'
export function itemName(s:string){return /^(Hindi|Telugu|English)\b/.test(s)?s:s.charAt(0).toLowerCase()+s.slice(1)}
export function needName(r:Req,quantity=r.quantity-r.received){return r.unit==='pieces'?`${quantity} ${itemName(r.item)}`:`${quantity} ${r.unit} of ${itemName(r.item)}`}
export function conditionsText(s:string){return s.split(',').map((v,i)=>i?v.trim().toLowerCase():v.trim()).join(' or ')}
