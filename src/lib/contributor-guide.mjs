const words = values => [...new Set((values || []).map(v => String(v).trim()).filter(Boolean))]
export function contributorTip(organization) {
  const topics = words(organization.topics).filter(v=>!/^(mentorship|open source)$/i.test(v)).slice(0, 3)
  const technologies = words(organization.technologies).filter(v=>!/^git$/i.test(v)).slice(0, 3)
  const category = organization.category && !/^(open source|other|unknown|general)/i.test(organization.category) ? organization.category : ''
  const interest = topics.length ? topics.join(', ') : category
  if (!interest && !technologies.length) return `Explore ${organization.name} through its project ideas and contributor documentation. Pick a small task whose purpose you understand before committing to a larger project.`
  return `${interest ? `Interested in ${interest}?` : `Want to work with ${technologies.join(', ')}?`} Explore ${organization.name}${interest && technologies.length ? ` if you enjoy working with ${technologies.join(', ')}` : ''}. Start by checking a recent project and its contribution guide.`
}

export function githubRepository(url) {
  try {
    const parsed = new URL(url)
    const parts = parsed.pathname.split('/').filter(Boolean)
    if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com' || parts.length < 2 || !parts.slice(0, 2).every(p => /^[\w.-]+$/.test(p)) || ['orgs', 'users', 'topics', 'search'].includes(parts[0])) return null
    return `${parts[0]}/${parts[1].replace(/\.git$/, '')}`
  } catch { return null }
}

export function activityRepositories(organization) {
  const starterRepositories = (organization.starterKits || [])
    .map(kit => ({url: `https://github.com/${kit.repository}`}))
  const entries = [...starterRepositories, ...(organization.websiteIsSource ? [] : [{ url: organization.website }]), ...(organization.resources?.repositories || [])]
  const seen = new Set()
  return entries.flatMap(entry => {
    const repository = githubRepository(entry.url)
    if (!repository || seen.has(repository.toLowerCase()) || entry.archived) return []
    seen.add(repository.toLowerCase())
    return [{ repository, url: `https://github.com/${repository}` }]
  })
}

export function normalizeCommitActivity(data) {
  if (!Array.isArray(data) || !data.length || data.length > 54) throw new Error('Activity is not available yet.')
  return data.map(week => {
    if (!Number.isSafeInteger(week.week) || week.week < 0 || week.week > 4102444800 || !Array.isArray(week.days) || week.days.length !== 7 || !week.days.every(n => Number.isSafeInteger(n) && n >= 0 && n < 10000000)) throw new Error('GitHub returned incomplete activity data.')
    return { week: week.week, days: week.days, total: week.days.reduce((a, b) => a + b, 0) }
  }).sort((a, b) => a.week - b.week)
}
