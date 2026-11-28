import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getAdminPlatformAnalytics } from '@/lib/data/admin-analytics'
import { getVerificationSpaces } from '@/lib/data/verification'
import { createClient } from '@/lib/supabase/server'
import { verificationQueueTabSchema } from '@/lib/validation/verification'

import { AdminAnalyticsOverview } from './_components/admin-analytics-overview'
import { VerificationQueue } from './_components/verification-queue'

export const metadata: Metadata = {
  title: 'Space Verification',
}

/**
 * The Administration portal dashboard page (STORY-15, STORY-17, STORY-20 design §3).
 * Checks the Administrator role, loads real platform analytics across Users, Spaces,
 * Sandbox Payments, and Moderation, reads `?tab` (Pending, Verified, Rejected or Taken
 * down), and renders the live verification queue right below.
 */
export default async function AdminPage({ searchParams }: PageProps<'/admin'>) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const tab = verificationQueueTabSchema.parse((await searchParams).tab)
  const [result, analytics] = await Promise.all([
    getVerificationSpaces(supabase, tab),
    getAdminPlatformAnalytics(supabase),
  ])

  if (!result.ok) {
    return (
      <div className="space-y-6">
        <AdminAnalyticsOverview analytics={analytics} />
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight wrap-anywhere text-foreground sm:text-3xl">
            Space Verification
          </h1>
          <p className="text-sm text-muted-foreground">
            Review Pending Spaces, inspect changes, take Verified Spaces down, or undo
            past decisions.
          </p>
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

  // Keyed by tab, so switching lists starts with that list's own state.
  return (
    <div className="space-y-8 wrap-anywhere">
      <AdminAnalyticsOverview analytics={analytics} />
      <VerificationQueue key={tab} tab={tab} initialSpaces={result.spaces} />
    </div>
  )
}
