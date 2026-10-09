import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Check, Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  configFor,
  eventById,
  FORM_DEFS,
  formatDate,
  isOpen,
  money,
  requiredFieldsFor,
  type FormKey,
  type FormConfig,
  type Person,
  type Registration,
  type VerdantEvent,
} from './data'
import './verdant.css'

const keyBySlug: Record<string, FormKey> = {
  djs: 'DJS',
  influencers: 'INFLUENCIADORES',
  lover: 'LISTA_LOVERS',
  vip: 'VIP',
  aniversario: 'ANIVERSARIO',
}

function mondayOf(date: string) {
  const [year, month, day] = date.split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day, 12))
  value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7))
  return value.toISOString().slice(0, 10)
}

function formatDeadline(date: string, cutoff: string) {
  if (!date || !cutoff) return 'A informar'
  return `${formatDate(date, { weekday: 'long' })}, às ${cutoff}`
}

function formatRegistrationOpen(value: string) {
  if (!value) return 'A informar'
  const parsed = new Date(value.length === 16 ? `${value}:00-03:00` : value)
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' }).format(parsed)
}

export function VerdantPublicForm({ slug }: { slug: string }) {
  const key = keyBySlug[slug.toLowerCase()]
  const [data, setData] = useState<{ events: VerdantEvent[]; forms: FormConfig[]; people: Person[] }>({ events: [], forms: [], people: [] })
  const [ready, setReady] = useState(false)
  const [serverConnected, setServerConnected] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [eventId, setEventId] = useState('')
  const [message, setMessage] = useState('')
  const [complete, setComplete] = useState(false)
  const [saving, setSaving] = useState(false)
  const [savedOnServer, setSavedOnServer] = useState(false)
  const definition = FORM_DEFS.find((form) => form.key === key)

  useEffect(() => {
    if (!definition) return
    document.title = definition.title
    const description = document.querySelector('meta[name="description"]')
    if (description) description.setAttribute('content', definition.description)
  }, [definition])

  useEffect(() => {
    let mounted = true
    const load = async () => {
      if (!key) { setReady(true); return }
      try {
        const response = await fetch(`/api/public/forms/${slug.toLowerCase()}`, { cache: 'no-store' })
        if (!response.ok) throw new Error('Serviço indisponível')
        const result = await response.json() as { events: VerdantEvent[]; forms: FormConfig[]; people: Person[] }
        if (mounted) {
          setData(result)
          setServerConnected(true)
        }
      } catch {
        if (mounted) setServerConnected(false)
      } finally {
        if (mounted) setReady(true)
      }
    }
    void load()
    const refresh = window.setInterval(() => { void load() }, 20_000)
    const timer = window.setInterval(() => setNow(Date.now()), 20_000)
    return () => { mounted = false; window.clearInterval(timer); window.clearInterval(refresh) }
  }, [key, slug])

  const availableEvents = useMemo(() => {
    if (!key) return []
    return data.events.filter((event) => isOpen(data, key, event.id, now)).sort((a, b) => a.date.localeCompare(b.date))
  }, [data, key, now])
  const event = eventById(data, eventId)
  const config = key && eventId ? configFor(data, key, eventId) : undefined
  const options = key && event ? data.people.filter((person) => {
    const typeOk = key === 'DJS' ? person.kind === 'DJ' : person.kind === 'INFLUENCIADORES'
    return typeOk && person.active && person.eventIds.includes(event.id)
  }).sort((a, b) => (a.eventDetails[event.id]?.order ?? 999) - (b.eventDetails[event.id]?.order ?? 999)) : []

  async function onSubmit(eventSubmit: FormEvent<HTMLFormElement>) {
    eventSubmit.preventDefault()
    if (!key) return
    setMessage('')
    const form = eventSubmit.currentTarget
    const values = new FormData(form)
    const name = String(values.get('name') ?? '').trim()
    const whatsapp = String(values.get('whatsapp') ?? '').replace(/\D/g, '')
    const email = String(values.get('email') ?? '').trim()
    const consentAnswer = String(values.get('consent') ?? '')
    const consent = consentAnswer === 'sim'
    const selectedEventId = String(values.get('eventId') ?? '')
    const currentEvent = eventById(data, selectedEventId)
    const currentConfig = currentEvent ? configFor(data, key, currentEvent.id) : undefined
    const requiredFields = requiredFieldsFor(currentConfig)
    if ((requiredFields.name || name) && name.length < 3) return setMessage('Informe seu nome completo.')
    if ((requiredFields.whatsapp || whatsapp) && (whatsapp.length < 10 || whatsapp.length > 13)) return setMessage('Confira o WhatsApp com DDD.')
    if ((requiredFields.email || email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setMessage('Informe um e-mail válido.')
    if (requiredFields.consent && !consentAnswer) return setMessage('Escolha se aceita receber novidades.')
    if (!currentEvent || !isOpen(data, key, selectedEventId)) return setMessage('As inscrições desta data encerraram ou ainda não abriram. Atualize a página e escolha outra opção.')

    let optionId = ''
    let optionName = ''
    let profileType = ''
    let birthdayDate = ''
    let guestNames: string[] = []
    if (key === 'DJS' || key === 'INFLUENCIADORES') {
      optionId = String(values.get('optionId') ?? '')
      const person = data.people.find((item) => item.id === optionId && item.active && item.eventIds.includes(selectedEventId))
      if (!person) return setMessage(`Selecione ${key === 'DJS' ? 'o DJ' : 'o Influencer'} associado à data escolhida.`)
      optionName = person.name
    }
    if (key === 'VIP') {
      profileType = String(values.get('profileType') ?? '')
      if (!['Pessoa trans', 'Artista Drag'].includes(profileType)) return setMessage('Selecione o tipo de inclusão.')
    }
    if (key === 'ANIVERSARIO') {
      birthdayDate = String(values.get('birthdayDate') ?? '')
      guestNames = String(values.get('guestNames') ?? '').split(/\r?\n/).map((value) => value.trim()).filter(Boolean)
      if (!birthdayDate || mondayOf(birthdayDate) !== mondayOf(currentEvent.date)) return setMessage('A data do aniversário precisa estar na mesma semana do evento, de segunda a domingo.')
      if (!guestNames.length) return setMessage('Informe os nomes dos convidados, um por linha.')
      if (guestNames.length > (currentConfig?.maxGuests ?? 0)) return setMessage(`Esta lista aceita até ${currentConfig?.maxGuests ?? 0} convidados nesta data.`)
    }

    const registration: Omit<Registration, 'id' | 'createdAt' | 'status'> & { consentAnswered: boolean } = {
      formKey: key,
      eventId: currentEvent.id,
      eventName: currentEvent.name,
      eventDate: currentEvent.date,
      name,
      whatsapp,
      email,
      consent,
      consentAnswered: !!consentAnswer,
      optionId,
      optionName,
      profileType,
      birthdayDate,
      guestNames,
    }
    setSaving(true)
    try {
      const response = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(registration),
      })
      const result = await response.json() as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Não foi possível concluir a inscrição.')
      setSavedOnServer(true)
      setComplete(true)
      form.reset()
      setEventId('')
      const refreshed = await fetch(`/api/public/forms/${slug.toLowerCase()}`, { cache: 'no-store' })
      if (refreshed.ok) setData(await refreshed.json())
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Não foi possível concluir a inscrição.')
    } finally {
      setSaving(false)
    }
  }

  if (!definition) {
    return <PublicShell><div className='verdant-public-card'><h1>Formulário não encontrado</h1><p>Confira o link enviado pela equipe Verdant.</p></div></PublicShell>
  }

  return (
    <PublicShell listIcon={definition.icon}>
      <div className='verdant-public-card'>
        <div className='verdant-pride-rule' />
        <div className='verdant-public-form-title'><h1>{definition.title}</h1></div>
        <p className='verdant-public-description'>{definition.description}</p>
        {complete ? (
          <div className='verdant-public-complete'><span className='check'><Check size={26} /></span><h2>Inscrição recebida</h2><p>{savedOnServer ? 'Sua resposta foi salva com segurança.' : 'Não foi possível confirmar o envio.'} Confira os dados antes de fechar esta página.</p><Button className='verdant-public-primary' onClick={() => { setComplete(false); setMessage('') }}>Enviar outra resposta</Button></div>
        ) : (
          <form className='verdant-public-form' onSubmit={onSubmit}>
            {!serverConnected && ready && <div role='alert' className='verdant-public-alert'>Formulário temporariamente indisponível. Tente novamente em alguns instantes.</div>}
            <label className='verdant-field'>Nome completo<input name='name' autoComplete='name' maxLength={160} required={requiredFieldsFor(config).name} placeholder='Seu nome completo' /></label>
            <label className='verdant-field'>WhatsApp com DDD<input name='whatsapp' type='tel' autoComplete='tel' inputMode='tel' required={requiredFieldsFor(config).whatsapp} placeholder='(41) 99999-9999' /></label>
            <label className='verdant-field'>E-mail<input name='email' type='email' autoComplete='email' required={requiredFieldsFor(config).email} placeholder='voce@exemplo.com' /></label>
            <label className='verdant-field'>Selecione o evento<select name='eventId' required value={eventId} onChange={(e) => setEventId(e.target.value)}><option value=''>Escolha uma data aberta</option>{availableEvents.map((item) => <option key={item.id} value={item.id}>{formatDate(item.date, { weekday: 'long' })} · {item.name} · {compact(item.date)}</option>)}</select></label>
            {!availableEvents.length && <div className='verdant-public-alert'>Não há datas com inscrições abertas neste formulário agora. As demais listas e datas têm prazos independentes.</div>}
            {event && config && <div className='verdant-event-info' aria-live='polite'>
              <div><span>Data</span><b>{formatDate(event.date, { weekday: 'long', year: 'numeric' })}</b></div>
              <div><span>Valor</span><b>{key === 'VIP' || key === 'ANIVERSARIO' ? 'Entrada gratuita' : money(config.price)}{config.consumption ? ' em consumação' : ''}</b></div>
              <div><span>Entrada permitida</span><b>{config.start && config.end ? `${config.start} às ${config.end}` : 'Conforme condição do evento'}</b></div>
              <div><span>Inscrições abrem</span><b>{formatRegistrationOpen(config.openAt)}</b></div>
              <div><span>Inscrições encerram</span><b>{formatDeadline(event.date, config.cutoff)}</b></div>
              {key === 'VIP' && <div><span>Liberação</span><b>{config.openBarTime || 'Após o Open Bar'}</b></div>}
              {key === 'ANIVERSARIO' && <div><span>Convidados</span><b>Até {config.maxGuests} · {config.guestPriceMode === 'PORTARIA' ? 'valor de portaria' : `${money(config.guestPrice)} em consumação`}</b></div>}
              {event.eventTime && <div><span>Evento</span><b>{event.eventTime}</b></div>}
            </div>}
            {key === 'DJS' && event && <label className='verdant-field'>Selecione o DJ<select name='optionId' required defaultValue=''><option value=''>Escolha o DJ desta data</option>{options.map((person) => <option key={person.id} value={person.id}>{person.name}{person.eventDetails[event.id]?.track ? ` · ${person.eventDetails[event.id].track}` : ''}</option>)}</select></label>}
            {key === 'INFLUENCIADORES' && event && <label className='verdant-field'>Selecione o Influencer<select name='optionId' required defaultValue=''><option value=''>Escolha o Influencer desta data</option>{options.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select></label>}
            {key === 'INFLUENCIADORES' && event && !options.length && <div className='verdant-public-alert'>A equipe ainda não vinculou Influencers a esta data.</div>}
            {key === 'DJS' && event && !options.length && <div className='verdant-public-alert'>A equipe ainda não vinculou DJs a esta data.</div>}
            {key === 'VIP' && event && <label className='verdant-field'>Tipo de inclusão<select name='profileType' required defaultValue=''><option value=''>Selecione</option><option>Pessoa trans</option><option>Artista Drag</option></select></label>}
            {key === 'ANIVERSARIO' && event && config && <><label className='verdant-field'>Data do aniversário<input type='date' name='birthdayDate' required /></label><label className='verdant-field'>Nome dos convidados · um nome por linha<textarea name='guestNames' rows={5} maxLength={5000} required placeholder={`Até ${config.maxGuests} nomes`} /></label>{config.guestPriceMode === 'PORTARIA' && config.birthdayRule && <div className='verdant-public-alert'>{config.birthdayRule}</div>}{config.skyConditions && <div className='verdant-public-alert'>{config.skyConditions}</div>}{config.acceptsCake && <div className='verdant-public-alert'>Você pode levar um bolo e entregá-lo a um segurança para guardar na geladeira.</div>}</>}
            {key === 'VIP' && event && <div className='verdant-public-alert'>Artistas Drag devem estar montadas e produzidas no momento da entrada. A inclusão será validada pela equipe responsável.</div>}
            {config?.extra && <div className='verdant-public-alert'>{config.extra}</div>}
            {config?.publicText && <div className='verdant-public-alert'>{config.publicText}</div>}
            <div className='verdant-field'><span>Aceita receber novidades?</span><div className='verdant-consent-options'><label><input type='radio' name='consent' value='sim' required={requiredFieldsFor(config).consent} /> Sim</label><label><input type='radio' name='consent' value='nao' required={requiredFieldsFor(config).consent} /> Não</label></div></div>
            {message && <div role='alert' className='verdant-public-alert'>{message}</div>}
            <Button type='submit' className='w-full verdant-public-primary' disabled={saving || !ready || !serverConnected || (!!event && !isOpen(data, key, event.id))}>{saving ? 'Enviando…' : 'Enviar inscrição'}</Button>
          </form>
        )}
      </div>
      <footer className='verdant-public-foot'>
        <div className='verdant-public-legal'><span>© Verdant Curitiba · Direitos reservados</span><nav aria-label='Links legais'><a href='https://verdantcwb.com/politica-de-privacidade.html' target='_blank' rel='noreferrer'>Privacidade</a><a href='https://verdantcwb.com/termos-de-uso.html' target='_blank' rel='noreferrer'>Termos de uso</a><a href='https://verdantcwb.com/exclusao-de-dados.html' target='_blank' rel='noreferrer'>Exclusão de dados</a></nav></div>
        <a className='verdant-public-scope' href='https://www.instagram.com/scope.deal' target='_blank' rel='noreferrer' aria-label='Desenvolvido por Scope Deal no Instagram'><span>Desenvolvido por</span><img src='/images/scope-connect-colorida.webp' width={512} height={139} loading='lazy' decoding='async' alt='Scope Connect' /></a>
      </footer>
    </PublicShell>
  )
}

function compact(date: string) {
  const [, month, day] = date.split('-')
  return `${day}/${month}`
}

function PublicShell({ children, listIcon }: { children: React.ReactNode; listIcon?: string }) {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return window.localStorage.getItem('verdant-public-theme') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })
  const light = theme === 'light'
  const toggleTheme = () => {
    const next = light ? 'dark' : 'light'
    setTheme(next)
    try { window.localStorage.setItem('verdant-public-theme', next) } catch { /* preference is optional */ }
  }

  return <main className={`verdant-public verdant-public-${theme}`} data-theme={theme}><div className='verdant-public-shell'><div className='verdant-public-header'><div className='verdant-public-brand'>{listIcon && <img className='verdant-public-list-icon' src={listIcon} width={56} height={56} fetchPriority='high' decoding='async' alt='' />}<img className='verdant-public-wordmark' src='/images/verdant-wordmark-colorida.webp' width={640} height={160} alt='Verdant' /><small>Curitiba · Paraná</small></div><button type='button' className='verdant-public-theme-toggle' onClick={toggleTheme} aria-label={`Ativar tema ${light ? 'escuro' : 'claro'}`} aria-pressed={light} title={`Ativar tema ${light ? 'escuro' : 'claro'}`}>{light ? <Moon size={16} aria-hidden='true' /> : <Sun size={16} aria-hidden='true' />}<span>Tema {light ? 'escuro' : 'claro'}</span></button></div>{children}</div></main>
}
