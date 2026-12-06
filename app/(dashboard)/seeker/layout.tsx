import type { ReactNode } from 'react'

import { WorqThemeProvider } from '@/components/theme/worq-theme'

import { SeekerHeader } from './_components/seeker-header'

/**
 * SeekerLayout component (STORY-04).
 * Protected dashboard shell layout wrapping Seeker pages with SeekerHeader.
 */
export default async function SeekerLayout({ children }: { children: ReactNode }) {
  return (
    <WorqThemeProvider>
      <div className="flex min-h-screen flex-col bg-[var(--l-bg,#f8f9f3)] text-[var(--l-ink,#173c2d)] antialiased transition-colors duration-300">
        <a
          href="#main-content"
          className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-full bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Skip to main content
        </a>
        <SeekerHeader />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 outline-none sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>
    </WorqThemeProvider>
  )
}
