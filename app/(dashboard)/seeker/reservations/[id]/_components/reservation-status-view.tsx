// The blocks the hold page and the return page share, one per status (STORY-09
// design §3, sandbox payment confirmation flow §5). Server Components: the forms post
// straight to the Server Actions, so cancelling and paying work without JavaScript.
import type { ReactNode } from 'react'
import Link from 'next/link'
import { Check, Clock, ExternalLink, Hourglass, MapPin } from 'lucide-react'

import { BookingQrCode } from '@/components/reservation/qr-code'
import { SpaceAvatar } from '@/components/space/space-avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatToken } from '@/lib/check-in/normalize'
import type { MyReservation } from '@/lib/data/reservations'
import { formatManilaTime, formatPeso } from '@/lib/reservations/format'
import { cn } from '@/lib/utils'

import { CopyTokenButton } from '../../../_components/copy-token-button'
import { WaitCountdown } from '../../../_components/wait-countdown'
import { cancelHold, startCheckout } from '../actions'

export function holdPath(reservation: Pick<MyReservation, 'id'>): string {
  return `/seeker/reservations/${reservation.id}`
}

/**
 * Lets a button's label wrap, so a long Space name or 200% text never runs off a
 * 360 px screen (design §3, Accessibility). cn() lets these win over the button's
 * h-12, shrink-0 and whitespace-nowrap, as on the Host's photos page.
 */
export const WRAPPING_BUTTON =
  'h-auto min-h-12 max-w-full shrink rounded-xl px-5 py-2 text-center font-semibold whitespace-normal'

/** A link styled as a button, whose label wraps. */
export function buttonLinkClass(variant: 'default' | 'outline' = 'default'): string {
  return cn(buttonVariants({ variant }), WRAPPING_BUTTON)
}

/** A time in Asia/Manila, in a <time> element (design §3, D-048). */
export function ManilaTime({ iso }: { iso: string }) {
  return <time dateTime={iso}>{formatManilaTime(iso)}</time>
}

/** "S4 · Quiet desks · Kapihan Study Hall" paired with the Space's profile avatar. */
export function HoldPlace({ reservation }: { reservation: MyReservation }) {
  return (
    <div className="flex items-center gap-2.5">
      <SpaceAvatar
        spaceId={reservation.spaceId}
        spaceName={reservation.spaceName}
        avatarUrl={reservation.spaceAvatarUrl}
        size="sm"
      />
      <p className="text-sm font-medium text-[#173c2d]">
        {[reservation.unitLabel, reservation.zoneName, reservation.spaceName]
          .filter(Boolean)
          .join(' · ')}
      </p>
    </div>
  )
}

/**
 * Numbered progression strip showing where the hold sits in the Reserve-now flow:
 * Pending Payment -> Reserved -> Check in (or Ended).
 */
export function ReservationProgress({
  stage,
}: {
  stage: 'pending_payment' | 'confirming' | 'reserved' | 'ended'
}) {
  if (stage === 'ended') {
    return (
      <ol aria-label="Reservation progress" className="wq-res-steps">
        <li className="wq-res-step" data-state="done">
          <span className="wq-res-step__num" aria-hidden="true">
            <Check className="size-3.5" />
          </span>
          <span>Hold placed</span>
        </li>
        <li className="wq-res-step__sep" aria-hidden="true" />
        <li
          className="wq-res-step"
          data-state="active"
          data-tone="ended"
          aria-current="step"
        >
          <span className="wq-res-step__num" aria-hidden="true">
            2
          </span>
          <span>Hold ended</span>
        </li>
      </ol>
    )
  }

  const isReserved = stage === 'reserved'
  return (
    <ol aria-label="Reservation progress" className="wq-res-steps">
      <li
        className="wq-res-step"
        data-state={isReserved ? 'done' : 'active'}
        data-tone={isReserved ? undefined : 'brass'}
        aria-current={isReserved ? undefined : 'step'}
      >
        <span className="wq-res-step__num" aria-hidden="true">
          {isReserved ? <Check className="size-3.5" /> : '1'}
        </span>
        <span>{stage === 'confirming' ? 'Confirming payment' : 'Pending Payment'}</span>
      </li>
      <li className="wq-res-step__sep" aria-hidden="true" />
      <li
        className="wq-res-step"
        data-state={isReserved ? 'active' : 'upcoming'}
        data-tone={isReserved ? 'reserved' : undefined}
        aria-current={isReserved ? 'step' : undefined}
      >
        <span className="wq-res-step__num" aria-hidden="true">
          2
        </span>
        <span>Reserved</span>
      </li>
      <li className="wq-res-step__sep" aria-hidden="true" />
      <li className="wq-res-step" data-state="upcoming">
        <span className="wq-res-step__num" aria-hidden="true">
          3
        </span>
        <span>Check in at Space</span>
      </li>
    </ol>
  )
}

