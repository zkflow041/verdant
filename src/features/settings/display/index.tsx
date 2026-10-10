import { ContentSection } from '../components/content-section'
import { DisplayForm } from './display-form'

export function SettingsDisplay() {
  return (
    <ContentSection
      title='Exibição'
      desc='Escolha quais áreas aparecem no menu e quais módulos são exibidos no Resumo.'
    >
      <DisplayForm />
    </ContentSection>
  )
}
