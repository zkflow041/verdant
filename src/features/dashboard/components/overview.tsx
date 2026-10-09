import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { Registration } from '@/features/verdant/data'

const monthName = (date: Date) =>
  new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date)

export function Overview({ registrations }: { registrations: Registration[] }) {
  const now = new Date()
  const months = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + index, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    return {
      name: monthName(date).replace('.', ''),
      total: registrations.filter((item) => item.createdAt.slice(0, 7) === key).length,
    }
  })

  return (
    <ResponsiveContainer width='100%' height={350}>
      <BarChart data={months}>
        <XAxis
          dataKey='name'
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          allowDecimals={false}
          direction='ltr'
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
        />
        <Bar
          dataKey='total'
          fill='currentColor'
          radius={[4, 4, 0, 0]}
          className='fill-primary'
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
