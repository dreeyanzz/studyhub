import { redirect } from 'next/navigation'

import { PrimeTopBarViewer } from '@/components/nav/prime-top-bar-viewer'
import { getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'

/**
 * SeekerHeader component (STORY-04, STORY-17, D-100): Server Component guard
 * that verifies the signed-in Seeker's session, loads their profile and
 * notifications from Supabase, and primes the persistent SeekerTopBar rendered
 * in the root layout (shared across /seeker, /seeker/reservations, /spaces,
 * and /spaces/[spaceId]).
 */
export async function SeekerHeader() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  // proxy.ts already sends visitors who are not signed in to /login; this is a backstop.
  if (!user) redirect('/login?returnUrl=%2Fseeker')

  // The name comes from the user's own profiles row, which the profile form edits
  // (STORY-04 design §1), never from user_metadata.
  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone_number, role')
    .eq('id', user.id)
    .maybeSingle()
  if (!profile) redirect('/login')
  const avatarUrl =
    typeof user.user_metadata?.avatar_url === 'string' &&
    user.user_metadata.avatar_url.length > 0
      ? user.user_metadata.avatar_url
      : null
  const notifications = await getSeekerNotifications(supabase)

  const topBarProfile = {
    full_name: profile.full_name,
    phone_number: profile.phone_number,
    avatar_url: avatarUrl,
  }
  const email = user.email ?? null

  if (profile.role !== 'seeker') {
    return null
  }

  return (
    <PrimeTopBarViewer
      viewer={{ status: 'seeker', profile: topBarProfile, email, notifications }}
    />
  )
}
