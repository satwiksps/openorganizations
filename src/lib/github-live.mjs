export function repositoryName(value) { return typeof value==='string'&&/^[\w.-]+\/[\w.-]+$/.test(value)&&!value.split('/').some(p=>p==='.'||p==='..')?value:'' }
export function normalizeIssues(items) {
 if(!Array.isArray(items))throw new Error('GitHub returned an unexpected issue response.')
 return items.filter(i=>!i.pull_request&&i.state==='open'&&Number.isSafeInteger(i.number)&&typeof i.title==='string').map(i=>({number:i.number,title:i.title,body:typeof i.body==='string'?i.body.slice(0,12000):'',updatedAt:i.updated_at,comments:i.comments||0,labels:(i.labels||[]).map(l=>typeof l==='string'?l:l.name).filter(Boolean),assignees:(i.assignees||[]).map(a=>a.login).filter(Boolean)}))
}
export function filterIssues(items,{query='',unassigned=false,type=''}) {
 return items.filter(i=>(!unassigned||!i.assignees.length)&&(!query||`${i.title} ${i.labels.join(' ')}`.toLowerCase().includes(query.toLowerCase()))&&(!type||i.labels.some(l=>l.toLowerCase().includes(type.toLowerCase()))))
}
export async function githubRequest(path,{signal,force=false,fetcher=fetch,storage=typeof sessionStorage==='undefined'?null:sessionStorage,now=Date.now()}={}) {
 if(!/^\/repos\/[\w.-]+\/[\w.-]+(?:[/?]|$)/.test(path))throw new Error('Invalid repository request.')
 const key=`oo-github:${path}`
 if(!force)try {const cached=JSON.parse(storage?.getItem(key)||'null');if(cached&&cached.at<=now&&now-cached.at<600000)return {data:cached.data,at:cached.at,cached:true}}catch{}
 const controller=new AbortController(), abort=()=>controller.abort()
 if(signal?.aborted)throw new DOMException('Request cancelled','AbortError')
 signal?.addEventListener('abort',abort,{once:true})
 const timeout=setTimeout(abort,15000)
 try {
  const response=await fetcher(`https://api.github.com${path}`,{signal:controller.signal,headers:{Accept:'application/vnd.github+json'}})
  if(response.status===403||response.status===429)throw new Error('GitHub is limiting requests. Try later or open the repository on GitHub.')
  if(response.status===404){const e=new Error('GitHub could not find this resource. It may be unavailable or have moved.');e.status=404;throw e}
  if(!response.ok)throw new Error(`GitHub could not load this information (HTTP ${response.status}).`)
  const data=await response.json(),at=Date.now()
  try {storage?.setItem(key,JSON.stringify({data,at}))}catch{}
  return {data,at,cached:false}
 } catch(e){if(e.name==='AbortError'&&!signal?.aborted)throw new Error('GitHub took too long to respond. Please try again.');throw e}
 finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort)}
}
