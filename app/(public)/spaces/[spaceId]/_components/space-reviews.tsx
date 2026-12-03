import Link from 'next/link'
import { AlertCircle, Star } from 'lucide-react'

import {
  formatReviewDate,
  formatReviewScore,
  ReviewRating,
  SolidStars,
} from '@/components/review/review-rating'
import { Alert, AlertDescription } from '@/components/ui/alert'
import type {
  AuthorReview,
  ReviewableVisit,
  SpaceReviewsPage,
  SpaceReviewSummary,
} from '@/lib/data/reviews'
import {
  REVIEW_RATING_CATEGORIES,
  type ReviewShowCount,
  type ReviewSort,
} from '@/lib/validation/review'
import { AuthorReviewsSection } from './author-review-card'
import { ReportReviewDialog } from './report-review-dialog'

const MAX_REVIEWS_SHOWN = 50
const REVIEWS_PAGE_STEP = 10

const SORT_OPTIONS: ReadonlyArray<{ value: ReviewSort; label: string }> = [
  { value: 'newest', label: 'Newest' },
  { value: 'highest', label: 'Highest rated' },
  { value: 'lowest', label: 'Lowest rated' },
]

export function buildReviewsHref(
  spaceId: string,
  params: {
    sort: ReviewSort
    reviews: number
    view?: string
    unit?: string
  },
): string {
  const search = new URLSearchParams()
  if (params.view) search.set('view', params.view)
  if (params.unit) search.set('unit', params.unit)
  search.set('sort', params.sort)
  search.set('reviews', String(params.reviews))
  return `/spaces/${spaceId}?${search.toString()}`
}

export interface SpaceReviewsProps {
  spaceId: string
  spaceName?: string
  previewPhotoUrl?: string | null
  summary: SpaceReviewSummary | null
  reviewsPage: SpaceReviewsPage | null
  myReviews: AuthorReview[] | null
  reviewableVisit: ReviewableVisit | null
  viewerShortName: string
  canReport?: boolean
  sort: ReviewSort
  shown: ReviewShowCount
  view?: string
  unit?: string
}

/**
 * Community reviews section rendered on `/spaces/[spaceId]`
 * (STORY-13 + STORY-17). Editorial k=6 split aligned to .wrap .grid,
 * capped inside 1 screen height with clean hairline dividers.
 */
