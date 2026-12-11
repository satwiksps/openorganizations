import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { retainMissingSource } from './snapshot-fallback.mjs'
import { contributorTip, githubRepository, activityRepositories, normalizeCommitActivity } from '../src/lib/contributor-guide.mjs'
import { usableLogo, wordmark } from '../src/lib/logo.mjs'
import { ownershipPeople } from '../src/lib/ownership.mjs'

test('ownership aliases expand to people instead of invented GitHub accounts', () => {
  const people=ownershipPeople({approvers:['sig-chairs','Alice'],reviewers:['Bob','loop']},{'sig-chairs':['Alice','Bob'],loop:['loop']})
  assert.deepEqual(people.map(p=>p.name),['@Alice','@Bob'])
  assert.ok(people.every(p=>p.role==='Repository approver'))
  assert.ok(people.every(p=>!p.url.includes('sig-chairs')))
})

test('repository activity excludes hosting pages, archived repositories and duplicates', () => {
  assert.equal(githubRepository('https://github.com/orgs/example/repositories'), null)
  assert.equal(githubRepository('javascript:alert(1)'), null)
  assert.equal(githubRepository('https://github.com/numpy/numpy.git'), 'numpy/numpy')
  assert.deepEqual(activityRepositories({ websiteIsSource: true, website:'https://github.com/cncf/mentoring',resources:{repositories:[{url:'https://github.com/numpy/numpy'},{url:'https://github.com/NumPy/NumPy'},{url:'https://github.com/old/repo',archived:true}]}}), [{repository:'numpy/numpy',url:'https://github.com/numpy/numpy'}])
})
test('activity validates daily values and derives totals without inventing missing data', () => {
  assert.deepEqual(normalizeCommitActivity([{week:1700000000,days:[0,1,2,3,4,5,6],total:999}])[0].total,21)
  for(const data of [[],{},[{week:0,days:[1]}],[{week:0,days:[0,0,0,0,0,0,-1]}]]) assert.throws(()=>normalizeCommitActivity(data))
})
test('wordmarks use the first word, deterministic colors and reject generic GitHub logos', () => {
  assert.equal(wordmark('Open Source Community').word,'Open')
  assert.deepEqual(wordmark('Open Source Community'),wordmark('Open Source Community'))
  assert.ok(new Set(['Alpha','Beta','Gamma','Delta'].map(name=>wordmark(name).color)).size>1)
  assert.equal(usableLogo({logoUrl:'https://github.com/favicon.ico'}),'')
  assert.equal(usableLogo({localLogo:'/logos/real.webp'}),'/logos/real.webp')
  assert.match(contributorTip({name:'Vision',topics:['computer vision'],technologies:['C++']}),/computer vision/)
  assert.doesNotMatch(contributorTip({name:'Unknown'}),/undefined|guarantee|beginner-friendly/)
})
test('missing upstream retains validated history unchanged; other errors remain fatal', async () => {
  const base=resolve(tmpdir()),root=await mkdtemp(join(base,'oo-fallback-test-')),path=join(root,'sob.json')
  try {
    const bytes=await readFile('data/sob.json')
    await writeFile(path,bytes)
    const warnings=[]
    await retainMissingSource({status:404},path,{enabled:true,warn:message=>warnings.push(message)})
    assert.deepEqual(await readFile(path),bytes)
    assert.match(warnings[0],/NOT been updated/)
    await assert.rejects(retainMissingSource(new Error('bad data'),path,{enabled:true}))
    await assert.rejects(retainMissingSource({status:500},path,{enabled:true}))
    await assert.rejects(retainMissingSource({status:404},path))
    await writeFile(path,'{}')
    await assert.rejects(retainMissingSource({status:404},path,{enabled:true}))
  } finally {
    if(!root.startsWith(base+sep)||!root.split(sep).at(-1).startsWith('oo-fallback-test-'))throw new Error('Unsafe test cleanup')
    await rm(root,{recursive:true,force:true})
  }
})
