import type {ArtKind} from './Art'
export type Category=ArtKind
export interface Org {id:number;name:string;category:Category;locality:string;lat:number;lng:number;description:string;status:string;review:string;updated:string;handover:string;review_details:string|null;coordinator_role:string;response_time:string}
export interface Req {id:number;org_id:number;item:string;category:string;quantity:number;received:number;reserved:number;unit:string;conditions:string;size:string|null;language:string|null;age:string|null;priority:string;deadline:string;expiry:string;status:string}
export interface Item {id:string;description:string;category:string;quantity:number|null;unit:string;condition:string;size:string;language:string;age:string;missing?:string[]}
export interface Match {itemId:string;requestId:number;orgId:number;orgName:string;item:string;unit:string;available:number;quantity:number;distance:number;priority:string;handover:string[];reason:string}
export interface OfferLine {id:number;request_id:number;item:string;quantity:number;received:number;unit:string}
export interface Receipt {id:number;created:string;lines:{id:number;quantity:number}[]}
export interface Activity {status:string;created:string}
export interface CollectionPoint extends Locality {id:number;locality:string;status:string;orgIds:number[]}
export interface RouteStop {id:string;name:string;locality:string;pointId:number|null;method:string;distance:number}
export interface RoutedMatch extends Match {stop:RouteStop}
export interface RoutePlan {strategy:"closest"|"stops"|"priority";allocations:{itemId:string;requestId:number;orgId:number;quantity:number;stopId:string}[];stops:RouteStop[];unallocated:{itemId:string;quantity:number}[]}
export interface Offer {id:number;donor_id:string;org_id:number;status:string;created:string;expires:string;handover:string|null;scheduled:string|null;lines:OfferLine[];collection_point_id:number|null;receipts:Receipt[];activity:Activity[]}
export interface Pack {id:number;org_id:number;name:string;components:string;partial:number}
export interface Event {id:number;category:string;name:string;org_id:number;date:string;time:string;location:string;items:string;restrictions:string;instructions:string;status:string}
export interface Locality {name:string;lat:number;lng:number}
export interface Review {id:number;name?:string;locality?:string;org_id?:number;reason?:string;status:string;review_note?:string}
export interface State {organizations:Org[];requests:Req[];packages:Pack[];events:Event[];offers:Offer[];localities:Locality[];collectionPoints:CollectionPoint[];aiConfigured:boolean;applications:Review[];reports:Review[]}
export const categories:Record<Category,string>={children:"Children’s care",elderly:'Elderly care',ngo:'NGOs',learning:'Learning centres',recycling:'Recycling partners'}
export const itemCategories=['books','bags','stationery','clothing','bedding','paper','other']
export const units=['pieces','pairs','kg']
