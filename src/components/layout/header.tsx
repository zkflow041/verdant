
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { LanguageSwitch } from '@/components/language-switch'

type HeaderProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Header({
  className,
  fixed,
  children,
  ...props
}: HeaderProps) {
  const [offset, setOffset] = useState(0)

  useEffect(() => {
    const onScroll = () => {
      setOffset(
        document.body.scrollTop ||
        document.documentElement.scrollTop
      )
    }

    document.addEventListener('scroll', onScroll, {
      passive: true,
    })

    return () =>
      document.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      data-app-header=''
      className={cn(
        'z-50 h-16',
        fixed &&
          'header-fixed peer/header sticky top-0 w-[inherit]',
        offset > 10 && fixed
          ? 'shadow'
          : 'shadow-none',
        className
      )}
      {...props}
    >
      <div
        className={cn(
          'relative flex h-full min-w-0 items-center gap-2 px-3 sm:gap-4 sm:p-4',
          offset > 10 &&
            fixed &&
            'after:absolute after:inset-0 after:-z-10 after:bg-background/20 after:backdrop-blur-lg'
        )}
      >
        {children}

        <div className='ms-auto flex shrink-0 items-center gap-1'>
          <LanguageSwitch />
          <Separator
            orientation='vertical'
            className='mx-1 h-6'
          />
          <SidebarTrigger
            variant='outline'
            className='max-md:size-11'
          />
        </div>
      </div>
    </header>
  )
}
