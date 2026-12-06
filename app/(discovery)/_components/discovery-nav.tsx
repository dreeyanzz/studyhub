'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import {
  fetchHeaderViewer,
  type HeaderViewer,
} from '@/app/(public)/_components/site-header-nav'
import { WorqFloatingNav } from '@/components/nav/worq-floating-nav'
import { dashboardFor } from '@/lib/auth/role-guard'
import { createClient } from '@/lib/supabase/client'

/**
 * Floating pill Worq header for /spaces and /spaces/[spaceId], matching LandingNav
 * while supporting signed-in Seekers, Hosts, and Admins client-side.
 */
export function DiscoveryNav() {
  const onDirectory = usePathname() === '/spaces'
  const directoryHref = onDirectory ? '#directory' : '/spaces#directory'
  const [viewer, setViewer] = useState<HeaderViewer>({ status: 'guest' })

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    async function syncViewer(supabase: ReturnType<typeof createClient>) {
      try {
        const next = await fetchHeaderViewer(supabase)
        if (active) setViewer(next)
      } catch {
        if (active) setViewer({ status: 'guest' })
      }
    }

    async function init() {
      try {
        const supabase = createClient()
        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
          if (!session) {
            if (active) setViewer({ status: 'guest' })
            return
          }
          void syncViewer(supabase)
        })
        if (!active) {
          subscription.unsubscribe()
          return
        }
        unsubscribe = () => subscription.unsubscribe()
        await syncViewer(supabase)
      } catch {
        if (active) setViewer({ status: 'guest' })
      }
    }

    void init()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const accountHref =
    viewer.status === 'confirmed'
      ? dashboardFor(viewer.role)
      : viewer.status === 'unconfirmed'
        ? '/choose-role'
        : '/login'
  const accountLabel =
    viewer.status === 'confirmed'
      ? 'Dashboard'
      : viewer.status === 'unconfirmed'
        ? 'Finish sign-up'
        : 'Sign in'

  return (
    <WorqFloatingNav
      links={[
        { label: 'Find Spaces', href: directoryHref },
        {
          label: 'Host-updated',
          href: onDirectory ? '#host-updated' : '/spaces#host-updated',
        },
        { label: 'Hosts', href: '/for-hosts' },
        { label: 'FAQ', href: '/#faq' },
      ]}
      secondaryAction={{ label: accountLabel, href: accountHref }}
      primaryAction={{
        label: onDirectory ? 'Inspect seats' : 'Hold a seat',
        href: onDirectory ? '#directory' : '#seats',
      }}
    />
  )
}
