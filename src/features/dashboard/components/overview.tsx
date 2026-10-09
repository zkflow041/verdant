import { useMemo, useState } from 'react'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Registration } from '@/features/verdant/data'

type Period = 'day' | 'week' | 'month'
type Bucket = { name: string; total: number }

const dateKey = (date: Date) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(date)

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

function buildBuckets(registrations: Registration[], anchor: Date, period: Period): Bucket[] {
  const start = periodStart(anchor, period)
  if (period === 'day') {
    const totals = Array.from({ length: 24 }, () => 0)
    const key = dateKey(start)
    for (const row of registrations) {
      const created = new Date(row.createdAt)
      if (dateKey(created) !== key) continue
      const hour = Number(new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: 'America/Sao_Paulo' }).format(created))
      totals[hour] += 1
    }
    return totals.map((total, hour) => ({ name: `${String(hour).padStart(2, '0')}h`, total }))
  }
  if (period === 'week') {
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(start)
      date.setDate(start.getDate() + index)
      const key = dateKey(date)
      const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'America/Sao_Paulo' }).format(date).replace('.', '')
      return { name: weekday, total: registrations.filter((row) => dateKey(new Date(row.createdAt)) === key).length }
    })
  }
  const count = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate()
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth(), index + 1)
    const key = dateKey(date)
    return { name: String(index + 1), total: registrations.filter((row) => dateKey(new Date(row.createdAt)) === key).length }
  })
}

export function Overview({ registrations }: { registrations: Registration[] }) {
  const [period, setPeriod] = useState<Period>('month')
  const [anchor, setAnchor] = useState(() => new Date())
  const buckets = useMemo(() => buildBuckets(registrations, anchor, period), [registrations, anchor, period])

  return (
    <div className='space-y-2'>
      <div className='flex flex-wrap items-center justify-between gap-2 px-2'>
        <div className='inline-flex items-center gap-1'>
          {(['day', 'week', 'month'] as const).map((value) => (
            <Button key={value} size='sm' variant={period === value ? 'secondary' : 'ghost'} onClick={() => setPeriod(value)}>
              {{ day: 'Dia', week: 'Semana', month: 'Mês' }[value]}
            </Button>
          ))}
        </div>
        <div className='flex items-center gap-1'>
          <Button size='icon' variant='ghost' aria-label='Período anterior' onClick={() => setAnchor((date) => moveDate(date, period, -1))}><ChevronLeft /></Button>
          <span className='min-w-36 text-center text-sm font-medium capitalize'>{periodLabel(anchor, period)}</span>
          <Button size='icon' variant='ghost' aria-label='Próximo período' onClick={() => setAnchor((date) => moveDate(date, period, 1))}><ChevronRight /></Button>
        </div>
      </div>
      <ResponsiveContainer width='100%' height={310}>
        <BarChart data={buckets}>
          <XAxis dataKey='name' stroke='#888888' fontSize={12} tickLine={false} axisLine={false} />
          <YAxis allowDecimals={false} direction='ltr' stroke='#888888' fontSize={12} tickLine={false} axisLine={false} />
          <Bar dataKey='total' fill='currentColor' radius={[4, 4, 0, 0]} className='fill-primary' />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
