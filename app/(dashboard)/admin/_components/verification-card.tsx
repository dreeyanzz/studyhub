'use client'

import { useEffect, useState } from 'react'
import { ArrowRight, Building2, Clock, MapPin, RefreshCw, User } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { VerificationSpace } from '@/lib/data/verification'
import { formatDateTime } from '@/lib/space/format'
import { cn } from '@/lib/utils'
import { SPACE_STATUS_LABELS } from './space-events-list'

export type VerificationCardItem = VerificationSpace

/** What a card/drawer's buttons ask for: V2, V3, V7, V9 and V10 (STORY-20 design §2). */
export type VerificationAction = 'approve' | 'reject' | 'take_down' | 'undo' | 'put_back'

interface VerificationCardProps {
  space: VerificationCardItem
  onInspect: (space: VerificationCardItem) => void
  /** A Host changed this Space since it loaded: decisions wait for a reload (D-086). */
  stale?: boolean
  onReload?: () => void
}

const STATUS_BADGE_CLASS = {
  pending: 'wq-ad-badge-pending',
  verified: 'wq-ad-badge-ok',
  rejected: 'wq-ad-badge-err',
  taken_down: 'wq-ad-badge-err',
} as const

const STATUS_CARD_CLASS = {
  pending:
    'border-[rgba(23,60,45,0.13)] border-l-[3px] border-l-[#b79248] bg-[#ffffff] hover:border-[rgba(23,60,45,0.26)] hover:border-l-[#b79248]',
  verified:
    'border-[rgba(23,60,45,0.13)] border-l-[3px] border-l-[#215c3f] bg-[#ffffff] hover:border-[rgba(23,60,45,0.26)] hover:border-l-[#215c3f]',
  rejected:
    'border-[rgba(23,60,45,0.13)] border-l-[3px] border-l-[#ad2929] bg-[#ffffff] hover:border-[rgba(23,60,45,0.26)] hover:border-l-[#ad2929]',
  taken_down:
    'border-[rgba(23,60,45,0.13)] border-l-[3px] border-l-[#ad2929] bg-[#ffffff] hover:border-[rgba(23,60,45,0.26)] hover:border-l-[#ad2929]',
} as const

/**
 * Formats how long a Space has been in its current verification status (e.g.
 * `"Waiting 12 mins"` for Pending or `"Verified 2h ago"` for Verified).
 */
export function formatQueueDuration(
  iso: string,
  status: VerificationSpace['status'],
  nowMs = Date.now(),
): string {
  const ts = Date.parse(iso)
  if (Number.isNaN(ts)) return ''
  const diffMins = Math.max(0, Math.floor((nowMs - ts) / 60_000))
  let span: string
  if (diffMins < 1) {
    span = 'just now'
  } else if (diffMins < 60) {
    span = `${diffMins} ${diffMins === 1 ? 'min' : 'mins'}`
  } else if (diffMins < 1440) {
    const hrs = Math.floor(diffMins / 60)
    const remMins = diffMins % 60
    span = remMins > 0 ? `${hrs}h ${remMins}m` : `${hrs}h`
  } else {
    const days = Math.floor(diffMins / 1440)
    span = `${days}d`
  }

  if (status === 'pending') {
    return span === 'just now' ? 'Posted just now' : `Waiting ${span}`
  }
  const verb =
    status === 'verified' ? 'Verified' : status === 'rejected' ? 'Rejected' : 'Taken down'
  return span === 'just now' ? `${verb} just now` : `${verb} ${span} ago`
}

/**
 * Minimal, editorial Space card on `/admin/verification` (STORY-15, STORY-17, STORY-20).
 * Displays only essential at-a-glance identity (photo/monogram, Space name, address,
 * Host name, waiting/status duration, and status) plus a single `Inspect` trigger.
 */
