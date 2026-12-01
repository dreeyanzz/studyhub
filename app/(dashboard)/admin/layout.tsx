import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'

import { PortalFooter } from '@/components/portal/portal-footer'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getAdminNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'
import { AdminMobileHeader } from './_components/admin-mobile-header'
import { AdminSidebar } from './_components/admin-sidebar'

export const metadata: Metadata = {
  title: 'Space Verification',
}

/**
 * The Administration portal shell layout (STORY-15, STORY-17).
 * Renders the unified Left Sidebar on desktop and the mobile top bar on mobile/tablet,
 * providing persistent navigation, live counters, and contextual playbooks.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const displayName = profile.full_name || 'Administrator'

  // Count pending spaces for the live queue badge & fetch admin notifications
  const [{ count }, notifications] = await Promise.all([
    supabase
      .from('spaces')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending'),
    getAdminNotifications(supabase),
  ])

  const pendingCount = count ?? 0

  return (
    <div className="flex min-h-screen bg-background bg-[radial-gradient(ellipse_65%_32%_at_15%_0%,rgba(167,212,155,0.2),transparent_65%),radial-gradient(ellipse_55%_30%_at_85%_0%,rgba(231,203,131,0.16),transparent_65%)] text-foreground antialiased">
      <a
        href="#main-content"
        className="sr-only z-50 inline-flex min-h-12 min-w-12 items-center rounded-lg bg-primary px-4 font-medium text-primary-foreground outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-2 focus-visible:left-2 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        Skip to main content
      </a>
      <AdminSidebar
        displayName={displayName}
        pendingCount={pendingCount}
        notifications={notifications}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileHeader
          displayName={displayName}
          pendingCount={pendingCount}
          notifications={notifications}
        />
        <main
          id="main-content"
          tabIndex={-1}
          className="w-full flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-8"
        >
          {children}
        </main>
        <PortalFooter />
      </div>
    </div>
  )
}
