import { redirect } from 'next/navigation'

import { HostTopBar } from '@/components/nav/host-top-bar'
import { getHostNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'

// Only Hosts reach this portal (D-099); the badge still reads the role from profiles.
const roleLabels = { seeker: 'Seeker', host: 'Host', admin: 'Administrator' } as const

/**
 * The Host portal header (STORY-05 design §3.5, STORY-17):
 * Server-rendered wrapper around HostTopBar with profile, role, and live Host notifications.
 */
export async function HostHeader() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // proxy.ts already sends visitors who are not signed in to /login; this is a backstop.
  if (!user) redirect('/login?returnUrl=%2Fhost')

  // The name and role come from the user's own profiles row, never from
  // user_metadata, which a user can rewrite (STORY-03 design §2).
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('id', user.id)
    .maybeSingle()
  // Without their own row there is no identity to trust (design §4.2).
  if (!profile) redirect('/login')
  // Sign-up always sets full_name; an account made another way may have none.
  const displayName = profile.full_name || 'Host portal'
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null
  const notifications = await getHostNotifications(supabase, user.id)

  return (
    <HostTopBar
      displayName={displayName}
      email={user.email ?? null}
      roleLabel={roleLabels[profile.role]}
      avatarUrl={avatarUrl}
      notifications={notifications}
      position="sticky"
    />
  )
}
