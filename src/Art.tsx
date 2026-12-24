import {useId,type CSSProperties} from 'react'
const ink='#31564e', teal='#176B62', gold='#F7BC52', clay='#E78D72', leaf='#80a98b', cream='#FFFAF2'
export function Logo({small=false}:{small?:boolean}) {
 return <span className={'brand '+(small?'small':'')}><svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill={teal}/><g fill="none" stroke="#fffaf2" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d="M7 32h34M9 29c5-9 12-13 15-13s10 4 15 13M12 32v5m24-5v5M17 27v5m14-5v5"/><path d="m18 12 6-3 6 3v7l-6 3-6-3z" fill={gold} stroke={gold}/><path d="m18 12 6 3 6-3m-6 3v7" stroke={teal}/></g></svg><span>Kind<span className="brandBridge">Bridge</span></span></span>
}
function Parcel({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m0 13 24-12 26 12-25 13z" fill="#f6cc79"/><path d="M0 13v25l25 14V26z" fill="#e9aa54"/><path d="M25 26v26l25-15V13z" fill="#d99049"/><path d="m10 8 26 13v10l-7 4V24L4 11" fill="#fff0c8" strokeWidth="1.5"/></g>}
function Books({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M3 34h53v11H3q-5-5 0-11" fill={clay}/><path d="M7 36h46v6H7" fill={cream} strokeWidth="1.4"/><path d="M9 22h51v12H9q-5-6 0-12" fill={teal}/><path d="M13 25h44v6H13" fill={cream} strokeWidth="1.4"/><path d="M1 10 48 6l9 5-47 5z" fill={gold}/><path d="M10 16v6l47-5v-6z" fill="#ffe8af"/><path d="M1 10v7l9 5v-6z" fill={gold}/></g>}
function Plant({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M18 46V14m0 21L8 23m10 5 11-13" fill="none"/><path d="M17 23C3 23 1 13 2 9c12 0 16 6 15 14z" fill={leaf}/><path d="M19 22C19 10 25 4 35 3c0 12-6 19-16 19z" fill="#9cba86"/><path d="M17 16C9 11 10 4 13 0c8 5 10 10 4 16z" fill="#b1c99c"/><path d="M5 40h27l-4 19H9z" fill={clay}/><path d="M3 39h31v5H3z" fill="#f0a58b"/></g>}
function Building({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){
 const id=useId().replace(/[^a-zA-Z0-9]/g,'')
 return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round">
 <defs><pattern id={id+'tile'} width="12" height="8" patternUnits="userSpaceOnUse"><path d="M0 1q6 8 12 0M0 7h12" fill="none" stroke="#af644e" strokeWidth="1.2"/></pattern><pattern id={id+'jali'} width="8" height="8" patternUnits="userSpaceOnUse"><path d="m0 4 4-4 4 4-4 4z" fill="none" stroke={ink} strokeWidth="1.1"/></pattern></defs>
 <path d="M13 48h144v75H13z" fill="#f7dca5"/><path d="M0 47 32 12h103l35 35z" fill={clay}/><path d="M0 47 32 12h103l35 35z" fill={'url(#'+id+'tile)'}/><path d="M30 12h107" stroke="#ac6049" strokeWidth="4" strokeLinecap="round"/><path d="M2 47h166v7H2z" fill="#d77d61"/>
 <path d="M18 56h134v5H18z" fill="#e7b977"/><path d="M68 122V87a17 17 0 0 1 34 0v35z" fill={teal}/><path d="M85 72v50" stroke="#a8c7ab"/>
 <path d="M22 76h30v29H22z" fill="#f5e8c4"/><path d="M24 78h26v25H24z" fill={'url(#'+id+'jali)'}/><path d="M118 76h30v29h-30z" fill="#f5e8c4"/><path d="M120 78h26v25h-26z" fill={'url(#'+id+'jali)'}/>
 <path d="M13 54h6v68h-6zm138 0h6v68h-6z" fill="#e8b578"/><path d="M6 121h158v6H6zm-5 6h168v6H1z" fill="#e7a66a"/></g>
}
function Kolam(){return <g fill="none" stroke="#bfa675" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M0 8q8-12 16 0t16 0 16 0 16 0M0 8q8 12 16 0t16 0 16 0 16 0"/><path d="m28 8 4-4 4 4-4 4z"/></g>}
function Sweater({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m20 6 10-5q12 12 24 0l11 5 21 28-13 10-11-15v34H22V29L11 44 0 34z" fill={clay}/><path d="M30 1q12 18 24 0M22 55h40M3 30l11 9m56-1 13-9" fill="none"/><path d="M27 47h30m-26 10v6m7-6v6m7-6v6m7-6v6" stroke="#ad614d" strokeWidth="1.4"/></g>}
function Blanket({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m0 23 62-12 29 12-62 15z" fill="#a5bf9e"/><path d="M0 23v12l29 15 62-15V23L29 38z" fill="#79a38a"/><path d="m4 13 58-12 25 11-59 14z" fill="#f4c873"/><path d="M4 13v10l24 14 59-14V12L28 26z" fill="#e6ad55"/><path d="m32 30 48-12m-48 25 48-12" fill="none" strokeWidth="1.3"/></g>}
function Newspapers({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m0 24 63-14 34 15-66 17z" fill="#f4e3bc"/><path d="M0 24v17l31 16 66-17V25L31 42z" fill="#e3c993"/><path d="m3 15 61-14 30 15-64 17z" fill={cream}/><path d="M3 15v9l27 15 64-17v-6L30 33z" fill="#f0d9ad"/><path d="m13 16 23-5m-17 10 22-5m9-6 20-5m-14 10 21-5" fill="none" strokeWidth="1.3"/><path d="m28 8 30 16v18l-5 2V27L23 10z" fill={clay} strokeWidth="1.5"/></g>}
function Bag({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M19 12V7q11-12 22 0v5" fill="none"/><path d="M9 25q0-15 21-15t21 15l4 37q-25 7-50 0z" fill={teal}/><path d="M13 38q17-7 34 0v19q-17 5-34 0z" fill="#a6c4a4"/><path d="M17 42h26m-7-23h8" fill="none"/></g>}
export function HeroArt(){return <svg className="heroArt" viewBox="65 10 370 195" role="img" aria-label="A tiled-roof community building with a verandah, books and parcels">
 <path d="M96 178c-3-59 49-140 147-148 89-7 155 54 169 148z" fill="#f5e6c3"/>
 <Building x={142} y={16} s={1.35}/><Plant x={91} y={109} s={1.15}/><Plant x={378} y={115} s={1.05}/>
 <Books x={132} y={151} s={1.02}/><Parcel x={313} y={150} s={.98}/><Parcel x={273} y={169} s={.65}/>
 <path d="M66 188q179 13 365-2" fill="none" stroke="#c7b38a" strokeWidth="1.7"/><g transform="translate(218 193)"><Kolam/></g></svg>}
export type ArtKind='children'|'elderly'|'ngo'|'learning'|'recycling'
export const artColors:Record<ArtKind,string>={children:'#fdf0d6',elderly:'#fce7e1',ngo:'#e5f2e4',learning:'#e9f2e9',recycling:'#f8efdc'}
export function CardArt({kind,variant=0}:{kind:ArtKind;variant?:number}){
 return <div className="cardArt" style={{'--art-bg':artColors[kind]} as CSSProperties}><svg viewBox="0 0 340 126" aria-hidden="true">
 <path d="M74 110h192" stroke="#a7a88c" strokeWidth="1.5" strokeLinecap="round"/>
 {kind==='children'?<><Building x={113} y={19} s={.67}/><Books x={78} y={75} s={.76}/><Parcel x={221} y={75} s={.67}/></>:
 kind==='elderly'?<><Sweater x={109} y={35} s={.92}/><Blanket x={174} y={65} s={.9}/></>:
 kind==='learning'&&variant%2===0?<><g stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M113 30h112v55H113z" fill="#d4e6cf"/><path d="M120 38h98v39h-98z" fill={teal}/><path d="M131 49h42m-42 9h60m-60 9h33" stroke="#d9e8cb"/><path d="M121 85v24m95-24v24" fill="none"/></g><Books x={75} y={78} s={.7}/><Parcel x={221} y={83} s={.5}/></>:
 kind==='learning'?<><g stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="M112 24h103v85H112z" fill="#e6bb78"/><path d="M119 31h89v70h-89z" fill="#f8e4bd"/><path d="M119 67h89" fill="none"/>{[0,1,2,3,4].map((n)=><path key={n} d={`M${124+n*16} 36h12v29h-12zm0 37h12v26h-12z`} fill={[clay,teal,gold,leaf,clay][n]}/>)}</g><Plant x={222} y={57} s={.85}/></>:
 kind==='recycling'?<><Newspapers x={115} y={47} s={1.08}/><Newspapers x={82} y={78} s={.53}/></>:
 <><Building x={106} y={20} s={.67}/><Plant x={78} y={58} s={.85}/><Parcel x={220} y={76} s={.64}/></>}
 </svg></div>
}
function Notebook({x=0,y=0,s=1}:{x?:number;y?:number;s?:number}){return <g transform={`translate(${x} ${y}) scale(${s})`} stroke={ink} strokeWidth="2" strokeLinejoin="round"><path d="m0 13 40-12 26 13-40 13z" fill={clay}/><path d="M0 13v5l26 15 40-14v-5L26 27z" fill={cream}/><path d="m8 10 26 14m-19-16 26 14m-19-16 26 14" fill="none" strokeWidth="1.3"/><path d="m36 8 15 8-9 3-15-8z" fill="#f6d58c"/></g>}
export type DriveKind='clothing'|'books'|'school'|'paper'
export function driveKind(name:string):DriveKind{const n=name.toLowerCase();return /paper|recycl/.test(n)?'paper':/cloth|winter|wool/.test(n)?'clothing':/school|suppl/.test(n)?'school':'books'}
export function DriveArt({kind}:{kind:DriveKind}){
 const bg={clothing:'#fce7e1',books:'#e9f2e9',school:'#fdf0d6',paper:'#f8efdc'}[kind]
 return <div className="cardArt" style={{'--art-bg':bg} as CSSProperties}><svg viewBox="0 0 340 126" aria-hidden="true"><path d="M73 110h194" stroke="#a7a88c" strokeWidth="1.5" strokeLinecap="round"/>
 {kind==='clothing'?<><Sweater x={104} y={32} s={1.1}/><Blanket x={185} y={67} s={.86}/></>:kind==='school'?<><Bag x={111} y={36} s={1.1}/><Notebook x={174} y={73} s={1.05}/></>:kind==='paper'?<><Newspapers x={109} y={43} s={1.15}/><Newspapers x={83} y={76} s={.56}/></>:<><Books x={118} y={51} s={1.28}/><Plant x={82} y={57} s={.85}/></>}
 </svg></div>
}
export function ReceiptArt(){return <svg className="receiptArt" viewBox="0 0 160 100" role="img" aria-label="A parcel beside a marigold flower">
 <path d="M16 87h128" stroke="#c7b38a" strokeWidth="1.5" strokeLinecap="round"/>
 <Parcel x={38} y={28} s={1.1}/>
 <g stroke={ink} strokeWidth="1.7" strokeLinejoin="round"><path d="M113 83q9-24 4-43" fill="none"/><path d="M118 66q12-17 23-12-4 13-23 12z" fill={leaf}/><path d="M117 72q-15-5-17-17 14 0 17 17z" fill="#a5bd91"/></g>
 <g transform="translate(117 37)" fill={gold} stroke="#ad7130" strokeWidth="1">{Array.from({length:10},(_,i)=><ellipse key={i} cy="-9" rx="4" ry="7" transform={`rotate(${i*36})`}/>)}<circle r="5" fill="#d48a36"/></g></svg>}
