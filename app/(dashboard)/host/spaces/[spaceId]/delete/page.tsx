import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

import { DeleteSpaceForm } from '@/app/(dashboard)/host/_components/delete-space-form'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'
import { spaceIdSchema } from '@/lib/validation/space'

export const metadata: Metadata = { title: 'Delete Space' }

/**
 * Confirm deleting one of the signed-in Host's own Spaces (STORY-05 design §1.4 and
 * §3.4). Opening this page only reads; a link, a prefetch or a crawler can never
 * delete anything. A malformed id, a missing Space and another Host's Space all get
 * the same not-found page.
 */
export default async function DeleteSpacePage({
  params,
}: PageProps<'/host/spaces/[spaceId]/delete'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // The layout's check does not stop this page from rendering (see /host).
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // A malformed id is never sent to Postgres (design §2.4).
  const spaceId = spaceIdSchema.safeParse((await params).spaceId)
  if (!spaceId.success) notFound()

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()
  if (!space) notFound()

  return (
    <div className="max-w-2xl space-y-6">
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
              Delete Space
            </li>
          </ol>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="font-heading text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
            Delete Space
          </h1>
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
      <Card className="rounded-[20px] border border-destructive/30 bg-card shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <CardContent className="space-y-5 p-6 sm:p-8">
          <p className="text-base wrap-anywhere">
            You&apos;re about to permanently delete <strong>{space.name}</strong>. This
            can&apos;t be undone.
          </p>
          <DeleteSpaceForm spaceId={space.id} />
        </CardContent>
      </Card>
    </div>
  )
}
