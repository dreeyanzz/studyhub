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
 * Closing section and directory footer for /for-hosts and /privacy (STORY-17, D-100),
 * matching LandingFooter, DiscoveryFooter, and AuthFooter with liquid-type moment
 * and closing-CTA flex protection.
 */
export function PublicFooter() {
  const pathname = usePathname()
  const onForHosts = pathname === '/for-hosts'

  return (
    <footer
      className="footer closing wq-pub-closing"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2
              id="close-h"
              className="mo-lt__type"
              data-moment="liquid-type"
              data-moment-opts='{"strength": 0.9}'
            >
              {onForHosts ? 'Put your Space on the map' : 'Hold an open study seat'}
            </h2>
            <p>
              {onForHosts
                ? 'Build your snap-grid seat map from any front-desk browser.'
                : 'Browse every Verified Space without an account.'}
            </p>
          </div>
          {onForHosts ? (
            <Link
              prefetch={false}
              className="btn btn--primary btn--xl btn--wide"
              href="/register?role=host"
            >
              List your Space{arrow}
            </Link>
          ) : (
            <Link
              prefetch={false}
              className="btn btn--primary btn--xl btn--wide"
              href="/spaces"
            >
              Find a seat{arrow}
            </Link>
          )}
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
                  <Link prefetch={false} href="/spaces">
                    All Spaces
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/spaces?tags=noise_silent">
                    Silent study
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/spaces?hours=open_now">
                    Open now
                  </Link>
                </li>
              </ul>
            </div>
            <div className="span-2 footer__col">
              <h3>How it works</h3>
              <ul>
                <li>
                  <Link prefetch={false} href="/#how-it-works">
                    Holding a unit
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/#faq">
                    Questions
                  </Link>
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
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