/**
 * The seat map tile's icon and colour for the same state (space-profile.css, D-100),
 * and its name in words, so the status is never told by colour alone (design §3,
 * Accessibility). Lamp brass for Pending Payment, cool slate-blue for Reserved.
 */
export function HoldStatusBadge({ status }: { status: 'pending_payment' | 'reserved' }) {
  const Icon = status === 'pending_payment' ? Hourglass : Clock
  return (
    <Badge
      variant="outline"
      className={cn(
        // Wraps like the buttons, so 200% text never pushes it off a 360 px screen.
        'h-auto min-h-7 max-w-full gap-1.5 rounded-full px-3 py-1 text-sm font-medium whitespace-normal',
        status === 'pending_payment'
          ? 'border-[#b79248]/60 bg-[#f7ecc9] text-[#45360b]'
          : 'border-[#4c7499]/55 bg-[#dfe9f3] text-[#1b3753]',
      )}
    >
      <Icon
        aria-hidden="true"
        className={status === 'pending_payment' ? 'text-[#85641f]' : 'text-[#2c5378]'}
      />
      {status === 'pending_payment' ? 'Pending Payment' : 'Reserved'}
    </Badge>
  )
}

/**
 * The booking token as ABCD-EFGH-JKMN (STORY-10's formatToken, D-059). Each group is
 * its own box, so a narrow screen or 200% text wraps it between groups, never
 * sideways (design §3, Accessibility). A screen reader hears "Booking token" first:
 * a paragraph can't take an aria-label, so the label is hidden text.
 */
export function BookingToken({ token }: { token: string }) {
  const groups = formatToken(token).split('-')
  return (
    <p className="flex flex-wrap justify-center font-mono text-xl font-semibold tracking-[0.1em] text-[#173c2d] tabular-nums sm:text-2xl sm:tracking-[0.14em]">
      <span className="sr-only">Booking token </span>
      {groups.map((group, index) => (
        <span key={index} className="whitespace-nowrap">
          {group}
          {index < groups.length - 1 ? '-' : ''}
        </span>
      ))}
    </p>
  )
}

/** "Continue to payment", posting to startCheckout (seeker-continues-to-checkout). */
export function ContinueToPaymentForm({ reservation }: { reservation: MyReservation }) {
  return (
    <form action={startCheckout.bind(null, reservation.id)}>
      <Button type="submit" variant="default" className={WRAPPING_BUTTON}>
        Continue to payment
      </Button>
    </form>
  )
}

/**
 * "Continue to payment" and "Cancel hold", on the hold page and on the return page
 * after Stripe's cancel_url. "Cancel hold" opens the `?cancel=1` step.
 */
export function PaymentActions({ reservation }: { reservation: MyReservation }) {
  return (
    <div className="wq-res-actions flex flex-wrap gap-3">
      <ContinueToPaymentForm reservation={reservation} />
      <Link
        href={`${holdPath(reservation)}?cancel=1`}
        className={buttonLinkClass('outline')}
      >
        Cancel hold
      </Link>
    </div>
  )
}

/**
 * "Check payment status", on the hold page once Stripe's checkout has started (#486).
 * The return page polls for the webhook (W9), but only Stripe's redirect led there,
 * so a Seeker who paid in another tab or on another device, or closed the tab before
 * it returned, had no way to reach it. Nothing shows before a checkout exists.
 */
export function CheckPaymentStatusLink({ reservation }: { reservation: MyReservation }) {
  if (!reservation.checkoutSessionId) return null
  return (
    <p className="text-sm text-[#173c2d]">
      Paid in another tab or on another device?{' '}
      <Link
        href={`${holdPath(reservation)}/confirmation`}
        className="inline-flex min-h-12 min-w-12 items-center rounded-sm font-semibold text-primary underline underline-offset-4 hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        Check payment status
      </Link>
    </p>
  )
}

/**
 * The confirmation step at `?cancel=1`, which works by keyboard and without
 * JavaScript (design §3, seeker-cancel-pending-hold).
 */
export function CancelConfirmation({
  reservation,
  className,
}: {
  reservation: MyReservation
  className?: string
}) {
  const isPaid = reservation.status === 'reserved'
  const fee = formatPeso(reservation.feeAmount)
  return (
    <section
      aria-labelledby="cancel-heading"
      className={cn('wq-res-cancel-box space-y-4 rounded-2xl p-5', className)}
    >
      <h2 id="cancel-heading" className="font-heading text-base font-semibold">
        {isPaid
          ? 'Cancel your reservation?'
          : `Cancel your hold on ${reservation.unitLabel}?`}
      </h2>
      <p className="text-sm text-[#173c2d]">
        {isPaid
          ? `Your ${fee} fee will be forfeited, and ${reservation.unitLabel} will be released at once.`
          : 'Nothing has been charged.'}
      </p>
      <div className="flex flex-wrap gap-3">
        <form
          action={cancelHold.bind(
            null,
            reservation.id,
            isPaid ? 'reserved' : 'pending_payment',
          )}
        >
          <Button type="submit" variant="destructive" className={WRAPPING_BUTTON}>
            {isPaid ? 'Cancel reservation' : 'Cancel hold'}
          </Button>
        </form>
        <Link href={holdPath(reservation)} className={buttonLinkClass('outline')}>
          {isPaid ? 'Keep my reservation' : 'Keep my hold'}
        </Link>
      </div>
    </section>
  )
}

