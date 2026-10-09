import { ContentSection } from '../components/content-section'
import { DisplayForm } from './display-form'

export function SettingsDisplay() {
  return (
    <ContentSection
      title='Exibição'
      desc='Ative ou desative os itens que deseja exibir no painel.'
    >
      <DisplayForm />
    </ContentSection>
  )
}
