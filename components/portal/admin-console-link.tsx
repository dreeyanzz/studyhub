import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * "Admin Console", in the Seeker and Host portal headers when an Administrator opens
 * them (D-032, #481), so they get back to /admin in one click instead of going through
 * /spaces. The headers render it only for `profile.role === 'admin'`.
 */
export function AdminConsoleLink() {
  return (
    <Link
      href="/admin"
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'h-auto min-h-12 max-w-full min-w-12 shrink gap-2 rounded-xl border-white/20 bg-white/8 px-3.5 py-2 text-sm font-semibold whitespace-normal text-white hover:border-brass/70 hover:bg-white/15 hover:text-white focus-visible:border-brass focus-visible:ring-brass focus-visible:ring-offset-sidebar',
      )}
    >
      <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-brass" />
      Admin Console
    </Link>
  )
}
