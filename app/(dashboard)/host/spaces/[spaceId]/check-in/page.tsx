import type { Metadata, Viewport } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { LayoutGrid } from 'lucide-react'

import { createClient } from '@/lib/supabase/server'
import { spaceIdSchema } from '@/lib/validation/space'

import { CheckInShell } from './_components/check-in-shell'

export const metadata: Metadata = {
  title: 'Check-In Desk',
  description:
    'Scan QR booking tokens or enter 12-character arrival codes to check Seekers into your Worq Space.',
  other: {
    'page-type': 'software',
    'site-kind': 'software',
  },
}

export const viewport: Viewport = {
  themeColor: '#f8f9f3',
}

/**
 * Host Check-in Portal page (`/host/spaces/[spaceId]/check-in`, STORY-10 design §3, STORY-17, D-060).
 *
 * Enforces signed-in session and Space ownership (`host_id = auth.uid()`) before rendering.
 * Malformed IDs, missing Spaces, or another Host's Space render `notFound()`.
 */
export default async function HostCheckInPage({
  params,
}: PageProps<'/host/spaces/[spaceId]/check-in'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?returnUrl=%2Fhost')
  }

  const { spaceId: rawSpaceId } = await params
  const spaceId = spaceIdSchema.safeParse(rawSpaceId)
  if (!spaceId.success) {
    notFound()
  }

  const { data: space } = await supabase
    .from('spaces')
    .select('id, name')
    .eq('id', spaceId.data)
    .eq('host_id', user.id)
    .maybeSingle()

  if (!space) {
    notFound()
  }

  return (
    <div id="check-in-station" aria-labelledby="checkin-page-title">
      <div className="wq-hs-section-head wq-hs-section-head--inline mb-4">
        <div className="space-y-1">
          <h2 id="checkin-page-title" className="wq-hs-section-title">
            Check-in desk
          </h2>
          <p className="text-[15px] text-pretty text-[#3c4d41]">
            Verify arrival booking codes scoped exclusively to {space.name}.
          </p>
        </div>
        <div className="wq-hs-header__actions">
          <Link
            href={`/host/spaces/${space.id}/occupancy`}
            className="wq-hs-btn wq-hs-btn--outline"
          >
            <LayoutGrid className="size-4 shrink-0 text-[#215c3f]" aria-hidden="true" />
            Occupancy
          </Link>
        </div>
      </div>

      <CheckInShell spaceId={space.id} spaceName={space.name} />
    </div>
  )
}
