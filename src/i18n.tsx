import base from './locales/phrases.json'
import workflow from './locales/workflow.json'
import common from './locales/common.json'
const phrases:Record<string,string[]>={...base,...workflow,...common}
type Lang='en'|'hi'|'te'
let primary:Lang='en',secondary:Lang|''=''
export function setLanguages(p:Lang,s:Lang|''){primary=p;secondary=s}
export function tr(s:string,lang:Lang=primary){const pair=(phrases as Record<string,string[]>)[s];return !pair||lang==='en'?s:pair[lang==='hi'?0:1]||s}
export function Localized({text}:{text:string}){return <>{tr(text)}{secondary&&secondary!==primary&&phrases[text]&&<small lang={secondary} className="bilingual">{tr(text,secondary)}</small>}</>}
