const path = require("node:path")
const fs = require("node:fs")

exports.createPages = async ({ actions }) => {
  const data = JSON.parse(fs.readFileSync(path.resolve("data/directory.json"), "utf8"))
  const { attachProposals, summarizeUmbrella } = await import('./src/lib/enrichment.mjs')
  const { slugify } = await import('./scripts/build-data.mjs')
  const profiles = JSON.parse(fs.readFileSync(path.resolve('data/community-profiles.json'),'utf8')).profiles
  const resources = JSON.parse(fs.readFileSync(path.resolve('data/proposals.json'),'utf8'))
  const umbrellas = JSON.parse(fs.readFileSync(path.resolve('data/umbrellas.json'),'utf8'))
  const logos = JSON.parse(fs.readFileSync(path.resolve('data/logos.json'),'utf8')).logos
  const communities = JSON.parse(fs.readFileSync(path.resolve('data/community-resources.json'),'utf8')).communities
  const {projects: starterKits}=JSON.parse(fs.readFileSync(path.resolve('data/starter-kits.json'),'utf8'))
  const {examples}=JSON.parse(fs.readFileSync(path.resolve('data/contribution-examples.json'),'utf8'))
  const proposals = attachProposals(data.organizations, resources.proposals)
  for (const org of data.organizations) {
    org.resources=communities[org.slug] || null
    const profile=profiles[org.slug]
    if(profile?.website) { org.website=profile.website; org.websiteIsSource=false }
    if(profile?.repository) org.resources={...org.resources,repositories:[{name:profile.repository.split('/').slice(-2).join('/'),url:profile.repository},...(org.resources?.repositories||[])]}
    if(org.resources?.repositories) org.resources.repositories=[...new Map(org.resources.repositories.map(r=>[r.url.replace(/\/$/,'').toLowerCase(),r])).values()]
    org.starterKits=starterKits.filter(p=>p.organizationSlug===org.slug).map(p=>({id:p.id,name:p.name,summary:p.summary,repository:p.repository}))
    org.starterKitId=org.starterKits.length===1?org.starterKits[0].id:null
    org.maintainerSources=profile?.maintainerSources || []
    org.localLogo=logos[org.slug]?.path || ''
    // Only reviewed local assets reach the UI. Missing/rejected images use wordmarks.
    org.logoUrl=''
    org.logoKind=logos[org.slug]?.kind || ''
    org.proposals=proposals.filter(p=>p.organizationSlug===org.slug)
    const group=umbrellas.groups.find(g=>g.parentSlug===org.slug)
    org.subOrganizations=group?summarizeUmbrella(org,group,data.organizations):[]
    org.umbrellaSource=group?.sourceUrl || ''
    org.umbrellaProgram=group?.program || 'gsoc'
  }
  for (const org of data.organizations) for (const child of org.subOrganizations) {
    const key=`${org.slug}--${slugify(child.name)}`
    const linked=data.organizations.find(o=>o.slug===child.organizationSlug)
    const profile=profiles[key] || profiles[linked?.slug]
    child.localLogo=logos[key]?.path || linked?.localLogo || ''
    child.logoKind=logos[key]?.kind || linked?.logoKind || ''
    child.maintainerSources=profile?.maintainerSources || linked?.maintainerSources || []
    const kit = starterKits.find(project => project.aliases.some(alias => alias.toLowerCase() === child.name.toLowerCase()))
    child.starterKit=kit?.id || null
    child.starterKits=kit ? [{repository:kit.repository}] : []
    child.topics=linked?.topics || []
    child.technologies=linked?.technologies || []
    child.resources=profile?.repository?{repositories:[{name:profile.repository.split('/').slice(-2).join('/'),url:profile.repository}]}:linked?.resources || null
    if(profile?.website) child.website=profile.website
  }
  const compactOrganizations = data.organizations.map(org => ({
    starterKitId:org.starterKitId, id: org.id, slug: org.slug, name: org.name, aliases: org.aliases || [], description: org.description,
    logoUrl: org.logoUrl, localLogo:org.localLogo,logoKind:org.logoKind, category: org.category, technologies: org.technologies, topics: org.topics,
    proposalCount:org.proposals.length,subOrganizationCount:org.subOrganizations.length,subOrganizationNames:org.subOrganizations.map(child=>child.name),
    participations: org.participations.map(p => ({
      program: p.program, year: p.year, cohort: p.cohort, projectCount: p.projects.length,
      ...(p.status === "open" ? { status: p.status, verifiedAt: p.verifiedAt, applicationDeadline: p.applicationDeadline, applicationStart: p.applicationStart } : {}),
    })),
  }))
  const projectOptions = starterKits.map(({id, name, repository}) => ({id, name, repository}))
  const organizationOptions = compactOrganizations.map(({slug, name, description, technologies}) => ({slug, name, description, technologies}))
  const toolPages = {
    start: {projects: starterKits},
    issues: {projects: projectOptions},
    workspace: {projects: projectOptions, organizations: organizationOptions.map(({slug}) => ({slug}))},
    compare: {projects: starterKits, organizations: organizationOptions},
  }
  for (const [page, context] of Object.entries(toolPages)) {
    actions.createPage({path: `/${page}/`, component: path.resolve(`src/templates/${page}.jsx`), context})
  }
  for (const project of starterKits) {
    const owner = data.organizations.find(org => org.slug === project.organizationSlug && org.starterKits.length === 1)
    const community = owner ? {maintainerSources: owner.maintainerSources, resources: {links: owner.resources?.links || []}} : null
    actions.createPage({
      path: `/projects/${project.id}/`, component: path.resolve('src/templates/starter.jsx'),
      context: {project, community, examples: examples.filter(example => example.projectId === project.id)},
    })
  }
  actions.createPage({path:'/proposals/',component:path.resolve('src/templates/proposals.jsx'),context:{proposals,sources:resources.sources}})
  actions.createPage({
    path: "/",
    component: path.resolve("src/templates/directory.jsx"),
    context: { organizations: compactOrganizations, programs: data.programs, generatedAt: data.generatedAt },
  })
  for (const organization of data.organizations) {
    actions.createPage({
      path: `/organizations/${organization.slug}/`,
      component: path.resolve("src/templates/organization.jsx"),
      context: { organization, programs: data.programs },
    })
  }
  for (const page of ["programs", "sources"]) {
    actions.createPage({
      path: `/${page}/`,
      component: path.resolve(`src/templates/${page}.jsx`),
      context: { programs: data.programs, organizations: compactOrganizations, generatedAt: data.generatedAt },
    })
  }
}
