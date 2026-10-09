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

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Digite seu e-mail.' : undefined),
  }),
  password: z
    .string()
    .min(1, 'Digite sua senha.')
    .min(12, 'A senha precisa ter pelo menos 12 caracteres.'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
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
        body: JSON.stringify(data),
      })
      const result = await response.json() as { error?: string; user?: { accountNo: string; email: string; role: string[]; exp: number } }
      if (!response.ok || !result.user) throw new Error(result.error || 'Não foi possível entrar.')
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
              <FormLabel>E-mail</FormLabel>
              <FormControl>
                <Input placeholder='nome@exemplo.com' {...field} />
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
              <FormLabel>Senha</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
              <span className='absolute inset-e-0 -top-0.5 text-xs text-muted-foreground'>Acesso gerenciado pela equipe</span>
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Entrar
        </Button>

        {form.formState.errors.root?.message && <p role='alert' className='text-sm text-destructive'>{form.formState.errors.root.message}</p>}
        <p className='text-center text-xs text-muted-foreground'>Precisa de acesso ou redefinir a senha? Fale com o administrador da Central Verdant.</p>
      </form>
    </Form>
  )
}
