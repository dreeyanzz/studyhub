'use client'

import Link from 'next/link'
import { ArrowRight, Star } from 'lucide-react'

import type {
  HistoryPaymentStatus,
  ReservationHistoryItem,
  ReservationHistoryStatus,
} from '@/lib/data/history'
import { formatManilaDate } from '@/lib/reservations/format'

import { ReviewDialog } from '../reservations/_components/review-dialog'
import type { StudyRhythmSummary } from './dashboard-helpers'

function sessionTone(
  status: ReservationHistoryStatus,
  paymentStatus: HistoryPaymentStatus,
): { label: string; tone: 'completed' | 'refunded' | 'forfeited' | 'ended' } {
  if (paymentStatus === 'refunded') return { label: 'Refunded', tone: 'refunded' }
  if (status === 'completed') return { label: 'Completed', tone: 'completed' }
  if (status === 'no_show') return { label: 'No-show', tone: 'forfeited' }
  if (status === 'cancelled') return { label: 'Cancelled', tone: 'ended' }
  return { label: 'Expired', tone: 'ended' }
}

/**
 * Inline "Rate Your Last Visit" Action Tile (STORY-13, STORY-16, STORY-17, D-087):
 * Surfaces the most recent checked-in unreviewed reservation directly inside the
 * /seeker Bento grid with a 1-click button opening the shared ReviewDialog.
 */
export function RateLastVisitTile({
  visit,
  unreviewedCount,
}: {
  visit: ReservationHistoryItem
  unreviewedCount: number
}) {
  return (
    <section aria-labelledby="rate-visit-heading" className="card wq-rate-card">
      <div className="wq-rate-head">
        <div className="wq-rate-icon" aria-hidden="true">
          <Star className="size-4 text-[#215c3f]" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="rate-visit-heading" className="wq-bento-title">
            {unreviewedCount > 1
              ? `${unreviewedCount} visits to review`
              : 'Rate your last visit'}
          </h2>
          <p className="wq-rate-sub">
            {visit.spaceName} · Unit {visit.unitLabel} ·{' '}
            {formatManilaDate(visit.createdAt)}
          </p>
        </div>
      </div>

      <div className="wq-rate-actions">
        <ReviewDialog
          mode="create"
          spaceId={visit.spaceId}
          spaceName={visit.spaceName}
          reservationId={visit.reservationId}
        />
        {unreviewedCount > 1 && (
          <Link href="/seeker/reservations" className="wq-sk-inline-link">
            <span>All visits</span>
            <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
          </Link>
        )}
      </div>
    </section>
  )
}

interface StudyRhythmTileProps {
  rhythm: StudyRhythmSummary
  recentSessions: ReservationHistoryItem[]
  totalShown: number
  hasMore: boolean
}

/**
 * Personal Study Rhythm Bento tile (STORY-17):
 * Minimal snapshot derived strictly from real `historyItems` — completed visits,
 * distinct Spaces, usual Manila window, favorite Space, and a clean 8-session
 * outcome bar strip linking to individual reservations.
 */
export function StudyRhythmTile({
  rhythm,
  recentSessions,
  totalShown,
  hasMore,
}: StudyRhythmTileProps) {
  const stripSessions = recentSessions.slice(0, 8)

  return (
    <section aria-labelledby="rhythm-heading" className="card wq-rhythm-card">
      <div className="wq-bento-head">
        <h2 id="rhythm-heading" className="wq-bento-title">
          Your rhythm
        </h2>

        <Link href="/seeker/reservations" className="wq-sk-inline-link">
          <span>Full history</span>
          <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
        </Link>
      </div>

      <dl className="wq-rhythm-stats">
        <div className="wq-rhythm-stat">
          <dd>{rhythm.completedCount}</dd>
          <dt>Visits</dt>
        </div>
        <div className="wq-rhythm-stat">
          <dd>{rhythm.distinctSpacesCount}</dd>
          <dt>Spaces</dt>
        </div>
        {rhythm.usualWindow && (
          <div className="wq-rhythm-stat">
            <dd className="wq-rhythm-stat__word">{rhythm.usualWindow}</dd>
            <dt>Usual window</dt>
          </div>
        )}
      </dl>

      {rhythm.favoriteSpaceName && (
        <p className="wq-rhythm-fav">
          <span className="wq-rhythm-fav__label">Go-to</span>
          <span className="wq-rhythm-fav__val">
            {rhythm.favoriteSpaceName} ({rhythm.favoriteSpaceVisits}x)
          </span>
        </p>
      )}

      {stripSessions.length > 0 && (
        <div className="wq-rhythm-strip-wrap">
          <div className="wq-rhythm-strip-head">
            <p className="wq-rhythm-strip-label">Last {stripSessions.length} sessions</p>
            <span className="wq-rhythm-strip-count">
              {hasMore ? `${totalShown}+ total` : `${totalShown} total`}
            </span>
          </div>

          <ul className="panel wq-rhythm-strip" aria-label="Recent session outcomes">
            {stripSessions.map((session) => {
              const info = sessionTone(session.reservationStatus, session.paymentStatus)
              const dateLabel = formatManilaDate(session.createdAt)
              return (
                <li key={session.reservationId} className="wq-rhythm-strip__cell">
                  <Link
                    href={`/seeker/reservations/${session.reservationId}`}
                    aria-label={`${session.spaceName}, ${info.label}, ${dateLabel}`}
                    title={`${session.spaceName} · ${info.label} · ${dateLabel}`}
                    className="wq-rhythm-bar"
                    data-tone={info.tone}
                  >
                    <span className="wq-rhythm-bar__pill" aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
