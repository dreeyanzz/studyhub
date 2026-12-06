import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { statusBadges } from '@/app/(dashboard)/host/_components/space-status'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { spaceIdSchema } from '@/lib/validation/space'

import { SpaceSubNav } from '../_components/space-sub-nav'
import { TagForm } from './_components/tag-form'

export const metadata: Metadata = { title: 'Amenities & Tags' }

/**
 * The Host's tagging page: step H8 of the Host setup journey (STORY-08 design §3,
 * D-006). A malformed id, a missing Space and another Host's Space all get the same
 * not-found page, as on the edit page (STORY-05 design §1.3).
 */
export default async function SpaceTagsPage({
  params,
}: PageProps<'/host/spaces/[spaceId]/tags'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (STORY-05 design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select('id, name, status')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  const [catalogResult, curatedResult, customResult] = await Promise.all([
    supabase
      .from('curated_tags')
      .select('id, category, label, description')
      .order('category')
      .order('display_order'),
    supabase.from('space_curated_tags').select('tag_id').eq('space_id', space.id),
    supabase
      .from('space_custom_tags')
      .select('name')
      .eq('space_id', space.id)
      .order('created_at'),
  ])
  const loadFailed =
    Boolean(catalogResult.error || curatedResult.error || customResult.error) ||
    !catalogResult.data

  const status = statusBadges[space.status]

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
              {/* A 48 x 48 px target, not just the text (SRS §3.2.2, #375). */}
              <Link
                href="/host"
                className="inline-flex min-h-12 min-w-12 items-center underline-offset-4 hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
              >
                Your Spaces
              </Link>
              <span aria-hidden="true" className="ml-1">
                /
              </span>
            </li>
            <li className="wrap-anywhere text-foreground/80">
              {space.name}
              <span aria-hidden="true" className="ml-1 text-muted-foreground">
                /
              </span>
            </li>
            <li aria-current="page" className="font-medium text-foreground">
              Amenities &amp; Tags
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
                Amenities &amp; Tags
              </h1>
              <Badge
                variant={status.variant}
                className="rounded-md px-2 py-0.5 text-xs font-medium"
              >
                {status.label}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{space.name}</span> · Saving
              tags doesn&apos;t change your Space&apos;s Verification status.
            </p>
          </div>

          <Link
            href="/host"
            // Wraps at 200% text, so the page never scrolls sideways at 360 px.
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 max-w-full min-w-12 shrink rounded-lg border-foreground/15 bg-card px-4 py-2 text-sm font-medium whitespace-normal hover:border-primary/40 hover:bg-surface-subtle',
            )}
          >
            <ArrowLeft className="mr-2 h-4 w-4 text-primary" aria-hidden="true" />
            Back to Spaces
          </Link>
        </div>
      </div>

      <SpaceSubNav spaceId={space.id} current="tags" />

      {loadFailed ? (
        // Never the raw Supabase error (STORY-05 design §4.2).
        <Alert variant="destructive" className="max-w-4xl rounded-xl">
          <AlertDescription>
            We could not load this Space&apos;s tags. Refresh the page to try again.
          </AlertDescription>
        </Alert>
      ) : (
        <div className="max-w-4xl rounded-[20px] border border-foreground/11 bg-card p-[8px] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)] sm:p-8">
          <TagForm
            spaceId={space.id}
            catalog={catalogResult.data ?? []}
            initialCuratedTagIds={(curatedResult.data ?? []).map((row) => row.tag_id)}
            initialCustomTagNames={(customResult.data ?? []).map((row) => row.name)}
          />
        </div>
      )}
    </div>
  )
}
