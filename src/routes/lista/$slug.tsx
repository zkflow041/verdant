import { createFileRoute } from '@tanstack/react-router'
import { VerdantPublicForm } from '@/features/verdant/public-form'

export const Route = createFileRoute('/lista/$slug')({
  component: () => <VerdantPublicForm slug={Route.useParams().slug} />,
})
