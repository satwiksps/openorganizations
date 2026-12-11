import React, { useEffect, useMemo, useState } from 'react'
import { activityRepositories, normalizeCommitActivity } from '../lib/contributor-guide.mjs'

export default function RepositoryActivity({ organization }) {
  const repositories = useMemo(() => activityRepositories(organization), [organization])
  const [selected, setSelected] = useState(repositories[0]?.repository || '')
  const [request, setRequest] = useState(0)
  const [state, setState] = useState({ status: 'idle' })
  useEffect(() => {
    setSelected(repositories[0]?.repository || '')
    setRequest(0)
    setState({ status: 'idle' })
  }, [repositories])
  useEffect(() => {
    if (!request || !selected) return
    const controller = new AbortController()
    const timeout = setTimeout(() => { controller.abort(); setState({ status: 'error', message: 'GitHub took too long to respond. Try again or view repository insights.' }) }, 15000)
    setState({ status: 'loading' })
    async function load() {
      const key = `oo-activity:${selected}`
      try {
        const cached = JSON.parse(sessionStorage.getItem(key) || 'null')
        if (request === 1 && cached && Date.now() >= cached.at && Date.now() - cached.at < 3600000) {
          setState({ status: 'ready', weeks: normalizeCommitActivity(cached.weeks), at: cached.at }); return
        }
      } catch { /* Storage is optional. */ }
      try {
        const response = await fetch(`https://api.github.com/repos/${selected}/stats/commit_activity`, { signal: controller.signal, headers: { Accept: 'application/vnd.github+json' } })
        if (response.status === 202) throw new Error('GitHub is preparing this graph. Try again in a minute.')
        if (response.status === 403 || response.status === 429) throw new Error('GitHub’s request limit has been reached. Try later or view activity on GitHub.')
        if (!response.ok) throw new Error('Activity is unavailable for this repository. You can still view it on GitHub.')
        const weeks = normalizeCommitActivity(await response.json()), at = Date.now()
        if (controller.signal.aborted) return
        try { sessionStorage.setItem(key, JSON.stringify({ weeks, at })) } catch { /* Optional cache. */ }
        setState({ status: 'ready', weeks, at })
      } catch (error) { if (!controller.signal.aborted) setState({ status: 'error', message: error.message }) }
    }
    load().finally(() => clearTimeout(timeout))
    return () => { clearTimeout(timeout); controller.abort() }
  }, [selected, request])
  const total = state.weeks?.reduce((sum, w) => sum + w.total, 0) || 0
  const max = Math.max(1, ...(state.weeks || []).flatMap(w => w.days))
  return <section className="detail-section repository-activity"><div className="detail-section-title"><h2>Repository activity</h2><span>Past year · commits</span></div>
    <p className="resource-caption">Activity is for one selected repository, not the whole organization. Linked project repositories can include dependencies or mirrors. Commit volume alone does not measure community health.</p>
    {!repositories.length ? <p className="resource-caption">No GitHub repository is indexed for this community yet. Visit its website or contributor guide to find its code and recent discussions.</p> : <>
      <div className="activity-controls"><label>Repository<select value={selected} onChange={e => { setSelected(e.target.value); setState({ status: 'idle' }); setRequest(0) }}>{repositories.map(r => <option key={r.repository} value={r.repository}>{r.repository}</option>)}</select></label><button type="button" disabled={state.status === 'loading'} onClick={() => setRequest(n => n + 1)}>{state.status === 'loading' ? 'Loading…' : state.status === 'ready' ? 'Refresh activity' : 'Load activity'}</button></div>
      <p className="resource-caption">Loads public data from GitHub on request. <a href={`https://github.com/${selected}/pulse`} target="_blank" rel="noreferrer">View repository insights ↗</a> · <a href={`https://github.com/${selected}/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22`} target="_blank" rel="noreferrer">Explore good first issues ↗</a></p>
      <div role="status" aria-live="polite">{state.status === 'error' && <p className="activity-message">{state.message}</p>}{state.status === 'loading' && <p className="resource-caption">Fetching the past year of public commit activity…</p>}</div>
      {state.status === 'ready' && <><div className="activity-heatmap" role="img" aria-label={`${total} commits in ${state.weeks.length} weeks in ${selected}. Each column is a week; darker cells mean more commits.`}>{state.weeks.map(w => <div className="activity-week" key={w.week}>{w.days.map((count, day) => <span key={day} data-level={count ? Math.min(4, Math.ceil(count / max * 4)) : 0} title={`${new Date((w.week + day * 86400) * 1000).toISOString().slice(0, 10)}: ${count} commits`}/>)}</div>)}</div><div className="activity-caption"><span>{total.toLocaleString()} commits · Retrieved {new Date(state.at).toLocaleDateString('en', { timeZone: 'UTC' })}</span><span className="activity-legend">Less {[0,1,2,3,4].map(level => <i key={level} data-level={level}/>)} More</span></div><details className="activity-data"><summary>Read weekly totals</summary><ul>{state.weeks.map(w => <li key={w.week}>Week of {new Date(w.week * 1000).toISOString().slice(0,10)}: {w.total} commits</li>)}</ul></details></>}
    </>}
  </section>
}
