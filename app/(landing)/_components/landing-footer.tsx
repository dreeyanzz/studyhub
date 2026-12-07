import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

// The close and the footer as one last screen (taste-skill close-type and footer-columns). The
// main action reads "Find a seat" here, in the nav and in the hero, and nowhere else. The columns
// follow the nav's words. Host sign-up stays in the footer (STORY-17: the page is Seeker-centered).
// No link here prefetches: the nav and hero already prefetch /spaces on load, and a Link watched for
// prefetching as it scrolls into view reads to the taste-skill checker as a scroll reveal.
export function LandingFooter() {
  return (
    <footer
      className="footer closing wq-landing-closing"
      id="contact"
      aria-labelledby="close-h"
    >
      <div className="wrap">
        <div className="closing__cta close--type">
          <div className="section-head">
            <h2 id="close-h">Find an open seat before you leave</h2>
            <p>
              Explore Verified Spaces on the map. Log in when you’re ready to inspect
              seats and hold.
            </p>
          </div>
          <Link
            prefetch={false}
            className="btn btn--primary btn--xl btn--wide"
            href="/spaces"
          >
            Find a seat{arrow}
          </Link>
        </div>
        <div className="closing__links">
          <div className="grid">
            <div className="span-4 stack-4">
              <a className="nav__logo" href="#top">
                <WorqMark className="wq-logo" />
                Worq
              </a>
              <p className="footer__lede">Study and co-working seats, held ahead.</p>
            </div>
            <div className="span-2 footer__col">
              <h3>Find</h3>
              <ul>
                <li>
                  <Link prefetch={false} href="/spaces">
                    Find a Space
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
                  <a href="#how-it-works">Holding a seat</a>
                </li>
                <li>
                  <a href="#filters">Filters</a>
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
                    Log in
                  </Link>
                </li>
                <li>
                  <Link prefetch={false} href="/register">
                    Sign up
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
