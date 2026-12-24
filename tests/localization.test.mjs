import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
test('discovery and drive categories have Hindi and Telugu labels',async()=>{
 const common=JSON.parse(await readFile(new URL('../src/locales/common.json',import.meta.url),'utf8'))
 for(const key of ['Children’s care','Elderly care','NGOs','Learning centres','Recycling partners','Clothing','Books','School supplies','Paper recycling','Other']){
  assert.match(common[key]?.[0]||'',/[\u0900-\u097f]/,key+' Hindi')
  assert.match(common[key]?.[1]||'',/[\u0c00-\u0c7f]/,key+' Telugu')
 }
})
