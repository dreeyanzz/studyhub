// The "Your hold" card at the top of /seeker (STORY-09 design §3, STORY-10 design §3, STORY-17).
import Link from 'next/link'
import { AlertTriangle, CheckCircle2, Clock, MapPin, Receipt, User } from 'lucide-react'

import { StayDurationTracker } from '@/components/packages/stay-duration-tracker'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { MyReservation } from '@/lib/data/reservations'
import {
  DEFAULT_OVERTIME_RATE_PHP,
  computeOpenTimeFee,
  computeStayTracker,
  formatDurationCompact,
  formatPackageDuration,
} from '@/lib/packages/overtime'
import { formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

import { checkOutAction } from '../actions'
import { CancelReservationDialog } from '../reservations/[id]/_components/cancel-reservation-dialog'
import { PaymentCountdown } from '../reservations/[id]/_components/payment-countdown'
import {
  DirectionsLink,
  EndedView,
  HoldPlace,
  HoldStatusBadge,
  ManilaTime,
  ReservedQrCard,
  WRAPPING_BUTTON,
  buttonLinkClass,
} from '../reservations/[id]/_components/reservation-status-view'
import { ReservedCheckInWatcher } from '../reservations/[id]/_components/reserved-checkin-watcher'
import { WaitCountdown } from './wait-countdown'

export function CurrentHoldCard({
  hold,
  showEnded = false,
  confirmingCheckOut = false,
  checkOutError = false,
}: {
  hold: MyReservation | null
  showEnded?: boolean
  confirmingCheckOut?: boolean
  checkOutError?: boolean
}) {
  if (!hold) return null

  if (hold.status === 'pending_payment') {
    return (
      <section
        aria-labelledby="current-hold-heading"
        className="wq-sk-hold-sheet wq-sk-hold-sheet--pending"
      >
        <div className="wq-sk-hold-head">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="current-hold-heading" className="wq-sk-hold-title">
              Your hold
            </h2>
            <HoldStatusBadge status={hold.status} />
          </div>

          <p className="wq-sk-hold-meta">
            <span className="font-semibold text-[#173c2d]">
              {hold.unitLabel} at {hold.spaceName}
            </span>
            <span aria-hidden="true" className="text-[#3c4d41]">
              ·
            </span>
            <span className="text-[#3c4d41]">
              Pay by <ManilaTime iso={hold.paymentWindowEndsAt} />{' '}
              <PaymentCountdown deadline={hold.paymentWindowEndsAt} />
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/seeker/reservations/${hold.id}`} className={buttonLinkClass()}>
            View your hold
          </Link>
        </div>
      </section>
    )
  }

  if (hold.status === 'reserved') {
    const unitWithZone = hold.zoneName
      ? `${hold.unitLabel} · ${hold.zoneName}`
      : hold.unitLabel

    return (
      <section
        aria-labelledby="current-hold-heading"
        className={cn(hold.bookingToken ? 'wq-sk-hold-split' : 'block')}
      >
        <ReservedCheckInWatcher reservationId={hold.id} />

        <div className="wq-sk-hold-sheet">
          <div className="wq-sk-hold-head">
            <div className="flex flex-wrap items-center gap-2">
              <HoldStatusBadge status="reserved" />
              <Badge
                variant="secondary"
                className="h-auto min-h-7 max-w-full rounded-[8px] border border-[#173c2d]/14 bg-[#eff4e8] px-3 py-1 text-sm font-medium whitespace-normal text-[#173c2d]"
              >
                {unitWithZone}
              </Badge>
            </div>

            <h2 id="current-hold-heading" className="wq-sk-hold-title">
              {hold.spaceName}
            </h2>

            <p className="flex items-start gap-2 text-[15px] leading-relaxed text-[#3c4d41]">
              <MapPin
                className="mt-1 size-4 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              <span>{hold.spaceAddress}</span>
            </p>

            {!hold.bookingToken && hold.waitWindowEndsAt && (
              <div className="wq-sk-hold-wait mt-1">
                <WaitCountdown deadline={hold.waitWindowEndsAt} reservationId={hold.id} />
                <p className="m-0 text-sm text-[#173c2d]">
                  Check in by <ManilaTime iso={hold.waitWindowEndsAt} />.
                </p>
              </div>
            )}

            {hold.packageName && (
              <div className="mt-1 flex items-center gap-2 rounded-[10px] border border-[#215c3f]/20 bg-[#eff4e8] px-3.5 py-2 text-xs text-[#173c2d]">
                <Receipt className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span>
                  <strong>{hold.packageName}</strong>
                  {hold.packageDurationMinutes
                    ? ` (${formatPackageDuration(hold.packageDurationMinutes)})`
                    : ''}
                  {typeof hold.packagePricePhp === 'number'
                    ? ` · ₱${hold.packagePricePhp.toLocaleString()}`
                    : ''}{' '}
                  — stay timer starts upon QR check-in.
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <DirectionsLink spaceName={hold.spaceName} spaceAddress={hold.spaceAddress} />
            <Link href={`/spaces/${hold.spaceId}`} className={buttonLinkClass('outline')}>
              View Space details
            </Link>
            <CancelReservationDialog
              reservationId={hold.id}
              unitLabel={hold.unitLabel}
              spaceName={hold.spaceName}
              status="reserved"
              feeAmount={hold.feeAmount}
            />
          </div>
        </div>

        {hold.bookingToken && (
          <aside
            className="wq-sk-hold-pass"
            aria-label="Check-in pass and remaining wait time"
          >
            <div className="wq-sk-hold-pass__head">
              <p className="wq-sk-hold-pass__kicker">Check-in pass</p>
              <span className="font-heading text-sm font-semibold text-[#f8f9f3] tabular-nums">
                Unit {hold.unitLabel}
              </span>
            </div>
            <div className="wq-sk-hold-pass__body space-y-3">
              {hold.waitWindowEndsAt && (
                <div className="rounded-xl border border-[#215c3f]/20 bg-[#eff4e8] px-3.5 py-2.5 text-center">
                  <WaitCountdown
                    deadline={hold.waitWindowEndsAt}
                    reservationId={hold.id}
                  />
                  <p className="mt-1 text-xs font-medium text-[#173c2d]">
                    Check in by <ManilaTime iso={hold.waitWindowEndsAt} />.
                  </p>
                </div>
              )}
              <ReservedQrCard token={hold.bookingToken} />
            </div>
          </aside>
        )}
      </section>
    )
  }

  if (hold.status === 'occupied') {
    const unitWithZone = hold.zoneName
      ? `Checked In · Unit ${hold.unitLabel} (${hold.zoneName})`
      : `Checked In · Unit ${hold.unitLabel}`

    return (
      <section
        aria-labelledby="current-hold-heading"
        className="wq-sk-hold-sheet wq-sk-hold-sheet--occupied"
      >
        {checkOutError && (
          <Alert
            variant="destructive"
            className="rounded-[14px] border-destructive/40 bg-[#fdf3f2] text-[#7a1a12]"
          >
            <AlertDescription>
              We could not check you out. Check your connection and try again.
            </AlertDescription>
          </Alert>
        )}

        <div className="wq-sk-hold-head">
          {/* The seat map's Occupied icon and colour (components/seat-map/seat-map-tile.tsx),
              as HoldStatusBadge does for Pending Payment and Reserved. */}
          <div>
            <Badge
              variant="outline"
              className="h-auto min-h-7 max-w-full gap-1.5 rounded-[8px] border-amber-700/40 bg-amber-50 px-3 py-1 text-sm font-medium whitespace-normal text-amber-950"
            >
              <User aria-hidden="true" className="text-amber-800" />
              {unitWithZone}
            </Badge>
          </div>

          <h2 id="current-hold-heading" className="wq-sk-hold-title">
            {hold.spaceName}
          </h2>

          <p className="flex items-start gap-2 text-[15px] leading-relaxed text-[#3c4d41]">
            <MapPin className="mt-1 size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            <span>{hold.spaceAddress}</span>
          </p>

          {hold.checkedInAt && (
            <div className="space-y-3">
              <p className="inline-flex items-center gap-2 rounded-[10px] border border-[#173c2d]/14 bg-[#eff4e8] px-3.5 py-2 text-sm font-medium text-[#173c2d]">
                <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span>
                  Arrived at <ManilaTime iso={hold.checkedInAt} />
                </span>
              </p>

              <StayDurationTracker
                variant="seeker"
                checkedInAt={hold.checkedInAt}
                packageName={hold.packageName}
                packageDurationMinutes={hold.packageDurationMinutes}
                overtimeRatePhp={hold.overtimeRatePhp}
              />
            </div>
          )}
        </div>

        {confirmingCheckOut ? (
          (() => {
            const checkoutSnap = hold.checkedInAt
              ? computeStayTracker({
                  checkedInAt: hold.checkedInAt,
                  packageDurationMinutes: hold.packageDurationMinutes ?? null,
                  overtimeRatePhp: hold.overtimeRatePhp ?? DEFAULT_OVERTIME_RATE_PHP,
                })
              : null
            const openTimeDue =
              checkoutSnap &&
              !hold.packageDurationMinutes &&
              hold.overtimeRatePhp &&
              hold.overtimeRatePhp > 0
                ? computeOpenTimeFee(checkoutSnap.elapsedMinutes, hold.overtimeRatePhp)
                : null

            return (
              <div
                role="region"
                aria-labelledby="checkout-confirm-heading"
                className="wq-sk-hold-confirm"
              >
                <h3
                  id="checkout-confirm-heading"
                  className="font-heading text-base font-semibold text-[#173c2d]"
                >
                  Check out of {hold.unitLabel}?
                </h3>
                <p className="m-0 text-sm leading-relaxed text-[#3c4d41]">
                  Are you ready to leave? This will release unit {hold.unitLabel} for
                  other Seekers.
                </p>

                {checkoutSnap && checkoutSnap.overtimeFeePhp > 0 ? (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#7a1a12]/35 bg-[#fdf3f2] p-3.5 text-xs text-[#7a1a12]"
                  >
                    <p className="flex items-center gap-1.5 font-semibold">
                      <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                      Overtime Payment Due at Front Desk
                    </p>
                    <dl className="mt-2 grid gap-1 text-[#102b20]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#102b20]/70">Selected package</dt>
                        <dd className="font-medium">
                          {hold.packageName ?? 'Study pass'} (
                          {hold.packageDurationMinutes
                            ? formatPackageDuration(hold.packageDurationMinutes)
                            : 'Timed'}
                          )
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#102b20]/70">Actual time stayed</dt>
                        <dd className="font-mono font-medium tabular-nums">
                          {checkoutSnap.elapsedLabel}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#102b20]/70">Overtime exceeded</dt>
                        <dd className="font-mono font-semibold text-[#7a1a12] tabular-nums">
                          +{formatDurationCompact(checkoutSnap.overtimeMinutes)} (
                          {checkoutSnap.billableOvertimeHours}{' '}
                          {checkoutSnap.billableOvertimeHours === 1 ? 'hr' : 'hrs'}{' '}
                          billed)
                        </dd>
                      </div>
                      <div className="mt-1 flex justify-between gap-2 border-t border-[#7a1a12]/20 pt-1.5 text-sm font-bold text-[#7a1a12]">
                        <dt>Additional overtime due</dt>
                        <dd className="tabular-nums">
                          ₱{checkoutSnap.overtimeFeePhp.toLocaleString()}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-[11px] text-[#7a1a12]/90">
                      Please settle this overtime balance with the Host at the front desk
                      before leaving.
                    </p>
                  </div>
                ) : openTimeDue ? (
                  <div className="rounded-xl border border-[#b79248]/45 bg-[#faf3de]/80 p-3.5 text-xs text-[#102b20]">
                    <p className="flex items-center gap-1.5 font-semibold text-[#5c3d04]">
                      <Clock className="size-4 shrink-0" aria-hidden="true" />
                      Open-Time Balance Due at Front Desk
                    </p>
                    <dl className="mt-2 grid gap-1 text-[#102b20]">
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#102b20]/70">Actual time stayed</dt>
                        <dd className="font-mono font-medium tabular-nums">
                          {checkoutSnap?.elapsedLabel}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-[#102b20]/70">Open-time rate</dt>
                        <dd className="font-mono font-medium tabular-nums">
                          {openTimeDue.billableHours}{' '}
                          {openTimeDue.billableHours === 1 ? 'hr' : 'hrs'} × ₱
                          {hold.overtimeRatePhp?.toLocaleString()}/hr
                        </dd>
                      </div>
                      <div className="mt-1 flex justify-between gap-2 border-t border-[#b79248]/30 pt-1.5 text-sm font-bold text-[#102b20]">
                        <dt>Open-time total due</dt>
                        <dd className="tabular-nums">
                          ₱{openTimeDue.feePhp.toLocaleString()}
                        </dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-[11px] text-[#102b20]/80">
                      Please settle this Open-time total with the Host at the front desk
                      before leaving.
                    </p>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-3 pt-1">
                  <form action={checkOutAction.bind(null, hold.id)}>
                    <Button type="submit" className={WRAPPING_BUTTON}>
                      Check Out
                    </Button>
                  </form>
                  <Link href="/seeker" className={buttonLinkClass('outline')}>
                    Stay checked in
                  </Link>
                </div>
              </div>
            )
          })()
        ) : (
          <div className="pt-1">
            <Link href="/seeker?checkout=1" className={buttonLinkClass()}>
              Check Out
            </Link>
          </div>
        )}
      </section>
    )
  }

  if (!showEnded) return null

  if (hold.status === 'no_show') {
    return (
      <section aria-labelledby="current-hold-heading" className="wq-sk-hold-sheet">
        <div className="wq-sk-hold-head">
          <h2 id="current-hold-heading" className="wq-sk-hold-title">
            Wait window lapsed · Unit released
          </h2>
          <HoldPlace reservation={hold} />
          <p className="m-0 text-[15px] text-[#3c4d41]">
            Your {formatPeso(hold.feeAmount)} fee was forfeited.
          </p>
        </div>
        <div>
          <Link href={`/spaces/${hold.spaceId}`} className={buttonLinkClass()}>
            Back to {hold.spaceName}
          </Link>
        </div>
      </section>
    )
  }

  if (hold.status === 'completed') {
    const hasOvertime = Boolean(hold.overtimeFeePhp && hold.overtimeFeePhp > 0)
    return (
      <section aria-labelledby="current-hold-heading" className="wq-sk-hold-sheet">
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#215c3f]/30 bg-[#215c3f]/10 px-4 py-3 text-sm text-[#102b20]"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
            aria-hidden="true"
          />
          <div>
            <p className="m-0 font-semibold text-[#102b20]">
              Checked out cleanly — Unit {hold.unitLabel} has been released.
            </p>
            <p className="m-0 mt-0.5 text-xs text-[#102b20]/75">
              Thank you for studying at {hold.spaceName}. Here is your session summary.
            </p>
          </div>
        </div>

        <div className="wq-sk-hold-head">
          <h2 id="current-hold-heading" className="wq-sk-hold-title">
            Visit completed
          </h2>
          <HoldPlace reservation={hold} />

          <dl className="mt-2 grid gap-2 rounded-xl border border-[#102b20]/12 bg-[#f8f9f3] p-4 text-xs text-[#102b20]">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#102b20]/65">Study package</dt>
              <dd className="font-semibold">
                {hold.packageName
                  ? hold.packageDurationMinutes
                    ? `${hold.packageName} (${formatPackageDuration(hold.packageDurationMinutes)})`
                    : hold.packageName
                  : hold.overtimeRatePhp && hold.overtimeRatePhp > 0
                    ? `Open-time seating (₱${hold.overtimeRatePhp.toLocaleString()}/hr)`
                    : 'Standard seating'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[#102b20]/65">Paid via Stripe</dt>
              <dd className="font-mono font-semibold tabular-nums">
                {formatPeso(hold.feeAmount)}
              </dd>
            </div>
            {hold.checkedInAt ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#102b20]/65">Checked in</dt>
                <dd className="font-mono tabular-nums">
                  <ManilaTime iso={hold.checkedInAt} />
                </dd>
              </div>
            ) : null}
            {hold.endedAt ? (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#102b20]/65">Checked out</dt>
                <dd className="font-mono tabular-nums">
                  <ManilaTime iso={hold.endedAt} />
                </dd>
              </div>
            ) : null}
            <div className="mt-1 flex items-center justify-between gap-2 border-t border-[#102b20]/10 pt-2">
              <dt className="text-[#102b20]/65">Overtime status</dt>
              <dd>
                {hasOvertime ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#7a1a12] px-2.5 py-0.5 font-semibold text-[#ffffff] tabular-nums">
                    +{formatDurationCompact(hold.overtimeMinutes ?? 0)} · ₱
                    {hold.overtimeFeePhp!.toLocaleString()} due at desk
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#215c3f]/15 px-2.5 py-0.5 font-semibold text-[#215c3f]">
                    On time · ₱0 overtime
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href={`/spaces/${hold.spaceId}#reviews-heading`}
            className={buttonLinkClass()}
          >
            Leave a review
          </Link>
          <Link href={`/spaces/${hold.spaceId}`} className={buttonLinkClass('outline')}>
            Back to {hold.spaceName}
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section aria-labelledby="current-hold-heading" className="wq-sk-hold-sheet">
      <EndedView reservation={hold} headingLevel="h2" headingId="current-hold-heading" />
    </section>
  )
}
