import { create } from 'zustand'
import { emptyState, type Registration, type VerdantState } from './data'

const STORAGE_KEY = 'verdant.operation.v1'
type Mutator = (state: VerdantState) => VerdantState

function readLocal(): VerdantState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? (JSON.parse(stored) as VerdantState) : emptyState()
  } catch {
    return emptyState()
  }
}

function writeLocal(state: VerdantState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    channel?.postMessage(state)
  } catch {
    // Local fallback remains available for private browsing or a full storage quota.
  }
}

let channel: BroadcastChannel | null = null
let initialization: Promise<void> | null = null

async function fetchState(): Promise<VerdantState | null> {
  try {
    const response = await fetch('/api/state', { cache: 'no-store' })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) {
      return null
    }
    const result = (await response.json()) as VerdantState
    if (!Array.isArray(result.events) || !Array.isArray(result.forms)) return null
    return result
  } catch {
    return null
  }
}

type SubmissionInput = Omit<Registration, 'id' | 'createdAt' | 'status'>

type VerdantStore = {
  data: VerdantState
  ready: boolean
  serverConnected: boolean
  initialize: () => Promise<void>
  update: (mutate: Mutator) => void
  submit: (registration: SubmissionInput) => Promise<'server' | 'local'>
}

export const useVerdantStore = create<VerdantStore>((set, get) => ({
  data: emptyState(),
  ready: false,
  serverConnected: false,

  initialize: async () => {
    if (initialization) return initialization
    initialization = (async () => {
      const local = readLocal()
      set({ data: local, ready: true })
      const remote = await fetchState()
      if (remote) {
        set({ data: remote, serverConnected: true })
        writeLocal(remote)
      }
      if ('BroadcastChannel' in window) {
        channel = new BroadcastChannel('verdant-operation')
        channel.onmessage = (event: MessageEvent<VerdantState>) => {
          if (event.data?.events && event.data?.forms) set({ data: event.data })
        }
      }
      window.addEventListener('storage', (event) => {
        if (event.key !== STORAGE_KEY || !event.newValue) return
        try {
          set({ data: JSON.parse(event.newValue) as VerdantState })
        } catch {
          // Ignore an incomplete write from another tab.
        }
      })
      window.setInterval(async () => {
        if (!get().serverConnected) return
        const fresh = await fetchState()
        if (fresh && fresh.updatedAt !== get().data.updatedAt) {
          set({ data: fresh })
          writeLocal(fresh)
        }
      }, 5000)
    })()
    return initialization
  },

  update: (mutate) => {
    const next = mutate(get().data)
    next.updatedAt = new Date().toISOString()
    set({ data: next })
    writeLocal(next)
    if (get().serverConnected) {
      void fetch('/api/state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      }).catch(() => set({ serverConnected: false }))
    }
  },

  submit: async (registration) => {
    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registration),
      })
      const contentType = response.headers.get('content-type') ?? ''
      if (contentType.includes('application/json')) {
        const result = (await response.json()) as { error?: string; state?: VerdantState }
        if (!response.ok) throw new Error(result.error || 'Não foi possível enviar a inscrição.')
        if (result.state) {
          set({ data: result.state, serverConnected: true })
          writeLocal(result.state)
        } else {
          const remote = await fetchState()
          if (remote) set({ data: remote, serverConnected: true })
        }
        return 'server'
      }
    } catch (error) {
      if (error instanceof Error && error.message && !/failed to fetch|networkerror/i.test(error.message)) {
        throw error
      }
    }

    const current = get().data
    const next = {
      ...current,
      registrations: [
        {
          ...registration,
          id: `reg-${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
          status: 'Recebido',
        },
        ...current.registrations,
      ],
      updatedAt: new Date().toISOString(),
    }
    set({ data: next })
    writeLocal(next)
    return 'local'
  },
}))
