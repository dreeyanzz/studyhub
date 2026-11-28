import { MotionProvider } from '@/components/motion/editorial-motion'

import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'

// The public shell (STORY-02 design §3): the skip link is the first focusable
// element, and moves focus to the main content.
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <MotionProvider>
      <div className="flex min-h-screen flex-col bg-background bg-[radial-gradient(ellipse_62%_38%_at_18%_4%,rgba(167,212,155,0.34),transparent_68%),radial-gradient(ellipse_56%_36%_at_84%_5%,rgba(231,203,131,0.28),transparent_68%),radial-gradient(ellipse_52%_34%_at_50%_14%,rgba(33,92,63,0.09),transparent_68%)]">
        <a
          href="#main-content"
          className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-lg bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <SiteFooter />
      </div>
    </MotionProvider>
  )
}
