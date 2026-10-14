import { Button } from '@/components/ui/button'
import { Link } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Analytics } from './components/analytics'
import { EventsSummary, MetaPixelStatusCard } from './components/events-summary'
import { Overview } from './components/overview'
import { RecentSales } from './components/recent-sales'
import { DashboardVerdantShortcut, VerdantReports } from '@/features/verdant'
import { useEffect, useState } from 'react'
import { dashboardMetricWidgetIds, dashboardWidgetIds } from './dashboard-modules'
import { useVerdantStore } from '@/features/verdant/store'
import { visibleRegistrations } from '@/features/verdant/data'
import { LocalizedText } from '@/context/language-provider'

export function Dashboard() {
  const data = useVerdantStore((state) => state.data)
  const initialize = useVerdantStore((state) => state.initialize)
  const [visibleWidgets, setVisibleWidgets] = useState<string[]>(dashboardWidgetIds)
  useEffect(() => { void initialize() }, [initialize])
  useEffect(() => {
    let alive = true
    fetch('/api/preferences', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        if (!response.ok) return null
        return await response.json() as { dashboardWidgets?: string[] }
      })
      .then((value) => {
        if (!alive || !value || !Array.isArray(value.dashboardWidgets) || !value.dashboardWidgets.length) return
        const allowed = new Set<string>(dashboardWidgetIds)
        const saved = value.dashboardWidgets.filter((id) => allowed.has(id))
        if (saved.length) setVisibleWidgets(saved)
      })
      .catch(() => undefined)
    return () => { alive = false }
  }, [])
  const isWidgetVisible = (id: string) => visibleWidgets.includes(id)
  const visibleMetricCount = dashboardMetricWidgetIds.filter(isWidgetVisible).length
  const metricGridClass = visibleMetricCount === 1
    ? 'grid gap-4 grid-cols-1'
    : visibleMetricCount === 2
      ? 'grid gap-4 sm:grid-cols-2'
      : visibleMetricCount === 3
        ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3'
        : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'
  const activeEvents = data.events.filter((event) => event.active).length
  const enabledForms = data.forms.filter((form) => form.enabled).length
  const activeProfessionals = data.people.filter((person) => person.active).length
  const activeDjs = data.people.filter((person) => person.active && person.kind === 'DJ').length
  const activeInfluencers = data.people.filter((person) => person.active && person.kind !== 'DJ').length
  const shownRegistrations = visibleRegistrations(data)
  return (
    <>
      <Header>
        <div className='min-w-0 flex-1'>
          <Search />
        </div>
        <div className='flex shrink-0 items-center gap-0.5'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight'>{<LocalizedText text={"Resumo"} />}</h1>
          <Button asChild variant='outline'><Link to='/verdant/exportacoes'>{<LocalizedText text={"Relatórios"} />}</Link></Button>
        </div>
        <Tabs
          orientation='vertical'
          defaultValue='overview'
          className='space-y-4'
        >
          <div className='w-full overflow-x-auto pb-2'>
            <TabsList>
              <TabsTrigger value='overview'>{<LocalizedText text={"Visão geral"} />}</TabsTrigger>
              <TabsTrigger value='analytics'>{<LocalizedText text={"Tráfego"} />}</TabsTrigger>
              <TabsTrigger value='reports'>{<LocalizedText text={"Relatórios"} />}</TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='overview' className='space-y-4'>
            <MetaPixelStatusCard />
            <EventsSummary data={data} />
            <div className={metricGridClass}>
              {isWidgetVisible('registration-count') && (
                <Card>
                  <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                    <CardTitle className='text-sm font-medium'>{<LocalizedText text={"Inscrições recebidas"} />}</CardTitle>
                    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                      <path d='M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' />
                    </svg>
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-bold'>{shownRegistrations.length}</div>
                    <p className='text-xs text-muted-foreground'>{<LocalizedText text={"Total registrado nos formulários"} />}</p>
                  </CardContent>
                </Card>
              )}
              {isWidgetVisible('active-events') && (
                <Card>
                  <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                    <CardTitle className='text-sm font-medium'>{<LocalizedText text={"Eventos ativos"} />}</CardTitle>
                    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                      <path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' />
                      <circle cx='9' cy='7' r='4' />
                      <path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' />
                    </svg>
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-bold'>{activeEvents}</div>
                    <p className='text-xs text-muted-foreground'>{<LocalizedText text={"Na agenda da Verdant"} />}</p>
                  </CardContent>
                </Card>
              )}
              {isWidgetVisible('enabled-forms') && (
                <Card>
                  <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                    <CardTitle className='text-sm font-medium'>{<LocalizedText text={"Opções de lista habilitadas"} />}</CardTitle>
                    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                      <rect width='20' height='14' x='2' y='5' rx='2' />
                      <path d='M2 10h20' />
                    </svg>
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-bold'>{enabledForms}</div>
                    <p className='text-xs text-muted-foreground'>{<LocalizedText text={"Combinações de formulário e evento"} />}</p>
                  </CardContent>
                </Card>
              )}
              {isWidgetVisible('professionals') && (
                <Card>
                  <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                    <CardTitle className='text-sm font-medium'>{<LocalizedText text={"Profissionais cadastrados"} />}</CardTitle>
                    <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                      <path d='M22 12h-4l-3 9L9 3l-3 9H2' />
                    </svg>
                  </CardHeader>
                  <CardContent>
                    <div className='text-2xl font-bold'>{activeProfessionals}</div>
                    <p className='text-xs text-muted-foreground'>{activeDjs} DJs · {activeInfluencers} Influencers ativos</p>
                  </CardContent>
                </Card>
              )}
            </div>
            {(isWidgetVisible('period-chart') || isWidgetVisible('recent-registrations')) && (
              <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
                {isWidgetVisible('period-chart') && (
                  <Card className={'col-span-1 ' + (isWidgetVisible('recent-registrations') ? 'lg:col-span-4' : 'lg:col-span-7')}>
                    <CardHeader>
                      <CardTitle>{<LocalizedText text={"Agenda e inscrições por período"} />}</CardTitle>
                      <CardDescription>{<LocalizedText text={"Alterne entre eventos agendados, inscrições totais e inscrições separadas por lista."} />}</CardDescription>
                    </CardHeader>
                    <CardContent className='ps-2'><Overview registrations={shownRegistrations} events={data.events} /></CardContent>
                  </Card>
                )}
                {isWidgetVisible('recent-registrations') && (
                  <Card className={'col-span-1 ' + (isWidgetVisible('period-chart') ? 'lg:col-span-3' : 'lg:col-span-7')}>
                    <CardHeader>
                      <CardTitle>{<LocalizedText text={"Inscrições recentes"} />}</CardTitle>
                      <CardDescription>{<LocalizedText text={"Respostas recebidas pelos formulários Verdant."} />}</CardDescription>
                    </CardHeader>
                    <CardContent><RecentSales registrations={shownRegistrations} /></CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
          <TabsContent value='analytics' className='space-y-4'><Analytics /></TabsContent>
          <TabsContent value='reports' className='space-y-4'><VerdantReports data={data} embedded /></TabsContent>
        </Tabs>
        {isWidgetVisible('list-operation') && <DashboardVerdantShortcut />}
      </Main>
    </>
  )
}

