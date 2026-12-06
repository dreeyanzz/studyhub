// The "Your hold" card at the top of /seeker (STORY-09 design §3, STORY-10 design §3, STORY-17).
import Link from 'next/link'
import { Clock, MapPin, User } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { MyReservation } from '@/lib/data/reservations'
import { formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

import { checkOutAction } from '../actions'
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

            {hold.waitWindowEndsAt && (
              <div className="wq-sk-hold-wait mt-1">
                <WaitCountdown deadline={hold.waitWindowEndsAt} reservationId={hold.id} />
                <p className="m-0 text-sm text-[#173c2d]">
                  Check in by <ManilaTime iso={hold.waitWindowEndsAt} />.
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <DirectionsLink spaceName={hold.spaceName} spaceAddress={hold.spaceAddress} />
            <Link href={`/spaces/${hold.spaceId}`} className={buttonLinkClass('outline')}>
              View Space details
            </Link>
            <Link
              href={`/seeker/reservations/${hold.id}?cancel=1`}
              className={buttonLinkClass('outline')}
            >
              Cancel reservation
            </Link>
          </div>
        </div>

        {hold.bookingToken && (
          <aside className="wq-sk-hold-pass" aria-label="Check-in pass">
            <div className="wq-sk-hold-pass__head">
              <p className="wq-sk-hold-pass__kicker">Check-in pass</p>
              <span className="font-heading text-sm font-semibold text-[#f8f9f3] tabular-nums">
                Unit {hold.unitLabel}
              </span>
            </div>
            <div className="wq-sk-hold-pass__body">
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
            <div>
              <p className="inline-flex items-center gap-2 rounded-[10px] border border-[#173c2d]/14 bg-[#eff4e8] px-3.5 py-2 text-sm font-medium text-[#173c2d]">
                <Clock className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span>
                  Arrived at <ManilaTime iso={hold.checkedInAt} />
                </span>
              </p>
            </div>
          )}
        </div>

        {confirmingCheckOut ? (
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
              Are you ready to leave? This will release unit {hold.unitLabel} for other
              Seekers.
            </p>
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
    return (
      <section aria-labelledby="current-hold-heading" className="wq-sk-hold-sheet">
        <div className="wq-sk-hold-head">
          <h2 id="current-hold-heading" className="wq-sk-hold-title">
            Visit completed
          </h2>
          <HoldPlace reservation={hold} />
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
