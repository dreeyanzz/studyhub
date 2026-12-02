import { DM_Mono } from 'next/font/google'

import { LandingKit } from './_components/landing-kit'
import { LandingFooter } from './_components/landing-footer'
import { LandingNav } from './_components/landing-nav'
import './landing.css'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

// The landing page's own shell (STORY-17): the taste-skill kit's fixed nav, sections of one or
// two screens, and the close and footer as one last screen. It lives in its own route group so
// the kit never reaches /spaces, auth or the portals, which keep the (public) shell.
//
// The kit's stylesheets are plain <link>s without `precedence`: React renders them in place and
// removes them when the visitor leaves /, so their element rules (h1, body, a) never style
// another route. The palette is the Worq brand from app/globals.css, fed through
// `start.mjs brand` (D-031): only the font families point at the faces next/font loads. The
// attributes and entrance classes the kit needs before the first paint are set by the root layout
// (_components/head-script.ts).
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

export default function LandingLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      {KIT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
      <style>{PALETTE}</style>
      <LandingKit />
      <LandingNav />
      {children}
      <LandingFooter />
    </>
  )
}
