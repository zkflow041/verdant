type AuthLayoutProps = {
  children: React.ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className='container grid h-svh max-w-none items-center justify-center'>
      <div className='mx-auto flex w-full flex-col justify-center space-y-2 py-8 sm:p-8'>
        <div className='mb-4 flex items-center justify-center'>
          <img src='/images/verdant-logo-colorida.png' alt='Verdant' className='h-16 w-auto object-contain' />
        </div>
        {children}
      </div>
    </div>
  )
}
