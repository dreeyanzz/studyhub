import type { Metadata } from 'next'
import { Fira_Code, Inter, Outfit } from 'next/font/google'
import Script from 'next/script'

import {
  SeekerDiscoveryTopBar,
  TopBarViewerProvider,
} from '@/components/nav/top-bar-viewer-context'

import { LANDING_HEAD_SCRIPT } from './(landing)/_components/head-script'
import './globals.css'

const inter = Inter({
  variable: '--font-inter',
  subsets: ['latin'],
})

const outfit = Outfit({
  variable: '--font-outfit',
  subsets: ['latin'],
})

const firaCode = Fira_Code({
  variable: '--font-fira-code',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: { default: 'Worq', template: '%s — Worq' },
  description: 'Find a study or co-working Space near you and hold an open seat.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      // On / the head script below sets the taste-skill kit's data-* attributes and classes on <html>
      // before hydration (STORY-17), so React must not warn that they differ.
      suppressHydrationWarning
      className={`${inter.variable} ${outfit.variable} ${firaCode.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground selection:bg-accent selection:text-primary">
        <Script id="landing-head" strategy="beforeInteractive">
          {LANDING_HEAD_SCRIPT}
        </Script>
        <TopBarViewerProvider>
          <SeekerDiscoveryTopBar />
          {children}
        </TopBarViewerProvider>
      </body>
    </html>
  )
}
