import { addWeekAgenda } from './verdant-week-2026-10-15.mjs'
import { addCurrentWeekAgenda } from './verdant-week-2026-10-22.mjs'

export function migrateVerdantState(state, seed) {
  let current = state
  let changed = false
  if (Number(current.version || 1) < 2) {
    current = migrateToV2(current, seed)
    changed = true
  }
  if (Number(current.version) < 3) {
    current = { ...addWeekAgenda(current).state, version: 3, updatedAt: new Date().toISOString() }
    changed = true
  }
  if (Number(current.version) < 4) {
    current = {
      ...current,
      formDescriptions: { ...(seed.formDescriptions || {}), ...(current.formDescriptions || {}) },
      version: 4,
      updatedAt: new Date().toISOString(),
    }
    changed = true
  }
  if (Number(current.version) < 5) {
    current = { ...addCurrentWeekAgenda(current).state, version: 5, updatedAt: new Date().toISOString() }
    changed = true
  }
  return { state: current, changed }
}

function migrateToV2(state, seed) {
  const seededPeople = new Map(seed.people.map((person) => [person.id, person]))
  const eventIds = new Set(state.events.map((event) => event.id))
  const migrated = {
    ...state,
    version: 2,
    people: state.people.map((person) => {
      const initial = seededPeople.get(person.id)
      const initialLinks = (initial?.eventIds || []).filter((id) => eventIds.has(id))
      if (!person.eventIds?.length && initialLinks.length) {
        return {
          ...person,
          eventIds: initialLinks,
          eventDetails: { ...(initial?.eventDetails || {}), ...(person.eventDetails || {}) },
        }
      }
      return person
    }),
    updatedAt: new Date().toISOString(),
  }
  return migrated
}
