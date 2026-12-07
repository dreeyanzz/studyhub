'use client'

// The hold panel, in STORY-11's slot for a selected Available unit (STORY-09 design §3
// and §8, TSK-09.6). Every prop is serializable, so the profile page renders it on the
// server for the `?unit=<id>` unit. "Hold this unit" posts to holdUnit, which works
// without JavaScript too. A refusal comes back as `?refused=`, and the page shows its
// message above the seat map.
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

const ARROW = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

/** Disabled with a spinner while the hold is being made, so a second tap waits (W2 covers one anyway). */
function HoldButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      className="btn btn--primary sp-hold__submit"
      disabled={pending}
      aria-busy={pending}
    >
      {pending ? <span className="sp-spinner" aria-hidden="true" /> : null}
      <span>{pending ? 'Holding unit…' : 'Hold this unit'}</span>
      {pending ? null : ARROW}
    </button>
  )
}

/** The fee and the payment window, as a receipt line (D-049). */
function FeeLine({ terms }: { terms: HoldTerms }) {
  return (
    <ul className="rows rows--spec sp-hold__terms">
      <li>
        <span className="rows__name">Reservation fee</span>
        <span className="rows__value">{formatPeso(terms.feeAmount)}</span>
      </li>
      <li>
        <span className="rows__name">Time to pay</span>
        <span className="rows__value">{terms.paymentWindowMinutes} minutes</span>
      </li>
    </ul>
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
    return <p className="muted">Holds aren&apos;t open for this Space right now.</p>
  }

  if (viewerRole === null) {
    // seeker-signed-out-hold
    return (
      <div className="sp-hold">
        <FeeLine terms={terms} />
        <p>Sign in as a Seeker to hold this unit.</p>
        <div className="btn-row">
          <Link href={`/login?returnUrl=${returnUrl}`} className="btn btn--primary">
            Sign in
          </Link>
          <Link
            href={`/register?returnUrl=${returnUrl}&role=seeker`}
            className="btn btn--secondary"
          >
            Create a Seeker account
          </Link>
        </div>
      </div>
    )
  }

  if (viewerRole !== 'seeker') {
    // seeker-non-seeker-role-cannot-hold: no sign-in link.
    return <p>{ONLY_SEEKERS}</p>
  }

  if (currentHold) {
    // seeker-existing-hold-opens-dashboard
    return (
      <div className="sp-hold">
        <p>
          You&apos;re already holding {currentHold.unitLabel} at {currentHold.spaceName}.
          You can hold one unit at a time.
        </p>
        <div className="btn-row">
          <Link
            href={`/seeker/reservations/${currentHold.id}`}
            className="btn btn--primary"
          >
            View your hold
          </Link>
        </div>
      </div>
    )
  }

  if (terms.waitWindowMinutes.length === 0) {
    // seeker-no-wait-window-fits
    return (
      <div className="sp-hold">
        <p>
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
        <div className="btn-row">
          <Link href={DISCOVERY_HREF} className="btn btn--secondary">
            Back to results
          </Link>
        </div>
      </div>
    )
  }

  // seeker-wait-window-before-close, seeker-signed-in-hold
  const shortest = terms.waitWindowMinutes[0]
  const primaryWindows = terms.waitWindowMinutes.slice(0, 4)
  const extraWindows = terms.waitWindowMinutes.slice(4)

  return (
    <form action={holdUnit} className="sp-hold">
      <h3 className="sp-hold__title">Hold {unit.label}</h3>
      <FeeLine terms={terms} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="unitId" value={unit.id} />
      <input type="hidden" name="unitLabel" value={unit.label} />
      {view === 'list' && <input type="hidden" name="view" value="list" />}
      <fieldset className="sp-wait">
        <legend className="sp-wait__legend">
          How long should we keep it after you pay?
        </legend>
        <div className="sp-wait__opts">
          {primaryWindows.map((minutes) => (
            <label key={minutes} className="sp-wait__opt">
              <input
                type="radio"
                name="waitWindowMinutes"
                value={minutes}
                defaultChecked={minutes === shortest}
              />
              <span>{formatWaitWindow(minutes)}</span>
            </label>
          ))}
        </div>
        {extraWindows.length > 0 ? (
          <details className="sp-wait__more">
            <summary className="sp-wait__more-btn">
              More times ({formatWaitWindow(extraWindows[0]!)}–
              {formatWaitWindow(extraWindows[extraWindows.length - 1]!)})
            </summary>
            <div className="sp-wait__opts sp-wait__opts--extra">
              {extraWindows.map((minutes) => (
                <label key={minutes} className="sp-wait__opt">
                  <input
                    type="radio"
                    name="waitWindowMinutes"
                    value={minutes}
                    defaultChecked={minutes === shortest}
                  />
                  <span>{formatWaitWindow(minutes)}</span>
                </label>
              ))}
            </div>
          </details>
        ) : null}
      </fieldset>
      <p className="sp-hold__reassure">
        Next: pay {formatPeso(terms.feeAmount)} via Stripe within{' '}
        {terms.paymentWindowMinutes} min. Check in with your QR code before your wait
        window ends.
      </p>
      <HoldButton />
    </form>
  )
}
