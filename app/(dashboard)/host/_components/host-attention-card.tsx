import Link from 'next/link'
import {
  ArrowRight,
  CircleCheck,
  Clock,
  Hourglass,
  MapPinned,
  OctagonAlert,
} from 'lucide-react'

import {
  ATTENTION_LIMIT,
  formatAgo,
  type AttentionItem,
} from '@/lib/host-dashboard/attention'

import { ArrivalCountdown } from './arrival-countdown'

const ICONS = {
  arriving: Clock,
  rejected: OctagonAlert,
  taken_down: OctagonAlert,
  stale: MapPinned,
  pending: Hourglass,
} as const

function ItemText({ item, now }: { item: AttentionItem; now: Date }) {
  switch (item.kind) {
    case 'arriving':
      return (
        <>
          <span className="wq-hs-todo__title">
            {item.unitLabel} at {item.spaceName}
          </span>{' '}
          <span className="wq-hs-todo__detail">
            A Seeker is on the way · <ArrivalCountdown endsAt={item.waitWindowEndsAt} />
          </span>
        </>
      )
    case 'rejected':
      return (
        <>
          <span className="wq-hs-todo__title">{item.spaceName} was not approved</span>{' '}
          <span className="wq-hs-todo__detail">
            See the reason, then edit and resubmit it
          </span>
        </>
      )
    case 'taken_down':
      return (
        <>
          <span className="wq-hs-todo__title">{item.spaceName} was taken down</span>{' '}
          <span className="wq-hs-todo__detail">See why in Your Spaces</span>
        </>
      )
    case 'stale':
      return (
        <>
          <span className="wq-hs-todo__title">
            {item.spaceName}&apos;s seat map may be out of date
          </span>{' '}
          <span className="wq-hs-todo__detail">
            You last updated it {formatAgo(item.hostUpdatedAt, now)} · Update seats
          </span>
        </>
      )
    case 'pending':
      return (
        <>
          <span className="wq-hs-todo__title">
            {item.spaceName} is waiting for verification
          </span>{' '}
          <span className="wq-hs-todo__detail">
            An Administrator will review it. Nothing to do yet.
          </span>
        </>
      )
  }
}

/**
 * "What needs you" on the Host Dashboard (STORY-17, TSK-17.8): one plain line per thing to act on,
 * most urgent first (lib/host-dashboard/attention.ts), each line a link to where it is done.
 */
export function HostAttentionCard({
  items,
  loaded,
  now = new Date(),
}: {
  items: AttentionItem[]
  loaded: boolean
  now?: Date
}) {
  const shown = items.slice(0, ATTENTION_LIMIT)
  const more = items.length - shown.length

  return (
    <article
      aria-labelledby="host-attention-heading"
      className="card wq-hs-panel flex min-w-0 flex-col gap-3 p-4 sm:p-5"
    >
      <h2
        id="host-attention-heading"
        className="font-heading text-[20px] leading-snug font-semibold tracking-[-0.02em] text-[#173c2d]"
      >
        What needs you
      </h2>

      {!loaded ? (
        <p className="text-[15px] text-[#7a1a12]">
          We could not load this list. Refresh the page to try again.
        </p>
      ) : shown.length === 0 ? (
        <div className="wq-hs-todo__empty">
          <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-[#215c3f]" />
          <div className="min-w-0">
            <p className="font-semibold text-[#173c2d]">You&apos;re all caught up</p>
            <p className="text-[14px] text-[#536356]">
              Seekers on their way, verification news and seat maps that need a look show
              up here.
            </p>
          </div>
        </div>
      ) : (
        <>
          <ul className="wq-hs-todo">
            {shown.map((item) => {
              const Icon = ICONS[item.kind]
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className={`wq-hs-todo__link wq-hs-todo__link--${item.kind}`}
                  >
                    <Icon aria-hidden="true" className="wq-hs-todo__icon" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <ItemText item={item} now={now} />
                    </span>
                    <ArrowRight aria-hidden="true" className="wq-hs-todo__arrow" />
                  </Link>
                </li>
              )
            })}
          </ul>
          {more > 0 && (
            <Link href="/host/spaces" className="wq-hs-todo__more">
              and {more} more in Your Spaces
            </Link>
          )}
        </>
      )}
    </article>
  )
}
