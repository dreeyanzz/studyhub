import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, MapPin } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { getMyReservation } from '@/lib/data/reservations'
import { formatPeso } from '@/lib/reservations/format'
import { createClient } from '@/lib/supabase/server'

import './reservation.css'

import { PaymentCountdown } from './_components/payment-countdown'
import {
  CancelConfirmation,
  CheckPaymentStatusLink,
  EndedView,
  HoldPlace,
  HoldStatusBadge,
  ManilaTime,
  PaymentActions,
  ReservationProgress,
  ReservedView,
} from './_components/reservation-status-view'

export const metadata: Metadata = {
  title: 'Your hold · Worq',
  description:
    'Live seat hold status, payment window countdown, and front-desk check-in pass on Worq.',
  openGraph: {
    title: 'Your hold · Worq',
    description:
      'Live seat hold status, payment window countdown, and front-desk check-in pass on Worq.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Your hold · Worq',
    description:
      'Live seat hold status, payment window countdown, and front-desk check-in pass on Worq.',
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

type SearchParams = Record<string, string | string[] | undefined>

/**
 * The hold page (STORY-09 design §3, TSK-09.5, D-068): the Pending Payment screen
 * between the hold and Stripe's checkout (Seeker journey S28 to S31), and the
 * Reserved screen after it. It reads the hold through my_reservation, which records
 * lapses first (D-047), so a passed payment window shows how the hold ended.
 */
export default async function HoldPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<SearchParams>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const supabase = await createClient()
  const reservation = await getMyReservation(supabase, id)
  // Another Seeker's hold, or none: zero rows, the same as a missing page (N8).
  if (!reservation) notFound()

  const confirmingCancel = query.cancel === '1'
  const unitDisplay = reservation.zoneName
    ? `${reservation.unitLabel} · ${reservation.zoneName}`
    : reservation.unitLabel

  const topBar = (
    <nav aria-label="Breadcrumb" className="wq-res-topbar">
      <Link href="/seeker" className="wq-res-back">
        <ArrowLeft className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
        <span>Back to dashboard</span>
      </Link>
      {!reservation.cancelledByTakeDown && (
        <Link href={`/spaces/${reservation.spaceId}`} className="wq-res-toplink">
          View {reservation.spaceName}
        </Link>
      )}
    </nav>
  )

  const hasNotices =
    query.notice === 'payment-won' ||
    query.error === 'cancel' ||
    query.error === 'checkout'

  const notices = hasNotices ? (
    <div className="wq-res-notices">
      {query.notice === 'payment-won' && (
        <Alert className="wq-res-notice">
          <AlertDescription>
            Your payment was confirmed just now, so your hold wasn&apos;t cancelled.
          </AlertDescription>
        </Alert>
      )}
      {query.error === 'cancel' && (
        <Alert variant="destructive" className="wq-res-notice wq-res-notice--error">
          <AlertDescription>
            We could not cancel your hold. Check your connection and try again.
          </AlertDescription>
        </Alert>
      )}
      {query.error === 'checkout' && (
        // W14 (seeker-payment-failure-retry).
        <Alert variant="destructive" className="wq-res-notice wq-res-notice--error">
          <AlertDescription>
            We could not open the payment page. Try again, or cancel your hold.
          </AlertDescription>
        </Alert>
      )}
    </div>
  ) : null

  switch (reservation.status) {
    case 'pending_payment':
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            {notices}

            <div className="wq-res-grid">
              <div className="wq-res-sheet">
                <div>
                  <ReservationProgress stage="pending_payment" />

                  <div className="wq-res-head">
                    <div>
                      <HoldStatusBadge status="pending_payment" />
                    </div>
                    <h1 className="wq-res-title">Hold {reservation.unitLabel}</h1>
                    <HoldPlace reservation={reservation} />
                    <p className="wq-res-address">
                      <MapPin
                        className="mt-0.5 size-4 shrink-0 text-[#215c3f]"
                        aria-hidden="true"
                      />
                      <span>{reservation.spaceAddress}</span>
                    </p>
                  </div>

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
                      <dd>{formatPeso(reservation.feeAmount)}</dd>
                    </div>
                    <div className="wq-res-ledger__row">
                      <dt>Arrival wait window</dt>
                      <dd>{reservation.waitWindowMinutes} min after payment</dd>
                    </div>
                    <div className="wq-res-ledger__row">
                      <dt>Pay before</dt>
                      <dd>
                        <ManilaTime iso={reservation.paymentWindowEndsAt} />
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="wq-res-rail__note">
                  We&apos;ll keep {reservation.unitLabel} for{' '}
                  {reservation.waitWindowMinutes} min after you pay.
                </p>
              </div>

              <aside className="wq-res-rail" aria-label="Payment window and actions">
                <div className="wq-res-rail__group">
                  <p className="wq-res-kicker">Payment window</p>
                  <PaymentCountdown
                    deadline={reservation.paymentWindowEndsAt}
                    variant="display"
                  />
                  <p className="text-base font-medium text-[#173c2d]">
                    Pay {formatPeso(reservation.feeAmount)} by{' '}
                    <ManilaTime iso={reservation.paymentWindowEndsAt} />.
                  </p>
                </div>

                <hr className="wq-res-rail__rule" />

                <div className="wq-res-rail__group">
                  <p className="wq-res-kicker">Next step</p>
                  {confirmingCancel ? (
                    <CancelConfirmation reservation={reservation} />
                  ) : (
                    <>
                      <PaymentActions reservation={reservation} />
                      <ul className="wq-res-rail__list">
                        <li>
                          <span className="wq-res-rail__dot" aria-hidden="true" />
                          <span>
                            Instant QR check-in pass and booking token after Stripe
                            confirms.
                          </span>
                        </li>
                        <li>
                          <span className="wq-res-rail__dot" aria-hidden="true" />
                          <span>
                            Unit {reservation.unitLabel} returns to Available if the
                            10-minute window ends unpaid.
                          </span>
                        </li>
                      </ul>
                      <CheckPaymentStatusLink reservation={reservation} />
                    </>
                  )}
                </div>
              </aside>
            </div>
          </section>
        </div>
      )

    case 'reserved':
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            {notices}
            <ReservedView reservation={reservation} confirmingCancel={confirmingCancel} />
          </section>
        </div>
      )

    case 'expired':
    case 'cancelled':
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            {notices}
            <div className="wq-res-ended-card">
              <ReservationProgress stage="ended" />
              <HoldPlace reservation={reservation} />
              <EndedView reservation={reservation} />
            </div>
          </section>
        </div>
      )

    default:
      // occupied, completed, no_show: STORY-10 shows these on /seeker.
      redirect(`/seeker?reservation=${reservation.id}`)
  }
}
