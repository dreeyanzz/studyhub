import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft, Loader2, MapPin } from 'lucide-react'

import { getMyReservation } from '@/lib/data/reservations'
import { formatPeso } from '@/lib/reservations/format'
import { createClient } from '@/lib/supabase/server'

import '../reservation.css'

import { ConfirmationPoller } from '../_components/confirmation-poller'
import { PaymentCountdown } from '../_components/payment-countdown'
import {
  EndedView,
  HoldPlace,
  HoldStatusBadge,
  ManilaTime,
  PaymentActions,
  ReservationProgress,
  ReservedView,
} from '../_components/reservation-status-view'

export const metadata: Metadata = {
  title: 'Your payment · Worq',
  description:
    'Reservation payment confirmation, arrival wait window, and front-desk check-in pass on Worq.',
  openGraph: {
    title: 'Your payment · Worq',
    description:
      'Reservation payment confirmation, arrival wait window, and front-desk check-in pass on Worq.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Your payment · Worq',
    description:
      'Reservation payment confirmation, arrival wait window, and front-desk check-in pass on Worq.',
  },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * The return page, Stripe's success_url and cancel_url (`?status=cancelled`), with
 * the five states of the sandbox payment confirmation flow's §5 (STORY-09 design §3).
 * A browser return is not proof of payment: only the webhook makes a hold Reserved
 * (D-010), so `?status=cancelled` only chooses the wording, never a status.
 */
export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const supabase = await createClient()
  const reservation = await getMyReservation(supabase, id)
  if (!reservation) notFound()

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

  switch (reservation.status) {
    case 'reserved':
      // 1. Confirmed.
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            <ReservedView reservation={reservation} confirmingCancel={false} />
          </section>
        </div>
      )

    case 'pending_payment':
      if (query.status === 'cancelled') {
        // 5. Back from Stripe's cancel_url, with the hold still open.
        return (
          <div className="wq-res-page wrap">
            <section className="wq-res-section" data-enter>
              {topBar}
              <div className="wq-res-grid">
                <div className="wq-res-sheet">
                  <div>
                    <ReservationProgress stage="pending_payment" />

                    <div className="wq-res-head">
                      <div>
                        <HoldStatusBadge status="pending_payment" />
                      </div>
                      <h1 className="wq-res-title">You left the payment page</h1>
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
                        <dt>Reservation fee</dt>
                        <dd>{formatPeso(reservation.feeAmount)}</dd>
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
                    Your hold on {reservation.unitLabel} lasts until{' '}
                    <ManilaTime iso={reservation.paymentWindowEndsAt} />.
                  </p>
                </div>

                <aside className="wq-res-rail" aria-label="Payment window and actions">
                  <div className="wq-res-rail__group">
                    <p className="wq-res-kicker">Payment window</p>
                    <PaymentCountdown
                      deadline={reservation.paymentWindowEndsAt}
                      variant="display"
                    />
                  </div>

                  <hr className="wq-res-rail__rule" />

                  <div className="wq-res-rail__group">
                    <p className="wq-res-kicker">Next step</p>
                    <PaymentActions reservation={reservation} />
                    <p className="wq-res-rail__note">
                      Nothing was charged yet. Return to Stripe checkout before the window
                      closes, or release {reservation.unitLabel} now.
                    </p>
                  </div>
                </aside>
              </div>
            </section>
          </div>
        )
      }
      // 2. Waiting for the webhook (W9). Never "Continue to payment" here.
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            <div className="wq-res-poller">
              <ReservationProgress stage="confirming" />

              <div className="wq-res-poller__head">
                <div aria-hidden="true" className="wq-res-poller__icon">
                  <Loader2 className="size-6 motion-safe:animate-spin" />
                </div>
                <div className="min-w-0 space-y-1.5">
                  <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[#215c3f] uppercase">
                    {reservation.spaceName}
                  </p>
                  <h1 className="wq-res-title">Confirming your payment with Stripe…</h1>
                  <HoldPlace reservation={reservation} />
                </div>
              </div>

              <dl className="wq-res-ledger">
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
              </dl>

              <ConfirmationPoller />
            </div>
          </section>
        </div>
      )

    case 'expired':
    case 'cancelled':
      // 3, 4 and 5: how it ended, and what happened to the fee.
      return (
        <div className="wq-res-page wrap">
          <section className="wq-res-section" data-enter>
            {topBar}
            <div className="wq-res-ended-card">
              <ReservationProgress stage="ended" />
              <HoldPlace reservation={reservation} />
              <EndedView reservation={reservation} />
            </div>
          </section>
        </div>
      )

    default:
      redirect(`/seeker?reservation=${reservation.id}`)
  }
}
