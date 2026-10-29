import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'

const dates = [
  { iso: '2026-10-29', label: 'Qui · 29/10' },
  { iso: '2026-10-30', label: 'Sex · 30/10' },
  { iso: '2026-10-31', label: 'Sáb · 31/10' },
  { iso: '2026-11-01', label: 'Dom · 01/11' },
]

function EquipeTestes() {
  const [selected, setSelected] = useState<string[]>([])
  const [week, setWeek] = useState('2026-10-26')
  const [notice, setNotice] = useState('')
  const toggle = (iso: string) => {
    setNotice('')
    setSelected(current => current.includes(iso) ? current.filter(day => day !== iso) : [...current, iso])
  }
  const visibleDates = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(week + 'T12:00:00Z')
    date.setUTCDate(date.getUTCDate() + index)
    const iso = date.toISOString().slice(0, 10)
    const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' }).format(date)
    return { iso, label }
  })
  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <header className="space-y-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Verdant · Ambiente de testes</p>
        <h1 className="text-3xl font-bold">Disponibilidade semanal da equipe</h1>
        <p className="text-muted-foreground">Protótipo isolado: não consulta, altera ou exclui cadastros, inscrições e escalas reais.</p>
      </header>
      <section className="rounded-xl border bg-card p-5 space-y-4">
        <label className="block space-y-2">
          <span className="font-medium">Segunda-feira da semana</span>
          <input className="block rounded-md border bg-background px-3 py-2" type="date" value={week} onChange={event => { setWeek(event.target.value); setSelected([]); setNotice('') }} />
        </label>
        <p className="text-sm text-muted-foreground">Marque os dias em que você pode trabalhar. Nenhum dia é selecionado automaticamente.</p>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {visibleDates.map(day => <label key={day.iso} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3">
            <input type="checkbox" checked={selected.includes(day.iso)} onChange={() => toggle(day.iso)} />
            <span>{day.label}</span>
          </label>)}
        </div>
        <p aria-live="polite" className="text-sm">Datas selecionadas: {selected.length ? selected.slice().sort().map(iso => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'))).join(', ') : 'Nenhuma'}</p>
        <button type="button" className="rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground" onClick={() => setNotice('Simulação concluída. Nenhuma informação foi salva no banco de dados.')}>Simular envio</button>
        {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
      </section>
      <section className="rounded-xl border p-5 space-y-2">
        <h2 className="text-lg font-semibold">Critérios de validação</h2>
        <p>Uma pessoa por cadastro; uma disponibilidade vigente por semana; alterações versionadas; registros anteriores preservados; escalas independentes.</p>
        <p className="text-sm text-muted-foreground">A identificação de duplicados e a migração de dados reais serão testadas somente após backup e disponibilização de ambiente de homologação.</p>
      </section>
    </main>
  )
}

export const Route = createFileRoute('/_authenticated/testes')({
  component: EquipeTestes,
})
