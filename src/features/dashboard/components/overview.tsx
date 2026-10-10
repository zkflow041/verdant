import { useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Registration, VerdantEvent, FormKey } from '@/features/verdant/data'

type Period = 'day' | 'week' | 'month'
type ChartMode = 'registrations' | 'agenda' | 'lists' | 'list-totals'
type Bucket = { name: string; total: number } & Partial<Record<FormKey, number>>

const formSeries: { key: FormKey; label: string; color: string }[] = [
  { key: 'DJS', label: 'DJs', color: '#3186a0' },
  { key: 'INFLUENCIADORES', label: 'Influencers', color: '#8067bd' },
  { key: 'LISTA_LOVERS', label: 'Lovers', color: '#ca6688' },
  { key: 'VIP', label: 'VIP', color: '#c19746' },
  { key: 'ANIVERSARIO', label: 'Aniversário', color: '#57a27a' },
]

const dateKey = (date: Date) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? ''
  return part('year') + '-' + part('month') + '-' + part('day')
}

const monthName = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(date)

const shortDate = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'America/Sao_Paulo' }).format(date).replace('.', '')

function moveDate(date: Date, period: Period, amount: number) {
  const next = new Date(date)
  if (period === 'day') next.setDate(next.getDate() + amount)
  else if (period === 'week') next.setDate(next.getDate() + amount * 7)
  else next.setMonth(next.getMonth() + amount, 1)
  return next
}

function periodStart(date: Date, period: Period) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  if (period === 'week') {
    const offset = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - offset)
  }
  if (period === 'month') start.setDate(1)
  return start
}

function periodLabel(date: Date, period: Period) {
  const start = periodStart(date, period)
  if (period === 'day') return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(start)
  if (period === 'month') return monthName(start)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  return `${shortDate(start)} – ${shortDate(end)}${start.getMonth() === end.getMonth() ? ` ${start.getFullYear()}` : ` ${end.getFullYear()}`}`
}

function periodBuckets(anchor: Date, period: Period, mode: ChartMode): { name: string; key?: string; hour?: number }[] {
  const start = periodStart(anchor, period)
  if (period === 'day') {
    if (mode === 'agenda') return [{ name: 'Eventos' }]
    return Array.from({ length: 24 }, (_, hour) => ({ name: `${String(hour).padStart(2, '0')}h`, key: dateKey(start), hour }))
  }
  const count = period === 'week' ? 7 : new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' }).format(date).replace('.', '')
    return { name: period === 'week' ? weekday : String(index + 1), key: dateKey(date) }
  })
}

function buildBuckets(registrations: Registration[], events: VerdantEvent[], anchor: Date, period: Period, mode: ChartMode): Bucket[] {
  const buckets = periodBuckets(anchor, period, mode)
  if (mode === 'agenda') {
    if (period === 'day') {
      const key = dateKey(periodStart(anchor, period))
      return [{ name: 'Eventos', total: events.filter((event) => event.active && event.date === key).length }]
    }
    return buckets.map(({ name, key }) => ({ name, total: events.filter((event) => event.active && event.date === key).length }))
  }

  const registrationsAtBucket = (registration: Registration, bucket: (typeof buckets)[number]) => {
    const created = new Date(registration.createdAt)
    if (period === 'day') {
      const hour = Number(new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(created))
      return dateKey(created) === bucket.key && hour === bucket.hour
    }
    return dateKey(created) === bucket.key
  }

  return buckets.map((bucket) => {
    const matches = registrations.filter((registration) => registrationsAtBucket(registration, bucket))
    const counts = mode === 'lists'
      ? Object.fromEntries(formSeries.map(({ key }) => [key, matches.filter((registration) => registration.formKey === key).length])) as Partial<Record<FormKey, number>>
      : {}
    return { name: bucket.name, total: matches.length, ...counts }
  })
}

