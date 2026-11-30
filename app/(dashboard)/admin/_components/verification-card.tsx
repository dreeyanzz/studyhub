'use client'

import { Building2, MapPin, PanelRightOpen, RefreshCw, User } from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { VerificationSpace } from '@/lib/data/verification'
import { cn } from '@/lib/utils'
import { SPACE_STATUS_LABELS } from './space-events-list'

export type VerificationCardItem = VerificationSpace

/** What a card/drawer's buttons ask for: V2, V3, V7, V9 and V10 (STORY-20 design §2). */
export type VerificationAction = 'approve' | 'reject' | 'take_down' | 'undo' | 'put_back'

interface VerificationCardProps {
  space: VerificationCardItem
  onAction?: (space: VerificationCardItem, action: VerificationAction) => Promise<void>
  onInspect: (space: VerificationCardItem) => void
  /** A Host changed this Space since it loaded: decisions wait for a reload (D-086). */
  stale?: boolean
  onReload?: () => void
}

const STATUS_BADGE_CLASS = {
  pending: 'border-amber-300/80 bg-amber-100/90 text-amber-950',
  verified: 'border-emerald-300/80 bg-emerald-100/90 text-emerald-950',
  rejected: 'border-destructive/30 bg-destructive/10 text-destructive',
  taken_down: 'border-destructive/30 bg-destructive/10 text-destructive',
} as const

const STATUS_CARD_CLASS = {
  pending:
    'border-amber-300/75 bg-gradient-to-br from-amber-50/60 via-card to-surface-subtle/60 hover:border-amber-400',
  verified:
    'border-emerald-300/75 bg-gradient-to-br from-emerald-50/55 via-card to-surface-subtle/60 hover:border-emerald-400',
  rejected:
    'border-rose-300/70 bg-gradient-to-br from-rose-50/50 via-card to-surface-subtle/60 hover:border-rose-400',
  taken_down:
    'border-rose-300/70 bg-gradient-to-br from-rose-50/50 via-card to-surface-subtle/60 hover:border-rose-400',
} as const

/**
 * Minimal, editorial Space card on `/admin` (STORY-15, STORY-17, STORY-20).
 * Displays only essential at-a-glance identity (photo/monogram, Space name, address,
 * Host name, and status) plus a single `Inspect` trigger that opens the right slide-over
 * inspection drawer where full details and decisions live.
 */
export function VerificationCard({
  space,
  onInspect,
  stale = false,
  onReload,
}: VerificationCardProps) {
  const hostDisplay = space.host_name?.trim() || 'Unnamed'
  const coverPhoto = space.photos && space.photos.length > 0 ? space.photos[0] : null

  return (
    <Card
      data-testid={`verification-card-${space.id}`}
      className={cn(
        'group relative overflow-hidden rounded-3xl border p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-6',
        STATUS_CARD_CLASS[space.status],
      )}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Cover Photo / Monogram + Essential Identity */}
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div className="relative size-18 shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-surface-subtle via-card to-secondary/70 shadow-sm ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-[1.03]">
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
                className="flex size-full items-center justify-center bg-gradient-to-br from-sidebar via-primary to-forest-deep font-heading text-2xl font-bold text-brass"
              >
                {space.name.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-bold text-primary">
                <Building2 className="size-3 shrink-0" aria-hidden="true" />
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
                  className="h-auto max-w-full rounded-full border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal"
                >
                  Edited
                </Badge>
              ) : null}
              {space.origin === 'resubmitted' ? (
                <Badge
                  variant="outline"
                  className="h-auto max-w-full rounded-full border-border bg-surface-subtle px-2.5 py-0.5 text-[11px] font-semibold whitespace-normal"
                >
                  Resubmitted
                </Badge>
              ) : null}
            </div>

            <h2 className="font-heading text-xl font-bold tracking-tight wrap-anywhere text-foreground sm:text-2xl">
              {space.name}
            </h2>

            <div className="inline-flex max-w-full flex-wrap items-center gap-x-4 gap-y-1.5 rounded-2xl border border-border/75 bg-surface-subtle/85 px-3.5 py-2 text-xs font-medium text-muted-foreground">
              <span className="inline-flex min-w-0 items-center gap-1.5 wrap-anywhere">
                <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span className="text-foreground/90">{space.address}</span>
              </span>
              <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold wrap-anywhere text-foreground">
                <User className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                <span>Host: {hostDisplay}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Single Inspect Trigger */}
        <div className="flex shrink-0 items-center justify-end">
          <Button
            type="button"
            variant="default"
            onClick={() => onInspect(space)}
            data-testid={`inspect-space-${space.id}`}
            className="h-auto min-h-12 w-full min-w-12 gap-2 rounded-full bg-primary px-6 py-2.5 text-sm font-semibold whitespace-normal text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md sm:w-auto"
          >
            <PanelRightOpen className="size-4 shrink-0" aria-hidden="true" />
            <span>Inspect</span>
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
