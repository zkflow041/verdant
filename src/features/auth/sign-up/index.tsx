import { Link } from '@tanstack/react-router'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'

export function SignUp() {
  return (
    <AuthLayout>
      <Card className='max-w-sm gap-4'>
        <CardHeader>
          <CardTitle className='text-lg tracking-tight'>Acesso da equipe</CardTitle>
          <CardDescription>
            O cadastro público está desativado. Solicite sua conta ao administrador da Central Verdant.{' '}
            <Link
              to='/sign-in'
              className='underline underline-offset-4 hover:text-primary'
            >
              Voltar para o login
            </Link>
          </CardDescription>
        </CardHeader>
        <CardContent><p className='text-sm text-muted-foreground'>Contas são liberadas individualmente pelo administrador.</p></CardContent>
      </Card>
    </AuthLayout>
  )
}
