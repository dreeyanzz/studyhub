import Link from 'next/link'
import { redirect } from 'next/navigation'

import { WorqMark } from '@/components/brand/worq-mark'
import { NotificationBell } from '@/components/notifications/notification-bell'
import { getSeekerNotifications } from '@/lib/data/notifications'
import { createClient } from '@/lib/supabase/server'

import { SeekerNav } from './seeker-nav'
import { SeekerProfileDialog } from './seeker-profile-dialog'

/**
 * SeekerHeader component (STORY-04, STORY-17, D-100): Worq Kit compliant sticky
 * top navigation bar (#f8f9f3 ground, #173c2d deep pine ink, 1px hairline border,
 * 48px touch targets, equal .wrap edges) with Seeker portal links, notifications,
 * and profile menu.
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

  return (
    <header className="sticky top-0 z-40 border-b border-[#173c2d]/12 bg-[#f8f9f3]/95 px-4 text-[#173c2d] backdrop-blur-md sm:px-6 lg:px-8">
      <div className="mx-auto flex min-h-[72px] w-full max-w-[1280px] flex-wrap items-center justify-between gap-x-8 gap-y-1 py-2">
        <Link
          href="/seeker"
          aria-label="Worq home"
          className="inline-flex min-h-12 min-w-12 shrink-0 items-center gap-2 rounded-[10px] pr-2 font-heading text-[22px] leading-none font-medium tracking-[-0.02em] text-[#173c2d] transition-colors hover:text-[#215c3f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
        >
          <WorqMark className="size-7 shrink-0" />
          <span>Worq</span>
        </Link>

        <div className="order-3 w-full border-t border-[#173c2d]/10 pt-1 md:order-none md:w-auto md:flex-1 md:border-t-0 md:pt-0">
          <SeekerNav />
        </div>

        <div className="order-2 flex shrink-0 items-center gap-2.5 md:order-none">
          <NotificationBell
            items={notifications}
            portalKey="seeker"
            align="right"
            tone="light"
          />
          <SeekerProfileDialog
            profile={{
              full_name: profile.full_name,
              phone_number: profile.phone_number,
              avatar_url: avatarUrl,
            }}
            email={user.email ?? null}
            triggerLabel="Profile"
            variant="header"
          />
        </div>
      </div>
    </header>
  )
}
