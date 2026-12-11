import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { parse } from 'yaml'
import { slugify, atomicWriteJson } from './build-data.mjs'
import { summarizeUmbrella, nameKey } from '../src/lib/enrichment.mjs'
import { githubRepository } from '../src/lib/contributor-guide.mjs'
import { ownershipPeople } from '../src/lib/ownership.mjs'

const directory = JSON.parse(await readFile('data/directory.json', 'utf8'))
const umbrellas = JSON.parse(await readFile('data/umbrellas.json', 'utf8'))
const profiles = {}, checkedAt = new Date().toISOString().slice(0, 10)
const entities = [...directory.organizations]
for (const group of umbrellas.groups) {
  const parent = directory.organizations.find(o => o.slug === group.parentSlug)
  if (parent) for (const child of summarizeUmbrella(parent, group, directory.organizations)) entities.push({ ...child, slug: `${parent.slug}--${slugify(child.name)}`, parentSlug: parent.slug })
}
const response = await fetch('https://raw.githubusercontent.com/cncf/landscape/master/landscape.yml')
if (!response.ok) throw new Error(`CNCF landscape: ${response.status}`)
const landscape = parse(await response.text())
const projects = landscape.landscape.flatMap(c => c.subcategories.flatMap(s => s.items || [])).filter(Boolean)
const apacheResponse = await fetch('https://www.apache.org/logos/res/logos.json')
if(!apacheResponse.ok) throw new Error(`Apache logos: ${apacheResponse.status}`)
const apacheLogos = await apacheResponse.json()
const committeeResponse = await fetch('https://projects.apache.org/json/foundation/committees.json')
if(!committeeResponse.ok) throw new Error(`Apache committees: ${committeeResponse.status}`)
const committees = await committeeResponse.json()
const numfocusResponse = await fetch('https://numfocus.org/sponsored-projects')
if(!numfocusResponse.ok)throw new Error(`NumFOCUS projects: ${numfocusResponse.status}`)
const numfocusHtml=await numfocusResponse.text()
const numfocusProjects=[...numfocusHtml.matchAll(/<div class="search-result-item-inner">([\s\S]*?)<\/h2>/g)].map(([,html])=>({name:html.match(/<h2><a[^>]*>([^<]+)<\/a>/)?.[1],logoUrl:html.match(/<img[^>]*\bsrc="([^"]+)"/)?.[1],sourceUrl:html.match(/<h2><a href="([^"]+)"/)?.[1]})).filter(p=>p.name&&p.logoUrl)
const aliases = { 'cilium-tetragon': 'Tetragon', 'cloud-native-buildpacks': 'Buildpacks', 'cncf-landscape': 'Cloud Native Landscape', 'kube-state-metrics': 'kube-state-metrics' }
for (const entity of entities) {
  const nf=numfocusProjects.find(p=>nameKey(p.name)===nameKey(entity.name))
  if(nf)profiles[entity.slug]={logoUrl:nf.logoUrl,sourceUrl:nf.sourceUrl,checkedAt}
  const project = projects.find(p => nameKey(p.name) === nameKey(aliases[entity.slug] || entity.name))
  if (project?.repo_url && (entity.parentSlug === 'cncf' || entity.participations?.some(p => p.program === 'lfx'))) profiles[entity.slug] = {
    website: project.homepage_url, repository: project.repo_url,
    logoUrl: project.logo ? `https://raw.githubusercontent.com/cncf/landscape/master/hosted_logos/${project.logo}` : '',
    sourceUrl: 'https://github.com/cncf/landscape/blob/master/landscape.yml', checkedAt,
  }
  if (entity.parentSlug === 'the-apache-software-foundation') {
    const id = slugify(entity.name.replace(/^Apache\s+/i, ''))
    // Apache's official logo service uses project IDs. A failed request is never cached as an image.
    const entry=apacheLogos[id]
    const image=entry?.images?.filter(i=>i.format==='png').sort((a,b)=>(b.width||0)-(a.width||0))[0]
    profiles[entity.slug] = { website: entry?.website || entity.website, logoUrl: entry?.has_default ? `https://www.apache.org/logos/res/${id}/default.png` : image ? `https://www.apache.org/logos/res/${image.filename}` : '', sourceUrl: 'https://www.apache.org/logos/', checkedAt }
    const committee = committees.find(c=>c.id===id)
    if(committee) profiles[entity.slug].maintainerSources=[{url:`https://projects.apache.org/committee.html?${id}`,label:`${committee.name} project committee`,note:'Published PMC members; component reviewers may differ',checkedAt,people:Object.entries(committee.roster).map(([handle,person])=>({name:person.name,url:`https://people.apache.org/phonebook.html?uid=${handle}`,role:handle===committee.chair?'PMC chair':'PMC member'}))}]
  }
}

