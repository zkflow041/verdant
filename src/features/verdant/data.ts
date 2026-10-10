import seed from './seed.json'
import { getCurrentLanguage } from '@/context/language-provider'

export type FormKey =
  | 'DJS'
  | 'INFLUENCIADORES'
  | 'LISTA_LOVERS'
  | 'VIP'
  | 'ANIVERSARIO'

export type VerdantEvent = {
  id: string
  name: string
  date: string
  eventTime: string
  entryValue: number | string
  letterheadId?: '' | 'variacao-1' | 'variacao-2' | 'variacao-3' | 'variacao-4'
  active: boolean
}

export type EventDetails = { track: string; time: string; order: number }
export type Person = {
  id: string
  kind: 'DJ' | 'INFLUENCIADORES'
  name: string
  phone: string
  email: string
  instagram: string
  notes: string
  active: boolean
  eventIds: string[]
  eventDetails: Record<string, EventDetails>
}

export type FormRequiredFields = { name: boolean; whatsapp: boolean; email: boolean; consent: boolean }

export type FormConfig = {
  id: string
  key: FormKey
  eventId: string
  enabled: boolean
  openAt: string
  requiredFields?: FormRequiredFields
  price: number
  start: string
  end: string
  cutoff: string
  consumption: boolean
  extra: string
  publicText: string
  maxGuests: number
  guestPriceMode: '' | 'PORTARIA' | 'FIXO'
  guestPrice: number
  openBarTime: string
  acceptsCake: boolean
  skyConditions: string
  birthdayRule?: string
}

export type Registration = {
  id: string
  formKey: FormKey
  eventId: string
  eventName: string
  eventDate: string
  name: string
  whatsapp: string
  email: string
  consent: boolean
  optionId: string
  optionName: string
  profileType: string
  birthdayDate: string
  guestNames: string[]
  createdAt: string
  status: string
}

export type VerdantState = {
  version: number
  revision: number
  updatedAt: string
  events: VerdantEvent[]
  forms: FormConfig[]
  people: Person[]
  registrations: Registration[]
}

export const FORM_DEFS: { key: FormKey; title: string; description: string; icon: string }[] = [
  {
    key: 'DJS',
    icon: '/images/form-icons/djs.webp',
    title: 'Lista DJs Verdant',
    description:
      'As inscrições abrem na terça-feira, às 20h. Selecione o evento disponível na agenda para consultar a data, o horário e o valor da lista. Depois de escolher a data, selecione o DJ associado especificamente àquele evento. Cada evento encerra as inscrições às 19h da própria data.',
  },
  {
    key: 'INFLUENCIADORES',
    icon: '/images/form-icons/influencers.webp',
    title: 'Lista Influencers Verdant',
    description:
      'As inscrições abrem na terça-feira, às 20h. Selecione o evento disponível na agenda para consultar a data, o horário e o valor da lista. Depois de escolher a data, selecione um Influencer associado àquele evento. Cada evento encerra as inscrições às 19h da própria data.',
  },
  {
    key: 'LISTA_LOVERS',
    icon: '/images/form-icons/lovers.webp',
    title: 'Lista Canal Lover Verdant',
    description:
      'Não perca a chance de garantir sua presença em uma noite incrível com a gente! Selecione o evento disponível na agenda. A opção mostra a data, o valor e o horário da lista. É permitido um nome por resposta. As inscrições encerram às 19h do dia do evento. Não esqueça seu RG e chegue dentro do horário da lista.',
  },
  {
    key: 'VIP',
    icon: '/images/form-icons/vip.webp',
    title: 'Lista VIP Verdant',
    description:
      'Pessoas trans e artistas Drag podem solicitar inclusão na Lista VIP dos eventos habilitados. A entrada VIP é gratuita e liberada após o horário de Open Bar. Para validar a inclusão, apresente-se à equipe responsável depois do encerramento desse período. Artistas Drag devem estar montadas e produzidas no momento da entrada.',
  },
  {
    key: 'ANIVERSARIO',
    icon: '/images/form-icons/aniversario.webp',
    title: 'Lista de Aniversário Verdant',
    description:
      'Celebre seu aniversário em grande estilo na Verdant! O aniversariante tem entrada VIP gratuita. A disponibilidade da área VIP na pista SKY depende de ela estar aberta e da capacidade do local. O benefício não é válido em festas especiais. Você pode trazer um bolo e entregá-lo a um segurança para guardar na geladeira. Envie a lista até 15h do dia do evento. Confira os nomes antes de enviar: a lista não pode ser alterada depois do envio.',
  },
]

