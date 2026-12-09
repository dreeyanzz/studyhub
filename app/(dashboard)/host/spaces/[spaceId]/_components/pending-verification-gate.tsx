import Link from 'next/link'
import { Camera, LayoutGrid, Lock, Pencil, Receipt, ShieldAlert, Tag } from 'lucide-react'

import type { Database } from '@/lib/supabase/database.types'

type SpaceStatus = Database['public']['Enums']['space_status']

const STATUS_COPY: Record<
  Exclude<SpaceStatus, 'verified'>,
  { badge: string; heading: string; body: string }
> = {
  pending: {
    badge: 'Pending verification',
    heading: 'Live operations unlock once your Space is Verified',
    body: 'An Administrator is reviewing this Space. Until it is approved, Occupancy seat toggles, Check-in desk scanning, and Walk-in check-ins stay locked. You can still finish setting up your details, seat map, rates, photos, and tags below.',
  },
  rejected: {
    badge: 'Rejected — needs updates',
    heading: 'Live operations are locked until your Space is re-approved',
    body: 'Update the details requested by the Administrator and resubmit your Space for verification. Once Verified, Occupancy and Check-in controls will unlock automatically.',
  },
  taken_down: {
    badge: 'Taken down',
    heading: 'Live operations are paused while this Space is taken down',
    body: 'Review the Administrator note, update your Space details if needed, and resubmit for verification to re-enable live seat management and front-desk check-in.',
  },
}

/**
 * Calm Pending Verification Gate rendered on Occupancy and Check-in pages when a Space
 * is not yet Verified (H5). Shows zero walk-in or seat-toggle controls while keeping
 * every setup workspace one click away.
 */
export function PendingVerificationGate({
  spaceId,
  spaceName,
  status,
  featureLabel,
}: {
  spaceId: string
  spaceName: string
  status: Exclude<SpaceStatus, 'verified'>
  featureLabel: 'Occupancy' | 'Check-in desk'
}) {
  const copy = STATUS_COPY[status]

  return (
    <section
      aria-labelledby="verification-gate-heading"
      data-testid="pending-verification-gate"
      className="rounded-[20px] border border-[#b79248]/40 bg-[#f8f9f3] p-6 shadow-xs sm:p-8"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div
          aria-hidden="true"
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-[#b79248]/40 bg-[#faf3de] text-[#7a5a1a]"
        >
          {status === 'pending' ? (
            <Lock className="size-5" />
          ) : (
            <ShieldAlert className="size-5" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b79248]/45 bg-[#faf3de] px-3 py-1 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#45360b] uppercase">
              <Lock className="size-3" aria-hidden="true" />
              Locked until Verified
            </span>
            <span className="text-xs font-medium text-[#3c4d41]">
              {copy.badge} · {featureLabel}
            </span>
          </div>

          <h2
            id="verification-gate-heading"
            className="font-heading text-xl font-semibold tracking-[-0.02em] text-[#102b20] sm:text-2xl"
          >
            {copy.heading}
          </h2>

          <p className="max-w-2xl text-sm leading-relaxed text-[#3c4d41]">{copy.body}</p>

          <div className="pt-2">
            <p className="mb-2.5 font-mono text-[11px] font-semibold tracking-[0.14em] text-[#215c3f] uppercase">
              Unlocked setup workspaces for {spaceName}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/host/spaces/${spaceId}/edit`}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#173c2d]/18 bg-white px-4 py-2 text-sm font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
              >
                <Pencil className="size-4 text-[#215c3f]" aria-hidden="true" />
                Edit details
              </Link>
              <Link
                href={`/host/spaces/${spaceId}/seat-map`}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#173c2d]/18 bg-white px-4 py-2 text-sm font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
              >
                <LayoutGrid className="size-4 text-[#215c3f]" aria-hidden="true" />
                Seat map
              </Link>
              <Link
                href={`/host/spaces/${spaceId}/packages`}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#173c2d]/18 bg-white px-4 py-2 text-sm font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
              >
                <Receipt className="size-4 text-[#215c3f]" aria-hidden="true" />
                Rates
              </Link>
              <Link
                href={`/host/spaces/${spaceId}/photos`}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#173c2d]/18 bg-white px-4 py-2 text-sm font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
              >
                <Camera className="size-4 text-[#215c3f]" aria-hidden="true" />
                Photos
              </Link>
              <Link
                href={`/host/spaces/${spaceId}/tags`}
                className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-[#173c2d]/18 bg-white px-4 py-2 text-sm font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
              >
                <Tag className="size-4 text-[#215c3f]" aria-hidden="true" />
                Tags
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
