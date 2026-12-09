'use client'

// The hold panel, in STORY-11's slot for a selected Available unit (STORY-09 design §3
// and §8, TSK-09.6). Every prop is serializable, so the profile page renders it on the
// server for the `?unit=<id>` unit. "Hold this unit" posts to holdUnit, which works
// without JavaScript too. A refusal comes back as `?refused=`, and the page shows its
// message above the seat map.
import Link from 'next/link'
import { useState } from 'react'
import { useFormStatus } from 'react-dom'

import type { SpacePackage } from '@/lib/data/packages'
import type { HoldTerms, ViewerRole } from '@/lib/data/reservations'
import {
  DEFAULT_OVERTIME_RATE_PHP,
  OVERTIME_GRACE_MINUTES,
  formatPackageDuration,
} from '@/lib/packages/overtime'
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
  /** Optional Host-configured rate packages for this Space. */
  packages?: SpacePackage[]
  /** Space's overtime surcharge per started hour after grace period. */
  overtimeRatePhp?: number
  /** Whether the Host explicitly opted in to Open-time pay-as-you-stay seating. */
  allowsOpenTime?: boolean
  /** Host-set hourly rate (₱/hr) for Open-time seating when enabled. */
  openTimeRatePhp?: number | null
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
function FeeLine({
  terms,
  selectedPackage,
}: {
  terms: HoldTerms
  selectedPackage?: SpacePackage | null
}) {
  const effectiveFeeCentavos =
    selectedPackage && selectedPackage.price_php > 0
      ? selectedPackage.price_php * 100
      : terms.feeAmount

  return (
    <ul className="rows rows--spec sp-hold__terms">
      <li>
        <span className="rows__name">
          {selectedPackage && selectedPackage.price_php > 0
            ? `${selectedPackage.name} (${formatPackageDuration(selectedPackage.duration_minutes)})`
            : 'Reservation fee'}
        </span>
        <span className="rows__value">{formatPeso(effectiveFeeCentavos)}</span>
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
  packages = [],
  overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
  allowsOpenTime = false,
  openTimeRatePhp = null,
}: HoldUnitPanelProps) {
  const [selectedPackageId, setSelectedPackageId] = useState<string>(() =>
    packages.length > 0 ? (packages[0]?.id ?? '') : '',
  )
  const [agreedToTerms, setAgreedToTerms] = useState(false)
  const hasOpenTime = Boolean(allowsOpenTime)
  const safeOpenTimeRate =
    typeof openTimeRatePhp === 'number' && openTimeRatePhp >= 0 ? openTimeRatePhp : 0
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
  const selectedPackage = packages.find((p) => p.id === selectedPackageId) ?? null
  const effectiveFeeCentavos =
    selectedPackage && selectedPackage.price_php > 0
      ? selectedPackage.price_php * 100
      : terms.feeAmount

  return (
    <form action={holdUnit} className="sp-hold">
      <h3 className="sp-hold__title">Hold {unit.label}</h3>
      <FeeLine terms={terms} selectedPackage={selectedPackage} />
      <input type="hidden" name="spaceId" value={spaceId} />
      <input type="hidden" name="unitId" value={unit.id} />
      <input type="hidden" name="unitLabel" value={unit.label} />
      {view === 'list' && <input type="hidden" name="view" value="list" />}

      {packages.length > 0 ? (
        <fieldset className="space-y-2 rounded-xl border border-[#102b20]/15 bg-[#f8f9f3]/80 p-3">
          <legend className="px-1 text-xs font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
            Select your study package
          </legend>
          <div className="grid gap-2">
            {packages.map((pkg) => {
              const checked = selectedPackageId === pkg.id
              return (
                <label
                  key={pkg.id}
                  htmlFor={`hold-package-${pkg.id}`}
                  className={`flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                    checked
                      ? 'border-[#215c3f] bg-[#215c3f]/10 text-[#102b20]'
                      : 'border-[#102b20]/12 bg-[#ffffff] text-[#102b20] hover:border-[#215c3f]/40'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      id={`hold-package-${pkg.id}`}
                      type="radio"
                      name="packageId"
                      value={pkg.id}
                      checked={checked}
                      onChange={() => setSelectedPackageId(pkg.id)}
                      className="size-4 accent-[#215c3f]"
                    />
                    <span className="flex flex-col">
                      <span className="font-semibold">{pkg.name}</span>
                      <span className="text-[11px] text-[#102b20]/65">
                        {pkg.category} · {formatPackageDuration(pkg.duration_minutes)}
                      </span>
                    </span>
                  </span>
                  <span className="shrink-0 font-bold text-[#102b20] tabular-nums">
                    ₱{pkg.price_php.toLocaleString()}
                  </span>
                </label>
              )
            })}
            {hasOpenTime ? (
              <label
                htmlFor="hold-package-open-time"
                className={`flex min-h-12 cursor-pointer items-center justify-between gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                  selectedPackageId === ''
                    ? 'border-[#215c3f] bg-[#215c3f]/10 text-[#102b20]'
                    : 'border-[#102b20]/12 bg-[#ffffff] text-[#102b20] hover:border-[#215c3f]/40'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <input
                    id="hold-package-open-time"
                    type="radio"
                    name="packageId"
                    value=""
                    checked={selectedPackageId === ''}
                    onChange={() => setSelectedPackageId('')}
                    className="size-4 shrink-0 accent-[#215c3f]"
                  />
                  <span className="flex flex-col">
                    <span className="font-semibold">Open-time seating</span>
                    <span className="text-[11px] font-normal text-[#102b20]/65">
                      Pay-as-you-stay · billed per started hour at checkout
                    </span>
                  </span>
                </span>
                <span className="shrink-0 font-bold text-[#102b20] tabular-nums">
                  ₱{safeOpenTimeRate.toLocaleString()}/hr
                </span>
              </label>
            ) : null}
          </div>

          {selectedPackageId !== '' ? (
            <label
              htmlFor="hold-accept-time-terms"
              className="mt-2 flex min-h-12 cursor-pointer items-start gap-2.5 rounded-lg border border-[#7a1a12]/25 bg-[#7a1a12]/[0.05] p-2.5 text-[11px] leading-relaxed text-[#102b20]"
            >
              <input
                id="hold-accept-time-terms"
                type="checkbox"
                name="acceptTimeTerms"
                value="yes"
                required
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[#7a1a12]"
              />
              <span>
                <strong className="font-semibold text-[#7a1a12]">
                  Strict Time &amp; Overtime Rule:
                </strong>{' '}
                My stay timer starts upon QR check-in. Staying past my package limit
                (after the {OVERTIME_GRACE_MINUTES}-min grace period) incurs{' '}
                <strong>₱{overtimeRatePhp.toLocaleString()}/hr</strong> (per started
                hour), payable at the front desk upon check-out.
              </span>
            </label>
          ) : hasOpenTime ? (
            <label
              htmlFor="hold-accept-open-time-terms"
              className="mt-2 flex min-h-12 cursor-pointer items-start gap-2.5 rounded-lg border border-[#b79248]/40 bg-[#faf3de]/70 p-2.5 text-[11px] leading-relaxed text-[#102b20]"
            >
              <input
                id="hold-accept-open-time-terms"
                type="checkbox"
                name="acceptTimeTerms"
                value="yes"
                required
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-0.5 size-4 shrink-0 accent-[#215c3f]"
              />
              <span>
                <strong className="font-semibold text-[#5c3d04]">
                  Open-Time Billing Rule:
                </strong>{' '}
                My timer starts upon QR check-in and bills{' '}
                <strong>₱{safeOpenTimeRate.toLocaleString()}/hr</strong> (per started
                hour, 1-hour minimum), payable at the front desk upon check-out.
              </span>
            </label>
          ) : null}
        </fieldset>
      ) : hasOpenTime ? (
        <div className="space-y-2 rounded-xl border border-[#b79248]/35 bg-[#faf3de]/65 p-3 text-xs text-[#102b20]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-[#102b20]">Open-time seating</span>
            <span className="font-mono font-bold text-[#102b20] tabular-nums">
              ₱{safeOpenTimeRate.toLocaleString()}/hr
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[#102b20]/75">
            Pay-as-you-stay from QR check-in (per started hour, 1-hour minimum), settled
            at the front desk upon check-out.
          </p>
          <label
            htmlFor="hold-accept-open-time-only"
            className="flex min-h-10 cursor-pointer items-start gap-2 pt-1 text-[11px] leading-relaxed text-[#102b20]"
          >
            <input
              id="hold-accept-open-time-only"
              type="checkbox"
              name="acceptTimeTerms"
              value="yes"
              required
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-[#215c3f]"
            />
            <span>
              I understand my Open-time stay is billed at{' '}
              <strong>₱{safeOpenTimeRate.toLocaleString()}/hr</strong> from QR check-in
              and settled at checkout.
            </span>
          </label>
        </div>
      ) : null}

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
        Next: pay {formatPeso(effectiveFeeCentavos)} via Stripe within{' '}
        {terms.paymentWindowMinutes} min.
        {selectedPackage
          ? ` Your ${formatPackageDuration(selectedPackage.duration_minutes)} stay timer starts once your QR code is scanned at check-in.`
          : ' Check in with your QR code before your wait window ends.'}
      </p>
      <HoldButton />
    </form>
  )
}
