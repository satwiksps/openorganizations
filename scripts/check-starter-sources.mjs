import {readFile,writeFile,mkdir} from 'node:fs/promises'
const file='data/starter-kits.json',data=JSON.parse(await readFile(file,'utf8'))
await mkdir('.reference/starter-sources',{recursive:true})
let cursor=0
await Promise.all(Array.from({length:5},async()=>{while(cursor<data.projects.length){
 const p=data.projects[cursor++],sources=[]
 for(const [label,url] of [['Official contributor guide',p.guide],['Project README',`https://raw.githubusercontent.com/${p.repository}/HEAD/README.md`],...p.sources.filter(s=>!['Official contributor guide','Project README'].includes(s.label)).map(s=>[s.label,s.url])]){
  try{const r=await fetch(url,{signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error(`HTTP ${r.status}`);const body=await r.text();sources.push({label,url:label==='Project README'?`https://github.com/${p.repository}/blob/HEAD/README.md`:url,checkedAt:new Date().toISOString().slice(0,10)});await writeFile(`.reference/starter-sources/${p.id}-${label.includes('README')?'readme':'guide'}.txt`,body)}catch(e){console.warn(`${p.id}: ${label}: ${e.message}`)}
 }
 p.sources=sources;console.log(`${p.id}: ${sources.length} sources checked`)
}}))
await writeFile(file,JSON.stringify(data,null,2)+'\n')
