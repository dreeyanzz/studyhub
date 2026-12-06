import { MotionProvider } from '@/components/motion/editorial-motion'
import { WorqThemeProvider } from '@/components/theme/worq-theme'

import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'

// The public shell (STORY-02 design §3): the skip link is the first focusable
// element, and moves focus to the main content.
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <MotionProvider>
      <WorqThemeProvider>
        <div className="flex min-h-screen flex-col bg-[var(--l-bg,#f8f9f3)] bg-[radial-gradient(ellipse_62%_38%_at_18%_4%,rgba(167,212,155,0.28),transparent_68%),radial-gradient(ellipse_56%_36%_at_84%_5%,rgba(231,203,131,0.22),transparent_68%)] text-[var(--l-ink,#173c2d)] transition-colors duration-300">
          <a
            href="#main-content"
            className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-full bg-[#173c2d] px-4 font-medium text-[#f8f9f3] outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:ring-3 focus-visible:ring-[#e7cb83]"
          >
            Skip to main content
          </a>
          <SiteHeader />
          <main id="main-content" tabIndex={-1} className="flex-1 pt-6 outline-none">
            {children}
          </main>
          <SiteFooter />
        </div>
      </WorqThemeProvider>
    </MotionProvider>
  )
}
