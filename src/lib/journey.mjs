export const STAGES = ['Shortlisted', 'Set up locally', 'Investigating', 'Submitted', 'In review', 'Completed']
export const TYPES = ['Code', 'Documentation', 'Testing', 'Design', 'Translation']
export const EMPTY_WORKSPACE = Object.freeze({ version: 1, projects: {}, lessons: [] })
export const STORAGE_KEY = 'oo-contributor-workspace-v1'
export function safeLink(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password ? u.href : '' } catch { return '' }
}
export function normalizeWorkspace(value) {
  if (!value || value.version !== 1 || !value.projects || typeof value.projects !== 'object' || Array.isArray(value.projects)) throw new Error('This is not a supported workspace export.')
  if (Object.keys(value.projects).length > 100) throw new Error('A workspace can contain up to 100 projects.')
  const projects = {}
  for (const [id, p] of Object.entries(value.projects)) {
    if (!/^[a-z0-9][a-z0-9-]{0,160}$/.test(id) || !p || typeof p.name !== 'string' || !p.name.trim()) throw new Error('A saved project has an invalid identity.')
    projects[id] = { name:p.name.slice(0,200), stage:STAGES.includes(p.stage)?p.stage:STAGES[0], notes:typeof p.notes==='string'?p.notes.slice(0,8000):'', blocker:typeof p.blocker==='string'?p.blocker.slice(0,2000):'', links:Array.isArray(p.links)?[...new Set(p.links.map(safeLink).filter(Boolean))].slice(0,20):[], checks:Array.isArray(p.checks)?p.checks.filter(v=>typeof v==='string').slice(0,30):[], updatedAt:typeof p.updatedAt==='string'&&!Number.isNaN(Date.parse(p.updatedAt))?p.updatedAt:new Date().toISOString() }
  }
  return {version:1,projects,lessons:Array.isArray(value.lessons)?[...new Set(value.lessons.filter(v=>typeof v==='string'&&/^[a-z0-9-]+$/.test(v)))].slice(0,100):[]}
}
export function updateWorkspace(state, action, now = new Date().toISOString()) {
  if(action.type==='replace') return normalizeWorkspace(action.value)
  if(action.type==='lesson') return {...state,lessons:state.lessons.includes(action.id)?state.lessons.filter(id=>id!==action.id):[...state.lessons,action.id]}
  const projects={...state.projects}
  if(!/^[a-z0-9][a-z0-9-]{0,160}$/.test(action.id||''))throw new Error('Invalid project identity.')
  if(action.type==='remove') delete projects[action.id]
  else if (action.type === 'restore') {
    if (Object.hasOwn(projects, action.id)) throw new Error('This project is already in your workspace.')
    projects[action.id] = action.entry
  } else if(action.type==='save') {
    if(!Object.hasOwn(projects,action.id)) projects[action.id]={name:action.name,stage:STAGES[0],notes:'',blocker:'',links:[],checks:[],updatedAt:now}
  } else if (action.type === 'toggleCheck') {
    const project = Object.hasOwn(projects, action.id) ? projects[action.id] : {name:action.name, checks:[]}
    const checks = project.checks.includes(action.check)
      ? project.checks.filter(check => check !== action.check)
      : [...project.checks, action.check]
    projects[action.id] = {...project, checks, updatedAt:now}
  } else if(action.type==='saveIssue') {
    const p=Object.hasOwn(projects,action.id)?projects[action.id]:{name:action.name,stage:STAGES[0],notes:'',blocker:'',links:[],checks:[]}
    if(!safeLink(action.url))throw new Error('Use a valid public HTTPS issue link.')
    if(p.links.length>=20&&!p.links.includes(safeLink(action.url)))throw new Error('This project already has 20 links. Remove one in your workspace before saving another.')
    projects[action.id]={...p,links:[...new Set([...p.links,safeLink(action.url)])].filter(Boolean),updatedAt:now}
  } else if(action.type==='edit' && Object.hasOwn(projects,action.id)) projects[action.id]={...projects[action.id],...action.patch,updatedAt:now}
  return normalizeWorkspace({...state,projects})
}
export function rankProjects(projects, preferences) {
  const skills=(preferences.skills||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
  const interests=(preferences.interests||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean)
  const type=preferences.type||'', os=preferences.os||'', level=preferences.level||''
  const specific=skills.length||interests.length
  return projects.map(p=>{
    let score=0; const reasons=[], caveats=[]
    const skillMatches=skills.filter(s=>(p.skills||[]).some(t=>t.toLowerCase()===s))
    const interestMatches=interests.filter(s=>[p.name,p.summary,...(p.topics||[])].join(' ').toLowerCase().includes(s))
    if(skillMatches.length){score+=skillMatches.length*4;reasons.push(`Skills: ${skillMatches.join(', ')}`)}
    if(interestMatches.length){score+=interestMatches.length*3;reasons.push(`Interests: ${interestMatches.join(', ')}`)}
    if(type){if(p.types.includes(type)){score+=3;reasons.push(`${type} starting path`)}else caveats.push(`No curated ${type.toLowerCase()} starting path`)}
    if(os){if(p.platforms.includes(os)){score+=1;reasons.push(`Setup guide covers ${os}`)}else caveats.push(`${os} setup not covered by this starter kit`)}
    if(level==='intermediate'){score+=1;reasons.push(`Explore ${p.intermediate.title.toLowerCase()}`)}
    if(level==='beginner'){caveats.push(`Before starting: ${p.paths?.find(path=>path.type===type)?.prerequisites||(type==='Documentation'?'Use the project and read its documentation contribution workflow. Implementation-language prerequisites depend on the task.':p.prerequisites)}`)}
    return {...p,score,reasons,caveats,topicOrSkillMatch:Boolean(skillMatches.length||interestMatches.length)}
  }).filter(p=>(!type||p.types.includes(type))&&(!specific||p.topicOrSkillMatch)).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name))
}
