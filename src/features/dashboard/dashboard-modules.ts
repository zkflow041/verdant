export const dashboardWidgetOptions = [
  { id: 'registration-count', label: 'Inscrições recebidas' },
  { id: 'active-events', label: 'Eventos ativos' },
  { id: 'enabled-forms', label: 'Opções de lista habilitadas' },
  { id: 'professionals', label: 'Profissionais cadastrados' },
  { id: 'period-chart', label: 'Agenda e inscrições por período' },
  { id: 'recent-registrations', label: 'Inscrições recentes' },
  { id: 'list-operation', label: 'Operação de listas Verdant' },
] as const

export const dashboardMetricWidgetIds = [
  'registration-count',
  'active-events',
  'enabled-forms',
  'professionals',
] as const

export const dashboardWidgetIds = dashboardWidgetOptions.map((option) => option.id)
