import { useEffect, useState } from 'react'
import { AlertCircle, ShieldCheck, UserRound } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'

type TeamMember = { username: string; displayName: string; email: string }

export function Users() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    fetch('/api/team', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => {
        const result = await response.json() as { users?: TeamMember[]; error?: string }
        if (!response.ok) throw new Error(result.error || 'Não foi possível carregar a equipe.')
        return result.users ?? []
      })
      .then((users) => { if (alive) setMembers(users) })
      .catch((reason) => { if (alive) setError(reason instanceof Error ? reason.message : 'Não foi possível carregar a equipe.') })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])

  return <>
    <Header fixed><Search className='me-auto' /><ThemeSwitch /><ProfileDropdown /></Header>
    <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
      <div><h1 className='text-2xl font-bold tracking-tight'>Equipe</h1><p className='text-muted-foreground'>Contas ativas configuradas para acessar a Central Verdant.</p></div>
      <Card><CardHeader><CardTitle>Usuários autorizados</CardTitle><CardDescription>As credenciais não aparecem aqui. A autenticação continua protegida por senha com hash e sessão privada.</CardDescription></CardHeader><CardContent>
        {loading ? <p className='py-8 text-center text-sm text-muted-foreground'>Carregando contas configuradas…</p> : error ? <p role='alert' className='flex items-center gap-2 py-4 text-sm text-destructive'><AlertCircle size={16} />{error}</p> : members.length ? <div className='overflow-x-auto'><table className='w-full min-w-[520px] text-left text-sm'><thead><tr className='border-b text-xs text-muted-foreground'><th className='px-3 py-2'>Membro</th><th className='px-3 py-2'>Nome de usuário</th><th className='px-3 py-2'>E-mail</th><th className='px-3 py-2'>Acesso</th></tr></thead><tbody>{members.map((member) => <tr key={member.username} className='border-b last:border-0'><td className='px-3 py-3 font-medium'>{member.displayName}</td><td className='px-3 py-3'>{member.username}</td><td className='px-3 py-3'>{member.email || '—'}</td><td className='px-3 py-3'><span className='inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300'><ShieldCheck size={15} />Ativo</span></td></tr>)}</tbody></table></div> : <div className='flex items-start gap-3 rounded-lg border border-amber-300/60 bg-amber-50/70 p-4 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100'><UserRound size={18} /><div><b>Nenhuma conta configurada.</b><p className='mt-1'>Cadastre cada membro no painel da Hostinger, na variável VERDANT_USERS_JSON. Use nome de usuário, e-mail e passwordHash; não use senha em texto aberto.</p></div></div>}
      </CardContent></Card>
      <p className='text-xs text-muted-foreground'>Para incluir ou desativar um acesso, altere VERDANT_USERS_JSON na configuração privada do servidor. A lista de responsáveis de tarefas usa as mesmas contas ativas.</p>
    </Main>
  </>
}
