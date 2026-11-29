'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { createClient } from '@/lib/supabase/client'

/**
 * The footer's "How it works" link, for guests only. It points at a section of the
 * landing page, and `proxy.ts` sends signed-in visitors from `/` to their dashboard
 * (STORY-03 design §Route Access Matrix), so for them the link would land somewhere
 * else. The footer is part of the cached public layout, so the session is read in the
 * browser: `getSession()` is a local cookie read with no network round-trip.
 */
export function FooterHowItWorksLink({ className }: { className?: string }) {
  const [signedIn, setSignedIn] = useState(false)

  useEffect(() => {
    let active = true
    try {
      createClient()
        .auth.getSession()
        .then(({ data: { session } }) => {
          if (active) setSignedIn(session !== null)
        })
        .catch(() => {
          // Keep the guest link if the session cannot be read.
        })
    } catch {
      // Missing env vars in unit tests: keep the guest link.
    }
    return () => {
      active = false
    }
  }, [])

  return <FooterHowItWorksLinkView signedIn={signedIn} className={className} />
}

export function FooterHowItWorksLinkView({
  signedIn,
  className,
}: {
  signedIn: boolean
  className?: string
}) {
  if (signedIn) return null
  return (
    <li>
      <Link href="/#how-it-works" className={className}>
        How it works
      </Link>
    </li>
  )
}
