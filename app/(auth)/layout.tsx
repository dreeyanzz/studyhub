import type { Metadata } from 'next'
import { DM_Mono } from 'next/font/google'

import { AuthFooter } from './_components/auth-footer'
import { AuthKit } from './_components/auth-kit'
import { AuthNav } from './_components/auth-nav'
import './auth.css'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

export const metadata: Metadata = {
  openGraph: {
    type: 'website',
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Worq study and co-working seat reservations',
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

const KIT_STYLESHEETS = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/icons/icon.css',
  '/assets/ui/base.css',
  '/assets/ui/window/fragment.css',
]

const PALETTE = `:root {
  --p-bg: #f8f9f3; --p-surface: #e5eddc; --p-ink: #173c2d; --p-muted: #536356;
  --p-accent: #215c3f; --p-accent-ink: #f8f9f3; --p-action: #215c3f; --p-action-ink: #f8f9f3;
  --p-inv-bg: #173c2d; --p-inv-surface: #264839; --p-inv-ink: #f8f9f3; --p-inv-muted: #abb8ae;
  --p-inv-accent: #f8f9f3; --p-inv-accent-ink: #173c2d; --p-inv-action: #f8f9f3; --p-inv-action-ink: #173c2d;
  --font-display: var(--font-outfit), "Outfit", system-ui, sans-serif;
  --font-text: var(--font-outfit), "Outfit", system-ui, sans-serif;
  --font-mono: ${dmMono.style.fontFamily}, "DM Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace;
  --display-weight: 400;
  --display-tracking: -0.03em;
  --display-tracking-xl: -0.04em;
}`

// Shared taste-skill shell for /login, /register, and /choose-role (STORY-17, STORY-21).
export default function AuthLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      {KIT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
      <style>{PALETTE}</style>
      <AuthKit />
      <AuthNav />
      <main id="main-content" tabIndex={-1} className="wq-auth-main">
        {children}
      </main>
      <AuthFooter />
    </>
  )
}