// Reuse the identity of an existing directory entry when an umbrella uses an alias.
const byName = new Map(directory.organizations.flatMap(o=>[o.name,...(o.aliases||[])].map(n=>[nameKey(n),o])))
const nameAliases = {julia:'thejulialanguage',pandas:'pandas',matplotlib:'matplotlib',networkx:'networkx',mlpack:'mlpackascalablecmachinelearninglibrary'}
for(const entity of entities.filter(e=>e.parentSlug)) {
  const linked=byName.get(nameAliases[nameKey(entity.name)] || nameKey(entity.name))
  if(linked && !linked.websiteIsSource) profiles[entity.slug]={...profiles[entity.slug],website:linked.website,logoUrl:profiles[entity.slug]?.logoUrl || linked.logoUrl}
}

// Discover only ownership files from an explicit project repository. Never call
// a frequent contributor or a program mentor a current maintainer by inference.
const repositoryCache=new Map()
async function ownership(repository) {
  for(const file of ['OWNERS','MAINTAINERS.md','MAINTAINERS','.github/CODEOWNERS']) {
    try {
      const r=await fetch(`https://raw.githubusercontent.com/${repository}/HEAD/${file}`,{signal:AbortSignal.timeout(8000)})
      if(!r.ok) continue
      const body=await r.text()
      if(body.length<20 || body.length>300000)continue
      const source={url:`https://github.com/${repository}/blob/HEAD/${file}`,label:`${repository}: ${file}`,note:'Published repository ownership; check area-specific files before contacting reviewers',checkedAt}
      if(file==='OWNERS') {
        try {
          const aliasResponse=await fetch(`https://raw.githubusercontent.com/${repository}/HEAD/OWNERS_ALIASES`,{signal:AbortSignal.timeout(8000)})
          // If the aliases file cannot be checked, keep the source link without claiming identities.
          if(aliasResponse.ok || aliasResponse.status===404) {
            const aliases=aliasResponse.ok?parse(await aliasResponse.text())?.aliases || {}:{}
            source.people=ownershipPeople(parse(body),aliases)
          }
        } catch {}
      }
      return [source]
    } catch {}
  }
  return []
}
let cursor=0
await Promise.all(Array.from({length:10},async()=>{while(cursor<entities.length){
  const entity=entities[cursor++],profile=profiles[entity.slug]||{}
  if(profile.maintainerSources?.length)continue
  const repository=githubRepository(profile.repository || (!entity.websiteIsSource&&!entity.parentSlug?entity.website:''))
  if(!repository)continue
  if(!repositoryCache.has(repository))repositoryCache.set(repository,ownership(repository))
  const sources=await repositoryCache.get(repository)
  if(sources.length)profiles[entity.slug]={...profile,repository:`https://github.com/${repository}`,maintainerSources:sources}
}}))

// Published team/ownership pages, not inferred from contributor rankings.
const rosters = [
  ['numpy', 'https://numpy.org/teams/', 'NumPy teams', 'Published team roles and member profiles'],
  ['scipy', 'https://scipy.org/teams/', 'SciPy teams', 'Published maintainer and contributor roles'],
  ['scikit-learn', 'https://scikit-learn.org/stable/about.html', 'scikit-learn team', 'Published core developers and contributors'],
  ['pandas', 'https://pandas.pydata.org/about/team.html', 'pandas team', 'Published team and governance roles'],
  ['opencv', 'https://github.com/opencv/opencv/blob/4.x/CONTRIBUTING.md', 'OpenCV contribution process', 'Official contribution and review guidance'],
  ['kubernetes', 'https://github.com/kubernetes/kubernetes/blob/master/OWNERS', 'Kubernetes owners', 'Root approvers and reviewers; individual areas have their own OWNERS files'],
  ['prometheus', 'https://prometheus.io/governance/', 'Prometheus governance and team', 'Published governance and maintainer responsibilities'],
  ['the-apache-software-foundation', 'https://projects.apache.org/committees.html', 'Apache project committees', 'Find the committee for the specific Apache project'],
  ['python-software-foundation', 'https://devguide.python.org/core-team/', 'Python core team', 'Python core team; sub-projects have separate maintainers'],
  ['numfocus', 'https://numfocus.org/sponsored-projects', 'NumFOCUS project directory', 'Choose a sponsored project to find its own leadership'],
  ['kde-community', 'https://community.kde.org/Get_Involved', 'KDE contribution teams', 'Find the team for the component you want to contribute to'],
  ['gnome-foundation', 'https://handbook.gnome.org/get-in-touch.html', 'GNOME community contacts', 'Public channels for contributors'],
]
for (const [key, url, label, note] of rosters) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000) })
    if (!r.ok) { console.warn(`Roster unavailable: ${key} (${r.status})`); continue }
    for (const entity of entities.filter(e => e.slug === key || nameKey(e.name) === nameKey(key))) {
      profiles[entity.slug] = { ...profiles[entity.slug], maintainerSources: [{ url, label, note, checkedAt }] }
    }
  } catch (e) { console.warn(`Roster unavailable: ${key}: ${e.message}`) }
}
await mkdir('.reference', { recursive: true })
await writeFile('.reference/logo-entities.json', JSON.stringify(entities))
await atomicWriteJson('data/community-profiles.json', { checkedAt, profiles })
console.log(`Matched ${Object.keys(profiles).length} official community profiles; ${entities.length} organization/sub-organization entries.`)
