import {test as base, expect} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {lessons} from '../../src/data/lessons.mjs'

// Each test uses an empty browser profile. Control public API responses so CI
// also exercises rate limits, empty results and retries without a GitHub token.
const test = base.extend({
  page: async ({page}, use) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('https://api.github.com/**', route => route.fulfill({
      json: {stargazers_count: 10},
    }))
    await use(page)
    expect(errors).toEqual([])
  },
})

async function open(page, path) {
  const response = await page.goto(path)
  expect(response.status()).toBe(200)
  await page.waitForLoadState('networkidle')
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
}

test('site information and advertising choices are reachable from the directory', async ({page}) => {
  await open(page, '/')
  const privacy = page.getByRole('link', {name:'Privacy', exact:true})
  await expect(privacy).toHaveCount(1)
  await privacy.click()
  await expect(page.getByRole('heading',{name:'Cookies and advertising'})).toBeVisible()
  await expect(page.getByRole('link',{name:'Google Ads Settings'})).toHaveAttribute('href','https://www.google.com/settings/ads')
  await page.getByRole('link',{name:'Contact',exact:true}).click()
  await expect(page.getByRole('heading',{level:1})).toContainText('Help keep the directory useful')
})

test('directory intersects years, preserves bookmarks and links to project details', async ({page}, info) => {
  await open(page, '/')
  const mobile = info.project.name === 'mobile'
  if (mobile) await page.locator('.mobile-filter-button').click()
  const filters = page.locator(mobile ? 'dialog[open]' : '.directory-sidebar')
  for (const year of ['2025','2024']) await filters.getByRole('checkbox', {name: new RegExp('^' + year)}).check()
  if (mobile) await filters.getByRole('button', {name: /^Show \d+ organizations?$/}).click()
  await page.reload()
  const cards = page.locator('.organization-card')
  await expect(cards.first().locator('.organization-years')).toHaveText('20252024')
  expect((await cards.locator('.organization-years').allTextContents()).every(text => text === '20252024')).toBe(true)
  await expect(cards.locator('.fit-tip')).toHaveCount(0)
  await cards.first().locator('.organization-card-link').click()
  await expect(page.getByRole('heading', {name: 'Is this community for you?'}).first()).toBeVisible()
  await open(page, '/?open=1')
  await expect(page.getByRole('button', {name:'Applications open'})).toBeVisible()
  await page.getByRole('button', {name:'Applications open'}).click()
  await expect(cards.first()).toBeVisible()
})

test('finder offers design, translation and an empty result', async ({page}) => {
  await open(page, '/start/')
  const submit = page.getByRole('button', {name:/Find my starting/})
  await page.getByLabel('Contribution preference').selectOption('Design')
  await submit.click()
  await expect(page.locator('.starter-card')).toHaveCount(1)
  await expect(page.locator('.starter-card h2')).toHaveText('Zulip')
  await page.getByLabel('Contribution preference').selectOption('Translation')
  await submit.click()
  await expect(page.locator('.starter-card')).toHaveCount(3)
  await page.getByLabel(/Skills you already use/).fill('nonexistent-language')
  await submit.click()
  await expect(page.getByText('No curated matches yet')).toBeVisible()
  await page.getByRole('button',{name:'Reset',exact:true}).click()
  await expect(page.locator('.starter-card')).toHaveCount(21)
})

test('workspace preserves notes and checklists through export, import and undo', async ({page}, info) => {
  await open(page,'/projects/networkx/')
  await page.getByLabel('Read the contributor guide',{exact:true}).check()
  await page.getByRole('link',{name:/Add notes or record/}).click()
  const notes = page.getByLabel('Notes & learning')
  await notes.fill('Reproduced the graph example')
  await page.getByRole('combobox',{name:'Progress',exact:true}).selectOption('Investigating')
  const download = page.waitForEvent('download')
  await page.getByRole('button',{name:'Export backup'}).click()
  const file = info.outputPath('workspace.json')
  await (await download).saveAs(file)
  const backup = JSON.parse(await readFile(file,'utf8'))
  expect(backup.projects.networkx.checks).toContain('Read the contributor guide')
  expect(backup.projects.networkx.stage).toBe('Investigating')
  await page.getByRole('button',{name:'Remove NetworkX'}).click()
  await expect(notes).toHaveCount(0)
  const picker = page.waitForEvent('filechooser')
  await page.getByRole('button',{name:'Import backup'}).click()
  await (await picker).setFiles(file)
  await page.getByRole('button',{name:'Replace with this backup'}).click()
  await expect(notes).toHaveValue('Reproduced the graph example')
  await page.getByRole('button',{name:'Undo last removal or import'}).click()
  await expect(notes).toHaveCount(0)
  await page.locator('input[type=file]').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{}')})
  await expect(page.getByRole('status')).toContainText('not a supported workspace')
})