export function SpaceReviews({
  spaceId,
  spaceName,
  previewPhotoUrl,
  summary,
  reviewsPage,
  myReviews,
  reviewableVisit,
  viewerShortName,
  canReport = false,
  sort,
  shown,
  view,
  unit,
}: SpaceReviewsProps) {
  const loadError = summary === null || reviewsPage === null || myReviews === null

  const categoryAverages = summary
    ? [
        { label: 'Quietness', value: summary.avgQuietness },
        { label: 'Wi-Fi reliability', value: summary.avgWifiReliability },
        { label: 'Cleanliness', value: summary.avgCleanliness },
        { label: 'Comfort', value: summary.avgComfort },
      ]
    : []

  const nextShown = Math.min(shown + REVIEWS_PAGE_STEP, MAX_REVIEWS_SHOWN)

  return (
    <div
      aria-labelledby="reviews-heading"
      data-testid="space-reviews-section"
      className="wq-sp-reviews__grid"
    >
      {/* Left column (wq-sp-col-left): Overall score, amenity breakdown panel, and Seeker authoring */}
      <div className="wq-sp-col-left space-y-5">
        <div>
          <h2 id="reviews-heading" className="wq-sp-reviews__title">
            Community reviews
          </h2>
          <p className="mt-2 mb-0 text-sm text-[#173c2d]">
            Ratings come only from Seekers who held a seat and checked in at the desk.
          </p>

          {!loadError && summary.reviewCount > 0 ? (
            <div className="wq-sp-reviews__score" data-testid="reviews-overall-rating">
              <span className="wq-sp-reviews__big-num">
                {formatReviewScore(summary.avgOverall)}
              </span>
              <ReviewRating
                average={summary.avgOverall}
                count={summary.reviewCount}
                className="text-sm font-medium text-[#173c2d]"
              />
              <p className="m-0 text-sm text-[#173c2d]">
                From verified checked-in visits
              </p>
            </div>
          ) : null}
        </div>

        {!loadError && summary.reviewCount > 0 ? (
          <div className="panel wq-sp-reviews__visual" data-testid="reviews-summary">
            <dl className="divide-y divide-[#173c2d]/14">
              {categoryAverages.map((category) => (
                <div
                  key={category.label}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <dt className="text-sm font-medium text-[#173c2d]">{category.label}</dt>
                  <dd className="flex items-center gap-2 font-mono text-sm font-medium text-[#173c2d]">
                    <SolidStars value={category.value} size="sm" />
                    <span>{formatReviewScore(category.value)} / 5</span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ) : !loadError ? (
          <div className="panel wq-sp-reviews__visual">
            <p className="m-0 text-sm font-medium text-[#173c2d]">
              Every review rates four study essentials from 1 to 5:
            </p>
            <dl className="divide-y divide-[#173c2d]/14">
              {['Quietness', 'Wi-Fi reliability', 'Cleanliness', 'Comfort'].map(
                (label) => (
                  <div
                    key={label}
                    className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <dt className="text-sm font-medium text-[#173c2d]">{label}</dt>
                    <dd className="font-mono text-xs text-[#173c2d]">
                      Awaiting first visit
                    </dd>
                  </div>
                ),
              )}
            </dl>
          </div>
        ) : null}

        {!loadError ? (
          <AuthorReviewsSection
            spaceId={spaceId}
            viewerShortName={viewerShortName}
            reviewableVisit={reviewableVisit}
            myReviews={myReviews}
          />
        ) : null}
      </div>

      {/* Right column (wq-sp-col-right): Sort controls + scrollable review stream */}
      <div className="wq-sp-col-right space-y-4">
        {loadError ? (
          <Alert
            variant="destructive"
            role="alert"
            data-testid="reviews-load-error"
            className="rounded-xl border-destructive/30 bg-[#f8f9f3]"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <AlertDescription>
              We couldn&apos;t load reviews right now. Refresh the page to try again.
            </AlertDescription>
          </Alert>
        ) : summary.reviewCount === 0 && reviewsPage.reviews.length === 0 ? (
          <div className="panel wq-sp-reviews__visual" data-testid="reviews-empty-state">
            {previewPhotoUrl ? (
              <div className="wq-sp-reviews__thumb">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewPhotoUrl}
                  alt={spaceName ? `${spaceName} study workspace` : 'Study workspace'}
                  width={640}
                  height={360}
                  loading="lazy"
                />
              </div>
            ) : null}
            <div className="space-y-2">
              <p className="m-0 text-lg font-medium text-[#173c2d]">No reviews yet</p>
              <p className="m-0 text-sm text-[#173c2d]">
                Be the first to review after checking in. Only Seekers who complete a QR
                check-in at this Space can post a rating.
              </p>
            </div>
            <ol className="m-0 list-decimal space-y-2.5 pl-5 text-sm text-[#173c2d]">
              <li>Select an available unit on the seat map and hold it for ₱50.</li>
              <li>Scan your booking QR code with the Host when you arrive.</li>
              <li>Rate quietness, Wi-Fi reliability, cleanliness, and comfort.</li>
            </ol>
          </div>
        ) : (
          <>
            <nav aria-label="Sort reviews" className="flex flex-wrap items-center gap-2">
              {SORT_OPTIONS.map((option) => {
                const isCurrent = sort === option.value
                return (
                  <Link
                    key={option.value}
                    href={buildReviewsHref(spaceId, {
                      sort: option.value,
                      reviews: shown,
                      view,
                      unit,
                    })}
                    scroll={false}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`btn ${isCurrent ? 'btn--primary' : 'btn--ghost'}`}
                  >
                    {option.label}
                  </Link>
                )
              })}
            </nav>

            {reviewsPage.reviews.length === 0 ? (
              <p
                data-testid="no-other-reviews"
                className="border-t border-[#173c2d]/16 py-6 text-sm text-[#173c2d]"
              >
                No other reviews yet.
              </p>
            ) : (
              <div className="wq-sp-reviews__scroll">
                <ul className="wq-sp-reviews__list" data-testid="space-reviews-list">
                  {reviewsPage.reviews.map((review) => {
                    const postedDate = formatReviewDate(review.createdAt)
                    return (
                      <li key={review.id} className="wq-sp-review-item">
                        <article
                          data-testid={`review-card-${review.id}`}
                          className="space-y-2.5"
                        >
                          <div className="wq-sp-review-item__head">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="wq-sp-review-item__author">
                                {review.reviewerName}
                              </span>
                              <span className="wq-sp-review-item__badge">
                                Checked-in visit
                              </span>
                              {review.edited && (
                                <span className="wq-sp-review-item__badge">Edited</span>
                              )}
                              {postedDate && (
                                <span className="wq-sp-review-item__date">
                                  <time dateTime={review.createdAt}>{postedDate}</time>
                                </span>
                              )}
                            </div>

                            <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-[#173c2d]">
                              <Star
                                className="size-3.5 shrink-0 fill-[#d4a437] text-[#9c7834]"
                                aria-hidden="true"
                              />
                              Overall {formatReviewScore(review.overall)} / 5
                            </span>
                          </div>

                          {/* Plain React text node only — never rendered as HTML (SRS §3.5.2). */}
                          {review.comment && (
                            <p className="wq-sp-review-item__body">{review.comment}</p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                            <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#173c2d]">
                              {REVIEW_RATING_CATEGORIES.map((category) => (
                                <div
                                  key={category.key}
                                  className="inline-flex items-center gap-1"
                                >
                                  <dt>{category.label}:</dt>
                                  <dd className="font-medium">
                                    {review[category.key]}/5
                                  </dd>
                                </div>
                              ))}
                            </dl>

                            {canReport && (
                              <ReportReviewDialog
                                spaceId={spaceId}
                                reviewId={review.id}
                                reportedByCaller={review.reportedByCaller}
                              />
                            )}
                          </div>
                        </article>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {reviewsPage.hasMore && shown < MAX_REVIEWS_SHOWN && (
              <div className="pt-1">
                <Link
                  href={buildReviewsHref(spaceId, {
                    sort,
                    reviews: nextShown,
                    view,
                    unit,
                  })}
                  scroll={false}
                  className="btn btn--ghost"
                >
                  Show more reviews
                </Link>
              </div>
            )}

            {reviewsPage.hasMore && shown >= MAX_REVIEWS_SHOWN && (
              <p data-testid="reviews-cap-notice" className="text-sm text-[#173c2d]">
                Showing the first 50 reviews in this order.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  )
}
