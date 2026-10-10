import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { FormKey, Registration } from '@/features/verdant/data'

const formSeries: { key: FormKey; label: string; color: string }[] = [
  { key: 'DJS', label: 'DJs', color: '#3186a0' },
  { key: 'INFLUENCIADORES', label: 'Influencers', color: '#8067bd' },
  { key: 'LISTA_LOVERS', label: 'Lovers', color: '#ca6688' },
  { key: 'VIP', label: 'VIP', color: '#c19746' },
  { key: 'ANIVERSARIO', label: 'Aniversário', color: '#57a27a' },
]

function localDateKey(date: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return part('year') + '-' + part('month') + '-' + part('day')
}

function startOfCurrentWeek(date = new Date()) {
  const start = new Date(localDateKey(date) + 'T12:00:00Z')
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7))
  return start.toISOString().slice(0, 10)
}

function shiftWeek(weekStart: string, amount: number) {
  const date = new Date(weekStart + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + amount * 7)
  return date.toISOString().slice(0, 10)
}

function formatRange(weekStart: string) {
  const start = new Date(weekStart + 'T12:00:00Z')
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 6)
  const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', timeZone: 'UTC' }
  const format = (date: Date) => new Intl.DateTimeFormat('pt-BR', options).format(date).replace('.', '')
  return format(start) + ' – ' + format(end)
}

export function Overview({ registrations }: { registrations: Registration[]; events?: unknown[] }) {
  const [weekStart, setWeekStart] = useState(() => startOfCurrentWeek())
  const currentWeekStart = startOfCurrentWeek()
  const weekEnd = useMemo(() => shiftWeek(weekStart, 1), [weekStart])
  const counts = useMemo(() => {
    const byList = new Map<FormKey, number>(formSeries.map(({ key }) => [key, 0] as const))
    for (const registration of registrations) {
      const key = localDateKey(new Date(registration.createdAt))
      if (key < weekStart || key >= weekEnd) continue
      byList.set(registration.formKey, (byList.get(registration.formKey) ?? 0) + 1)
    }
    return formSeries.map((series) => ({ ...series, total: byList.get(series.key) ?? 0 }))
  }, [registrations, weekStart, weekEnd])
  const total = counts.reduce((sum, item) => sum + item.total, 0)
  const max = Math.max(1, ...counts.map((item) => item.total))

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <div className='flex items-center gap-1'>
          <Button size='icon' variant='ghost' aria-label='Semana anterior' onClick={() => setWeekStart((value) => shiftWeek(value, -1))}><ChevronLeft /></Button>
          <span className='min-w-32 text-center text-sm font-medium'>{formatRange(weekStart)}</span>
          <Button size='icon' variant='ghost' aria-label='Próxima semana' onClick={() => setWeekStart((value) => shiftWeek(value, 1))}><ChevronRight /></Button>
        </div>
        <Button size='sm' variant='outline' disabled={weekStart === currentWeekStart} onClick={() => setWeekStart(currentWeekStart)}>Esta semana</Button>
      </div>
      <div className='space-y-3' role='list' aria-label='Inscrições por lista nesta semana'>
        {counts.map(({ key, label, color, total: listTotal }) => (
          <div key={key} role='listitem' className='grid grid-cols-[minmax(78px,1fr)_minmax(60px,2fr)_2rem] items-center gap-3'>
            <span className='flex min-w-0 items-center gap-2 text-sm'>
              <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ backgroundColor: color }} />
              <span className='truncate'>{label}</span>
            </span>
            <div className='h-2 overflow-hidden rounded-full bg-muted'>
              <div className='h-full rounded-full transition-[width]' style={{ width: (listTotal ? Math.max(6, (listTotal / max) * 100) : 0) + '%', backgroundColor: color }} />
            </div>
            <span className='text-right text-sm tabular-nums'>{listTotal}</span>
          </div>
        ))}
      </div>
      <p className='text-xs text-muted-foreground'>{total.toLocaleString('pt-BR')} inscrições nesta semana.</p>
    </div>
  )
}