test('comparison allows successive selections and restores shared URLs', async ({page}) => {
  await open(page,'/compare/')
  for (const name of ['NetworkX','pandas','Zulip']) await page.getByRole('checkbox',{name,exact:true}).check()
  await page.getByRole('checkbox',{name:'Django',exact:true}).click()
  await expect(page.getByRole('status')).toContainText('up to three')
  await page.getByRole('button',{name:/Remove Zulip/}).click()
  await expect(page.getByRole('status')).toBeEmpty()
  await page.getByRole('link',{name:/Shareable comparison/}).click()
  await expect(page).toHaveURL(/projects=networkx%2Cpandas/i)
  await page.reload()
  await expect(page.locator('thead th')).toHaveText(['Consideration','NetworkX','pandas'])
})

test('lessons save progress and draft builders reflect the entered content', async ({page}) => {
  await open(page,'/learn/')
  const lesson = lessons[0]
  const panel = page.locator('#'+lesson.id)
  await panel.getByRole('radio').nth((lesson.correct + 1) % lesson.options.length).check()
  await panel.getByRole('button',{name:'Check my understanding'}).click()
  await expect(panel.getByRole('button',{name:'Mark lesson complete'})).toBeDisabled()
  await panel.getByRole('radio').nth(lesson.correct).check()
  await panel.getByRole('button',{name:'Check my understanding'}).click()
  await panel.getByRole('button',{name:'Mark lesson complete'}).click()
  await page.reload()
  await expect(panel.getByRole('button',{name:/Mark incomplete/})).toBeVisible()
  await page.getByLabel('What I am trying to do').fill('Run the first test')
  await expect(page.getByLabel('Draft preview').first()).toHaveValue(/Run the first test/)
  await page.getByRole('link',{name:/Study real contributions/}).click()
  await expect(page.getByRole('link',{name:/Inspect the diff/})).toHaveCount(3)
})

test('issue explorer retries API failure, filters out PRs and saves a real issue URL', async ({page}) => {
  let limited = true
  await page.route('**/repos/networkx/networkx/issues?**', route => {
    if (limited) return route.fulfill({status:429,json:{}})
    return route.fulfill({json:[
      {number:15,state:'open',title:'Document the graph example',labels:[{name:'documentation'}],assignees:[]},
      {number:16,state:'open',title:'A pull request',pull_request:{},labels:[]},
    ]})
  })
  await page.route('**/issues/15/timeline?**', route => route.fulfill({json:[]}))
  await open(page,'/issues/?repo=networkx%2Fnetworkx')
  await page.getByRole('button',{name:'Load current issues'}).click()
  await expect(page.getByText(/GitHub is limiting requests/)).toBeVisible()
  limited = false
  await page.getByRole('button',{name:'Load current issues'}).click()
  await expect(page.locator('.issue-card')).toHaveCount(1)
  await page.getByLabel('Search loaded issues').fill('unmatched')
  await expect(page.getByRole('heading',{name:/No matches/})).toBeVisible()
  await page.getByLabel('Search loaded issues').fill('')
  await page.getByRole('button',{name:'Check linked PR references'}).click()
  await expect(page.getByText(/No PR references found/)).toBeVisible()
  await page.getByRole('button',{name:'Save issue'}).click()
  await page.getByRole('link',{name:'Open workspace →',exact:true}).click()
  await expect(page.locator('.saved-links a')).toHaveAttribute('href','https://github.com/networkx/networkx/issues/15')
})

test('repository activity handles preparation then draws a seven-day week', async ({page}) => {
  let ready = false
  await page.route('**/stats/commit_activity', route => route.fulfill(ready
    ? {json:[{week:1704585600,days:[1,0,0,3,0,0,0]}]}
    : {status:202,json:{}}))
  await open(page,'/organizations/networkx/')
  await page.getByRole('button',{name:'Load activity'}).first().click()
  await expect(page.getByText(/GitHub is preparing this graph/)).toBeVisible()
  ready = true
  await page.getByRole('button',{name:'Load activity'}).first().click()
  await expect(page.locator('.activity-heatmap')).toHaveAccessibleName(/4 commits in 1 weeks?/)
  await expect(page.locator('.activity-week span')).toHaveCount(7)
})