export function Overview({ registrations, events = [] }: { registrations: Registration[]; events?: VerdantEvent[] }) {
  const [period, setPeriod] = useState<Period>('month')
  const [mode, setMode] = useState<ChartMode>('registrations')
  const [anchor, setAnchor] = useState(() => new Date())
  const buckets = useMemo(() => buildBuckets(registrations, events, anchor, period, mode === 'list-totals' ? 'lists' : mode), [registrations, events, anchor, period, mode])
  const total = buckets.reduce((sum, bucket) => sum + bucket.total, 0)
  const listTotals = useMemo(() => formSeries.map(({ key, label, color }) => ({
    key, label, color,
    total: buckets.reduce((sum, bucket) => sum + (bucket[key] ?? 0), 0),
  })), [buckets])
  const maxListTotal = Math.max(1, ...listTotals.map((item) => item.total))
  const modeLabels: Record<ChartMode, string> = { registrations: 'Inscrições', agenda: 'Agenda', lists: 'Inscrições por lista', 'list-totals': 'Totais por lista' }

  return (
    <div className='space-y-2'>
      <div className='flex flex-wrap items-center justify-between gap-2 px-2'>
        <div className='inline-flex flex-wrap items-center gap-1' aria-label='Tipo de gráfico'>
          {(['registrations', 'agenda', 'lists', 'list-totals'] as const).map((value) => (
            <Button key={value} size='sm' variant={mode === value ? 'secondary' : 'ghost'} aria-pressed={mode === value} onClick={() => setMode(value)}>
              {modeLabels[value]}
            </Button>
          ))}
        </div>
        <div className='flex items-center gap-1'>
          {(['day', 'week', 'month'] as const).map((value) => (
            <Button key={value} size='sm' variant={period === value ? 'secondary' : 'ghost'} aria-pressed={period === value} onClick={() => setPeriod(value)}>
              {{ day: 'Dia', week: 'Semana', month: 'Mês' }[value]}
            </Button>
          ))}
          {period === 'week' && <Button size='sm' variant='outline' disabled={dateKey(periodStart(anchor, 'week')) === dateKey(periodStart(new Date(), 'week'))} onClick={() => setAnchor(new Date())}>Esta semana</Button>}
        </div>
      </div>
      <div className='flex items-center justify-center gap-1'>
        <Button size='icon' variant='ghost' aria-label='Período anterior' onClick={() => setAnchor((date) => moveDate(date, period, -1))}><ChevronLeft /></Button>
        <span className='min-w-36 text-center text-sm font-medium capitalize'>{periodLabel(anchor, period)}</span>
        <Button size='icon' variant='ghost' aria-label='Próximo período' onClick={() => setAnchor((date) => moveDate(date, period, 1))}><ChevronRight /></Button>
      </div>
      <p className='px-2 text-xs text-muted-foreground'>{mode === 'agenda' ? `${total} eventos ativos neste período` : `${total} inscrições recebidas neste período`}</p>
      {mode === 'list-totals' ? (
        <div className='space-y-3 py-2' role='list' aria-label='Inscrições por lista no período'>
          {listTotals.map(({ key, label, color, total: listTotal }) => (
            <div key={key} role='listitem' className='grid grid-cols-[minmax(78px,1fr)_minmax(60px,2fr)_2rem] items-center gap-3'>
              <span className='flex min-w-0 items-center gap-2 text-sm'>
                <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ backgroundColor: color }} />
                <span className='truncate'>{label}</span>
              </span>
              <div className='h-2 overflow-hidden rounded-full bg-muted'>
                <div className='h-full rounded-full transition-[width]' style={{ width: (listTotal ? Math.max(6, (listTotal / maxListTotal) * 100) : 0) + '%', backgroundColor: color }} />
              </div>
              <span className='text-right text-sm tabular-nums'>{listTotal}</span>
            </div>
          ))}
        </div>
      ) : (
        <ResponsiveContainer width='100%' height={310}>
          <BarChart data={buckets} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} strokeDasharray='3 3' className='stroke-border' />
          <XAxis dataKey='name' stroke='#888888' fontSize={12} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} direction='ltr' stroke='#888888' fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip formatter={(value, name) => [value, mode === 'lists' ? formSeries.find((series) => series.key === name)?.label ?? name : mode === 'agenda' ? 'Eventos' : 'Inscrições']} />
          {mode === 'lists' ? <>
            <Legend verticalAlign='top' height={32} formatter={(value) => formSeries.find((series) => series.key === value)?.label ?? value} />
            {formSeries.map(({ key, label, color }) => <Bar key={key} dataKey={key} name={label} stackId='lists' fill={color} />)}
          </> : <Bar dataKey='total' fill={mode === 'agenda' ? '#58a27a' : '#775ac9'} radius={[4, 4, 0, 0]} />}
          </BarChart>
        </ResponsiveContainer>
      )}
    </div>
  )
}
