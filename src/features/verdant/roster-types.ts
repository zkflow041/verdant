export type RosterMember = {
  id: string
  name: string
  roles: string[]
  availability: string[]
  status: 'pending' | 'active' | 'inactive'
}
export type RosterEntry = {
  memberId: string
  name: string
  role: string
  posts: string[]
  availability: string[]
  entry: string
  exit: string
  exitDate?: string
}
export type Roster = {
  id?: string
  version?: number
  date: string
  eventId: string
  eventName: string
  kind: 'security' | 'staff'
  status: 'draft' | 'finalized'
  template: number
  entries: RosterEntry[]
  updatedAt?: string
}
export const posts = [
  'Porta',
  'Apoio',
  'LAND - Pista',
  'SKY - Pista',
  'SKY - Escada',
  'Bombeiro - Entrada',
  'Bombeiro - Saída',
  'Saída de emergência',
  'Terraço',
  'VIP',
  'Mezanino',
  'Ronda',
]
export const roles = [
  'Caixa',
  'Caixa-Bar',
  'Chapelaria',
  'Encarregado Bar',
  'Bar',
  'Limpeza',
  'Segurança',
  'Cozinha',
  'Bombeiro',
]
export const baseRole = (role: string) =>
  ['Caixa-Bar', 'Chapelaria'].includes(role)
    ? 'Caixa'
    : role === 'Encarregado Bar'
      ? 'Bar'
      : role
export const weekday = (date: string) =>
  date
    ? new Intl.DateTimeFormat('pt-BR', {
        weekday: 'long',
        timeZone: 'UTC',
      }).format(new Date(`${date}T12:00:00Z`))
    : ''
export const dayAvailable = (
  person: { availability: string[] },
  date: string
) => person.availability.some((day) => day.toLowerCase() === weekday(date))
export const displayDate = (date: string) =>
  date ? date.split('-').reverse().join('/') : 'Sem data'
