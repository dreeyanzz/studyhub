import type { ReactNode } from 'react'

import { SeekerHeader } from './_components/seeker-header'

/**
 * SeekerLayout component (STORY-04).
 * Protected dashboard shell layout wrapping Seeker pages with SeekerHeader.
 */
export default async function SeekerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="wq-sk-shell flex min-h-screen flex-col bg-transparent text-foreground">
      <SeekerHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
      >
        {children}
      </main>
    </div>
  )
}
