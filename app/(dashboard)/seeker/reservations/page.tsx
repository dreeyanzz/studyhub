import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CalendarClock, Search } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { getMyHistoryReviewValues, getReservationHistory } from '@/lib/data/history'
import { createClient } from '@/lib/supabase/server'
import { historyPageSchema } from '@/lib/validation/history'

import '../seeker.css'

import { HistoryRow } from './_components/history-row'

export const metadata: Metadata = {
  title: 'Reservation History',
  description:
    'Your past paid seat reservations on Worq, with visit outcomes, fee status, and verified-visit reviews.',
  openGraph: {
    title: 'Reservation History — Worq',
    description:
      'Your past paid seat reservations on Worq, with visit outcomes, fee status, and verified-visit reviews.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Reservation History — Worq',
    description:
      'Your past paid seat reservations on Worq, with visit outcomes, fee status, and verified-visit reviews.',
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
 * Seeker reservation history page (STORY-16 design §3, STORY-17).
 * Server Component reading the caller's paid, ended reservations via `my_reservation_history`.
 * Supports incremental loading via `?show=20|40|60|80|100`.
 */
export default async function ReservationHistoryPage({
  searchParams,
}: {
  searchParams?: Promise<SearchParams>
}) {
  const query = searchParams ? await searchParams : {}
  const { show } = historyPageSchema.parse(query)

  const supabase = await createClient()
  const [
    {
      data: { user },
    },
    history,
  ] = await Promise.all([
    supabase.auth.getUser(),
    getReservationHistory(supabase, { shown: show }).catch(() => null),
  ])

  if (!user) {
    redirect('/login?returnUrl=%2Fseeker%2Freservations')
  }

  // Edit your review opens prefilled (design §3 Screen 4), so read the current values of
  // the visible reviews on the rows shown. If that read fails, those rows still say
  // "Reviewed" and simply offer no Edit button.
  const visibleReviewIds = (history?.items ?? [])
    .filter((item) => item.reviewStatus === 'visible' && item.reviewId !== null)
    .map((item) => item.reviewId as string)
  const reviewValues =
    visibleReviewIds.length > 0
      ? await getMyHistoryReviewValues(supabase, user.id, visibleReviewIds)
      : null

  const items = history?.items ?? []
  const completedCount = items.filter(
    (item) => item.reservationStatus === 'completed',
  ).length
  const refundedCount = items.filter((item) => item.paymentStatus === 'refunded').length
  const otherEndedCount = Math.max(0, items.length - completedCount - refundedCount)

  return (
    <div className="wq-sk-page wrap">
      <div className="wq-sk-enter" data-enter>
        <nav aria-label="Breadcrumb" className="wq-sk-topbar">
          <Link href="/seeker" className="wq-sk-back">
            <ArrowLeft aria-hidden="true" className="size-4 shrink-0 text-[#215c3f]" />
            <span>Back to dashboard</span>
          </Link>
        </nav>

        <header className="wq-sk-header">
          <div className="wq-sk-header__main">
            <p className="wq-sk-kicker">My reservations</p>
            <h1 className="wq-sk-title">Reservation history</h1>
            <p className="wq-sk-lead">Your past reservations, newest first.</p>
          </div>

          <div className="wq-sk-meta-strip">
            <span className="wq-sk-meta-stat">
              <span className="wq-sk-meta-stat__val">{history ? items.length : '—'}</span>
              <span>{items.length === 1 ? 'visit shown' : 'visits shown'}</span>
            </span>
          </div>
        </header>

        <div className="wq-hist-layout">
          <div className="min-w-0 space-y-4">
            {history === null ? (
              <Alert
                variant="destructive"
                role="alert"
                className="rounded-[14px] border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
              >
                <AlertDescription>
                  We couldn&apos;t load your reservation history. Refresh the page to try
                  again.
                </AlertDescription>
              </Alert>
            ) : items.length === 0 ? (
              <section aria-labelledby="empty-history-heading" className="wq-sk-empty">
                <div className="wq-sk-empty__icon">
                  <CalendarClock aria-hidden="true" className="size-5" />
                </div>
                <div className="space-y-1.5">
                  <h2
                    id="empty-history-heading"
                    className="m-0 font-heading text-xl font-semibold text-[#173c2d]"
                  >
                    No past reservations yet
                  </h2>
                  <p className="m-0 max-w-md text-[15px] leading-relaxed text-[#3c4d41]">
                    Your completed, cancelled, and refunded holds will appear here.
                  </p>
                </div>
                <div className="pt-1">
                  <Link href="/spaces" className="wq-sk-btn wq-sk-btn--primary">
                    <Search aria-hidden="true" className="size-4 shrink-0" />
                    <span>Find a Space</span>
                  </Link>
                </div>
              </section>
            ) : (
              <>
                <div className="wq-hist-list">
                  {items.map((item) => (
                    <HistoryRow
                      key={item.reservationId}
                      item={item}
                      reviewValues={
                        item.reviewId ? (reviewValues?.get(item.reviewId) ?? null) : null
                      }
                    />
                  ))}
                </div>

                {history.hasMore && show < 100 && (
                  <div className="pt-2 text-center">
                    <Link
                      href={`/seeker/reservations?show=${show + 20}`}
                      className="wq-sk-btn wq-sk-btn--outline w-full sm:w-auto"
                    >
                      Show more
                    </Link>
                  </div>
                )}

                {history.hasMore && show >= 100 && (
                  <p className="pt-2 text-center text-sm text-[#3c4d41]">
                    Showing your newest 100 past reservations.
                  </p>
                )}
              </>
            )}
          </div>

          <aside aria-label="Reservation overview" className="wq-hist-aside">
            <div className="wq-hist-summary">
              <div>
                <p className="wq-sk-kicker">Visit summary</p>
                <p className="wq-hist-summary__total">
                  {history ? items.length : 0}{' '}
                  <span className="wq-hist-summary__unit">
                    {items.length === 1 ? 'visit shown' : 'visits shown'}
                  </span>
                </p>
              </div>

              <dl className="wq-hist-ledger">
                <div className="wq-hist-ledger__row">
                  <dt>Completed</dt>
                  <dd>{completedCount}</dd>
                </div>
                <div className="wq-hist-ledger__row">
                  <dt>Refunded</dt>
                  <dd>{refundedCount}</dd>
                </div>
                <div className="wq-hist-ledger__row">
                  <dt>Cancelled or missed</dt>
                  <dd>{otherEndedCount}</dd>
                </div>
              </dl>

              <div className="space-y-2.5">
                <p className="m-0 text-sm font-semibold text-[#173c2d]">Status guide</p>
                <ul className="wq-hist-guide">
                  <li>
                    <span
                      className="wq-hist-guide__dot wq-hist-guide__dot--ok"
                      aria-hidden="true"
                    />
                    <span>Completed: checked in and finished</span>
                  </li>
                  <li>
                    <span
                      className="wq-hist-guide__dot wq-hist-guide__dot--brass"
                      aria-hidden="true"
                    />
                    <span>Refunded: reservation fee returned</span>
                  </li>
                  <li>
                    <span
                      className="wq-hist-guide__dot wq-hist-guide__dot--ended"
                      aria-hidden="true"
                    />
                    <span>Cancelled or expired: ended before check-in</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3 border-t border-[#173c2d]/13 pt-4">
                <p className="m-0 text-sm leading-relaxed text-[#3c4d41]">
                  Checked-in visits allow one review each directly from the list.
                </p>
                <Link href="/spaces" className="wq-sk-btn wq-sk-btn--primary w-full">
                  <Search aria-hidden="true" className="size-4 shrink-0" />
                  <span>Find a Space</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
