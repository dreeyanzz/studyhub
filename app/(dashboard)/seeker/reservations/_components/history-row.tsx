import Link from 'next/link'
import { AlertCircle, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react'

import { SpaceAvatar } from '@/components/space/space-avatar'

import type {
  HistoryPaymentStatus,
  HistoryReviewStatus,
  HistoryReviewValues,
  ReservationHistoryItem,
  ReservationHistoryStatus,
} from '@/lib/data/history'
import { formatManilaDate, formatPeso } from '@/lib/reservations/format'
import { formatDateTime } from '@/lib/space/format'

import { ReviewDialog, type ReviewDialogProps } from './review-dialog'

/**
 * Returns human-readable outcome wording for an ended reservation (STORY-16 design §3).
 * Words, never colour alone (Accessibility, D-031).
 */
export function getOutcomeLabel(status: ReservationHistoryStatus): string {
  switch (status) {
    case 'completed':
      return 'Visit completed'
    case 'no_show':
      return 'Missed check-in (no-show)'
    case 'cancelled':
      return 'Hold cancelled'
    case 'expired':
      return 'Payment arrived after hold ended'
    default:
      return status
  }
}

/**
 * Returns fee fate wording: paid, forfeited, or refunded with refunded_at date (STORY-16 design §3).
 */
export function getFeeFateLabel(
  paymentStatus: HistoryPaymentStatus,
  feeAmount: number,
  refundedAt: string | null,
): string {
  const formattedFee = formatPeso(feeAmount)
  switch (paymentStatus) {
    case 'paid':
      return `${formattedFee} paid`
    case 'forfeited':
      return `${formattedFee} forfeited`
    case 'refunded':
      return refundedAt
        ? `${formattedFee} refunded (${formatManilaDate(refundedAt)})`
        : `${formattedFee} refunded`
    default:
      return `${formattedFee} ${paymentStatus}`
  }
}

/**
 * Read-only review status for a checked-in visit (STORY-16 design §3, D-080).
 * Hidden and removed reviews name the Administrator, so the Seeker knows why.
 */
export function getReviewStatusLabel(status: HistoryReviewStatus): string {
  switch (status) {
    case 'visible':
      return 'Reviewed'
    case 'hidden':
      return 'Review hidden by an Administrator'
    case 'removed':
      return 'Review removed by an Administrator'
    default:
      return status
  }
}

export interface HistoryRowProps {
  item: ReservationHistoryItem
  /** The current values of this visit's visible review, to prefill Edit your review. */
  reviewValues?: HistoryReviewValues | null
}

/**
 * Which review dialog a past reservation offers (STORY-16 design §3 Screen 2, D-080, D-081):
 * Leave a review for a checked-in visit with no review, Edit your review for a visible one
 * whose values were read, and none otherwise (not checked in, hidden or removed).
 * A visit to a Space that isn't listed can still be reviewed from here (D-081).
 */
export function getReviewDialogProps(
  item: ReservationHistoryItem,
  reviewValues: HistoryReviewValues | null | undefined,
): ReviewDialogProps | null {
  if (item.checkedInAt === null) {
    return null
  }
  if (item.reviewId === null || item.reviewStatus === null) {
    return {
      mode: 'create',
      spaceId: item.spaceId,
      spaceName: item.spaceName,
      reservationId: item.reservationId,
    }
  }
  if (item.reviewStatus === 'visible' && reviewValues) {
    return {
      mode: 'edit',
      spaceId: item.spaceId,
      spaceName: item.spaceName,
      reviewId: item.reviewId,
      initialValues: reviewValues,
    }
  }
  return null
}

function getStatusTone(
  status: ReservationHistoryStatus,
  paymentStatus: HistoryPaymentStatus,
): 'completed' | 'refunded' | 'forfeited' | 'ended' {
  if (paymentStatus === 'refunded') return 'refunded'
  if (status === 'completed') return 'completed'
  if (status === 'no_show' || paymentStatus === 'forfeited') return 'forfeited'
  return 'ended'
}

function StatusIcon({
  status,
  paymentStatus,
}: {
  status: ReservationHistoryStatus
  paymentStatus: HistoryPaymentStatus
}) {
  if (paymentStatus === 'refunded') {
    return <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
  }
  if (status === 'completed') {
    return (
      <CheckCircle2 className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
    )
  }
  if (status === 'no_show') {
    return <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
  }
  if (status === 'cancelled') {
    return <XCircle className="size-3.5 shrink-0" aria-hidden="true" />
  }
  return <Clock className="size-3.5 shrink-0" aria-hidden="true" />
}

/**
 * Past reservation ledger row (STORY-16 design §3, STORY-17).
 * Server Component displaying one past reservation with its semantic status badge,
 * Space name, unit label, Manila timestamp, tabular fee fate, View details and Hold
 * again links, review status, and the Leave a review / Edit your review dialog.
 */
export function HistoryRow({ item, reviewValues }: HistoryRowProps) {
  const reviewDialogProps = getReviewDialogProps(item, reviewValues)
  const outcomeText = getOutcomeLabel(item.reservationStatus)
  const feeFateText = getFeeFateLabel(item.paymentStatus, item.feeAmount, item.refundedAt)
  const statusTone = getStatusTone(item.reservationStatus, item.paymentStatus)
  const unitLabelText =
    item.unitId === null ? `${item.unitLabel} (removed)` : item.unitLabel

  const holdAgainHref =
    item.unitId === null
      ? `/spaces/${item.spaceId}?from=history&unit_removed=1`
      : `/spaces/${item.spaceId}?unit=${item.unitId}&from=history`

  return (
    <article data-testid="history-row" className="wq-hist-row">
      <div className="wq-hist-row__top">
        <span className="wq-hist-status" data-tone={statusTone}>
          <StatusIcon
            status={item.reservationStatus}
            paymentStatus={item.paymentStatus}
          />
          <span>{outcomeText}</span>
        </span>

        <time dateTime={item.createdAt} className="wq-hist-time">
          {formatDateTime(item.createdAt)}
        </time>
      </div>

      {/* min-w-0 lets this row shrink cleanly, and wrap-anywhere breaks long one-word
          Space names so neither clips at 360px with 200% text (STORY-16 Accessibility). */}
      <div className="flex min-w-0 items-center gap-3">
        <SpaceAvatar
          spaceId={item.spaceId}
          spaceName={item.spaceName}
          avatarUrl={item.spaceAvatarUrl}
          size="md"
        />
        <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-2">
          <h2 className="wq-hist-title min-w-0 wrap-anywhere">
            {item.spaceListed ? (
              <Link
                href={`/spaces/${item.spaceId}`}
                className="wq-hist-title-link inline-flex min-h-12 min-w-12 items-center wrap-anywhere"
              >
                {item.spaceName}
              </Link>
            ) : (
              <span className="inline-flex min-h-12 items-center">{item.spaceName}</span>
            )}
          </h2>
        </div>
      </div>

      <div className="wq-hist-spec">
        <span className="wq-hist-spec__unit">{unitLabelText}</span>
        <span className="wq-hist-spec__fee" data-payment={item.paymentStatus}>
          {feeFateText}
        </span>
      </div>

      <div className="wq-hist-foot">
        <div className="wq-hist-actions">
          <Link
            href={`/seeker/reservations/${item.reservationId}`}
            data-testid={`history-view-details-${item.reservationId}`}
            className="wq-sk-btn wq-sk-btn--outline min-h-12 min-w-12 whitespace-normal"
          >
            View details
            <span className="sr-only">
              {' '}
              for {item.unitLabel} on {formatDateTime(item.createdAt)}
            </span>
          </Link>
          {!item.spaceListed ? (
            <p className="m-0 text-sm text-[#3c4d41]">
              This Space isn&apos;t listed right now
            </p>
          ) : (
            <Link
              href={holdAgainHref}
              className="wq-sk-btn wq-sk-btn--outline min-h-12 min-w-12 whitespace-normal"
            >
              Hold again
            </Link>
          )}
        </div>

        {item.checkedInAt !== null && (
          <div data-testid="history-review-actions" className="wq-hist-actions">
            {/* The status line and the dialog keep their places in both modes, so React
                keeps ReviewDialog (and its announcement) through router.refresh(). */}
            {item.reviewStatus !== null && (
              <p className="wq-hist-review-note">
                {getReviewStatusLabel(item.reviewStatus)}
              </p>
            )}
            {reviewDialogProps && <ReviewDialog {...reviewDialogProps} />}
          </div>
        )}
      </div>
    </article>
  )
}
