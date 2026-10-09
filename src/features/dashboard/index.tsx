import { Button } from '@/components/ui/button'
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
import { TopNav } from '@/components/layout/top-nav'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Analytics } from './components/analytics'
import { Overview } from './components/overview'
import { RecentSales } from './components/recent-sales'
import { DashboardVerdantShortcut, VerdantReports } from '@/features/verdant'
import { useEffect } from 'react'
import { useVerdantStore } from '@/features/verdant/store'

export function Dashboard() {
  const data = useVerdantStore((state) => state.data)
  const initialize = useVerdantStore((state) => state.initialize)
  useEffect(() => { void initialize() }, [initialize])
  const activeEvents = data.events.filter((event) => event.active).length
  const enabledForms = data.forms.filter((form) => form.enabled).length
  const activeProfessionals = data.people.filter((person) => person.active).length
  const activeDjs = data.people.filter((person) => person.active && person.kind === 'DJ').length
  const activeInfluencers = data.people.filter((person) => person.active && person.kind === 'INFLUENCIADORES').length
  return (
    <>
      <Header>
        <TopNav links={topNav} className='me-auto' />
        <Search />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main>
        <div className='mb-2 flex items-center justify-between space-y-2'>
          <h1 className='text-2xl font-bold tracking-tight'>Resumo</h1>
          <div className='flex items-center space-x-2'>
            <Button>Baixar</Button>
          </div>
        </div>
        <Tabs
          orientation='vertical'
          defaultValue='overview'
          className='space-y-4'
        >
          <div className='w-full overflow-x-auto pb-2'>
            <TabsList>
              <TabsTrigger value='overview'>Visão geral</TabsTrigger>
              <TabsTrigger value='analytics'>Análises</TabsTrigger>
              <TabsTrigger value='reports'>
                Relatórios
              </TabsTrigger>
              <TabsTrigger value='notifications' disabled>
                Notificações
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value='overview' className='space-y-4'>
            <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>Inscrições recebidas</CardTitle>
                  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                    <path d='M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6' />
                  </svg>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>{data.registrations.length}</div>
                  <p className='text-xs text-muted-foreground'>Total registrado nos formulários</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>Eventos ativos</CardTitle>
                  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                    <path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2' />
                    <circle cx='9' cy='7' r='4' />
                    <path d='M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75' />
                  </svg>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>{activeEvents}</div>
                  <p className='text-xs text-muted-foreground'>Na agenda da Verdant</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>Opções de lista habilitadas</CardTitle>
                  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                    <rect width='20' height='14' x='2' y='5' rx='2' />
                    <path d='M2 10h20' />
                  </svg>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>{enabledForms}</div>
                  <p className='text-xs text-muted-foreground'>Combinações de formulário e evento</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-2'>
                  <CardTitle className='text-sm font-medium'>Profissionais cadastrados</CardTitle>
                  <svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeLinecap='round' strokeLinejoin='round' strokeWidth='2' className='h-4 w-4 text-muted-foreground'>
                    <path d='M22 12h-4l-3 9L9 3l-3 9H2' />
                  </svg>
                </CardHeader>
                <CardContent>
                  <div className='text-2xl font-bold'>{activeProfessionals}</div>
                  <p className='text-xs text-muted-foreground'>{activeDjs} DJs · {activeInfluencers} Influencers ativos</p>
                </CardContent>
              </Card>
            </div>
            <div className='grid grid-cols-1 gap-4 lg:grid-cols-7'>
              <Card className='col-span-1 lg:col-span-4'>
                <CardHeader><CardTitle>Inscrições por período</CardTitle></CardHeader>
                <CardContent className='ps-2'><Overview registrations={data.registrations} /></CardContent>
              </Card>
              <Card className='col-span-1 lg:col-span-3'>
                <CardHeader>
                  <CardTitle>Inscrições recentes</CardTitle>
                  <CardDescription>Respostas recebidas pelos formulários Verdant.</CardDescription>
                </CardHeader>
                <CardContent><RecentSales registrations={data.registrations} /></CardContent>
              </Card>
            </div>
          </TabsContent>
          <TabsContent value='analytics' className='space-y-4'><Analytics /></TabsContent>
          <TabsContent value='reports' className='space-y-4'><VerdantReports data={data} embedded /></TabsContent>
        </Tabs>
        <DashboardVerdantShortcut />
      </Main>
    </>
  )
}

const topNav = [
  { title: 'Visão geral', href: 'dashboard/overview', isActive: true, disabled: false },
  { title: 'Clientes', href: '/verdant/inscricoes', isActive: false, disabled: false },
  { title: 'Produtos', href: 'dashboard/products', isActive: false, disabled: true },
  { title: 'Configurações', href: 'dashboard/settings', isActive: false, disabled: true },
]
