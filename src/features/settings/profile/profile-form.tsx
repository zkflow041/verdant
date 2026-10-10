import { LocalizedText, useLanguage } from '@/context/language-provider'
import { z } from 'zod'
import { useFieldArray, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { showSubmittedData } from '@/lib/show-submitted-data'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const createProfileFormSchema = (translate: (text: string) => string) => z.object({
  username: z
    .string(translate('Digite seu nome de usuário.'))
    .min(2, translate('O nome de usuário deve ter pelo menos 2 caracteres.'))
    .max(30, translate('O nome de usuário deve ter no máximo 30 caracteres.')),
  email: z.email({
    error: (iss) =>
      iss.input === undefined
        ? translate('Selecione um e-mail para exibir.')
        : undefined,
  }),
  bio: z.string().max(160, translate('A bio deve ter no máximo 160 caracteres.')),
  urls: z
    .array(
      z.object({
        value: z.url(translate('Digite um endereço válido.')),
      })
    )
    .optional(),
})

type ProfileFormValues = z.infer<ReturnType<typeof createProfileFormSchema>>

// This can come from your database or API.
const defaultValues: Partial<ProfileFormValues> = {
  bio: '',
}

export function ProfileForm() {
  const { translate } = useLanguage()
  const profileFormSchema = createProfileFormSchema(translate)
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues,
    mode: 'onChange',
  })

  const { fields, append } = useFieldArray({
    name: 'urls',
    control: form.control,
  })

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit((data) => showSubmittedData(data))}
        className='space-y-8'
      >
        <FormField
          control={form.control}
          name='username'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{<LocalizedText text="Usuário" />}</FormLabel>
              <FormControl>
                <Input placeholder={translate('Ex.: Equipe Verdant')} {...field} />
              </FormControl>
              <FormDescription>{<LocalizedText text="Este é o nome público exibido no perfil. Você pode alterá-lo uma vez a cada 30 dias." leadingSpace trailingSpace />}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{<LocalizedText text="E-mail" />}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={translate('Selecione um e-mail verificado para exibir')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value='m@example.com'>m@example.com</SelectItem>
                  <SelectItem value='m@google.com'>m@google.com</SelectItem>
                  <SelectItem value='m@support.com'>m@support.com</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Você pode gerenciar os e-mails verificados nas{' '}
                <Link to='/'>{<LocalizedText text="configurações de e-mail" />}</Link>.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='bio'
          render={({ field }) => (
            <FormItem>
              <FormLabel>{<LocalizedText text="Biografia" />}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={translate('Conte um pouco sobre você')}
                  className='resize-none'
                  {...field}
                />
              </FormControl>
              <FormDescription>
                <LocalizedText text='Use @menção para criar links para pessoas e organizações.' />
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div>
          {fields.map((field, index) => (
            <FormField
              control={form.control}
              key={field.id}
              name={`urls.${index}.value`}
              render={({ field }) => (
                <FormItem>
                  <FormLabel className={cn(index !== 0 && 'sr-only')}>{<LocalizedText text="Links" leadingSpace trailingSpace />}</FormLabel>
                  <FormDescription className={cn(index !== 0 && 'sr-only')}>{<LocalizedText text="Adicione links do seu site, blog ou redes sociais." leadingSpace trailingSpace />}</FormDescription>
                  <FormControl className={cn(index !== 0 && 'mt-1.5')}>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ))}
          <Button
            type='button'
            variant='outline'
            size='sm'
            className='mt-2'
            onClick={() => append({ value: '' })}
          >{<LocalizedText text="Adicionar link" leadingSpace trailingSpace />}</Button>
        </div>
        <Button type='submit'>{<LocalizedText text="Salvar perfil" />}</Button>
      </form>
    </Form>
  )
}

