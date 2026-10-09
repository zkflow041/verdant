import { createFileRoute, Link } from '@tanstack/react-router'
import { BookOpen, CalendarDays, ClipboardList, FileDown, ListTodo, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

export const Route = createFileRoute('/_authenticated/help-center/')({ component: HelpCenter })

const topics = [
  { title: 'Resumo', icon: BookOpen, description: 'Leia os indicadores, use as setas para avançar ou voltar no período e alterne entre Dia, Semana e Mês. Inscrições recentes aparecem ao lado do gráfico.' },
  { title: 'Agenda e eventos', icon: CalendarDays, description: 'Clique em uma data vazia para criar um evento ou em um evento para editar nome, data, horário de início e timbrado. Qualquer data pode ser usada, inclusive feriados.' },
  { title: 'Formulários', icon: ClipboardList, description: 'Os cinco links são fixos. Em cada evento, habilite as listas desejadas e configure abertura, encerramento, valor, consumação e horário de acesso. Cada data fecha de forma independente.' },
  { title: 'DJs e Influencers', icon: Users, description: 'Cadastre cada profissional uma vez. Depois, dentro do evento, marque quem deve aparecer naquela data. O vínculo não se repete automaticamente em outros eventos.' },
  { title: 'Clientes e relatórios', icon: FileDown, description: 'Clientes reúne as inscrições recebidas. Em Relatórios, escolha evento e timbrado para a portaria; cada relatório também pode ser impresso/salvo em PDF ou exportado em CSV.' },
  { title: 'Tarefas da equipe', icon: ListTodo, description: 'Crie uma tarefa, defina título, detalhes, responsável, prazo, status e prioridade. As tarefas ficam guardadas no servidor e podem ser reabertas para edição.' },
]

function HelpCenter() {
  return <>
    <Header fixed><Search className='me-auto' /><ThemeSwitch /><ProfileDropdown /></Header>
    <Main className='flex flex-1 flex-col gap-5 sm:gap-6'>
      <div className='flex flex-wrap items-end justify-between gap-3'>
        <div><div className='text-xs font-semibold tracking-[.16em] text-emerald-700 dark:text-emerald-300'>CENTRAL VERDANT</div><h1 className='mt-1 text-2xl font-bold tracking-tight'>Central de ajuda</h1><p className='mt-1 max-w-2xl text-sm text-muted-foreground'>Orientações de uso do painel, organizadas por tela.</p></div>
        <Button asChild variant='outline'><a href='/docs/central-de-ajuda-verdant.pdf' download><BookOpen size={16} /> Baixar guia em PDF</a></Button>
      </div>
      <Card><CardHeader><CardTitle>Fluxo básico da semana</CardTitle><CardDescription>Configure a programação antes de divulgar os links.</CardDescription></CardHeader><CardContent className='grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4'><Step number='1' title='Criar eventos' text='Cadastre as datas e horários previstos.' /><Step number='2' title='Vincular profissionais' text='Escolha DJs e Influencers de cada data.' /><Step number='3' title='Configurar listas' text='Revise condições, abertura e encerramento.' /><Step number='4' title='Testar e divulgar' text='Confira o link público antes de compartilhar.' /></CardContent></Card>
      <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>{topics.map((topic) => <Card key={topic.title}><CardHeader className='flex flex-row items-start gap-3 space-y-0'><span className='grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'><topic.icon size={18} /></span><div><CardTitle className='text-base'>{topic.title}</CardTitle><CardDescription className='mt-2 leading-relaxed'>{topic.description}</CardDescription></div></CardHeader></Card>)}</div>
      <Card><CardHeader><CardTitle>Atalhos</CardTitle><CardDescription>Acesse as áreas principais do trabalho.</CardDescription></CardHeader><CardContent className='flex flex-wrap gap-2'><Button asChild variant='outline'><Link to='/verdant/agenda'>Agenda</Link></Button><Button asChild variant='outline'><Link to='/verdant/formularios'>Formulários</Link></Button><Button asChild variant='outline'><Link to='/verdant/inscricoes'>Clientes</Link></Button><Button asChild variant='outline'><Link to='/verdant/exportacoes'>Relatórios</Link></Button><Button asChild variant='outline'><Link to='/tasks'>Tarefas</Link></Button></CardContent></Card>
      <p className='text-center text-xs text-muted-foreground'>As integrações com WhatsApp, Telegram, Gmail, Meta e Analytics exigem autorização e credenciais próprias; os cartões de Apps não indicam conexão ativa.</p>
    </Main>
  </>
}

function Step({ number, title, text }: { number: string; title: string; text: string }) { return <div className='flex gap-3 rounded-xl bg-muted/45 p-3'><span className='grid size-7 shrink-0 place-items-center rounded-full bg-background text-xs font-bold'>{number}</span><div><b>{title}</b><p className='mt-1 text-xs leading-relaxed text-muted-foreground'>{text}</p></div></div> }
