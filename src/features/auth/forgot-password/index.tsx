import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'

export function ForgotPassword() {
  return (
    <AuthLayout>
      <Card className='max-w-sm gap-4 sm:min-w-sm'>
        <CardHeader>
          <CardTitle className='text-lg tracking-tight'>
            Recuperar senha
          </CardTitle>
          <CardDescription>
            A redefinição de senha é feita pelo administrador, para proteger o acesso individual da equipe.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className='text-sm text-muted-foreground'>Entre em contato com o administrador da Central Verdant para redefinir seu acesso.</p>
        </CardContent>
      </Card>
    </AuthLayout>
  )
}
