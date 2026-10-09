import { afterEach, describe, expect, it, vi } from 'vitest'
import { emptyState, isOpen, openingDateFor } from './data'

describe('regras de formulário por evento', () => {
  afterEach(() => vi.useRealTimers())

  it('encerra somente a data cujo horário terminou', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-09T19:01:00-03:00'))
    const state = emptyState()

    expect(isOpen(state, 'DJS', 'event-2026-10-09')).toBe(false)
    expect(isOpen(state, 'DJS', 'event-2026-10-10')).toBe(true)
    expect(isOpen(state, 'DJS', 'event-2026-10-11')).toBe(true)
  })

  it('mantém o encerramento de Aniversário às 15h separado das outras listas', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-10-09T15:01:00-03:00'))
    const state = emptyState()

    expect(isOpen(state, 'ANIVERSARIO', 'event-2026-10-09')).toBe(false)
    expect(isOpen(state, 'LISTA_LOVERS', 'event-2026-10-09')).toBe(true)
    expect(isOpen(state, 'ANIVERSARIO', 'event-2026-10-10')).toBe(true)
  })

  it('calcula a abertura padrão na terça-feira anterior ao evento, qualquer que seja a data', () => {
    expect(openingDateFor('2026-10-10')).toBe('2026-10-06T20:00')
    expect(openingDateFor('2026-12-25')).toBe('2026-12-22T20:00')
  })

  it('permite à equipe habilitar aniversário em uma data de feriado escolhida', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-25T12:00:00-03:00'))
    const state = emptyState()
    const event = { id: 'feriado', name: 'Feriado', date: '2026-12-25', active: true, eventTime: '', entryValue: '' }
    state.events.push(event)
    state.forms.push({
      id: 'ANIVERSARIO-feriado', key: 'ANIVERSARIO', eventId: 'feriado', enabled: true,
      openAt: '2026-12-22T20:00', price: 0, start: '', end: '01:00', cutoff: '15:00',
      consumption: false, extra: '', publicText: '', maxGuests: 10, guestPriceMode: 'FIXO',
      guestPrice: 50, openBarTime: '', acceptsCake: true, skyConditions: '',
    })

    expect(isOpen(state, 'ANIVERSARIO', 'feriado')).toBe(true)
  })
})
