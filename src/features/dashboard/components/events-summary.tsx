import { useEffect, useMemo, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AlertTriangle, CheckCircle2, Megaphone } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LocalizedText, useLanguage } from '@/context/language-provider'
import {
  FORM_DEFS, configFor, formatDate, formTitle, isOpen, visibleRegistrations,
  type VerdantState,
} from '@/features/verdant/data'

const todayKey = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())

type ListStatus = 'open' | 'closed' | 'disabled'

export function buildEventSummaries(data: VerdantState, today: string, now = Date.now()) {
  const registrations = visibleRegistrations(data)
  return data.events
    .filter((event) => event.active && event.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name))
    .map((event) => {
      const lists = FORM_DEFS.map((def) => {
        const config = configFor(data, def.key, event.id)
        const status: ListStatus = !config?.enabled ? 'disabled' : isOpen(data, def.key, event.id, now) ? 'open' : 'closed'
        const count = registrations.filter((item) => item.eventId === event.id && item.formKey === def.key).length
        return { key: def.key, status, count }
      })
      const warnings: string[] = []
      if (lists.every((list) => list.status === 'disabled')) warnings.push('Nenhuma lista habilitada para este evento.')
      for (const [key, kind, label] of [['DJS', 'DJ', 'DJs'], ['INFLUENCIADORES', 'INFLUENCIADORES', 'Influencers']] as const) {
        const list = lists.find((item) => item.key === key)
        const linked = data.people.some((person) => person.active && person.kind === kind && person.eventIds.includes(event.id))
        if (list && list.status !== 'disabled' && !linked) warnings.push(`Lista de ${label} habilitada, mas sem profissionais vinculados.`)
      }
      return { event, lists, total: lists.reduce((sum, list) => sum + list.count, 0), warnings }
    })
}

const statusStyle: Record<ListStatus, string> = {
  open: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200',
  closed: 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200',
  disabled: 'bg-muted text-muted-foreground',
}
const statusLabel: Record<ListStatus, string> = { open: 'Aberta', closed: 'Fechada', disabled: 'Não habilitada' }

export function EventsSummary({ data }: { data: VerdantState }) {
  const { translate } = useLanguage()
  const today = todayKey()
  const summaries = useMemo(() => buildEventSummaries(data, today), [data, today])
  const registrations = visibleRegistrations(data)
  const todayCount = registrations.filter((item) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(item.createdAt)) === today).length
  const warnings = summaries.flatMap(({ event, warnings: items }) => items.map((text) => ({ event, text })))

  return (
    <div className='space-y-4'>
      <div className='grid gap-4 sm:grid-cols-3'>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium'>{<LocalizedText text='Inscrições hoje' />}</CardTitle></CardHeader><CardContent><div className='text-3xl font-bold'>{todayCount}</div></CardContent></Card>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium'>{<LocalizedText text='Próximos eventos' />}</CardTitle></CardHeader><CardContent><div className='text-3xl font-bold'>{summaries.length}</div></CardContent></Card>
        <Card><CardHeader className='pb-2'><CardTitle className='text-sm font-medium'>{<LocalizedText text='Inscrições nos próximos eventos' />}</CardTitle></CardHeader><CardContent><div className='text-3xl font-bold'>{summaries.reduce((sum, item) => sum + item.total, 0)}</div></CardContent></Card>
      </div>
      {warnings.length > 0 && (
        <Card className='border-amber-300/70'>
          <CardHeader className='pb-2'><CardTitle className='flex items-center gap-2 text-base'><AlertTriangle size={18} />{<LocalizedText text='Precisa de atenção' />}</CardTitle></CardHeader>
          <CardContent><ul className='space-y-1 text-sm'>{warnings.map(({ event, text }) => <li key={event.id + text}><b>{event.name}</b> · {formatDate(event.date)} — {translate(text)}</li>)}</ul></CardContent>
        </Card>
      )}
      <Card>
        <CardHeader>
          <CardTitle>{<LocalizedText text='Próximos eventos e listas' />}</CardTitle>
          <CardDescription>{<LocalizedText text='Inscrições por lista e se cada lista está aberta agora.' />}</CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          {summaries.length === 0 && <p className='text-sm text-muted-foreground'>{<LocalizedText text='Nenhum evento ativo a partir de hoje. Crie um na Agenda.' />}</p>}
          {summaries.map(({ event, lists, total }) => (
            <div key={event.id} className='rounded-lg border p-3'>
              <div className='flex flex-wrap items-baseline justify-between gap-2'>
                <div><b>{event.name}</b> <span className='text-sm text-muted-foreground'>· {formatDate(event.date, { weekday: 'long', day: '2-digit', month: '2-digit' })}</span></div>
                <span className='text-sm font-medium'>{total} {translate('inscrições')}</span>
              </div>
              <div className='mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-5'>
                {lists.map((list) => (
                  <div key={list.key} className='rounded-md bg-muted/40 p-2 text-sm'>
                    <div className='truncate text-xs text-muted-foreground'>{translate(formTitle(list.key))}</div>
                    <div className='flex items-center justify-between gap-2'>
                      <span className='text-xl font-semibold'>{list.count}</span>
                      <Badge variant='secondary' className={statusStyle[list.status]}>{translate(statusLabel[list.status])}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

export function MetaPixelStatusCard() {
  const [state, setState] = useState<'loading' | 'on' | 'off' | 'denied'>('loading')
  useEffect(() => {
    let alive = true
    fetch('/api/admin/integrations', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) return 'denied' as const
        if (!response.ok) return 'off' as const
        const result = await response.json() as { settings?: { metaPixelId?: string } }
        return result.settings?.metaPixelId ? 'on' as const : 'off' as const
      })
      .catch(() => 'off' as const)
      .then((value) => { if (alive) setState(value) })
    return () => { alive = false }
  }, [])
  if (state === 'loading' || state === 'denied') return null
  return (
    <Card>
      <CardContent className='flex flex-wrap items-center gap-3 pt-6'>
        {state === 'on' ? <CheckCircle2 className='text-emerald-600' size={20} /> : <Megaphone size={20} />}
        <div className='min-w-0 flex-1 text-sm'>
          <b>Meta Pixel</b> · {state === 'on'
            ? <LocalizedText text='ativo nos formulários públicos (PageView e Lead).' />
            : <LocalizedText text='ainda não configurado. Informe o ID para medir visitas e inscrições dos anúncios.' />}
        </div>
        <Button asChild size='sm' variant={state === 'on' ? 'outline' : 'default'}><Link to='/apps'>{state === 'on' ? <LocalizedText text='Alterar ID' /> : <LocalizedText text='Configurar Meta Pixel' />}</Link></Button>
      </CardContent>
    </Card>
  )
}
