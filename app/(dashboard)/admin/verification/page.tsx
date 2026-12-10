import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getVerificationSpaces } from '@/lib/data/verification'
import { createClient } from '@/lib/supabase/server'
import { verificationQueueTabSchema } from '@/lib/validation/verification'

import { VerificationQueue } from '../_components/verification-queue'

export const metadata: Metadata = {
  title: 'Space Verification',
}

/**
 * The Administration portal Space Verification page, `/admin/verification` (STORY-15,
 * STORY-17, STORY-20 design §3; moved off `/admin`, which is the dashboard, by D-099).
 * Checks the Administrator role, reads `?tab` (Pending, Verified, Rejected or Taken
 * down), and renders the live verification queue.
 */
export default async function AdminVerificationPage({
  searchParams,
}: PageProps<'/admin/verification'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin%2Fverification')

  const resolvedSearchParams = await searchParams
  const tab = verificationQueueTabSchema.parse(resolvedSearchParams.tab)
  const rawInspect =
    typeof resolvedSearchParams.inspect === 'string'
      ? resolvedSearchParams.inspect
      : undefined

  // Parallelize the Administrator role check and RLS-guarded verification queue query.
  const [profileRes, result] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    getVerificationSpaces(supabase, tab),
  ])
  const profile = profileRes.data

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <div className="wq-ad-header">
          <div className="space-y-1.5">
            <p className="wq-ad-eyebrow">Administration · Queue</p>
            <h1 className="wq-ad-title">Space Verification</h1>
            <p className="wq-ad-sub">Review Pending Spaces and manage Verified ones.</p>
          </div>
        </div>
        <Alert
          variant="destructive"
          className="rounded-2xl border-destructive/30 shadow-xs"
        >
          <AlertTitle className="font-semibold">Error loading queue</AlertTitle>
          <AlertDescription className="text-sm">
            We could not load the verification queue. Refresh the page to try again.
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Keyed by tab + inspect target, so clicking a notification opens the Space drawer immediately.
  return (
    <div className="space-y-8 wrap-anywhere">
      <VerificationQueue
        key={`${tab}-${rawInspect ?? ''}`}
        tab={tab}
        initialSpaces={result.spaces}
        initialInspectSpaceId={rawInspect}
      />
    </div>
  )
}
