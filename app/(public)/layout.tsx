import type { Metadata } from 'next'
import { DM_Mono } from 'next/font/google'

import { KitStylesheets } from '@/components/kit/kit-stylesheets'
import { WorqThemeProvider } from '@/components/theme/worq-theme'

import { PublicKit } from './_components/public-kit'
import { SiteFooter } from './_components/site-footer'
import { SiteHeader } from './_components/site-header'
import './public-kit.css'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

export const metadata: Metadata = {
  openGraph: {
    type: 'website',
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Worq study and co-working Space seat maps',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
    'theme-color': '#f8f9f3',
  },
}

const PALETTE = `:root {
  --p-bg: #f8f9f3; --p-surface: #e5eddc; --p-ink: #173c2d; --p-muted: #536356;
  --p-accent: #215c3f; --p-accent-ink: #f8f9f3; --p-action: #215c3f; --p-action-ink: #f8f9f3;
  --p-inv-bg: #173c2d; --p-inv-surface: #264839; --p-inv-ink: #f8f9f3; --p-inv-muted: #abb8ae;
  --p-inv-accent: #f8f9f3; --p-inv-accent-ink: #173c2d; --p-inv-action: #f8f9f3; --p-inv-action-ink: #173c2d;
  --font-display: var(--font-libre-franklin), "Libre Franklin", system-ui, sans-serif;
  --font-text: var(--font-eczar), "Eczar", Georgia, serif;
  --font-mono: ${dmMono.style.fontFamily}, "DM Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400;
  --display-tracking: -0.03em;
  --display-tracking-xl: -0.04em;
}`

// Shared taste-skill shell for /for-hosts and /privacy (STORY-17, D-100),
// carrying the exact Worq palette, kit stylesheets, fixed nav, and closing footer
// shared across /, /spaces, /spaces/[spaceId], /login, and /register.
export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <WorqThemeProvider>
      <KitStylesheets withWindow />
      <style>{PALETTE}</style>
      <PublicKit />
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 pt-6 outline-none">
        {children}
      </main>
      <SiteFooter />
    </WorqThemeProvider>
  )
}
