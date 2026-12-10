import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Clock } from 'lucide-react'

import { dashboardFor } from '@/lib/auth/role-guard'
import { getAdminPlatformAnalytics } from '@/lib/data/admin-analytics'
import { formatDateTime } from '@/lib/space/format'
import { createClient } from '@/lib/supabase/server'

import { AdminAnalyticsOverview } from './_components/admin-analytics-overview'

export const metadata: Metadata = {
  title: 'Administrator Dashboard',
}

/**
 * The Administrator dashboard, `/admin`: each role's root is its dashboard (D-099), as
 * `/host` and `/seeker` are. Surfaces live queues, pending Host revisions, seat
 * availability, reservation fee breakdowns, and recent activity.
 */
export default async function AdminPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin')

  // Parallelize the Administrator role check and RLS-guarded platform analytics.
  const [profileRes, analytics] = await Promise.all([
    supabase.from('profiles').select('role').eq('id', user.id).maybeSingle(),
    getAdminPlatformAnalytics(supabase),
  ])
  const profile = profileRes.data

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  return (
    <div className="space-y-6 wrap-anywhere">
      {/* Administrator Dashboard Header */}
      <header className="wq-ad-header">
        <div className="max-w-2xl space-y-2">
          <div className="wq-ad-eyebrow">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 animate-pulse rounded-full bg-[#215c3f]"
            />
            <span>Live platform overview</span>
          </div>
          <h1 className="wq-ad-title wrap-anywhere">Administrator Dashboard</h1>
          <p className="wq-ad-sub">
            Track pending Space approvals, Host revisions, review reports, and reservation
            fees in one place.
          </p>
        </div>

        {/* Subtle Last Updated Timestamp */}
        <div className="inline-flex items-center gap-1.5 text-xs text-[#3c4d41]">
          <Clock className="size-3.5 text-[#215c3f]" aria-hidden="true" />
          <span>Updated</span>
          <time
            dateTime={analytics.generatedAt}
            className="font-mono font-medium text-[#173c2d]"
          >
            {formatDateTime(analytics.generatedAt)}
          </time>
        </div>
      </header>

      {/* Live Overview, Revisions & Platform Data */}
      <AdminAnalyticsOverview analytics={analytics} />
    </div>
  )
}
