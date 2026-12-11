import React from 'react'
import { Link } from 'gatsby'
import { contributorTip } from '../lib/contributor-guide.mjs'

export function FitTip({ organization, compact = false }) {
  return <aside className={`fit-tip ${compact ? 'fit-tip-compact' : ''}`}><span aria-hidden="true">💡</span><div>{!compact && <h2>Is this community for you?</h2>}<p>{contributorTip(organization)}</p>{!compact && <small>Suggested from this directory’s indexed topics and technologies; check the project’s current requirements.</small>}</div></aside>
}

export default function ContributorGuide({ organization }) {
  const contacts = organization.maintainerSources || []
  const links = organization.resources?.links || organization.communityLinks || []
  const channels = links.filter(l => /chat|community|forum|mail|contact|discuss/i.test(l.label))
  return <section className="detail-section contributor-guide">
    <FitTip organization={organization}/>
    <h2>Meet the maintainers</h2>
    {contacts.length ? <ul className="maintainer-sources">{contacts.map(contact => <li key={contact.url}><a href={contact.url} target="_blank" rel="noreferrer">{contact.label} ↗</a><small>{contact.note} · Source checked {contact.checkedAt}</small>{contact.people?.length>0&&<div className="maintainer-people">{contact.people.slice(0,6).map(p=><a href={p.url} key={p.url} target="_blank" rel="noreferrer">{p.name}<small>{p.role}</small></a>)}{contact.people.length>6&&<a href={contact.url}>View all {contact.people.length} people ↗</a>}</div>}</li>)}</ul> : <p className="resource-caption">A current maintainer roster has not been verified for this community. Use its public contribution channel to ask who reviews the area you want to work on.</p>}
    {channels.length > 0 && <div className="community-links">{channels.map(l => <a key={l.url} href={l.url} target="_blank" rel="noreferrer">{l.label} ↗</a>)}</div>}
    <p className="resource-caption">Introduce your proposed change in the public channel first. Historical program mentors and frequent contributors are not necessarily today’s maintainers.</p>
    <div className="first-contribution"><h3>Your first useful contribution</h3><ol><li>Read the contributor guide and run the project locally.</li><li>Find an unassigned issue; check recent discussion before starting.</li><li>Share a small plan, then submit a focused change with reproduction steps or tests.</li></ol><Link to="/contributing/">Read the contributor field guide →</Link></div>
  </section>
}
