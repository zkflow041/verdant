import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { Loader2, LogIn } from 'lucide-react'
import { useAuthStore } from '@/stores/auth-store'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

const passwordSchema = z
  .string()
  .min(1, 'Digite sua senha.')
  .min(12, 'A senha precisa ter pelo menos 12 caracteres.')

const REMEMBERED_USERNAME_KEY = 'verdant-remembered-username'

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
  appearance?: 'default' | 'verdant'
}

export function UserAuthForm({
  className,
  redirectTo,
  appearance = 'default',
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [rememberMe, setRememberMe] = useState(() =>
    appearance === 'verdant' && typeof window !== 'undefined' && window.localStorage.getItem(REMEMBERED_USERNAME_KEY) !== null,
  )
  const navigate = useNavigate()
  const { auth } = useAuthStore()
  const formSchema = z.object({
    email: appearance === 'verdant'
      ? z.string().trim().min(1, 'Digite seu nome de usuário.').max(80, 'O nome de usuário é muito longo.')
      : z.email({ error: (iss) => (iss.input === '' ? 'Digite seu e-mail.' : undefined) }),
    password: passwordSchema,
  })

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: appearance === 'verdant' && rememberMe && typeof window !== 'undefined'
        ? window.localStorage.getItem(REMEMBERED_USERNAME_KEY) ?? ''
        : '',
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)
    form.clearErrors('root')
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify(appearance === 'verdant'
          ? { username: data.email, password: data.password, rememberMe }
          : data),
      })
      const result = await response.json() as { error?: string; user?: { accountNo: string; email: string; role: string[]; exp: number } }
      if (!response.ok || !result.user) throw new Error(result.error || 'Não foi possível entrar.')
      if (appearance === 'verdant') {
        if (rememberMe) window.localStorage.setItem(REMEMBERED_USERNAME_KEY, data.email)
        else window.localStorage.removeItem(REMEMBERED_USERNAME_KEY)
      }
      auth.setUser(result.user)
      const targetPath = redirectTo?.startsWith('/') && !redirectTo.startsWith('//') ? redirectTo : '/'
      await navigate({ to: targetPath, replace: true })
    } catch (error) {
      form.setError('root', { message: error instanceof Error ? error.message : 'Falha ao entrar. Tente novamente.' })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{appearance === 'verdant' ? 'Nome de usuário' : 'E-mail'}</FormLabel>
              <FormControl>
                <Input placeholder={appearance === 'verdant' ? 'seu.usuario' : 'nome@exemplo.com'} autoComplete={appearance === 'verdant' ? 'username' : 'email'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              {appearance === 'verdant' ? (
                <div className='verdant-login-password-label'>
                  <FormLabel>Senha</FormLabel>
                </div>
              ) : (
                <>
                  <FormLabel>Senha</FormLabel>
                  <span className='absolute inset-e-0 -top-0.5 text-xs text-muted-foreground'>Acesso gerenciado pela equipe</span>
                </>
              )}
              <FormControl>
                <PasswordInput placeholder='********' autoComplete='current-password' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {appearance === 'verdant' && (
          <label className='flex cursor-pointer items-center gap-2 text-sm text-muted-foreground'>
            <input type='checkbox' checked={rememberMe} onChange={(event) => setRememberMe(event.currentTarget.checked)} />
            Lembrar usuário e manter conectado neste dispositivo
          </label>
        )}
        {appearance === 'verdant' && <p className='text-xs text-muted-foreground'>O usuário é lembrado e a sessão dura até 30 dias; a senha não fica salva no navegador.</p>}
        <Button className={cn('mt-2', appearance === 'verdant' && 'verdant-login-button')} disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Entrar
        </Button>

        {form.formState.errors.root?.message && <p role='alert' className='text-sm text-destructive'>{form.formState.errors.root.message}</p>}
        {appearance === 'verdant' ? (
          <p className='verdant-login-support'>
            Precisa de acesso ou redefinir sua senha?
            <br />
            Fale com a <a className='verdant-login-contact' href='https://www.instagram.com/scope.deal' target='_blank' rel='noreferrer'>@scope.deal</a>.
          </p>
        ) : (
          <p className='text-center text-xs text-muted-foreground'>Precisa de acesso ou redefinir a senha? Fale com a equipe @verdantcwb.</p>
        )}
      </form>
    </Form>
  )
}
