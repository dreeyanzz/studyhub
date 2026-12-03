import type { CSSProperties } from 'react'
import Link from 'next/link'
import { AlertCircle, Star } from 'lucide-react'

import {
  formatReviewDate,
  formatReviewScore,
  ReviewRating,
  SolidStars,
} from '@/components/review/review-rating'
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
  summary: SpaceReviewSummary | null
  reviewsPage: SpaceReviewsPage | null
  myReviews: AuthorReview[] | null
  reviewableVisit: ReviewableVisit | null
  viewerShortName: string
  /** True when the viewer is signed in with a confirmed role and may report others' reviews (RP1, D-095). */
  canReport?: boolean
  sort: ReviewSort
  shown: ReviewShowCount
  view?: string
  unit?: string
  /** No reviews and nothing to write: a short block inside the photos section, not a screen of its own. */
  compact?: boolean
  className?: string
}

/**
 * Community reviews section rendered below SpaceSeatMapView on `/spaces/[spaceId]`
 * (STORY-13 design §3 Screen 1, TSK-13.4, FR-4.1, D-076, D-080, D-081, D-087, SRS §3.5.2).
 */
export function SpaceReviews({
  spaceId,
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
  compact = false,
  className,
}: SpaceReviewsProps) {
  if (compact) {
    return (
      <div
        aria-labelledby="reviews-heading"
        role="group"
        data-testid="space-reviews-section"
        id="reviews"
        className={className ? `sp-reviews-compact ${className}` : 'sp-reviews-compact'}
      >
        {/* In the first screen's side panel, straight under its h1 (STORY-17). */}
        <h2 id="reviews-heading" className="sp-tags__head">
          Reviews
        </h2>
        <div className="sp-empty" data-testid="reviews-empty-state">
          <p className="sp-empty__title">No reviews yet</p>
          <p className="muted">Be the first to review after checking in.</p>
        </div>
      </div>
    )
  }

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

  const reviewCount = loadError ? 0 : summary.reviewCount
  const listed = loadError ? 0 : reviewsPage.reviews.length
  // One screen while the section is short; two once a page of reviews is listed (layout-v4 §2).
  const screens = listed > 2 || (myReviews?.length ?? 0) > 0 || reviewableVisit ? 2 : 1

  return (
    <section
      aria-labelledby="reviews-heading"
      data-testid="space-reviews-section"
      id="reviews"
      className="section sp-reviews"
      style={{ '--h': screens, '--hm': screens + 1 } as CSSProperties}
    >
      <div className="wrap">
        <div className="section-head section-head--row">
          <div>
            <h2 id="reviews-heading">
              Reviews from checked-in visits.{' '}
              <span className="muted">Only Seekers who checked in can rate a Space.</span>
            </h2>
          </div>
          {!loadError && reviewCount > 0 && (
            <ReviewRating
              average={summary.avgOverall}
              count={summary.reviewCount}
              className="sp-reviews__overall"
              data-testid="reviews-overall-rating"
            />
          )}
        </div>

        {loadError ? (
          <p
            role="alert"
            data-testid="reviews-load-error"
            className="sp-note sp-note--error"
          >
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            We couldn&apos;t load reviews right now. Refresh the page to try again.
          </p>
        ) : (
          <div className="sp-reviews__grid grid">
            <div className="span-4 sp-reviews__side">
              {reviewCount > 0 ? (
                <dl data-testid="reviews-summary" className="sp-scorecard">
                  {categoryAverages.map((category) => (
                    <div key={category.label}>
                      <dt>{category.label}</dt>
                      <dd>
                        <SolidStars value={category.value} size="sm" />
                        <span>{formatReviewScore(category.value)} / 5</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="sp-empty" data-testid="reviews-empty-state">
                  <p className="sp-empty__title">No reviews yet</p>
                  <p className="muted">Be the first to review after checking in.</p>
                </div>
              )}

              {(reviewCount > 0 || listed > 0) && (
                <nav aria-label="Sort reviews" className="sp-sort">
                  {SORT_OPTIONS.map((option) => (
                    <Link
                      key={option.value}
                      href={buildReviewsHref(spaceId, {
                        sort: option.value,
                        reviews: shown,
                        view,
                        unit,
                      })}
                      scroll={false}
                      aria-current={sort === option.value ? 'page' : undefined}
                      className="sp-sort__opt"
                    >
                      {option.label}
                    </Link>
                  ))}
                </nav>
              )}
            </div>

            <div className="span-8 sp-reviews__main">
              <AuthorReviewsSection
                spaceId={spaceId}
                viewerShortName={viewerShortName}
                reviewableVisit={reviewableVisit}
                myReviews={myReviews}
              />

              {(reviewCount > 0 || listed > 0) &&
                (listed === 0 ? (
                  <p data-testid="no-other-reviews" className="muted">
                    No other reviews yet.
                  </p>
                ) : (
                  <ul className="sp-review-list" data-testid="space-reviews-list">
                    {reviewsPage.reviews.map((review) => {
                      const postedDate = formatReviewDate(review.createdAt)
                      const initial =
                        review.reviewerName.trim().charAt(0).toUpperCase() || 'S'
                      return (
                        <li key={review.id}>
                          <article
                            data-testid={`review-card-${review.id}`}
                            className="sp-review"
                          >
                            <header className="sp-review__head">
                              <span aria-hidden="true" className="sp-review__avatar">
                                {initial}
                              </span>
                              <div className="sp-review__who">
                                <p className="sp-review__name">{review.reviewerName}</p>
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
                                      <time dateTime={review.createdAt}>
                                        {postedDate}
                                      </time>
                                    </>
                                  ) : null}
                                </p>
                              </div>
                              <p className="sp-review__score">
                                <Star
                                  className="size-4 shrink-0 fill-star text-star-stroke"
                                  aria-hidden="true"
                                />
                                <span>
                                  Overall {formatReviewScore(review.overall)} / 5
                                </span>
                              </p>
                            </header>

                            {/* Plain React text node only — never rendered as HTML (SRS §3.5.2). */}
                            {review.comment && (
                              <p className="sp-review__comment">{review.comment}</p>
                            )}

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

                            {canReport && (
                              <ReportReviewDialog
                                spaceId={spaceId}
                                reviewId={review.id}
                                reportedByCaller={review.reportedByCaller}
                              />
                            )}
                          </article>
                        </li>
                      )
                    })}
                  </ul>
                ))}

              {reviewsPage.hasMore && shown < MAX_REVIEWS_SHOWN && (
                <div className="btn-row">
                  <Link
                    href={buildReviewsHref(spaceId, {
                      sort,
                      reviews: nextShown,
                      view,
                      unit,
                    })}
                    scroll={false}
                    className="btn btn--secondary"
                  >
                    Show more reviews
                  </Link>
                </div>
              )}

              {reviewsPage.hasMore && shown >= MAX_REVIEWS_SHOWN && (
                <p data-testid="reviews-cap-notice" className="muted">
                  Showing the first 50 reviews in this order.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
