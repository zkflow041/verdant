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
      <Card className='verdant-login-card mx-auto max-w-none gap-3 rounded-2xl'>
        <CardHeader>
          <CardTitle className='text-lg tracking-tight'>Entrar</CardTitle>
          <CardDescription>
            <span className='block'>Entre com seu acesso individual da equipe Verdant.</span>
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
            <a className='verdant-login-signature-link' href='https://www.instagram.com/scope.deal' target='_blank' rel='noreferrer' aria-label='Scope Connect no Instagram'>
              <img src='/images/scope-connect-colorida.webp' width={512} height={139} loading='lazy' decoding='async' alt='Logo Scope Connect' />
            </a>
          </div>
        </CardFooter>
      </Card>
    </AuthLayout>
  )
}
