import {readFile,writeFile} from 'node:fs/promises'
const {projects}=JSON.parse(await readFile('data/starter-kits.json','utf8'))
let cursor=0
await Promise.all(Array.from({length:5},async()=>{while(cursor<projects.length){
 const p=projects[cursor++];const r=await fetch(`https://raw.githubusercontent.com/${p.repository}/HEAD/CONTRIBUTING.md`,{signal:AbortSignal.timeout(15000)})
 if(r.ok)await writeFile(`.reference/starter-sources/${p.id}-contributing.txt`,await r.text())
 for(const source of p.sources.filter(s=>['Development environment','Testing / workflow'].includes(s.label))){try{const r=await fetch(source.url,{signal:AbortSignal.timeout(15000)});if(r.ok)await writeFile(`.reference/starter-sources/${p.id}-${source.label.startsWith('Development')?'setup':'testing'}.txt`,await r.text())}catch{}}
}}))