/** External Google Maps search URL for one-tap directions to the Space (STORY-17). */
export function directionsUrl(spaceName: string, spaceAddress: string): string {
  const query = [spaceName, spaceAddress].filter(Boolean).join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
}

/** One-tap directions link for an active Reserved hold (STORY-17). */
export function DirectionsLink({
  spaceName,
  spaceAddress,
}: {
  spaceName: string
  spaceAddress: string
}) {
  return (
    <a
      href={directionsUrl(spaceName, spaceAddress)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonLinkClass('outline'), 'gap-2')}
    >
      Get directions
      <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** Shared QR code + copyable booking token card for Reserved holds (STORY-10, STORY-17). */
export function ReservedQrCard({ token }: { token: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-primary/25 bg-surface-subtle/85 p-5 text-center">
      <BookingQrCode token={token} />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <BookingToken token={token} />
        <CopyTokenButton token={token} />
      </div>
      <p className="text-sm text-[#173c2d]">
        Show this QR or say your code when you arrive.
      </p>
    </div>
  )
}

/** Reserved: the token, wait countdown, directions, and check-in time (seeker-hold-and-pay). */
export function ReservedView({
  reservation,
  confirmingCancel,
}: {
  reservation: MyReservation
  confirmingCancel: boolean
}) {
  const unitDisplay = reservation.zoneName
    ? `${reservation.unitLabel} · ${reservation.zoneName}`
    : reservation.unitLabel

  return (
    <div
      className={cn('wq-res-grid', !reservation.bookingToken && 'wq-res-grid--single')}
    >
      <section className="wq-res-sheet">
        <div>
          <ReservationProgress stage="reserved" />

          <div className="wq-res-head">
            <div>
              <HoldStatusBadge status="reserved" />
            </div>
            <h1 className="wq-res-title">Reserved: {reservation.unitLabel}</h1>
            <HoldPlace reservation={reservation} />
            <p className="wq-res-address">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                aria-hidden="true"
              />
              <span>{reservation.spaceAddress}</span>
            </p>
          </div>

          {reservation.waitWindowEndsAt && (
            <div className="wq-res-wait mt-6">
              <WaitCountdown
                deadline={reservation.waitWindowEndsAt}
                reservationId={reservation.id}
                variant="pass"
              />
              <p className="wq-res-wait__deadline">
                Check in by <ManilaTime iso={reservation.waitWindowEndsAt} />.
              </p>
            </div>
          )}

          <dl className="wq-res-ledger mt-6">
            <div className="wq-res-ledger__row">
              <dt>Unit</dt>
              <dd>{unitDisplay}</dd>
            </div>
            <div className="wq-res-ledger__row">
              <dt>Space</dt>
              <dd>{reservation.spaceName}</dd>
            </div>
            <div className="wq-res-ledger__row">
              <dt>Reservation fee</dt>
              <dd>{formatPeso(reservation.feeAmount)} paid</dd>
            </div>
            <div className="wq-res-ledger__row">
              <dt>Wait window</dt>
              <dd>{reservation.waitWindowMinutes} min</dd>
            </div>
          </dl>
        </div>

        {confirmingCancel ? (
          <CancelConfirmation reservation={reservation} />
        ) : (
          <div className="wq-res-actions pt-1">
            <DirectionsLink
              spaceName={reservation.spaceName}
              spaceAddress={reservation.spaceAddress}
            />
            <Link
              href={`/spaces/${reservation.spaceId}`}
              className={buttonLinkClass('outline')}
            >
              View Space
            </Link>
            <Link
              href={`${holdPath(reservation)}?cancel=1`}
              className={buttonLinkClass('outline')}
            >
              Cancel reservation
            </Link>
          </div>
        )}
      </section>

      {reservation.bookingToken && (
        <aside className="wq-res-pass" aria-label="Check-in pass">
          <div className="wq-res-pass__header">
            <p className="wq-res-pass__kicker">Check-in pass</p>
            <span className="wq-res-pass__unit">Unit {reservation.unitLabel}</span>
          </div>

          <div className="wq-res-pass__qr">
            <BookingQrCode token={reservation.bookingToken} />
          </div>

          <div className="wq-res-pass__perf" aria-hidden="true" />

          <div className="wq-res-pass__stub">
            <BookingToken token={reservation.bookingToken} />
            <CopyTokenButton token={reservation.bookingToken} />
            <p className="wq-res-pass__hint">
              Show this QR or read your code to the Host at {reservation.spaceName} when
              you arrive.
            </p>
          </div>
        </aside>
      )}
    </div>
  )
}

type EndedHeading = {
  /** The hold page's own h1, or an h2 inside the /seeker card (STORY-10 design §3). */
  headingLevel?: 'h1' | 'h2'
  /** The id the card's section is labelled by. */
  headingId?: string
}

/**
 * What a Seeker reads once a hold has ended (flow §5, states 3 to 5). The hold page
 * shows the same message for an ended hold.
 */
export function EndedView({
  reservation,
  headingLevel = 'h1',
  headingId,
}: { reservation: MyReservation } & EndedHeading) {
  const heading = { headingLevel, headingId }
  const fee = formatPeso(reservation.feeAmount)
  const unit = reservation.unitLabel
  const backToSpace = (
    <Link href={`/spaces/${reservation.spaceId}`} className={buttonLinkClass()}>
      Back to {reservation.spaceName}
    </Link>
  )

  if (reservation.status === 'cancelled' && reservation.cancelledByTakeDown) {
    // R13 and R14 (STORY-20 design §3, D-085): an Administrator took the Space down,
    // or rejected it after an edit. The link is to every Space, not this one, because
    // a hidden Space reads as not found (D-055).
    const takeDownFeeLine =
      reservation.paymentStatus === 'refunded'
        ? `Your ${fee} payment was refunded.`
        : reservation.paymentStatus === 'paid'
          ? // The automatic refund failed and waits on /admin/payments (D-085).
            `Your ${fee} payment was recorded, and an Administrator will finish refunding it.`
          : 'Nothing was charged.'
    return (
      <EndedMessage title="This Space was taken down" {...heading}>
        <p className="text-[#173c2d]">
          An Administrator took {reservation.spaceName} down, so your hold on {unit} was
          cancelled. {takeDownFeeLine}
        </p>
        <Link href="/spaces" className={buttonLinkClass()}>
          Find another Space
        </Link>
      </EndedMessage>
    )
  }

  if (reservation.status === 'expired' && reservation.paymentStatus === 'paid') {
    // P2 (D-064): the payment came after the window. Recorded, never a unit.
    return (
      <EndedMessage title="Your payment window ran out" {...heading}>
        <p className="text-[#173c2d]">
          Your payment window ran out before Stripe confirmed your payment, so {unit} was
          released. Your {fee} payment was recorded, and an Administrator can refund it.
        </p>
        <Link href="/spaces" className={buttonLinkClass()}>
          Find another Space
        </Link>
      </EndedMessage>
    )
  }

  if (reservation.status === 'expired' && reservation.paymentStatus === 'refunded') {
    // P2 late payment that an Administrator refunded (STORY-14 design §0 & §3 Screen 4, D-088).
    return (
      <EndedMessage title="Your payment window ran out" {...heading}>
        <p className="text-[#173c2d]">Your {fee} payment was refunded.</p>
        {backToSpace}
      </EndedMessage>
    )
  }

  if (reservation.status === 'expired') {
    return (
      <EndedMessage title="Your payment window ran out" {...heading}>
        <p className="text-[#173c2d]">
          Your payment window ran out, and nothing was charged. {unit} is open again.
        </p>
        {backToSpace}
      </EndedMessage>
    )
  }

  // cancelled
  const feeLine =
    reservation.paymentStatus === 'forfeited'
      ? `Your ${fee} fee was forfeited.`
      : reservation.paymentStatus === 'paid'
        ? `Your ${fee} payment was recorded, and an Administrator can refund it.`
        : reservation.paymentStatus === 'refunded'
          ? `Your ${fee} payment was refunded.`
          : 'Nothing was charged.'
  return (
    <EndedMessage title={`Your hold on ${unit} has ended.`} {...heading}>
      <p className="text-[#173c2d]">{feeLine}</p>
      {backToSpace}
    </EndedMessage>
  )
}

function EndedMessage({
  title,
  headingLevel = 'h1',
  headingId,
  children,
}: { title: string; children: ReactNode } & EndedHeading) {
  const Heading = headingLevel
  return (
    <div className="space-y-4">
      <Heading
        id={headingId}
        className={
          headingLevel === 'h1'
            ? 'font-heading text-2xl font-bold tracking-tight text-[#173c2d]'
            : // The card's other ended states use this size (current-hold-card.tsx).
              'font-heading text-xl font-semibold text-[#173c2d]'
        }
      >
        {title}
      </Heading>
      {children}
    </div>
  )
}
