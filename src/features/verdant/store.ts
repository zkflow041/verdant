import { create } from 'zustand'
import { toast } from 'sonner'
import type { VerdantState } from './data'

type Mutator = (state: VerdantState) => VerdantState

const blankState = (): VerdantState => ({ version: 1, updatedAt: '', events: [], forms: [], people: [], registrations: [] })

async function fetchState(): Promise<VerdantState | null> {
  try {
    const response = await fetch('/api/state', { cache: 'no-store', credentials: 'same-origin' })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null
    const result = (await response.json()) as VerdantState
    if (!Array.isArray(result.events) || !Array.isArray(result.forms) || !Array.isArray(result.people) || !Array.isArray(result.registrations)) return null
    return result
  } catch {
    return null
  }
}

type VerdantStore = {
  data: VerdantState
  ready: boolean
  serverConnected: boolean
  initialize: () => Promise<void>
  update: (mutate: Mutator) => void
}

let initialization: Promise<void> | null = null
let pollingTimer: number | undefined

export const useVerdantStore = create<VerdantStore>((set, get) => ({
  data: blankState(),
  ready: false,
  serverConnected: false,

  initialize: async () => {
    if (initialization) return initialization
    initialization = (async () => {
      const remote = await fetchState()
      if (remote) set({ data: remote, ready: true, serverConnected: true })
      else set({ data: blankState(), ready: true, serverConnected: false })
      if (pollingTimer) window.clearInterval(pollingTimer)
      pollingTimer = window.setInterval(async () => {
        if (!get().serverConnected) return
        const fresh = await fetchState()
        if (fresh && fresh.updatedAt !== get().data.updatedAt) set({ data: fresh, serverConnected: true })
        else if (!fresh) set({ serverConnected: false })
      }, 5000)
    })()
    return initialization
  },

  update: (mutate) => {
    if (!get().serverConnected) {
      toast.error('Servidor não conectado. Esta alteração não foi salva.')
      return
    }
    const previous = get().data
    const next = mutate(previous)
    next.updatedAt = new Date().toISOString()
    set({ data: next })
    void fetch('/api/state', {
      method: 'PUT',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next),
    }).then((response) => {
      if (!response.ok) throw new Error('Falha ao salvar')
    }).catch(() => {
      set({ data: previous, serverConnected: false })
      toast.error('Falha ao sincronizar com o servidor. A alteração foi desfeita.')
    })
  },
}))
