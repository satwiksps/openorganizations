import test from 'node:test'
import assert from 'node:assert/strict'
import {EMPTY_WORKSPACE,normalizeWorkspace,updateWorkspace,safeLink,rankProjects} from './journey.mjs'
import {normalizeIssues,filterIssues,githubRequest} from './github-live.mjs'
test('saving and issue bookmarking preserve existing notes and deduplicate links',()=>{
 let state=updateWorkspace(EMPTY_WORKSPACE,{type:'save',id:'etcd',name:'etcd'})
 state=updateWorkspace(state,{type:'edit',id:'etcd',patch:{notes:'Ran baseline tests',stage:'Investigating'}})
 state=updateWorkspace(state,{type:'saveIssue',id:'etcd',name:'etcd',url:'https://github.com/etcd-io/etcd/issues/1'})
 state=updateWorkspace(state,{type:'saveIssue',id:'etcd',name:'etcd',url:'https://github.com/etcd-io/etcd/issues/1'})
 assert.equal(state.projects.etcd.notes,'Ran baseline tests');assert.equal(state.projects.etcd.stage,'Investigating');assert.equal(state.projects.etcd.links.length,1)
 assert.equal(Object.keys(updateWorkspace(state,{type:'remove',id:'etcd'}).projects).length,0)
})
test('workspace imports reject unsupported versions, dangerous identities and oversized collections',()=>{
 assert.throws(()=>normalizeWorkspace({version:2,projects:{}}))
 assert.throws(()=>normalizeWorkspace({version:1,projects:JSON.parse('{"__proto__":{"name":"bad"}}')}))
 assert.throws(()=>normalizeWorkspace({version:1,projects:Object.fromEntries(Array.from({length:101},(_,i)=>[`p${i}`,{name:'p'}]))}))
})
test('issue saves reject a full link collection instead of silently dropping the new link',()=>{
 const state=normalizeWorkspace({version:1,projects:{demo:{name:'Demo',links:Array.from({length:20},(_,i)=>`https://example.org/${i}`)}}})
 assert.throws(()=>updateWorkspace(state,{type:'saveIssue',id:'demo',name:'Demo',url:'https://example.org/new'}),/20 links/)
 assert.equal(updateWorkspace(state,{type:'saveIssue',id:'demo',name:'Demo',url:'https://example.org/0'}).projects.demo.links.length,20)
 assert.equal(updateWorkspace(EMPTY_WORKSPACE,{type:'save',id:'constructor',name:'Constructor'}).projects.constructor.name,'Constructor')
})
test('workspace sanitizes imported URLs, stages, duplicates and excessive text',()=>{
 const p=normalizeWorkspace({version:1,projects:{test:{name:'Test',stage:'nonsense',notes:'a'.repeat(9000),links:['javascript:alert(1)','https://user:secret@example.com','https://example.com','https://example.com']}},lessons:['one','one',1]} )
 assert.equal(p.projects.test.notes.length,8000);assert.deepEqual(p.projects.test.links,['https://example.com/']);assert.equal(p.projects.test.stage,'Shortlisted');assert.deepEqual(p.lessons,['one']);assert.equal(safeLink('http://example.com'),'')
})
test('matching explains actual matches and flags unknown platforms without inventing support',()=>{
 const project={id:'a',name:'A',summary:'Graphs',skills:['Python'],topics:['Graphs'],types:['Code'],platforms:['Linux'],prerequisites:'Arrays',intermediate:{title:'Trace a request'}}
 const [match]=rankProjects([project],{skills:'python',os:'Windows'})
 assert.ok(match.reasons.includes('Skills: python'));assert.ok(match.caveats.some(c=>c.includes('Windows')))
 assert.equal(rankProjects([project],{skills:'Rust'}).length,0);assert.equal(rankProjects([project],{type:'Translation'}).length,0)
 assert.equal(rankProjects([project],{level:'beginner'}).length,1);assert.equal(rankProjects([project],{skills:'Rust',level:'intermediate'}).length,0)
})
test('issue normalization excludes PRs and closed issues, preserving labels and assignees',()=>{
 const issues=normalizeIssues([{number:1,state:'open',title:'Fix docs',labels:[{name:'documentation'}],assignees:[{login:'person'}]},{number:2,state:'open',title:'PR',pull_request:{}},{number:3,state:'closed',title:'Done'}])
 assert.equal(issues.length,1);assert.equal(filterIssues(issues,{unassigned:true}).length,0);assert.equal(filterIssues(issues,{type:'doc'}).length,1);assert.throws(()=>normalizeIssues({message:'bad'}))
})
test('GitHub requests honor cache age, bypass refresh and handle unavailable storage',async()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};let calls=0
 const fetcher=async()=>{calls++;return {ok:true,json:async()=>({name:'example'})}}
 await githubRequest('/repos/a/b',{storage,fetcher});await githubRequest('/repos/a/b',{storage,fetcher});assert.equal(calls,1)
 await githubRequest('/repos/a/b',{storage,fetcher,force:true});assert.equal(calls,2)
 await githubRequest('/repos/a/b',{storage:{getItem(){throw Error()},setItem(){throw Error()}},fetcher});assert.equal(calls,3)
 await githubRequest('/repos/a/b',{storage,fetcher,now:Date.now()+700000});assert.equal(calls,4)
})
test('GitHub errors distinguish rate limits and missing resources; invalid paths never fetch',async()=>{
 for(const status of [403,429])await assert.rejects(githubRequest('/repos/a/b',{storage:null,fetcher:async()=>({status,ok:false})}),/limiting requests/)
 await assert.rejects(githubRequest('/repos/a/b',{storage:null,fetcher:async()=>({status:404,ok:false})}),e=>e.status===404)
 await assert.rejects(githubRequest('/users/private',{fetcher:()=>{throw Error('must not call')}}),/Invalid repository/)
 const c=new AbortController();c.abort();await assert.rejects(githubRequest('/repos/a/b',{signal:c.signal,storage:null}),e=>e.name==='AbortError')
})
