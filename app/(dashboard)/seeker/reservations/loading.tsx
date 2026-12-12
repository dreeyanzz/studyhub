import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { NavLinkPendingIcon } from '@/components/nav/nav-link-pending-icon'

import '../seeker.css'

/**
 * Loading state for the Seeker reservation history page (STORY-16 design §3, STORY-17).
 * Mirrors the exact 1280px Worq Kit two-column layout with soft sage skeleton blocks
 * while past reservations load from Supabase.
 */
export default function ReservationHistoryLoading() {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className="wq-sk-page wrap">
      <span className="sr-only">Loading reservation history…</span>

      <nav aria-label="Breadcrumb" className="wq-sk-topbar">
        <Link href="/seeker" className="wq-sk-back">
          <NavLinkPendingIcon className="size-4 shrink-0 text-[#215c3f]">
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
          </NavLinkPendingIcon>
          <span>Back to dashboard</span>
        </Link>
      </nav>

      <header className="wq-sk-header">
        <div className="wq-sk-header__main">
          <p className="wq-sk-kicker">My reservations</p>
          <h1 className="wq-sk-title">Reservation history</h1>
          <p className="wq-sk-lead">Your past reservations, newest first.</p>
        </div>
      </header>

      {/* Placeholders wrap and shrink cleanly so they fit 360px at 200% text. */}
      <div className="wq-hist-layout">
        <div className="wq-hist-list">
          {[1, 2, 3].map((placeholderId) => (
            <div key={placeholderId} className="wq-hist-row">
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                <div className="wq-sk-skel h-7 w-36 max-w-full" />
                <div className="wq-sk-skel wq-sk-skel--soft h-5 w-32 max-w-full" />
              </div>
              <div className="wq-sk-skel h-6 w-56 max-w-full" />
              <div className="wq-hist-spec">
                <div className="wq-sk-skel wq-sk-skel--soft h-5 w-24 max-w-full" />
                <div className="wq-sk-skel wq-sk-skel--soft h-5 w-28 max-w-full" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2.5">
                  <div className="wq-sk-skel wq-sk-skel--soft h-12 w-32 max-w-full rounded-[10px]" />
                  <div className="wq-sk-skel wq-sk-skel--soft h-12 w-28 max-w-full rounded-[10px]" />
                </div>
                <div className="wq-sk-skel h-12 w-36 max-w-full rounded-[10px]" />
              </div>
            </div>
          ))}
        </div>

        <aside aria-hidden="true" className="wq-hist-aside">
          <div className="wq-hist-summary">
            <div className="space-y-2">
              <div className="wq-sk-skel wq-sk-skel--soft h-4 w-24 max-w-full" />
              <div className="wq-sk-skel h-8 w-36 max-w-full" />
            </div>
            <div className="space-y-3 border-t border-[#173c2d]/13 pt-3">
              <div className="wq-sk-skel wq-sk-skel--soft h-5 w-full" />
              <div className="wq-sk-skel wq-sk-skel--soft h-5 w-full" />
              <div className="wq-sk-skel wq-sk-skel--soft h-5 w-full" />
            </div>
            <div className="wq-sk-skel h-12 w-full rounded-[10px]" />
          </div>
        </aside>
      </div>
    </div>
  )
}
