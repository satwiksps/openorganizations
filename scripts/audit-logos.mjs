import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { atomicWriteJson } from './build-data.mjs'
import { nameKey } from '../src/lib/enrichment.mjs'

const entities = JSON.parse(await readFile('.reference/logo-entities.json', 'utf8'))
const profiles = JSON.parse(await readFile('data/community-profiles.json', 'utf8')).profiles
const previous = JSON.parse(await readFile('data/logos.json', 'utf8')).logos
const overrides = JSON.parse(await readFile('data/logo-overrides.json', 'utf8'))
const blocked = new Set(overrides.rejectedSourceUrls)
const logos = {}, missing = [], report = [], checkedAt = new Date().toISOString()
const writes = new Map()
await mkdir('static/logos', { recursive: true })
await mkdir('.reference/logo-audit', { recursive: true })
function publicUrl(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password && !/^(localhost|127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(u.hostname) && u.hostname.includes('.') } catch { return false }
}
async function fetchBytes(url, depth = 0) {
  if (!publicUrl(url) || depth > 4) throw new Error('Unsupported image URL')
  const r = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'OpenOrganizations logo audit' } })
  if ([301,302,303,307,308].includes(r.status)) return fetchBytes(new URL(r.headers.get('location'), url).href, depth + 1)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  if (Number(r.headers.get('content-length')) > 4000000) throw new Error('Oversize image')
  const chunks = []; let size = 0
  for await (const chunk of r.body) { size += chunk.length; if (size > 4000000) throw new Error('Oversize image'); chunks.push(chunk) }
  return Buffer.concat(chunks)
}
async function normalize(bytes, forcedBackground) {
  // Rasterize SVGs locally: never serve third-party executable SVG documents.
  if (bytes.toString('utf8',0,500).includes('<svg') && /<!ENTITY|<script|<foreignObject|(?:href|url)\s*[=(]\s*["']?(?:https?:|file:)/i.test(bytes.toString())) throw new Error('Unsupported SVG references')
  const base = sharp(bytes, { limitInputPixels: 40000000 }).rotate()
  const metadata = await base.metadata()
  if (!metadata.width || !metadata.height || metadata.width < 20 || metadata.height < 20) throw new Error('Icon too small')
  let cropped
  try { cropped = await base.trim(12).png().toBuffer() } catch { cropped = await base.png().toBuffer() }
  const { data, info } = await sharp(cropped).ensureAlpha().resize(100,100,{fit:'inside'}).raw().toBuffer({ resolveWithObject: true })
  let light = 0, pixels = 0, transparent = 0
  for (let i=0; i<data.length; i+=4) { if (data[i+3]<100) { transparent++; continue } pixels++; if (Math.min(data[i],data[i+1],data[i+2])>185) light++ }
  if (!pixels) throw new Error('Blank image')
  const dark = forcedBackground ? forcedBackground==='dark' : transparent / (info.width * info.height) > .1 && light / pixels > .7
  const output = await sharp(cropped).resize(576,224,{fit:'inside'}).extend({top:24,bottom:24,left:32,right:32,background:dark?'#263842':'#ffffff'}).flatten({background:dark?'#263842':'#ffffff'}).webp({quality:92}).toBuffer()
  return { bytes: output, background: dark ? 'dark' : 'light', originalWidth: metadata.width, originalHeight: metadata.height }
}
const candidatesByName = new Map(entities.filter(e=>!e.parentSlug && previous[e.slug]).map(e=>[nameKey(e.name),previous[e.slug]]))
let cursor=0, done=0
await Promise.all(Array.from({length:10},async()=>{ while(cursor<entities.length) {
  const entity = entities[cursor++], profile = profiles[entity.slug] || {}, existing = previous[entity.slug] || candidatesByName.get(nameKey(entity.name))
  const candidates=[]
  if (profile.logoUrl) candidates.push(existing?.sourceUrl===profile.logoUrl?existing:{sourceUrl:profile.logoUrl})
  if (existing && !/github\.com\/(favicon|fluidicon)|github\.githubassets\.com/i.test(existing.sourceUrl)) candidates.push(existing)
  if (entity.logoUrl && !/github\.com\/(favicon|fluidicon)/i.test(entity.logoUrl)) candidates.push({sourceUrl:entity.logoUrl.replace(/=w\d+(?:-h\d+)?$/, '=w512')})
  const site=(profile.website || (!entity.websiteIsSource?entity.website:'') || '').replace(/^http:/,'https:')
  if (site && publicUrl(site)) {
    const u=new URL(site)
    if(u.hostname==='github.com' && u.pathname.split('/').filter(Boolean).length<=2 && !['numfocus','cncf','apache','python'].includes(u.pathname.split('/')[1])) candidates.push({sourceUrl:`https://avatars.githubusercontent.com/${u.pathname.split('/')[1]}?s=512`})
  }
  // Look only on the organization's own website, never on a hosting service's generic favicon.
  if ((!existing || blocked.has(existing.sourceUrl) || existing.kind==='Website icon') && !profile.logoUrl && site && publicUrl(site) && !/github\.com|outreachy\.org|summerofcode\.withgoogle\.com/.test(new URL(site).hostname)) {
    try {
      const html=(await fetchBytes(site)).toString('utf8')
      const tags=html.match(/<(?:img|link)\b[^>]*>/gi)||[]
      const sources=[]
      for(const tag of tags) {
        const attr = key => tag.match(new RegExp(`\\b${key}\\s*=\\s*["']([^"']+)["']`,'i'))?.[1]
        if (/^<img/i.test(tag) && /logo/i.test([attr('class'),attr('id'),attr('alt'),attr('src')].join(' '))) { const src=attr('src'); if(src) sources.push(new URL(src,site).href) }
        if (/^<link/i.test(tag) && /apple-touch-icon|icon/i.test(attr('rel')||'')) { const src=attr('href'); if(src) sources.push(new URL(src,site).href) }
      }
      candidates.push(...sources.slice(0,5).map(sourceUrl=>({sourceUrl})))
    } catch { /* Archived websites may no longer exist. */ }
  }
  for(const candidate of candidates) {
    try {
      if(blocked.has(candidate.sourceUrl)) continue
      if(overrides.rejectAvatarsForSlugs.includes(entity.slug) && /avatars\.githubusercontent\.com/.test(candidate.sourceUrl)) continue
      if(candidate.path?.endsWith('.webp') && candidate.originalWidth && !overrides.reprocessSlugs.includes(entity.slug)) { logos[entity.slug]=candidate; break }
      const input=candidate.path&&!overrides.reprocessSlugs.includes(entity.slug)?await readFile(`static${candidate.path}`):await fetchBytes(candidate.sourceUrl)
      const normalized=await normalize(input, overrides.backgrounds?.[entity.slug])
      const path=`/logos/${createHash('sha256').update(normalized.bytes).digest('hex').slice(0,20)}.webp`
      if(!writes.has(path)) writes.set(path,(async()=>{try{await access(`static${path}`)}catch{await writeFile(`static${path}`,normalized.bytes)}})())
      await writes.get(path)
      logos[entity.slug]={path,sourceUrl:candidate.sourceUrl,checkedAt,kind:'Organization image',background:normalized.background,originalWidth:normalized.originalWidth,originalHeight:normalized.originalHeight}
      break
    } catch { /* Continue to the next official candidate. */ }
  }
  if(!logos[entity.slug])missing.push(entity.slug)
  report.push({slug:entity.slug,name:entity.name,...logos[entity.slug],fallback:!logos[entity.slug]})
  done++; if(done%100===0) console.log(`Audited ${done}/${entities.length}; ${Object.keys(logos).length} logos`)
}}))
await atomicWriteJson('data/logos.json',{checkedAt,logos,missing:missing.sort()})
await atomicWriteJson('.reference/logo-audit/report.json',report.sort((a,b)=>a.name.localeCompare(b.name)))
console.log(`Audited ${entities.length} entries: ${Object.keys(logos).length} normalized images; ${missing.length} wordmark fallbacks.`)
