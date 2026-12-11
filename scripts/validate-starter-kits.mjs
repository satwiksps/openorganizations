import {readFile} from 'node:fs/promises'
import {safeLink} from '../src/lib/journey.mjs'
import {repositoryName} from '../src/lib/github-live.mjs'
import {validateReview} from './starter-review.mjs'
const {projects}=JSON.parse(await readFile('data/starter-kits.json','utf8')), {organizations}=JSON.parse(await readFile('data/directory.json','utf8'))
const ids=new Set()
for(const p of projects){
 if(ids.has(p.id)||!/^[a-z0-9-]+$/.test(p.id))throw new Error(`Duplicate/invalid starter id: ${p.id}`);ids.add(p.id)
 if(!repositoryName(p.repository)||!organizations.some(o=>o.slug===p.organizationSlug))throw new Error(`${p.id}: invalid repository or organization`)
 for(const field of ['name','summary','prerequisites','firstTask','guide','platformNote','commonBlocker'])if(!p[field])throw new Error(`${p.id}: missing ${field}`)
 if(!p.sources.length||!p.sources.some(s=>s.url===p.guide))throw new Error(`${p.id}: guide must have a checked source`)
 for(const url of [p.guide,...p.sources.map(s=>s.url),...p.codeAreas.map(s=>s.url),...p.setup.map(s=>s.url),...(p.paths||[]).map(s=>s.url),...(p.testCommand?[p.testCommand.sourceUrl]:[])])if(!safeLink(url))throw new Error(`${p.id}: invalid URL`)
 if(p.setup.length<3||!p.codeAreas.length||!p.skills.length||!p.types.length)throw new Error(`${p.id}: incomplete starting path`)
 for(const s of p.sources)if(!/^\d{4}-\d{2}-\d{2}$/.test(s.checkedAt))throw new Error(`${p.id}: source date missing`)
 validateReview(p)
}
const {examples}=JSON.parse(await readFile('data/contribution-examples.json','utf8'))
for(const e of examples)if(!ids.has(e.projectId)||!safeLink(e.url)||!e.mergedAt||!e.checkedAt)throw new Error(`Invalid contribution example: ${e.id}`)
console.log(`Validated ${projects.length} editorial starter kits and ${examples.length} sourced contribution examples.`)
