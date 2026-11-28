import Link from 'next/link'
import { redirect } from 'next/navigation'
import { LogOut } from 'lucide-react'

import { signOut } from '@/app/(auth)/actions'
import { WorqMark } from '@/components/brand/worq-mark'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

import { SeekerNav } from './seeker-nav'
import { SeekerProfileDialog } from './seeker-profile-dialog'

// An Administrator may open this portal too (D-032), so the badge shows the real role.
const roleLabels = { seeker: 'Seeker', host: 'Host', admin: 'Administrator' } as const

/**
 * SeekerHeader component (STORY-04, STORY-17): Deep Night Pine + Lamp Brass portal
 * top navigator matching Administrator dashboard chrome, with floating Profile access
 * and Sign out.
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
  // Sign-up always sets full_name; an account made another way may have none.
  const displayName = profile.full_name || user.email || 'Your account'

  return (
    <header className="z-40 px-3 pt-3 pb-1 sm:px-6 lg:sticky lg:top-0 lg:px-8">
      <div className="flex w-full flex-wrap items-center justify-between gap-4 rounded-2xl border border-sidebar-border bg-sidebar px-4 py-2.5 text-sidebar-foreground shadow-float">
        <div className="flex min-w-0 flex-wrap items-center gap-3">
          <Link
            href="/seeker"
            aria-label="Worq home"
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              'h-auto min-h-12 max-w-full shrink gap-2.5 rounded-xl px-2 py-1.5 font-heading text-xl font-bold tracking-[-0.03em] whitespace-normal text-white hover:bg-white/10 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar',
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-background shadow-2xs"
            >
              <WorqMark className="size-7" />
            </span>
            <span>Worq</span>
          </Link>
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/15 sm:block" />
          <SeekerNav />
        </div>

        <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5">
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2.5 rounded-xl border border-white/12 bg-white/6 px-3 py-1.5">
            <div className="relative shrink-0">
              <div
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-lg border border-brass/35 bg-brass/20 font-mono text-xs font-bold text-brass"
              >
                {displayName.charAt(0).toUpperCase()}
              </div>
              <span
                className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-sidebar bg-emerald-400"
                aria-hidden="true"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold wrap-anywhere text-white sm:text-base">
                  {displayName}
                </p>
                <Badge
                  variant="secondary"
                  className="max-w-full rounded-full bg-brass px-2.5 py-0.5 text-[10px] font-bold whitespace-normal text-brass-foreground uppercase"
                >
                  {roleLabels[profile.role]}
                </Badge>
              </div>
              <p className="text-xs text-white/75">Seeker Portal</p>
            </div>
          </div>

          <SeekerProfileDialog
            profile={{
              full_name: profile.full_name,
              phone_number: profile.phone_number,
            }}
            email={user.email ?? null}
            triggerLabel="Profile"
            variant="header"
          />

          <form action={signOut}>
            <Button
              variant="outline"
              size="default"
              type="submit"
              className="h-auto min-h-12 max-w-full shrink gap-2 rounded-xl border-white/20 bg-white/8 px-4 py-2 whitespace-normal text-white hover:border-red-400/60 hover:bg-red-500/20 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar"
            >
              <LogOut aria-hidden="true" className="size-4 shrink-0" />
              <span>Log out</span>
            </Button>
          </form>
        </div>
      </div>
    </header>
  )
}
