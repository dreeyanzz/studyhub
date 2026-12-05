'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { WorqMark } from '@/components/brand/worq-mark'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

/**
 * Closing section and directory footer for /spaces (taste-skill close-type + footer-columns),
 * matching LandingFooter verbatim in layout, proportions, and Worq visual system.
 */
export function DiscoveryFooter() {
  // On a Space profile the close holds a unit on that Space's own seat map (#seats).
  const onDirectory = usePathname() === '/spaces'
  const directoryHref = onDirectory ? '#directory' : '/spaces#directory'
  return (
    <footer
      className="footer closing wq-discovery-closing"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">Hold an open study seat</h2>
            <p>
              {onDirectory
                ? 'Browse every verified Space without an account.'
                : 'Pick an Available unit and hold it before you travel.'}
            </p>
          </div>
          <a
            className="btn btn--primary btn--xl btn--wide"
            href={onDirectory ? '#directory' : '#seats'}
          >
            {onDirectory ? 'Inspect seats' : 'Hold a seat'}
            {arrow}
          </a>
        </div>
        <div className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <Link className="nav__logo" href="/">
                <WorqMark className="wq-logo" />
                Worq
              </Link>
              <p className="footer__lede">Study and co-working seats, held ahead.</p>
            </div>
            <div className="span-2 footer__col">
              <h3>Find</h3>
              <ul>
                <li>
                  <a href={directoryHref}>All Spaces</a>
                </li>
                <li>
                  <Link prefetch={false} href="/spaces?tags=noise_silent">
                    Silent study
                  </Link>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>How it works</h3>
              {/* No link to /#how-it-works: / sends a signed-in visitor to their dashboard, so it
                  would not reach the section (e2e/smoke.spec.ts). */}
              <ul>
                <li>
                  <a href={onDirectory ? '#host-updated' : '/spaces#host-updated'}>
                    Host-updated maps
                  </a>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Hosts</h3>
              <ul>
                <li>
                  <Link prefetch={false} href="/for-hosts">
                    For Hosts
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/register?role=host">
                    Become a Host
                  </Link>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>Account</h3>
              <ul>
                <li>
                  <Link prefetch={false} href="/login">
                    Sign in
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/register">
                    Create an account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>
              &copy; 2026 Worq &nbsp;{' '}
              <Link prefetch={false} href="/privacy">
                Privacy
              </Link>
              {' · '}Map: OpenStreetMap
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