test('community signals keep available sections when release data is missing', async ({page}) => {
  await page.route('**/repos/networkx/networkx/releases/latest', route =>
    route.fulfill({status:404, json:{}}))
  await page.route('**/repos/networkx/networkx/pulls?**', route => route.fulfill({json:[
    {number:20, title:'Reviewed example', merged_at:'2026-01-01T00:00:00Z'},
    {number:22, title:'Unmerged example', merged_at:null},
  ]}))
  await open(page,'/projects/networkx/')
  await page.getByRole('button',{name:'Load signals'}).click()
  await expect(page.getByText(/No published GitHub release found/)).toBeVisible()
  await expect(page.getByText('1 merged / 2 closed PRs sampled')).toBeVisible()
  await expect(page.getByRole('link',{name:/#20 Reviewed example/})).toHaveAttribute('href','https://github.com/networkx/networkx/pull/20')
})

test('program chart changes grouping and opens the scoped directory', async ({page}) => {
  await open(page,'/programs/')
  const card = page.locator('.program-page-card').filter({has:page.getByLabel('Chart grouping')})
  await card.getByLabel('Chart grouping').selectOption('term')
  await card.getByLabel('Chart year').selectOption('2022')
  await expect(card.locator('figcaption')).toHaveText('Projects by term')
  await expect(card.getByRole('listitem').first()).toBeVisible()
  await card.getByRole('link',{name:/Explore organizations/}).click()
  await expect(page.locator('.result-count')).toContainText('in LFX')
})

test('undoing one removal keeps later edits to a different project', async ({page}) => {
  await open(page,'/start/')
  for (const name of ['NetworkX', 'Zulip']) {
    const project = page.locator('.starter-card').filter({has:page.getByRole('heading',{name,exact:true})})
    await project.getByRole('button',{name:'Save project'}).click()
  }
  await page.getByRole('link',{name:'Your workspace',exact:true}).click()
  await page.getByRole('button',{name:'Remove NetworkX'}).click()
  await page.getByLabel('Notes & learning').fill('Investigate translation')
  await page.getByRole('button',{name:'Undo last removal or import'}).click()
  const zulip = page.locator('.workspace-project').filter({has:page.getByRole('heading',{name:'Zulip'})})
  await expect(zulip.getByLabel('Notes & learning')).toHaveValue('Investigate translation')
  await expect(page.locator('.workspace-project')).toHaveCount(2)
})

test('sub-organizations, proposals and maintainer corrections are navigable', async ({page}) => {
  await open(page,'/organizations/numfocus/')
  await page.getByLabel('Search sub-organizations').fill('pandas')
  const child = page.locator('.suborg-table tbody tr').filter({
    has:page.getByRole('link',{name:/^pandas(?: ↗)?$/i}),
  })
  await expect(child).toHaveCount(1)
  await child.getByText('Contribute to this community',{exact:true}).click()
  await child.getByRole('link',{name:/Open project starter kit/}).click()
  await expect(page.getByRole('heading',{level:1})).toContainText('pandas')
  await page.getByRole('link',{name:/Maintain this project/}).click()
  await expect(page.getByLabel('Project name')).toHaveValue('pandas')
  await page.getByLabel('Your relationship to the project').fill('Reader')
  await page.getByLabel('Public evidence URL').fill('https://pandas.pydata.org/')
  await page.getByLabel('What should change, and why?').fill('Update the setup source')
  await page.getByRole('button',{name:'Prepare GitHub request'}).click()
  await expect(page.getByRole('link',{name:/Review draft/})).toHaveAttribute('href',/issues\/new\?.*pandas/)
  await open(page,'/proposals/')
  await page.getByLabel('Search proposal examples').fill('unmatched-example-0123')
  await page.getByRole('button',{name:'Reset proposal filters'}).click()
  await expect(page.locator('.proposal-card')).toHaveCount(30)
  await page.getByRole('button',{name:'Show 30 more'}).click()
  await expect(page.locator('.proposal-card')).toHaveCount(60)
})
