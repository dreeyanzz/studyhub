'use client'

import { useState, useTransition } from 'react'
import { AlertCircle, Star } from 'lucide-react'

import { ReviewForm } from '@/components/review/review-form'
import {
  formatReviewDate,
  formatReviewScore,
  SolidStars,
} from '@/components/review/review-rating'
import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { AuthorReview, ReviewableVisit } from '@/lib/data/reviews'
import { cn } from '@/lib/utils'
import { REVIEW_RATING_CATEGORIES } from '@/lib/validation/review'
import { deleteReviewAction, editReviewAction, postReviewAction } from '../actions'

const MODERATION_STATUS_LABEL: Partial<Record<AuthorReview['status'], string>> = {
  hidden: 'Hidden by an Administrator',
  removed: 'Removed by an Administrator',
}

export interface AuthorReviewCardProps {
  review: AuthorReview
  reviewerShortName: string
  onFeedback: (message: string) => void
}

/**
 * Signed-in Seeker's own review card on `/spaces/[spaceId]`
 * (STORY-13 design §3 Screen 1, TSK-13.4, RV2, RV3, D-080, SRS §3.5.2).
 *
 * Displays the review in any status. While visible, offers inline Edit (`ReviewForm`)
 * and Delete (`AlertDialog` confirmation). Hidden and removed reviews are read-only
 * and show the Administrator moderation label.
 */
export function AuthorReviewCard({
  review,
  reviewerShortName,
  onFeedback,
}: AuthorReviewCardProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, startDeleteTransition] = useTransition()

  const canModify = review.status === 'visible'
  const statusLabel = MODERATION_STATUS_LABEL[review.status]
  const postedDate = formatReviewDate(review.createdAt)

  function handleConfirmDelete() {
    setDeleteError(null)
    startDeleteTransition(async () => {
      const result = await deleteReviewAction({
        spaceId: review.spaceId,
        reviewId: review.id,
      })
      setIsDeleteOpen(false)
      if (result.status === 'success') {
        onFeedback(result.message ?? 'Review deleted.')
        return
      }
      const message = result.message ?? "This review can't be changed now"
      setDeleteError(message)
      onFeedback(message)
    })
  }

  const initial = reviewerShortName.trim().charAt(0).toUpperCase() || 'S'

  return (
    <article
      data-testid={`author-review-${review.id}`}
      className="sp-review sp-review--own"
    >
      <header className="sp-review__head">
        <span aria-hidden="true" className="sp-review__avatar">
          {initial}
        </span>
        <div className="sp-review__who">
          <p className="sp-review__name">{reviewerShortName}</p>
          <p className="sp-review__meta">
            Checked-in visit
            {review.edited ? (
              <>
                {' · '}
                <span>Edited</span>
              </>
            ) : null}
            {postedDate ? (
              <>
                {' · Reviewed '}
                <time dateTime={review.createdAt}>{postedDate}</time>
              </>
            ) : null}
          </p>
          {statusLabel && (
            <p
              data-testid={`author-review-status-${review.id}`}
              className="sp-review__flag"
            >
              {statusLabel}
            </p>
          )}
        </div>
        <p className="sp-review__score">
          <Star
            className="size-4 shrink-0 fill-star text-star-stroke"
            aria-hidden="true"
          />
          <span>Overall {formatReviewScore(review.overall)} / 5</span>
        </p>
      </header>

      {deleteError && (
        <Alert variant="destructive" role="alert" className="sp-alert">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          <AlertDescription>{deleteError}</AlertDescription>
        </Alert>
      )}

      {isEditing && canModify ? (
        <div>
          <ReviewForm
            mode="edit"
            action={editReviewAction}
            spaceId={review.spaceId}
            reviewId={review.id}
            idPrefix={`edit-review-${review.id}`}
            initialValues={{
              quietness: review.quietness,
              wifiReliability: review.wifiReliability,
              cleanliness: review.cleanliness,
              comfort: review.comfort,
              comment: review.comment,
            }}
            onCancel={() => setIsEditing(false)}
            onSuccess={(message) => {
              setIsEditing(false)
              onFeedback(message)
            }}
          />
        </div>
      ) : (
        <>
          {review.comment && <p className="sp-review__comment">{review.comment}</p>}

          <dl className="sp-review__scores">
            {REVIEW_RATING_CATEGORIES.map((category) => (
              <div key={category.key}>
                <dt>{category.label}</dt>
                <dd>
                  <SolidStars value={review[category.key]} size="xs" />
                  <span>{review[category.key]} / 5</span>
                </dd>
              </div>
            ))}
          </dl>

          {canModify && (
            <div className="btn-row sp-review__actions">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setDeleteError(null)
                  setIsEditing(true)
                }}
                className="btn btn--secondary"
              >
                Edit
              </button>
              <button
                type="button"
                disabled={isDeleting}
                aria-busy={isDeleting}
                onClick={() => {
                  setDeleteError(null)
                  setIsDeleteOpen(true)
                }}
                className="btn btn--secondary sp-btn-danger"
              >
                Delete
              </button>
            </div>
          )}
        </>
      )}

      {canModify && (
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent className="sp-dialog">
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this review?</AlertDialogTitle>
              <AlertDialogDescription>
                This removes your review. You can post a new one later.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting} className="rounded-full px-5">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isDeleting}
                aria-busy={isDeleting}
                onClick={handleConfirmDelete}
                className="rounded-full px-5"
              >
                {isDeleting ? 'Deleting...' : 'Delete review'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </article>
  )
}

export interface AuthorReviewsSectionProps {
  spaceId: string
  viewerShortName: string
  reviewableVisit: ReviewableVisit | null
  myReviews: AuthorReview[]
}

/**
 * Wraps the "Write a review" panel, the Seeker's pinned own reviews, and a persistent
 * `aria-live="polite"` status region so post/edit/delete announcements survive page
 * revalidation even when the Write a review panel unmounts (STORY-13 design §3 Screen 1).
 */
export function AuthorReviewsSection({
  spaceId,
  viewerShortName,
  reviewableVisit,
  myReviews,
}: AuthorReviewsSectionProps) {
  const [announcement, setAnnouncement] = useState<string | null>(null)
  const hasVisibleContent =
    reviewableVisit !== null || myReviews.length > 0 || announcement !== null

  return (
    <div className={hasVisibleContent ? 'sp-author' : undefined}>
      <div
        role="status"
        aria-live="polite"
        data-testid="review-live-status"
        className={cn(announcement ? 'sp-note' : 'sr-only')}
      >
        {announcement ?? ''}
      </div>

      {reviewableVisit && (
        <div data-testid="write-review-panel" className="sp-write">
          <div className="sp-write__head">
            <h3 className="sp-sub-h">Write a review</h3>
            <p className="muted">Rate the visit you checked in for.</p>
          </div>
          <ReviewForm
            mode="create"
            action={postReviewAction}
            spaceId={spaceId}
            reservationId={reviewableVisit.reservationId}
            idPrefix="write-review"
            onSuccess={(message) => setAnnouncement(message)}
          />
        </div>
      )}

      {myReviews.length > 0 && (
        <div data-testid="author-reviews-group" className="sp-author__group">
          <h3 className="sp-sub-h">
            {myReviews.length === 1 ? 'Your review' : 'Your reviews'}
          </h3>
          <div className="sp-author__list">
            {myReviews.map((review) => (
              <AuthorReviewCard
                key={review.id}
                review={review}
                reviewerShortName={viewerShortName}
                onFeedback={(message) => setAnnouncement(message)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
