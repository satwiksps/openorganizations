import { readFile, access } from 'node:fs/promises'
const profiles=JSON.parse(await readFile('data/community-profiles.json','utf8')).profiles
const logos=JSON.parse(await readFile('data/logos.json','utf8'))
const overrides=JSON.parse(await readFile('data/logo-overrides.json','utf8'))
const safeUrl=value=>{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password)throw new Error(`Invalid profile URL: ${value}`)}
for(const [key,profile] of Object.entries(profiles)){
  for(const source of profile.maintainerSources||[]){
    safeUrl(source.url)
    if(!source.label||!/^\d{4}-\d{2}-\d{2}$/.test(source.checkedAt))throw new Error(`${key}: maintainer provenance missing`)
    for(const person of source.people||[]){safeUrl(person.url);if(!person.name||!person.role)throw new Error(`${key}: person missing name/role`)}
  }
}
for(const [key,logo] of Object.entries(logos.logos)){
  if(!/^\/logos\/[a-f0-9]{20}\.webp$/.test(logo.path))throw new Error(`${key}: unnormalized logo`)
  if(overrides.rejectedSourceUrls.includes(logo.sourceUrl))throw new Error(`${key}: rejected logo source`)
  if(overrides.rejectAvatarsForSlugs.includes(key)&&logo.sourceUrl.includes('avatars.githubusercontent.com'))throw new Error(`${key}: generic avatar`)
  if(logos.missing.includes(key))throw new Error(`${key}: logo also marked missing`)
  await access(`static${logo.path}`)
}
console.log(`Validated ${Object.keys(profiles).length} community profiles and ${Object.keys(logos.logos).length} local logos.`)
