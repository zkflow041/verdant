import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/verdant/publicacoes')({
  beforeLoad: () => {
    throw redirect({ to: '/verdant/conteudo', replace: true })
  },
})
