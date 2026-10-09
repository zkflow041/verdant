import { Link } from '@tanstack/react-router'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

export function TeamSwitcher() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          className='h-auto min-h-0 justify-center px-2 py-3 hover:bg-transparent active:bg-transparent'
        >
          <Link to='/' className='flex w-full flex-col items-center gap-2'>
            <img
              src='/images/verdant-logo-colorida.png'
              alt='Verdant'
              className='h-auto w-full max-w-[168px] object-contain group-data-[collapsible=icon]:hidden'
            />
            <span className='text-[10px] font-bold tracking-[0.18em] text-sidebar-foreground/65 uppercase group-data-[collapsible=icon]:hidden'>
              Central Verdant
            </span>
            <span className='relative hidden size-9 overflow-hidden group-data-[collapsible=icon]:block'>
              <img
                src='/images/verdant-logo-colorida.png'
                alt='Verdant'
                className='absolute top-0 left-1/2 h-9 w-[75px] max-w-none -translate-x-1/2 object-cover object-top'
              />
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
