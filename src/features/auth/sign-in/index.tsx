import { useSearch } from '@tanstack/react-router'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { AuthLayout } from '../auth-layout'
import { UserAuthForm } from './components/user-auth-form'
import './sign-in.css'

export function SignIn() {
  const { redirect } = useSearch({ from: '/(auth)/sign-in' })

  return (
    <AuthLayout variant='login'>
      <Card className='verdant-login-card max-w-md gap-3 rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-lg tracking-tight'>Entrar</CardTitle>
          <CardDescription>
            <span className='block'>Entre com seu acesso individual da equipe Verdant.</span>
            <span className='mt-1 block'>Acesso gerenciado por <a className='verdant-login-contact' href='https://www.instagram.com/scope.deal' target='_blank' rel='noreferrer'>@scope.deal</a>.</span>
          </CardDescription>
        </CardHeader>
        <CardContent>
          <UserAuthForm redirectTo={redirect} appearance='verdant' />
        </CardContent>
        <CardFooter className='verdant-login-footer'>
          <p className='verdant-login-security'>
            Sessão privada com validade de 12 horas.
            <br />
            Nunca compartilhe sua senha.
          </p>
          <div className='verdant-login-signature'>
            <span>Desenvolvido por</span>
            <img src='/images/scope-connect-colorida.png' alt='Logo Scope Connect' />
            <small><a className='verdant-login-contact' href='https://www.instagram.com/scope.deal' target='_blank' rel='noreferrer'>@scope.deal</a></small>
          </div>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