export const requiredFieldsFor = (config?: Pick<FormConfig, 'requiredFields'> | null): FormRequiredFields => ({
  name: config?.requiredFields?.name ?? true,
  whatsapp: config?.requiredFields?.whatsapp ?? true,
  email: config?.requiredFields?.email ?? true,
  consent: config?.requiredFields?.consent ?? true,
})

export const emptyState = (): VerdantState =>
  JSON.parse(JSON.stringify(seed)) as VerdantState

export const formTitle = (key: FormKey) =>
  FORM_DEFS.find((item) => item.key === key)?.title ?? 'Lista Verdant'

export const eventById = (state: Pick<VerdantState, 'events'>, id: string) =>
  state.events.find((event) => event.id === id)

export const configFor = (state: Pick<VerdantState, 'forms'>, key: FormKey, eventId: string) =>
  state.forms.find((form) => form.key === key && form.eventId === eventId)

export function localDateTime(value: string) {
  if (!value) return Number.NaN
  const normalized = value.length === 16 ? `${value}:00-03:00` : value
  return new Date(normalized).getTime()
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  if (!value) return getCurrentLanguage() === 'en' ? 'Date not set' : 'Data não definida'
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(getCurrentLanguage(), {
    day: '2-digit',
    month: 'long',
    ...(options ?? {}),
  }).format(new Date(Date.UTC(year, month - 1, day, 12)))
}

export function weekday(value: string) {
  if (!value) return ''
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat(getCurrentLanguage(), { weekday: 'long' }).format(
    new Date(Date.UTC(year, month - 1, day, 12))
  )
}

export function money(value: number | string) {
  if (value === '' || value == null) return getCurrentLanguage() === 'en' ? 'To be announced' : 'A informar'
  return new Intl.NumberFormat(getCurrentLanguage(), {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(value) || 0)
}

export function isOpen(state: Pick<VerdantState, 'events' | 'forms'>, key: FormKey, eventId: string, currentTime = Date.now()) {
  const event = eventById(state, eventId)
  const config = configFor(state, key, eventId)
  if (!event?.active || !config?.enabled) return false
  const closeAt = localDateTime(`${event.date}T${config.cutoff || (key === 'ANIVERSARIO' ? '15:00' : '19:00')}`)
  return currentTime >= localDateTime(config.openAt) && currentTime < closeAt
}

export function openingDateFor(eventDate: string) {
  const [year, month, day] = eventDate.split('-').map(Number)
  const noon = new Date(Date.UTC(year, month - 1, day, 12))
  const daysSinceTuesday = (noon.getUTCDay() - 2 + 7) % 7 || 7
  noon.setUTCDate(noon.getUTCDate() - daysSinceTuesday)
  const openDate = noon.toISOString().slice(0, 10)
  return `${openDate}T20:00`
}

export function makeEvent(date: string, name: string): VerdantEvent {
  return {
    id: `event-${Date.now().toString(36)}`,
    name: name.trim(),
    date,
    eventTime: '',
    entryValue: '',
    active: true,
  }
}

export function makeConfigs(event: VerdantEvent): FormConfig[] {
  return FORM_DEFS.map(({ key }) => ({
    id: `${key}-${event.id}`,
    key,
    eventId: event.id,
    enabled: false,
    openAt: openingDateFor(event.date),
    price: key === 'LISTA_LOVERS' ? 70 : key === 'VIP' ? 0 : 0,
    start: key === 'LISTA_LOVERS' ? '23:00' : '',
    end: key === 'LISTA_LOVERS' ? '01:00' : '',
    cutoff: key === 'ANIVERSARIO' ? '15:00' : '19:00',
    consumption: key === 'LISTA_LOVERS',
    extra: '',
    publicText: '',
    maxGuests: key === 'ANIVERSARIO' ? 10 : 0,
    guestPriceMode: key === 'ANIVERSARIO' ? 'FIXO' : '',
    guestPrice: key === 'ANIVERSARIO' ? 50 : 0,
    openBarTime: key === 'VIP' ? 'Após o encerramento do Open Bar' : '',
    acceptsCake: key === 'ANIVERSARIO',
    skyConditions: '',
    birthdayRule: '',
  }))
}

export function csvDownload(name: string, rows: (string | number)[][]) {
  const escape = (value: string | number) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`
  const content = '\uFEFF' + rows.map((row) => row.map(escape).join(';')).join('\r\n')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  link.download = name
  link.click()
  URL.revokeObjectURL(link.href)
}

