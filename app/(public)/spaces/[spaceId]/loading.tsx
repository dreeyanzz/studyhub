import Link from 'next/link'
import { ArrowLeft, Loader2 } from 'lucide-react'

import { Card, CardContent, CardHeader } from '@/components/ui/card'

/**
 * Instant loading skeleton for the Public Space Profile route (`/spaces/[spaceId]`).
 *
 * Shown immediately by Next.js App Router when navigating from `/spaces` ("View Space")
 * so Seekers get immediate visual and screen-reader feedback while Space data streams in.
 */
export default function SpaceProfileLoading() {
  return (
    <div className="min-h-[calc(100vh-8rem)] w-full bg-background">
      <div
        role="status"
        aria-busy="true"
        aria-live="polite"
        data-testid="space-profile-loading"
        className="mx-auto w-full max-w-7xl min-w-0 space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      >
        <span className="sr-only">Loading space details…</span>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/spaces"
            className="inline-flex min-h-12 min-w-12 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold text-foreground shadow-2xs transition-colors hover:border-primary/40 hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Back to search</span>
          </Link>

          <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-accent px-4 py-2 text-xs font-semibold text-accent-foreground">
            <Loader2
              className="size-3.5 shrink-0 animate-spin text-primary"
              aria-hidden="true"
            />
            <span>Loading space details…</span>
          </div>
        </div>

        {/* Top Hero Split Skeleton: Info Card (7fr) + Availability & Amenities (5fr) */}
        <div className="grid grid-cols-1 items-stretch gap-5 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Card className="animate-pulse overflow-hidden rounded-3xl border-border/80 bg-card/80">
            <div className="h-56 w-full bg-muted sm:h-64" />
            <CardContent className="space-y-3 p-6">
              <div className="h-7 w-2/3 max-w-full rounded-lg bg-muted" />
              <div className="h-4 w-1/2 max-w-full rounded bg-muted" />
              <div className="h-4 w-5/6 max-w-full rounded bg-muted" />
            </CardContent>
          </Card>

          <div className="flex min-w-0 flex-col gap-5">
            <Card className="animate-pulse rounded-3xl border-border/80 bg-card/80">
              <CardHeader className="space-y-2 pb-3">
                <div className="h-5 w-40 max-w-full rounded bg-muted" />
                <div className="h-4 w-28 max-w-full rounded bg-muted" />
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="h-4 w-full rounded bg-muted" />
                <div className="h-4 w-4/5 max-w-full rounded bg-muted" />
              </CardContent>
            </Card>

            <Card className="flex-1 animate-pulse rounded-3xl border-border/80 bg-card/80">
              <CardHeader className="pb-3">
                <div className="h-5 w-32 max-w-full rounded bg-muted" />
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <div className="h-7 w-24 rounded-full bg-muted" />
                <div className="h-7 w-28 rounded-full bg-muted" />
                <div className="h-7 w-20 rounded-full bg-muted" />
                <div className="h-7 w-24 rounded-full bg-muted" />
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Seat Selection Section Skeleton */}
        <section
          aria-hidden="true"
          className="min-w-0 space-y-5 rounded-3xl border border-border/80 bg-card p-6 shadow-card lg:p-8"
        >
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
            <div className="min-w-0 space-y-2">
              <div className="h-5 w-28 animate-pulse rounded-full bg-muted" />
              <div className="h-7 w-44 max-w-full animate-pulse rounded-lg bg-muted" />
              <div className="h-4 w-72 max-w-full animate-pulse rounded bg-muted" />
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="h-12 w-28 animate-pulse rounded-full bg-muted" />
              <div className="h-12 w-32 animate-pulse rounded-full bg-muted" />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-xl border border-border/70 bg-muted/60"
                />
              ))}
            </div>

            <div className="space-y-4 rounded-3xl border border-border/80 bg-surface-subtle p-6">
              <div className="h-6 w-44 max-w-full animate-pulse rounded bg-muted" />
              <div className="h-4 w-56 max-w-full animate-pulse rounded bg-muted" />
              <div className="grid grid-cols-2 gap-2.5">
                <div className="h-16 animate-pulse rounded-2xl bg-muted/70" />
                <div className="h-16 animate-pulse rounded-2xl bg-muted/70" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
