import { redirect } from 'next/navigation'

import { PrimeTopBarViewer } from '@/components/nav/prime-top-bar-viewer'
import { SeekerTopBar } from '@/components/nav/seeker-top-bar'
import { getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'

/**
 * SeekerHeader component (STORY-04, STORY-17, D-100): Server Component wrapper
 * that loads the signed-in Seeker's profile and notifications and renders the
 * unified SeekerTopBar shared across /seeker, /spaces, /spaces/[spaceId], and
 * /seeker/reservations.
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

  return (
    <>
      <SeekerTopBar
        position="sticky"
        skipHref="#main-content"
        profile={topBarProfile}
        email={email}
        notifications={notifications}
      />
      {/* Lets /spaces open with this bar, not the visitor's bar (PrimeTopBarViewer). */}
      {profile.role === 'seeker' && (
        <PrimeTopBarViewer
          viewer={{ status: 'seeker', profile: topBarProfile, email, notifications }}
        />
      )}
    </>
  )
}
