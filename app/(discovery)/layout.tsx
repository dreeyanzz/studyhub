import { DM_Mono } from 'next/font/google'
import 'leaflet/dist/leaflet.css'

import '@/app/(public)/spaces/leaflet-overrides.css'
import '@/app/(public)/discovery.css'
import '@/app/(public)/space-profile.css'
import { DiscoveryFooter } from './_components/discovery-footer'
import { DiscoveryKit } from './_components/discovery-kit'
import { DiscoveryNav } from './_components/discovery-nav'

const dmMono = DM_Mono({ subsets: ['latin'], weight: ['400', '500'] })

// Carries the exact taste-skill kit stylesheets and Worq brand palette from
// app/(landing)/layout.tsx onto /spaces so discovery feels like a seamless
// continuation of the landing page. Plain <link>s without `precedence` unmount
// cleanly when leaving /spaces.
const KIT_STYLESHEETS = [
  '/assets/system.css',
  '/assets/ui/cards.css',
  '/assets/motion/motion.css',
  '/assets/backgrounds/backgrounds.css',
  '/assets/layout/layout.css',
  '/assets/icons/icon.css',
  '/assets/ui/base.css',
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

export default function DiscoveryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {KIT_STYLESHEETS.map((href) => (
        <link key={href} rel="stylesheet" href={href} />
      ))}
      <style>{PALETTE}</style>
      <DiscoveryKit />
      <DiscoveryNav />
      {children}
      <DiscoveryFooter />
    </>
  )
}
