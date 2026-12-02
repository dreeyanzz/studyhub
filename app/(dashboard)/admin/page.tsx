import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { dashboardFor } from '@/lib/auth/role-guard'
import { getAdminPlatformAnalytics } from '@/lib/data/admin-analytics'
import { createClient } from '@/lib/supabase/server'

import { AdminAnalyticsOverview } from './_components/admin-analytics-overview'

export const metadata: Metadata = {
  title: 'Administrator Dashboard',
}

/**
 * The Administrator dashboard, `/admin`: each role's root is its dashboard (D-099), as
 * `/host` and `/seeker` are. Houses the live Postgres platform telemetry suite; the
 * Space Verification queue is at `/admin/verification`.
 */
export default async function AdminPage() {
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

  const analytics = await getAdminPlatformAnalytics(supabase)

  return (
    <div className="space-y-6 wrap-anywhere">
      {/* Executive Hero Header */}
      <header className="relative rounded-3xl border border-border/80 bg-sidebar bg-[radial-gradient(circle_at_92%_8%,rgba(231,203,131,0.18),transparent_45%),radial-gradient(circle_at_15%_95%,rgba(52,211,153,0.12),transparent_45%)] p-6 text-white shadow-card sm:p-8">
        <div className="relative max-w-2xl space-y-2.5">
          <div className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1 text-xs font-semibold text-brass backdrop-blur-sm">
            <span
              aria-hidden="true"
              className="size-2 shrink-0 animate-pulse rounded-full bg-emerald-400"
            />
            <span>Platform Telemetry · Live Postgres</span>
          </div>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] wrap-anywhere text-white sm:text-4xl">
            Administrator Dashboard
          </h1>
          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            Real-time platform health across Seeker &amp; Host accounts, Space
            verification pipeline, sandbox payments, and community moderation.
          </p>
        </div>
      </header>

      {/* Live Telemetry & Charts */}
      <AdminAnalyticsOverview analytics={analytics} />
    </div>
  )
}
