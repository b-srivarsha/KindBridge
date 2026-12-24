import {validateInventory,Problem} from './engine.mjs'
const rules=[
 [/\b(?:story\s*books?|books?)\b/i,'books'],
 [/\b(?:school\s*bags?|backpacks?|bags?)\b/i,'bags'],
 [/\b(?:notebooks?|pencil\s*boxes?)\b/i,'stationery'],
 [/\b(?:sweaters?|socks?)\b/i,'clothing'],
 [/\bblankets?\b/i,'bedding'],
 [/\b(?:newspapers?|office\s*paper)\b/i,'paper']
]
export function localParse(text){
 return text.split(/,|\band\b|\n/i).map(s=>s.trim()).filter(Boolean).map((s,i)=>{
  const rule=rules.find(([re])=>re.test(s)),q=s.match(/\b(\d+)\b/),lang=s.match(/\b(Hindi|Telugu|English)\b/i),size=s.match(/\b(Adult|Child)\b/i),condition=s.match(/\b(Like new|Good|New|Dry)\b/i),age=s.match(/\bages?\s+(\d+\s*[-–]\s*\d+)\b/i)
  const canonical=rule?.[0].exec(s)?.[0].replace(/story\s*books/i,'storybooks').replace(/school\s*bags/i,'school bags').replace(/pencil\s*boxes/i,'pencil boxes')
  let description=canonical?canonical.toLowerCase():s
  if(lang&&rule?.[1]==='books')description=lang[1][0].toUpperCase()+lang[1].slice(1).toLowerCase()+' '+description
  else if(size&&/sweaters?/i.test(description))description=(size[1].toLowerCase()==='adult'?'Adult':'Child')+' '+description
  else if(/\bold\s+newspapers?\b/i.test(s))description='Old '+description
  else if(description)description=description[0].toUpperCase()+description.slice(1)
  const unit=/\bkg\b/i.test(s)?'kg':/\bpairs?\b/i.test(s)?'pairs':rule&&q?'pieces':''
  const conditionValue=condition?condition[1][0].toUpperCase()+condition[1].slice(1).toLowerCase():''
  return {id:String(i),description,category:rule?.[1]||'other',quantity:q?Number(q[1]):null,unit,condition:conditionValue,size:size?size[1][0].toUpperCase()+size[1].slice(1).toLowerCase():'',language:lang?lang[1][0].toUpperCase()+lang[1].slice(1).toLowerCase():'',age:age?age[1].replace(/\s/g,''):'',missing:[...(!q?['quantity']:[]),...(!unit?['unit']:[]),...(!conditionValue?['condition']:[]),...(!rule?['category']:[])]}
 })
}
export function validateProviderOutput(raw,mode='inventory'){
 const arr=raw?.[mode==='request'?'drafts':'items']
 if(!Array.isArray(arr)||!arr.length||arr.length>100||arr.some(i=>!i||typeof i.description!=='string'||!i.description.trim()||!['books','bags','stationery','clothing','bedding','paper','other'].includes(i.category)||!['','pieces','pairs','kg'].includes(i.unit)||!(i.quantity===null||(Number.isSafeInteger(i.quantity)&&i.quantity>0&&i.quantity<=100000))||['condition','size','language','age'].some(k=>i[k]!=null&&typeof i[k]!=='string'))) throw new Error('Invalid provider output')
 return arr.map((i,n)=>({...i,id:String(n),condition:i.condition||'',size:i.size||'',language:i.language||'',age:i.age||'',missing:[...(!i.quantity?['quantity']:[]),...(!i.unit?['unit']:[]),...(!i.condition?['condition']:[])]}))
}
export const aiConfigured=()=>Boolean(process.env.AI_API_KEY&&process.env.AI_MODEL)
export async function interpret(text,mode='inventory'){
 if(typeof text!=='string'||!text.trim()||text.length>5000) throw new Problem('Enter up to 5,000 characters.')
 if(!aiConfigured()){
  const items=localParse(text)
  return mode==='request'?{mode:'local parser',drafts:items.filter(i=>i.quantity&&i.category!=='other').filter(i=>!/(cannot|can.t|not accept|do not|don.t|no )/i.test(text.split(/,|\band\b|\n/i)[Number(i.id)]||'')).map(i=>({...i,conditions:i.condition}))}:{mode:'local parser',items}
 }
 const prompt=mode==='request'?'Extract requested physical goods as editable drafts. Exclude items explicitly not accepted. Return JSON {"drafts":[{"description":"","category":"","quantity":1,"unit":"","condition":"","size":"","language":"","age":""}]}.':'Extract physical goods inventory. Return JSON {"items":[{"id":"0","description":"","category":"","quantity":null,"unit":"","condition":"","size":"","language":"","age":""}]}.'
 try{
  const res=await fetch((process.env.AI_BASE_URL||'https://api.openai.com/v1').replace(/\/$/,'')+'/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.AI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.AI_MODEL,response_format:{type:'json_object'},messages:[{role:'system',content:prompt+' Categories: books, bags, stationery, clothing, bedding, paper, other. Units: pieces, pairs, kg. Use empty strings or null for unknown details. Never invent information.'},{role:'user',content:text}]}),signal:AbortSignal.timeout(20000)})
  if(!res.ok) throw Error('provider')
  const raw=JSON.parse((await res.json()).choices[0].message.content)
  const arr=validateProviderOutput(raw,mode)
  return {mode:'live AI',[mode==='request'?'drafts':'items']:arr}
 }catch{throw new Problem('The AI provider could not return a valid response. Try again or enter items manually.',502)}
}