export function VerificationCard({
  space,
  onInspect,
  stale = false,
  onReload,
}: VerificationCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowMs(Date.now())
    }, 60_000)
    return () => window.clearInterval(interval)
  }, [])

  const hostDisplay = space.host_name?.trim() || 'Unnamed'
  const coverPhoto = space.photos && space.photos.length > 0 ? space.photos[0] : null
  const durationLabel = formatQueueDuration(space.status_changed_at, space.status, nowMs)

  return (
    <Card
      data-testid={`verification-card-${space.id}`}
      className={cn(
        'group relative overflow-hidden rounded-[20px] border p-5 shadow-[0_1px_2px_rgba(23,60,45,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_26px_-14px_rgba(23,60,45,0.16)] motion-reduce:transition-none sm:p-6',
        STATUS_CARD_CLASS[space.status],
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Cover Photo / Monogram + Essential Identity */}
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div className="relative size-18 shrink-0 overflow-hidden rounded-[14px] border border-[rgba(23,60,45,0.13)] bg-[#eff4e8] transition-transform duration-300 group-hover:scale-[1.02]">
            {coverPhoto ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={coverPhoto}
                  alt={`${space.name} cover`}
                  className="size-full object-cover"
                  loading="lazy"
                />
              </>
            ) : (
              <div
                aria-hidden="true"
                className="flex size-full items-center justify-center bg-[#102b20] font-heading text-2xl font-semibold text-[#e7cb83]"
              >
                {space.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[#215c3f]/20 bg-[#eff4e8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#173c2d]">
                <Building2
                  className="size-3 shrink-0 text-[#215c3f]"
                  aria-hidden="true"
                />
                <span>Space listing</span>
              </span>
              <Badge
                variant="outline"
                className={cn(
                  'h-auto max-w-full rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal',
                  STATUS_BADGE_CLASS[space.status],
                )}
              >
                {SPACE_STATUS_LABELS[space.status]}
              </Badge>
              {space.origin === 'edited' ? (
                <Badge
                  variant="outline"
                  className="wq-ad-badge-muted h-auto max-w-full rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal"
                >
                  Edited
                </Badge>
              ) : null}
              {space.origin === 'resubmitted' ? (
                <Badge
                  variant="outline"
                  className="wq-ad-badge-muted h-auto max-w-full rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal"
                >
                  Resubmitted
                </Badge>
              ) : null}
              {durationLabel ? (
                <span
                  title={`Updated ${formatDateTime(space.status_changed_at)}`}
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
                    space.status === 'pending'
                      ? 'border-[#b79248]/40 bg-[#fbf5e6] text-[#6d4f12]'
                      : 'border-[#173c2d]/15 bg-[#f8f9f3] text-[#3c4d41]',
                  )}
                >
                  <Clock className="size-3 shrink-0" aria-hidden="true" />
                  <span suppressHydrationWarning>{durationLabel}</span>
                </span>
              ) : null}
            </div>

            <h2 className="font-heading text-xl font-semibold tracking-tight wrap-anywhere text-[#173c2d] sm:text-2xl">
              {space.name}
            </h2>

            <div className="inline-flex max-w-full flex-wrap items-center gap-x-4 gap-y-1.5 rounded-[12px] border border-[rgba(23,60,45,0.1)] bg-[#f8f9f3] px-3.5 py-2 text-xs font-medium text-[#3c4d41]">
              <span className="inline-flex min-w-0 items-center gap-1.5 wrap-anywhere">
                <MapPin className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span className="text-[#173c2d]">{space.address}</span>
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold wrap-anywhere text-[#173c2d]">
                <User className="size-3.5 shrink-0 text-[#215c3f]" aria-hidden="true" />
                <span>Host: {hostDisplay}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Single Inspect Trigger */}
        <div className="flex shrink-0 items-center justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => onInspect(space)}
            data-testid={`inspect-space-${space.id}`}
            className="group/inspect h-auto min-h-[48px] w-full min-w-[48px] gap-1.5 rounded-full border-[rgba(23,60,45,0.2)] bg-[#f8f9f3] px-5 py-2 text-xs font-semibold whitespace-normal text-[#173c2d] shadow-none transition-all duration-150 hover:border-[#215c3f] hover:bg-[#215c3f] hover:text-[#f8f9f3] sm:w-auto"
          >
            <span>Inspect</span>
            <ArrowRight
              className="size-3.5 shrink-0 transition-transform duration-150 group-hover/inspect:translate-x-0.5"
              aria-hidden="true"
            />
            <span className="sr-only"> {space.name}</span>
          </Button>
        </div>
      </div>

      {stale ? (
        <Alert
          role="status"
          aria-live="polite"
          className="mt-4 rounded-2xl border-primary/40 bg-primary/5"
        >
          <RefreshCw className="size-4 shrink-0" aria-hidden="true" />
          <AlertTitle className="font-semibold">Updated by Host</AlertTitle>
          <AlertDescription className="space-y-3 text-sm">
            <p className="wrap-anywhere">
              {space.name} was just changed. Reload to inspect the latest details and list
              of changes before deciding.
            </p>
            <Button
              type="button"
              className="min-h-[48px] min-w-[48px] rounded-xl font-semibold"
              onClick={onReload}
            >
              Reload latest version
              <span className="sr-only"> {space.name}</span>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}
    </Card>
  )
}
