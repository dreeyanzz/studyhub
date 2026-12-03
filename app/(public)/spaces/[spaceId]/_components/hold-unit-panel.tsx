'use client'

// The hold panel, in STORY-11's slot for a selected Available unit (STORY-09 design §3
// and §8, TSK-09.6). Every prop is serializable, so the profile page renders it on the
// server for the `?unit=<id>` unit. "Hold this unit" posts to holdUnit, which works
// without JavaScript too. A refusal comes back as `?refused=`, and the page shows its
// message above the seat map.
import { Loader2 } from 'lucide-react'
import Link from 'next/link'
import { useFormStatus } from 'react-dom'

import type { HoldTerms, ViewerRole } from '@/lib/data/reservations'
import { ONLY_SEEKERS } from '@/lib/payments/refusals'
import { formatManilaTime, formatPeso } from '@/lib/reservations/format'
import { formatWaitWindow } from '@/lib/validation/reservation'

import { holdUnit } from '../actions'

export interface HoldUnitPanelProps {
  spaceId: string
  unit: { id: string; label: string }
  /** Null when hold_terms gave no row. */
  terms: HoldTerms | null
  /** Null for a signed-out visitor. */
  viewerRole: ViewerRole | null
  /** The Seeker's hold elsewhere, if any (D-008). */
  currentHold: { id: string; unitLabel: string; spaceName: string } | null
  /** The seat map's view, so a refusal comes back to the same one (SRS §3.2.2). */
  view?: 'grid' | 'list'
}

const DISCOVERY_HREF = '/spaces'

/** Disabled with a spinner while the hold is being made, so a second tap waits (W2 covers one anyway). */
function HoldButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="btn btn--primary wq-sp-hold__cta"
    >
      {pending && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />}
      <span>{pending ? 'Holding unit…' : 'Hold this unit'}</span>
    </button>
  )
}

function FeeTerms({ terms }: { terms: HoldTerms }) {
  return (
    <div className="wq-sp-hold__terms">
      <div>
        <span className="wq-sp-hold__term-label">Reservation fee</span>
        <span className="wq-sp-hold__term-val">{formatPeso(terms.feeAmount)}</span>
      </div>
      <div>
        <span className="wq-sp-hold__term-label">Payment window</span>
        <span className="wq-sp-hold__term-val">{terms.paymentWindowMinutes} min</span>
      </div>
    </div>
  )
}

export function HoldUnitPanel({
  spaceId,
  unit,
  terms,
  viewerRole,
  currentHold,
  view = 'grid',
}: HoldUnitPanelProps) {
  // Back to this profile with no unit chosen: the Seeker picks again (D-058).
  const returnUrl = encodeURIComponent(`/spaces/${spaceId}`)

  if (!terms) {
    return (
      <p className="wq-sp-hold__note">Holds aren&apos;t open for this Space right now.</p>
    )
  }

  if (viewerRole === null) {
    // seeker-signed-out-hold
    return (
      <div className="space-y-4">
        <FeeTerms terms={terms} />
        <p className="wq-sp-hold__note">
          Sign in as a Seeker to hold this unit. Reservation fee:{' '}
          {formatPeso(terms.feeAmount)}. You&apos;ll have {terms.paymentWindowMinutes}{' '}
          minutes to pay.
        </p>
        <div className="flex flex-col gap-2.5">
          <Link
            href={`/login?returnUrl=${returnUrl}`}
            className="btn btn--primary wq-sp-hold__cta"
          >
            Sign in
          </Link>
          <Link
            href={`/register?returnUrl=${returnUrl}&role=seeker`}
            className="btn btn--ghost wq-sp-hold__cta"
          >
            Create a Seeker account
          </Link>
        </div>
      </div>
    )
  }

  if (viewerRole !== 'seeker') {
    // seeker-non-seeker-role-cannot-hold: no sign-in link.
    return <p className="wq-sp-hold__note">{ONLY_SEEKERS}</p>
  }

  if (currentHold) {
    // seeker-existing-hold-opens-dashboard
    return (
      <div className="space-y-4">
        <p className="wq-sp-hold__note">
          You&apos;re already holding {currentHold.unitLabel} at {currentHold.spaceName}.
          You can hold one unit at a time.
        </p>
        <Link
          href={`/seeker/reservations/${currentHold.id}`}
          className="btn btn--primary wq-sp-hold__cta"
        >
          View your hold
        </Link>
      </div>
    )
  }

  if (terms.waitWindowMinutes.length === 0) {
    // seeker-no-wait-window-fits
    return (
      <div className="space-y-4">
        <p className="wq-sp-hold__note">
          No wait window fits before this Space closes
          {terms.nextClosingAt ? (
            <>
              {' at '}
              <time dateTime={terms.nextClosingAt}>
                {formatManilaTime(terms.nextClosingAt)}
              </time>
            </>
          ) : null}
          .
        </p>
        <Link href={DISCOVERY_HREF} className="btn btn--ghost wq-sp-hold__cta">
          Back to results
        </Link>
      </div>
    )
  }

  // seeker-wait-window-before-close, seeker-signed-in-hold
  const shortest = terms.waitWindowMinutes[0]
  return (
    <form action={holdUnit} className="space-y-4">
      <h3 className="wq-sp-hold__title">Hold {unit.label}</h3>
      <FeeTerms terms={terms} />
      <p className="sr-only">
        Reservation fee: {formatPeso(terms.feeAmount)}. You&apos;ll have{' '}
        {terms.paymentWindowMinutes} minutes to pay.
      </p>
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="unitId" value={unit.id} />
      <input type="hidden" name="unitLabel" value={unit.label} />
      {view === 'list' && <input type="hidden" name="view" value="list" />}
      <fieldset className="space-y-2.5 border-0 p-0">
        <legend className="mb-2 text-sm font-medium text-[#173c2d]">
          How long should we keep it after you pay?
        </legend>
        <div className="flex flex-wrap gap-2">
          {terms.waitWindowMinutes.map((minutes) => (
            <label
              key={minutes}
              className="flex min-h-11 min-w-12 cursor-pointer items-center gap-2 rounded-full border border-[#173c2d]/20 bg-[#f8f9f3] px-3.5 font-mono text-xs font-medium text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#e5eddc] has-checked:border-[#215c3f] has-checked:bg-[#215c3f] has-checked:text-[#f8f9f3] has-focus-visible:ring-3 has-focus-visible:ring-[#215c3f]/35"
            >
              <input
                type="radio"
                name="waitWindowMinutes"
                value={minutes}
                defaultChecked={minutes === shortest}
                className="size-3.5 accent-[#f8f9f3]"
              />
              {formatWaitWindow(minutes)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="pt-1">
        <HoldButton />
      </div>
    </form>
  )
}
