import '@/app/(public)/spaces/leaflet-overrides.css'
import './host.css'

import { HostHeader } from './_components/host-header'

/**
 * The Host portal shell (STORY-05 design §3.5, STORY-17, D-031, D-100):
 * Renders <header.nav> and <main> as direct body landmarks with fixed 72px top bar,
 * #f8f9f3 Worq ground, and equal 1280px .wrap edges across /host and all
 * /host/spaces/[spaceId]/* workspaces without leaking global kit styles into Admin.
 */
export default function HostLayout({ children }: LayoutProps<'/host'>) {
  return (
    <>
      <HostHeader />
      <main id="main-content" tabIndex={-1} className="wq-hs-main outline-none">
        {children}
      </main>
    </>
  )
}
