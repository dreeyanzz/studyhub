import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { updateSpace } from '@/app/(dashboard)/host/actions'
import { SpaceForm } from '@/app/(dashboard)/host/_components/space-form'
import { SpaceSubNav } from '../_components/space-sub-nav'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { parseIntervalToMinutes } from '@/lib/validation/reservation'
import { spaceIdSchema } from '@/lib/validation/space'

export const metadata: Metadata = { title: 'Edit Space' }

/**
 * Edit one of the signed-in Host's own Spaces (STORY-05 design §1.3 and §3.1). A
 * malformed id, a missing Space and another Host's Space all get the same not-found
 * page, so the page never confirms that someone else's Space exists.
 */
export default async function EditSpacePage({
  params,
}: PageProps<'/host/spaces/[spaceId]/edit'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  // Owner-scoped as well as by RLS, so one Host cannot open another Host's Space
  // here either.
  const { data: space } = await supabase
    .from('spaces')
    .select(
      'id, name, description, address, opens_at, closes_at, max_wait_window, latitude, longitude, price_tier, status',
    )
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
            <li>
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
              Edit Space
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-1">
            <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
              Edit Space
            </h1>
            {/* V6 and V4 (STORY-20 design §3, D-079). The form also warns before such a
                save, and this line says it even without JavaScript. */}
            <p className="text-sm wrap-anywhere text-muted-foreground">
              {space.status === 'verified'
                ? "Changing this Space's name, address, or map pin sends it back to Pending verification. Other edits keep it Verified."
                : `Saving changes to ${space.name} doesn't change its Verification status.`}
            </p>
          </div>
          <Link
            href="/host"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-auto min-h-12 max-w-full min-w-12 shrink gap-2 rounded-lg border-foreground/15 bg-card px-4 py-2 text-sm font-medium whitespace-normal text-foreground transition-colors hover:border-primary/40 hover:bg-surface-subtle',
            )}
          >
            <ArrowLeft className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Back to Spaces</span>
          </Link>
        </div>
      </div>
      <SpaceSubNav spaceId={space.id} current="edit" />
      <Card className="max-w-4xl rounded-[20px] border border-foreground/11 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <CardContent className="p-4 sm:p-8">
          <SpaceForm
            mode="edit"
            action={updateSpace}
            spaceId={space.id}
            spaceStatus={space.status}
            initialValues={{
              name: space.name,
              description: space.description ?? '',
              address: space.address,
              // Postgres returns HH:mm:ss, and a time input takes HH:mm.
              opensAt: space.opens_at.slice(0, 5),
              closesAt: space.closes_at.slice(0, 5),
              maxWaitWindowMinutes: String(parseIntervalToMinutes(space.max_wait_window)),
              // A Space with no pin shows two empty fields (STORY-08 design §3).
              latitude: space.latitude === null ? '' : String(space.latitude),
              longitude: space.longitude === null ? '' : String(space.longitude),
              priceTier: space.price_tier,
            }}
          />
        </CardContent>
      </Card>
    </div>
  )
}
