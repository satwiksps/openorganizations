import {writeFile,mkdir} from 'node:fs/promises'
await mkdir('.reference',{recursive:true})
const examples=[]
for(const repo of ['networkx/networkx','pandas-dev/pandas','jupyterlab/jupyterlab']){
 const get=async path=>{const r=await fetch(`https://api.github.com/repos/${repo}${path}`,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(15000)});if(!r.ok)throw new Error(`${r.status}: ${repo}${path}`);return r.json()}
 try {
  const recent=await get('/pulls?state=closed&sort=updated&direction=desc&per_page=30')
  for(const p of recent.filter(p=>p.merged_at&&/doc|test|fix/i.test(p.title)).slice(0,6)){
   const detail=await get(`/pulls/${p.number}`)
   if(detail.additions+detail.deletions>180||detail.changed_files>5)continue
   const files=await get(`/pulls/${p.number}/files`),reviews=await get(`/pulls/${p.number}/reviews`)
   examples.push({repository:repo,number:p.number,title:p.title,url:p.html_url,mergedAt:p.merged_at,body:p.body,additions:detail.additions,deletions:detail.deletions,files:files.map(f=>({path:f.filename,patch:f.patch,url:f.blob_url})),reviews:reviews.map(r=>({state:r.state,body:r.body,url:r.html_url}))});break
  }
 }catch(e){console.warn(e.message)}
}
await writeFile('.reference/contribution-example-evidence.json',JSON.stringify(examples,null,2)+'\n')
console.log(`Collected ${examples.length} merged contribution examples for editorial review.`)
