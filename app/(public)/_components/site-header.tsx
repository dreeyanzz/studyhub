import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { SiteHeaderNav } from './site-header-nav'

// Public header stays cookie-free so /spaces keeps ISR caching (STORY-08), while
// SiteHeaderNav checks the Supabase session on the client to show Dashboard,
// role badge, and Log out for signed-in visitors instead of Log in / Sign up.
// An outline, not only the button's box-shadow ring: the shadow fades in over the
// button's 200 ms transition, so a fast Tab shows no ring at first (D-031, D-093).
const headerFocus =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid'

export function SiteHeader() {
  return (
    <header className="z-40 px-2.5 pt-2 pb-1 sm:sticky sm:top-0 sm:px-6 sm:pt-3 lg:px-8">
      <div className="flex w-full flex-wrap items-center justify-between gap-1.5 rounded-2xl border border-white/90 bg-white/82 px-2.5 py-1.5 shadow-float backdrop-blur-xl sm:gap-2 sm:px-4 sm:py-2">
        <Link
          href="/"
          className={cn(
            buttonVariants({ variant: 'ghost' }),
            headerFocus,
            'h-auto min-h-12 gap-2 rounded-xl px-2 py-1.5 font-heading text-xl font-bold tracking-[-0.03em] whitespace-normal text-foreground hover:bg-surface-subtle sm:gap-2.5 sm:py-2 sm:text-2xl',
          )}
        >
          <WorqMark className="size-8 shrink-0" />
          Worq
        </Link>

        <SiteHeaderNav />
      </div>
    </header>
  )
}
