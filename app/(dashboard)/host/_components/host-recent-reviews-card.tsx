import Link from 'next/link'
import { MessageSquareText, Star } from 'lucide-react'

import { formatAgo, type RecentReview } from '@/lib/host-dashboard/attention'

/**
 * "Recent reviews" on the Host Dashboard (STORY-17, TSK-17.8): the newest visible reviews across
 * the Host's Spaces, each with its mean score, Space and age, and the comment cut to two lines.
 * No reviewer name: a Host cannot read other people's profiles (RLS).
 */
export function HostRecentReviewsCard({
  reviews,
  loaded,
  now = new Date(),
}: {
  reviews: RecentReview[]
  loaded: boolean
  now?: Date
}) {
  return (
    <article
      aria-labelledby="host-reviews-heading"
      className="card wq-hs-panel flex min-w-0 flex-col gap-3 p-4 sm:p-5"
    >
      <h2
        id="host-reviews-heading"
        className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]"
      >
        Recent reviews
      </h2>

      {!loaded ? (
        <p className="text-[15px] text-[#7a1a12]">
          We could not load reviews. Refresh the page to try again.
        </p>
      ) : reviews.length === 0 ? (
        <div className="wq-hs-todo__empty">
          <MessageSquareText
            aria-hidden="true"
            className="size-5 shrink-0 text-[#536356]"
          />
          <div className="min-w-0">
            <p className="font-semibold text-[#173c2d]">No reviews yet</p>
            <p className="text-[14px] text-[#536356]">
              Seekers can review a Space after they check in there.
            </p>
          </div>
        </div>
      ) : (
        <ul className="wq-hs-reviews">
          {reviews.map((review) => (
            <li key={review.id} className="wq-hs-reviews__item">
              <p className="wq-hs-reviews__meta">
                <span className="wq-hs-reviews__score">
                  <Star
                    aria-hidden="true"
                    className="size-4 fill-[#b9894a] text-[#b9894a]"
                  />
                  <span>
                    {review.rating.toFixed(1)}
                    <span className="sr-only"> out of 5</span>
                  </span>
                </span>
                <Link href={`/spaces/${review.spaceId}`} className="wq-hs-reviews__space">
                  {review.spaceName}
                </Link>
                <time dateTime={review.createdAt} className="wq-hs-reviews__age">
                  {formatAgo(review.createdAt, now)}
                </time>
              </p>
              {review.comment ? (
                <p className="wq-hs-reviews__comment">{review.comment}</p>
              ) : (
                <p className="wq-hs-reviews__comment wq-hs-reviews__comment--none">
                  No comment, just a rating.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
