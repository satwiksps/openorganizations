import React,{useEffect,useState} from 'react'
import PageLayout from '../components/PageLayout'
import SEO from '../components/SEO'
import IssueExplorer from '../components/IssueExplorer'
export default function Issues({pageContext:{projects},location}){
 const [repo,setRepo]=useState(''),[ready,setReady]=useState(false)
 useEffect(()=>{setRepo(new URLSearchParams(location?.search||'').get('repo')||'');setReady(true)},[location?.search])
 return <PageLayout wide><div className="journey-hero"><p className="eyebrow">Find a useful next task</p><h1>Explore issues with context.</h1><p>Read the discussion, check ownership, and understand the expected outcome before starting. A label is a starting signal, not a difficulty guarantee.</p></div>{ready?<IssueExplorer key={repo} projects={projects} initialRepository={repo}/>:<p>Preparing the issue explorer…</p>}</PageLayout>
}
export const Head=()=> <SEO title="Explore open-source contribution issues" path="/issues/"/>
