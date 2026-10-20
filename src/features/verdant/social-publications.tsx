import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clipboard, ImagePlus, Megaphone, Plus, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { ConfigDrawer } from '@/components/config-drawer'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { LocalizedText, useLanguage } from '@/context/language-provider'
import { useAuthStore } from '@/stores/auth-store'
import './verdant.css'

type PublicationStatus = 'draft' | 'pending_approval' | 'approved' | 'published'

type SocialPost = {
  id: string
  date: string
  title: string
  caption: string
  status: PublicationStatus
  notes: string
  imageFilename: string
  imageType: string
  createdAt: string
  updatedAt: string
}

type PublicationDraft = {
  id: string
  date: string
  title: string
  caption: string
  status: PublicationStatus
  notes: string
  image: File | null
}

const statusOptions: { value: PublicationStatus; label: string }[] = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'pending_approval', label: 'Aguardando aprovação' },
  { value: 'approved', label: 'Aprovado' },
  { value: 'published', label: 'Publicado' },
]

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function mondayOf(date: Date) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
  return monday
}

function daysOfWeek(monday: Date) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(monday)
    day.setDate(day.getDate() + index)
    return day
  })
}

function newDraft(date: string): PublicationDraft {
  return { id: '', date, title: '', caption: '', status: 'draft', notes: '', image: null }
}

function StatusLabel({ status }: { status: PublicationStatus }) {
  const item = statusOptions.find((option) => option.value === status) ?? statusOptions[0]
  return <span className={`social-post-status social-post-status-${status}`}><LocalizedText text={item.label} /></span>
}

