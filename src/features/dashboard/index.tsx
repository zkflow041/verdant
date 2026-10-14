import { Link } from '@tanstack/react-router'
import { CalendarDays, Download, FileText, Headphones, Megaphone, UsersRound } from 'lucide-react'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useVerdantStore } from '@/features/verdant/store'
import { EventsSummary } from './components/events-summary'
import { useEffect } from 'react'
import { LocalizedText } from '@/context/language-provider'

const actions = [
  { to: '/verdant/agenda', title: 'Agenda de eventos', description: 'Crie eventos, configure listas e vincule profissionais.', icon: CalendarDays, action: 'Abrir agenda' },
  { to: '/verdant/inscricoes', title: 'Inscrições', description: 'Consulte e organize as respostas recebidas por evento.', icon: UsersRound, action: 'Ver inscrições' },
  { to: '/verdant/formularios', title: 'Formulários', description: 'Confira os formulários públicos e suas configurações.', icon: FileText, action: 'Gerenciar formulários' },
  { to: '/verdant/djs', title: 'DJs', description: 'Cadastre DJs e gerencie os eventos em que participam.', icon: Headphones, action: 'Gerenciar DJs' },
  { to: '/verdant/influencers', title: 'Influencers', description: 'Cadastre Influencers e gerencie os eventos vinculados.', icon: Megaphone, action: 'Gerenciar Influencers' },
  { to: '/verdant/exportacoes', title: 'Relatórios e exportações', description: 'Gere listas, relatórios e arquivos para a operação.', icon: Download, action: 'Abrir relatórios' },
] as const

export function Dashboard() {
  const initialize = useVerdantStore((state) => state.initialize)
  const data = useVerdantStore((state) => state.data)
  useEffect(() => { void initialize() }, [initialize])

  return (
    <>
      <Header>
        <div className='min-w-0 flex-1'><Search /></div>
        <div className='flex shrink-0 items-center gap-0.5'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>
      <Main>
        <div className='mb-6'>
          <h1 className='text-2xl font-bold tracking-tight'><LocalizedText text='Operação Verdant' /></h1>
          <p className='mt-1 text-sm text-muted-foreground'><LocalizedText text='Escolha uma área para continuar.' /></p>
        </div>
        <div className='grid gap-4 sm:grid-cols-2 xl:grid-cols-3'>
          {actions.map(({ to, title, description, icon: Icon, action }) => (
            <Card key={to} className='flex flex-col'>
              <CardHeader className='pb-3'>
                <div className='mb-2 flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary'><Icon size={20} /></div>
                <CardTitle className='text-base'><LocalizedText text={title} /></CardTitle>
                <CardDescription><LocalizedText text={description} /></CardDescription>
              </CardHeader>
              <CardContent className='mt-auto'>
                <Button asChild variant='outline' size='sm'><Link to={to}><LocalizedText text={action} /></Link></Button>
              </CardContent>
            </Card>
          ))}
        </div>
        <div className='mt-5'>
          <EventsSummary data={data} />
        </div>
      </Main>
    </>
  )
}
