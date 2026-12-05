import { DM_Mono } from 'next/font/google'

import { KitStylesheets } from '@/components/kit/kit-stylesheets'

import { PublicTopBar } from '@/components/nav/public-top-bar'

import { LandingKit } from './_components/landing-kit'
import { LandingFooter } from './_components/landing-footer'
import './landing.css'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

// The landing page's own shell (STORY-17): the taste-skill kit's fixed nav, sections of one or
// two screens, and the close and footer as one last screen. It lives in its own route group so
// the kit never reaches /spaces, auth or the portals, which keep the (public) shell.
//
// The kit's stylesheets come from KitStylesheets: one shared copy across the kit's route groups,
// turned off on every other route so their element rules (h1, body, a) never style it. The palette is the Worq brand from app/globals.css, fed through
// `start.mjs brand` (D-031): only the font families point at the faces next/font loads. The
// attributes and entrance classes the kit needs before the first paint are set by the root layout
// (_components/head-script.ts).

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

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <KitStylesheets withWindow />
      <style>{PALETTE}</style>
      <LandingKit />
      <PublicTopBar skipHref="#top" />
      {children}
      <LandingFooter />
    </>
  )
}
