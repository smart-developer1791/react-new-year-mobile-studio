import { normalize, presetProject } from '../mobile/model.ts'
import type { Project } from '../mobile/types.ts'

const key = 'new-year-mobile-studio:1'
const format = 'new-year-mobile'

export function packProject(project: Project) {
  return JSON.stringify({ format, version: 1, project: normalize(project) }, null, 2) + '\n'
}

export function unpackProject(source: string): Project {
  const file: unknown = JSON.parse(source)
  if (typeof file !== 'object' || file === null) throw new Error('Choose a New Year Mobile Studio project JSON file.')
  const { format: kind, version, project } = file as Record<string, unknown>
  if (kind !== format || version !== 1 || typeof project !== 'object' || project === null || Array.isArray(project)) {
    throw new Error('Choose a version 1 New Year Mobile Studio project JSON file.')
  }
  return normalize(project)
}

export function restoreProject(): Project {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return unpackProject(saved)
  } catch {
    // The studio remains usable without local storage.
  }
  return presetProject()
}

export function saveProject(project: Project) {
  try { localStorage.setItem(key, packProject(project)) } catch {
    // JSON export is available if local storage is full or disabled.
  }
}
