import './admin.css'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { redirect } from 'next/navigation'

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
    <div className="wq-ad-shell flex min-h-screen antialiased">
      <a
        href="#main-content"
        className="sr-only z-50 inline-flex min-h-[48px] min-w-[48px] items-center rounded-[10px] bg-[#215c3f] px-5 font-medium text-[#f8f9f3] outline-none focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:ring-3 focus-visible:ring-[#215c3f] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f9f3]"
      >
        Skip to main content
      </a>
      <AdminSidebar pendingCount={pendingCount} notifications={notifications} />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminMobileHeader pendingCount={pendingCount} notifications={notifications} />
        <main
          id="main-content"
          tabIndex={-1}
          className="wq-ad-main w-full flex-1 px-4 py-6 outline-none sm:px-6 sm:py-8 lg:px-10 lg:py-9"
        >
          <div className="wq-ad-wrap">{children}</div>
        </main>
      </div>
    </div>
  )
}
