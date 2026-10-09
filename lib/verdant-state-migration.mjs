export function migrateVerdantState(state, seed) {
  if (Number(state.version || 1) >= 2) return { state, changed: false }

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
  return { state: migrated, changed: true }
}
