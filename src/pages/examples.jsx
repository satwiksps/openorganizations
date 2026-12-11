import React from 'react'
import {Link} from 'gatsby'
import PageLayout from '../components/PageLayout'
import SEO from '../components/SEO'
import exampleData from '../../data/contribution-examples.json'
const {examples}=exampleData
export default function Examples(){return <PageLayout><div className="journey-hero"><p className="eyebrow">Learn from the work and the review</p><h1>Real contributions, explained.</h1><p>Editorial walkthroughs of public, merged changes. These are examples to study, not open tasks or endorsements of their authors.</p></div>{examples.map(e=><article className="journey-panel lesson" key={e.id} id={e.id}><p className="eyebrow">{e.repository} · Merged {e.mergedAt}</p><h2>{e.title}</h2><h3>The problem</h3><p>{e.problem}</p><h3>What changed</h3><p>{e.change}</p><ul>{e.files.map(f=><li key={f}><code>{f}</code></li>)}</ul><h3>What the review tells us</h3><p>{e.review}</p><h3>What to take into your own work</h3><p>{e.lesson}</p><div className="practice-task"><strong>Read the diff yourself</strong><p>{e.exercise}</p></div><div className="journey-actions"><a href={`${e.url}/files`}>Inspect the diff ↗</a><a href={e.reviewUrl}>Read the review / conversation ↗</a><Link to={`/projects/${e.projectId}/`}>Open project starter kit →</Link></div><small>Source: <a href={e.url}>PR #{e.number}</a> · checked {e.checkedAt}. Explanations are our interpretation of the public change and review record.</small></article>)}</PageLayout>}
export const Head=()=> <SEO title="Real open-source contributions explained" path="/examples/"/>