export function SocialPublicationsPage() {
  const { language, translate } = useLanguage()
  const roles = useAuthStore((state) => state.auth.user?.role ?? [])
  const canEdit = roles.includes('admin') || roles.includes('operator')
  const [week, setWeek] = useState(() => mondayOf(new Date()))
  const [posts, setPosts] = useState<SocialPost[]>([])
  const [loadedRange, setLoadedRange] = useState('')
  const [loadError, setLoadError] = useState('')
  const [draft, setDraft] = useState<PublicationDraft | null>(null)
  const [imagePreview, setImagePreview] = useState('')
  const [saving, setSaving] = useState(false)
  const days = useMemo(() => daysOfWeek(week), [week])
  const from = isoDate(days[0])
  const to = isoDate(days[6])
  const locale = language === 'en' ? 'en-US' : 'pt-BR'
  const weekDateFormat = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short' })
  const weekTitle = `${weekDateFormat.format(days[0])} – ${weekDateFormat.format(days[6])}`
  const rangeKey = `${from}:${to}`

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/social-posts?from=${from}&to=${to}`, {
      credentials: 'same-origin',
      cache: 'no-store',
      signal: controller.signal,
    }).then(async (response) => {
      const result = await response.json() as { posts?: SocialPost[]; error?: string }
      if (!response.ok) throw new Error(translate(result.error || 'Não foi possível carregar as publicações.'))
      setPosts(Array.isArray(result.posts) ? result.posts : [])
      setLoadError('')
      setLoadedRange(rangeKey)
    }).catch((error: unknown) => {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setLoadError(translate(error instanceof Error ? error.message : 'Não foi possível carregar as publicações.'))
      setLoadedRange(rangeKey)
    })
    return () => controller.abort()
  }, [from, rangeKey, to, translate])

  useEffect(() => () => { if (imagePreview) URL.revokeObjectURL(imagePreview) }, [imagePreview])
  const loading = loadedRange !== rangeKey

  function startNew(date: string) {
    setImagePreview('')
    setDraft(newDraft(date))
  }

  function editPost(post: SocialPost) {
    setImagePreview('')
    setDraft({
      id: post.id,
      date: post.date,
      title: post.title,
      caption: post.caption,
      status: post.status,
      notes: post.notes,
      image: null,
    })
  }

  async function copyCaption(caption: string) {
    if (!caption.trim()) {
      toast.error(translate('Esta publicação ainda não tem legenda.'))
      return
    }
    try {
      await navigator.clipboard.writeText(caption)
      toast.success(translate('Legenda copiada.'))
    } catch {
      toast.error(translate('Não foi possível copiar. Verifique a permissão da área de transferência.'))
    }
  }

  async function savePublication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft || !canEdit) return
    if (draft.image && draft.image.size > 12 * 1024 * 1024) {
      toast.error(translate('A arte pode ter até 12 MB.'))
      return
    }
    const payload = new FormData()
    payload.set('date', draft.date)
    payload.set('title', draft.title)
    payload.set('caption', draft.caption)
    payload.set('status', draft.status)
    payload.set('notes', draft.notes)
    if (draft.image) payload.set('image', draft.image)
    setSaving(true)
    try {
      const response = await fetch(draft.id ? `/api/social-posts/${draft.id}` : '/api/social-posts', {
        method: draft.id ? 'PUT' : 'POST',
        credentials: 'same-origin',
        body: payload,
      })
      const result = await response.json() as { post?: SocialPost; error?: string }
      if (!response.ok || !result.post) throw new Error(translate(result.error || 'Não foi possível salvar a publicação.'))
      setPosts((current) => {
        const next = current.filter((post) => post.id !== result.post?.id && post.date >= from && post.date <= to)
        return result.post && result.post.date >= from && result.post.date <= to ? [...next, result.post].sort((a, b) => a.date.localeCompare(b.date)) : next
      })
      setDraft(null)
      setImagePreview('')
      toast.success(translate('Publicação salva.'))
    } catch (error) {
      toast.error(translate(error instanceof Error ? error.message : 'Não foi possível salvar a publicação.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
    <Header fixed>
      <Search className='me-auto' />
      <ThemeSwitch />
      <ConfigDrawer />
      <ProfileDropdown />
    </Header>
    <Main className='verdant-social-page flex flex-1 flex-col gap-4 sm:gap-6'>
      <Card>
        <CardHeader className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <div className='mb-1 flex items-center gap-2 text-sm font-semibold text-primary'><Megaphone size={17} /><LocalizedText text='Conteúdo das publicações' /></div>
            <CardTitle><LocalizedText text='Publicações da semana' /></CardTitle>
            <CardDescription className='mt-1'><LocalizedText text='Organize artes e legendas de segunda a domingo.' /></CardDescription>
          </div>
          <div className='social-week-controls'>
            <Button type='button' variant='outline' size='icon' aria-label={language === 'en' ? 'Previous week' : 'Semana anterior'} onClick={() => setWeek((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7, 12))}><ArrowLeft /></Button>
            <Button type='button' variant='outline' onClick={() => setWeek(mondayOf(new Date()))}><CalendarDays size={16} /><LocalizedText text='Semana atual' /></Button>
            <Button type='button' variant='outline' size='icon' aria-label={language === 'en' ? 'Next week' : 'Próxima semana'} onClick={() => setWeek((current) => new Date(current.getFullYear(), current.getMonth(), current.getDate() + 7, 12))}><ArrowRight /></Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className='social-week-title'>{weekTitle}</div>
          {loadError && <div role='alert' className='verdant-public-alert'>{loadError}</div>}
          <div className='social-week-grid'>
            {days.map((day) => {
              const dayId = isoDate(day)
              const dayPosts = posts.filter((post) => post.date === dayId)
              return (
                <section className='social-day-card' key={dayId} aria-label={new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(day)}>
                  <header className='social-day-heading'>
                    <div><b>{new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(day)}</b><span>{new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(day)}</span></div>
                    {canEdit && <Button type='button' size='icon' variant='ghost' aria-label={language === 'en' ? `Add post for ${dayId}` : `Adicionar publicação em ${dayId}`} onClick={() => startNew(dayId)}><Plus /></Button>}
                  </header>
                  <div className='social-day-posts'>
                    {dayPosts.map((post) => (
                      <article className='social-post-card' key={post.id}>
                        <button type='button' className='social-post-open' onClick={() => canEdit && editPost(post)} disabled={!canEdit} aria-label={canEdit ? `${language === 'en' ? 'Edit' : 'Editar'} ${post.title}` : post.title}>
                          {post.imageFilename
                            ? <img className='social-post-art' src={`/api/social-posts/${post.id}/image`} alt={language === 'en' ? `Artwork for ${post.title}` : `Arte de ${post.title}`} loading='lazy' />
                            : <div className='social-post-no-art'><ImagePlus size={22} /><span><LocalizedText text='Sem arte' /></span></div>}
                          <span className='social-post-title'>{post.title}</span>
                        </button>
                        <StatusLabel status={post.status} />
                        {post.caption && <p className='social-post-caption'>{post.caption}</p>}
                        {post.notes && <p className='social-post-note'>{post.notes}</p>}
                        <Button type='button' variant='outline' size='sm' className='w-full' onClick={() => void copyCaption(post.caption)}><Clipboard size={14} /><LocalizedText text='Copiar legenda' /></Button>
                      </article>
                    ))}
                    {!dayPosts.length && <div className='social-day-empty'>{loading ? <LocalizedText text='Carregando...' /> : canEdit ? <LocalizedText text='Nenhuma publicação planejada.' /> : <LocalizedText text='Nenhuma publicação.' />}</div>}
                    {canEdit && <Button type='button' variant='ghost' size='sm' className='social-add-post' onClick={() => startNew(dayId)}><Plus size={14} /><LocalizedText text='Adicionar publicação' /></Button>}
                  </div>
                </section>
              )
            })}
          </div>
          {loading && posts.length > 0 && <p className='mt-3 text-sm text-muted-foreground'><LocalizedText text='Atualizando publicações...' /></p>}
        </CardContent>
      </Card>

      <Dialog open={!!draft} onOpenChange={(open) => { if (!open) { setDraft(null); setImagePreview('') } }}>
        <DialogContent className='social-post-dialog max-h-[92dvh] overflow-y-auto sm:max-w-2xl'>
          <DialogHeader>
            <DialogTitle><LocalizedText text={draft?.id ? 'Editar publicação' : 'Nova publicação'} /></DialogTitle>
            <DialogDescription><LocalizedText text='Arte, legenda e situação ficam salvas para consulta nesta semana.' /></DialogDescription>
          </DialogHeader>
          {draft && canEdit && <form className='social-post-form' onSubmit={(event) => void savePublication(event)}>
            <div className='social-post-form-grid'>
              <label className='verdant-field'><LocalizedText text='Data' /><input required type='date' value={draft.date} onChange={(event) => setDraft({ ...draft, date: event.target.value })} /></label>
              <label className='verdant-field'><LocalizedText text='Título interno' /><input required maxLength={140} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} placeholder={language === 'en' ? 'Internal reference' : 'Ex.: Festa de sexta · teaser'} /></label>
              <label className='verdant-field'><LocalizedText text='Status' /><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as PublicationStatus })}>{statusOptions.map((option) => <option value={option.value} key={option.value}>{language === 'en' ? ({ Rascunho: 'Draft', 'Aguardando aprovação': 'Awaiting approval', Aprovado: 'Approved', Publicado: 'Published' } as Record<string, string>)[option.label] : option.label}</option>)}</select></label>
              <label className='verdant-field social-post-full-width'><LocalizedText text='Legenda' /><textarea rows={7} maxLength={8000} value={draft.caption} onChange={(event) => setDraft({ ...draft, caption: event.target.value })} placeholder={language === 'en' ? 'Write the post caption...' : 'Escreva a legenda da publicação...'} /><small>{draft.caption.length}/8.000</small></label>
              <label className='verdant-field social-post-full-width'><LocalizedText text='Observações' /><textarea rows={3} maxLength={3000} value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} placeholder={language === 'en' ? 'Optional production or approval notes' : 'Observações de produção ou aprovação (opcional)'} /></label>
            </div>
            <label className='social-art-upload'>
              <input type='file' accept='image/png,image/jpeg,image/webp' onChange={(event) => {
                const image = event.target.files?.[0] ?? null
                setDraft({ ...draft, image })
                setImagePreview(image ? URL.createObjectURL(image) : '')
              }} />
              <Upload size={19} />
              <span><b><LocalizedText text={draft.image ? 'Trocar arte' : draft.id ? 'Enviar ou trocar arte' : 'Enviar arte da publicação'} /></b><small><LocalizedText text='PNG, JPEG ou WebP · até 12 MB' /></small></span>
            </label>
            {(imagePreview || (draft.id && posts.find((post) => post.id === draft.id)?.imageFilename)) && (
              <div className='social-art-preview'>
                <img src={imagePreview || `/api/social-posts/${draft.id}/image`} alt={language === 'en' ? 'Artwork preview' : 'Prévia da arte'} />
                {draft.image && <Button type='button' variant='outline' size='sm' onClick={() => { setDraft({ ...draft, image: null }); setImagePreview('') }}><LocalizedText text='Cancelar nova arte' /></Button>}
              </div>
            )}
            <div className='social-post-form-actions'>
              {draft.caption && <Button type='button' variant='outline' onClick={() => void copyCaption(draft.caption)}><Clipboard size={15} /><LocalizedText text='Copiar legenda' /></Button>}
              <span className='flex-1' />
              <Button type='button' variant='outline' onClick={() => { setDraft(null); setImagePreview('') }}><LocalizedText text='Cancelar' /></Button>
              <Button type='submit' disabled={saving}>{saving ? <LocalizedText text='Salvando...' /> : <><Check size={15} /><LocalizedText text='Salvar publicação' /></>}</Button>
            </div>
          </form>}
        </DialogContent>
      </Dialog>
    </Main>
    </>
  )
}
