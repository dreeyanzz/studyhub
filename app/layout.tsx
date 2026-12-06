import type { Metadata } from 'next'
import { Eczar, Fira_Code, Libre_Franklin } from 'next/font/google'
import Script from 'next/script'

import { LANDING_HEAD_SCRIPT } from './(landing)/_components/head-script'
import './globals.css'

const eczar = Eczar({
  variable: '--font-eczar',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
})

const libreFranklin = Libre_Franklin({
  variable: '--font-libre-franklin',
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
      // On / the head script below sets the taste-skill kit's data-* attributes and classes on <html>
      // before hydration (STORY-17), so React must not warn that they differ.
      suppressHydrationWarning
      className={`${eczar.variable} ${libreFranklin.variable} ${firaCode.variable} h-full scroll-smooth antialiased`}
    >
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground selection:bg-accent selection:text-primary">
        <Script id="landing-head" strategy="beforeInteractive">
          {LANDING_HEAD_SCRIPT}
        </Script>
        {children}
      </body>
    </html>
  )
}
