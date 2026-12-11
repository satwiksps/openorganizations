import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

// Read the actual HTTP responses a deployment serves, including the HTML
// before hydration. A successful static build cannot detect an old deployment.
const canonical = new URL(process.env.SITE_URL || 'https://openorganizations.site').origin
const origin = new URL(process.argv[2] || canonical).origin
const settings = JSON.parse(await readFile(new URL('../data/advertising.json', import.meta.url), 'utf8'))
const publisher = process.env.GATSBY_ADSENSE_CLIENT || settings.publisherId
assert.match(publisher, /^ca-pub-\d{16}$/)
const routes = ['/', '/start/', '/learn/', '/examples/', '/projects/networkx/', '/contributing/', '/contact/', '/privacy/']

async function responseText(path, type) {
  const response = await fetch(new URL(path, origin), {signal: AbortSignal.timeout(20000)})
  assert.equal(response.status, 200, `HTTP ${response.status}`)
  assert.ok(response.headers.get('content-type')?.includes(type), `Expected ${type}`)
  return response.text()
}

const checks = routes.map(path => [path, async () => {
  const html = await responseText(path, 'text/html')
  assert.ok(html.includes(`rel="canonical" href="${canonical}${path}"`), 'Wrong canonical page or a fallback response')
  assert.ok(html.includes(`name="google-adsense-account" content="${publisher}"`), 'Missing publisher verification')
  if (path === '/') assert.ok(html.includes('href="/start/"'), 'Homepage does not link to the contributor finder')
}])
checks.push(['/ads.txt', async () => {
  const rows = (await responseText('/ads.txt', 'text/plain')).split(/\r?\n/).map(row => row.split(',').map(x => x.trim()).join(','))
  assert.ok(rows.includes(`google.com,${publisher.slice(3)},DIRECT,f08c47fec0942fa0`), 'Missing direct Google seller record')
}], ['/sitemap.xml', async () => {
  const xml = await responseText('/sitemap.xml', 'xml')
  for (const path of routes) assert.ok(xml.includes(`<loc>${canonical}${path}</loc>`), `Missing sitemap entry ${path}`)
}], ['/robots.txt', async () => {
  const robots = await responseText('/robots.txt', 'text/plain')
  assert.ok(robots.includes(`Sitemap: ${canonical}/sitemap.xml`), 'Missing sitemap reference')
}])

for (const [path, check] of checks) {
  try {
    await check()
    console.log('OK', path)
  } catch (error) {
    console.error('FAILED', path, error.message)
    process.exitCode = 1
  }
}
