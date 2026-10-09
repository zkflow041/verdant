import { Link } from '@tanstack/react-router'
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar'

export function TeamSwitcher() {
  return <SidebarMenu><SidebarMenuItem><SidebarMenuButton asChild className='h-auto justify-center px-2 py-3 hover:bg-transparent active:bg-transparent'><Link to='/' aria-label='Resumo Verdant' className='flex w-full flex-col items-center gap-1.5'><img src='/images/verdant-heart.png' alt='Coração Verdant' className='size-10 object-contain' /><span className='text-[10px] font-bold tracking-[.18em] text-sidebar-foreground/65 uppercase'>verdantcwb</span></Link></SidebarMenuButton></SidebarMenuItem></SidebarMenu>
}
