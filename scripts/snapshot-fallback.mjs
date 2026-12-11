import { readFile } from 'node:fs/promises'
import { validateSnapshot } from './build-data.mjs'

// Only a missing upstream may use the last reviewed snapshot. Invalid new data,
// authentication errors and other failures still fail the refresh.
export async function retainMissingSource(error, path, { enabled = false, warn = console.warn } = {}) {
  if (!enabled || ![404, 410].includes(error.status)) throw error
  const snapshot = JSON.parse(await readFile(path, 'utf8'))
  validateSnapshot(snapshot, 'Retained SoB snapshot')
  if (!snapshot.sourceRevision || !snapshot.fetchedAt || snapshot.organizations.some(o => o.participations.some(p => p.program !== 'sob'))) throw new Error('Cannot retain an unverified SoB snapshot')
  warn(`::warning::Summer of Bitcoin upstream returned HTTP ${error.status}. Retaining the validated snapshot from ${snapshot.fetchedAt} (${snapshot.sourceRevision}); its verification dates have NOT been updated.`)
}
