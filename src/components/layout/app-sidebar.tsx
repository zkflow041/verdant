import { useEffect, useState } from 'react'
import { useLayout } from '@/context/layout-provider'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
// import { AppTitle } from './app-title'
import { sidebarData } from './data/sidebar-data'
import { NavGroup } from './nav-group'
import { type NavGroup as NavGroupType, type NavItem } from './types'
import { ScopeConnectAttribution } from './scope-connect-attribution'
import { TeamSwitcher } from './team-switcher'

export function AppSidebar() {
  const { collapsible, variant } = useLayout()
  const [navigation, setNavigation] = useState<string[] | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/api/preferences', { credentials: 'same-origin', cache: 'no-store' })
      .then(async (response) => response.ok ? await response.json() as { navigation?: string[] } : null)
      .then((result) => { if (alive && result?.navigation?.length) setNavigation(result.navigation) })
      .catch(() => undefined)
    const onPreferences = (event: Event) => setNavigation((event as CustomEvent<string[]>).detail)
    window.addEventListener('verdant:navigation-preferences', onPreferences)
    return () => { alive = false; window.removeEventListener('verdant:navigation-preferences', onPreferences) }
  }, [])
  const navGroups: NavGroupType[] = navigation
    ? sidebarData.navGroups.map((group): NavGroupType => ({
      ...group,
      items: group.items.map((item): NavItem | null => {
        if (Array.isArray(item.items)) {
          const children = item.items.filter((child) => navigation.includes(String(child.url)))
          return children.length ? { title: item.title, icon: item.icon, badge: item.badge, items: children } as NavItem : null
        }
        return item.url && navigation.includes(String(item.url)) ? item : null
      }).filter((item): item is NavItem => item !== null),
    })).filter((group) => group.items.length)
    : sidebarData.navGroups
  return (
    <Sidebar collapsible={collapsible} variant={variant}>
      <SidebarHeader>
        <TeamSwitcher />

        {/* Replace <TeamSwitch /> with the following <AppTitle />
         /* if you want to use the normal app title instead de TeamSwitch dropdown */}
        {/* <AppTitle /> */}
      </SidebarHeader>
      <SidebarContent>
        {navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        <ScopeConnectAttribution />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
