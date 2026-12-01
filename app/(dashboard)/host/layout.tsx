import '@/app/(public)/spaces/leaflet-overrides.css'

import { PortalFooter } from '@/components/portal/portal-footer'

import { HostHeader } from './_components/host-header'

/**
 * The Host portal shell (STORY-05 design §3.5, STORY-17): the header, then each page
 * inside the portal's one main landmark. An Administrator may open it too (D-032).
 */
export default function HostLayout({ children }: LayoutProps<'/host'>) {
  return (
    <div className="flex min-h-screen flex-col bg-background bg-[radial-gradient(ellipse_65%_32%_at_15%_0%,rgba(167,212,155,0.22),transparent_65%),radial-gradient(ellipse_55%_30%_at_85%_0%,rgba(231,203,131,0.18),transparent_65%)] text-foreground">
      <a
        href="#main-content"
        className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-lg bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Skip to main content
      </a>
      <HostHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
      >
        {children}
      </main>
      <PortalFooter />
    </div>
  )
}
