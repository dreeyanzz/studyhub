import { DM_Mono } from 'next/font/google'

import { KitStylesheets } from '@/components/kit/kit-stylesheets'

import { LandingFooter } from './_components/landing-footer'
import { LandingKit } from './_components/landing-kit'
import { LandingNav } from './_components/landing-nav'
import { LandingThemeProvider } from './_components/landing-theme'
import './landing.css'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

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

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <LandingThemeProvider>
      <KitStylesheets withWindow />
      <style>{PALETTE}</style>
      <LandingKit />
      <LandingNav />
      {children}
      <LandingFooter />
    </LandingThemeProvider>
  )
}
