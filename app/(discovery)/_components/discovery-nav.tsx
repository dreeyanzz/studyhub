'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import {
  fetchHeaderViewer,
  type HeaderViewer,
} from '@/app/(public)/_components/site-header-nav'
import { WorqMark } from '@/components/brand/worq-mark'
import { dashboardFor } from '@/lib/auth/role-guard'
import { createClient } from '@/lib/supabase/client'

const chevron = (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
    <path
      d="M3 4.5l3 3 3-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
)

/**
 * Fixed opaque Worq header for /spaces (taste-skill nav-mega), carrying the exact
 * visual system of LandingNav while supporting signed-in Seekers, Hosts, and Admins
 * client-side so /spaces keeps ISR caching.
 */
export function DiscoveryNav() {
  // On a Space profile the directory anchors live on /spaces, and the main action is that
  // Space's seat map (#seats).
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
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <Link className="nav__logo" href="/">
          <WorqMark className="wq-logo" />
          Worq
        </Link>
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <Link className="nav__link" href="/spaces" aria-current="page">
              Find {chevron}
            </Link>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">By the room</p>
                  <Link href="/spaces?tags=noise_silent">
                    Silent study<span>No talking or calls</span>
                  </Link>
                  <Link href="/spaces?tags=wifi_fast">
                    Fast Wi-Fi<span>50+ Mbps for video calls</span>
                  </Link>
                  <Link href="/spaces?tags=outlets_all">
                    Outlets at every seat<span>Power at each desk</span>
                  </Link>
                </div>
                <div className="menu-col span-3">
                  <p className="t-label">By the clock</p>
                  <Link href="/spaces?hours=open_now">
                    Open now<span>Spaces you can walk into</span>
                  </Link>
                  <Link href="/spaces?hours=open_late">
                    Open late<span>For the evening shift</span>
                  </Link>
                  <Link href="/spaces?hours=open_24h">
                    Open 24 hours<span>Any hour of the night</span>
                  </Link>
                </div>
                <a className="menu-card span-3 start-10" href={directoryHref}>
                  <div className="panel">
                    <Image
                      className="frame__img"
                      src="/images/public-landing/library.webp"
                      alt="A reading room with long tables and lamps"
                      width={640}
                      height={360}
                      sizes="300px"
                    />
                  </div>
                  <span className="t-card">See Spaces on the map</span>
                  <span className="t-small muted">Every Verified Space near you</span>
                </a>
              </div>
            </div>
          </div>
          <div className="nav__item">
            <Link className="nav__link" href="/#how-it-works">
              How it works
            </Link>
          </div>
          <div className="nav__item">
            <Link className="nav__link" href="/for-hosts">
              Hosts
            </Link>
          </div>
          <div className="nav__item">
            <a
              className="nav__link"
              href={onDirectory ? '#host-updated' : '/spaces#host-updated'}
            >
              Host-updated
            </a>
          </div>
        </nav>
        <div className="nav__actions">
          <Link className="nav__link" href={accountHref}>
            {accountLabel}
          </Link>
          <a className="btn btn--primary" href={onDirectory ? '#directory' : '#seats'}>
            {onDirectory ? 'Inspect seats' : 'Hold a seat'}
          </a>
        </div>
        <button
          className="nav__toggle"
          type="button"
          aria-expanded="false"
          aria-label="Menu"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M2 5h14M2 13h14"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </header>
  )
}
