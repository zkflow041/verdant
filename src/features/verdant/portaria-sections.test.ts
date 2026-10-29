import { describe, expect, it } from 'vitest'
import { emptyState } from './data'
import { portariaSections } from './index'

describe('lista de portaria', () => {
  it('inclui toda a Entrada Gratuita como LISTA FREE sem remover as demais listas', () => {
    const state = emptyState()
    const event = state.events.find((item) => item.active)!
    const make = (formKey: string, count: number) =>
      Array.from({ length: count }, (_, index) => ({
        id: `${formKey}-${index}`,
        eventId: event.id,
        formKey,
        name: `Pessoa ${formKey} ${index}`,
        createdAt: '2026-10-20T12:00:00-03:00',
      }))
    state.registrations = [...make('ENTRADA_GRATUITA', 382), ...make('LISTA_LOVERS', 3)] as never
    const sections = portariaSections(state, event.id)
    const free = sections.find((section) => section.title.startsWith('LISTA FREE'))!
    expect(free.groups.flatMap((group) => group.names)).toHaveLength(382)
    expect(free.groups[0].label).toBe('Total: 382 inscrições')
    expect(sections.find((section) => section.title.startsWith('LISTA AMIGA'))!.groups[0].names).toHaveLength(3)
  })
})
