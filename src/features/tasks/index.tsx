import { LocalizedText } from '@/context/language-provider'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { TasksDialogs } from './components/tasks-dialogs'
import { TasksPrimaryButtons } from './components/tasks-primary-buttons'
import { TasksProvider, useTasks } from './components/tasks-provider'
import { TasksTable } from './components/tasks-table'

export function Tasks() {
  return (
    <TasksProvider>
      <TasksContent />
    </TasksProvider>
  )
}

function TasksContent() {
  const { tasks, loading } = useTasks()
  return (
    <>
      <Header fixed>
        <Search className='me-auto' />
        <ThemeSwitch />
        <ConfigDrawer />
        <ProfileDropdown />
      </Header>
      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>{<LocalizedText text="Tarefas" />}</h2>
            <p className='text-muted-foreground'>{<LocalizedText text="Atribua responsáveis e prazos para acompanhar o trabalho da equipe." />}</p>
          </div>
          <TasksPrimaryButtons />
        </div>
        {loading ? <p className='py-12 text-center text-sm text-muted-foreground'>{<LocalizedText text="Carregando tarefas salvas no servidor…" />}</p> : <TasksTable data={tasks} />}
      </Main>
      <TasksDialogs />
    </>
  )
}

