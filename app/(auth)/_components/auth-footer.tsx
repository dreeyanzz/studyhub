import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

/**
 * Closing section and footer for /login, /register, and /choose-role
 * (taste-skill close-type + footer-columns + liquid-type moment), matching
 * LandingFooter and DiscoveryFooter verbatim.
 */
export function AuthFooter() {
  return (
    <footer
      className="footer closing wq-auth-closing"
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
              Hold an open study seat
            </h2>
            <p>Search verified Spaces near Cebu campuses.</p>
          </div>
          <Link className="btn btn--primary btn--xl btn--wide" href="/spaces">
            Find a seat{arrow}
          </Link>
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
                    Create account
                  </Link>
                </li>
              </ul>
            </div>
          </div>
          <div className="footer__legal">
            <span>
              &copy; 2026 Worq ·{' '}
              <Link prefetch={false} href="/privacy">
                Privacy
              </Link>
              {' · '}Product names and logos are trademarks of their owners.
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}
