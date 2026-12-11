export function ownershipPeople(owners = {}, aliases = {}) {
  const result = new Map()
  function expand(handle, role, visited = new Set()) {
    if (typeof handle !== 'string' || visited.has(handle)) return
    if (Object.hasOwn(aliases, handle)) {
      if (!Array.isArray(aliases[handle])) return
      for (const member of aliases[handle]) expand(member, role, new Set([...visited, handle]))
    } else if (/^[a-z\d-]{1,39}$/i.test(handle) && !result.has(handle.toLowerCase())) {
      result.set(handle.toLowerCase(), { name: `@${handle}`, url: `https://github.com/${handle}`, role })
    }
  }
  for (const handle of owners.approvers || []) expand(handle, 'Repository approver')
  for (const handle of owners.reviewers || []) expand(handle, 'Repository reviewer')
  return [...result.values()]
}
