import { createFileRoute } from '@tanstack/react-router'
import { SocialPublicationsPage } from '@/features/verdant/social-publications'

export const Route = createFileRoute('/_authenticated/verdant/publicacoes')({
  component: SocialPublicationsPage,
})
