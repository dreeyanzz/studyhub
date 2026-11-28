import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Compass } from 'lucide-react'

import { DiscoveryShell } from '@/app/(public)/spaces/_components/discovery-shell'
import { dashboardFor } from '@/lib/auth/role-guard'
import { getDiscoverySpaces } from '@/lib/data/spaces'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = {
  title: 'Discovery Map · Administrator Console',
}

/**
 * In-portal Discovery Map view for Administrators (STORY-17):
 * Keeps the Administrator sidebar pinned on the left while rendering the live
 * Metro Cebu Discovery Map & Space list on the right.
 */
export default async function AdminDiscoveryMapPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?returnUrl=%2Fadmin%2Fmap')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile || profile.role !== 'admin') {
    redirect(profile ? dashboardFor(profile.role) : '/login')
  }

  const spaces = await getDiscoverySpaces(supabase)

  return (
    <div className="space-y-6 wrap-anywhere">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/80 pb-5">
        <div className="min-w-0 space-y-1.5">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
            <Compass className="size-3.5 shrink-0" aria-hidden="true" />
            <span>Administrator Shortcut · Live Map</span>
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-[-0.03em] wrap-anywhere text-foreground sm:text-4xl">
            Discovery Map
          </h1>
        </div>
        <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
          Inspect live verified Spaces on the Metro Cebu map without leaving the
          Administrator Console.
        </p>
      </header>

      <DiscoveryShell spaces={spaces} />
    </div>
  )
}
