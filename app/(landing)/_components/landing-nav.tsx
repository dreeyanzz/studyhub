import Image from 'next/image'
import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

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

// The landing page's bar (taste-skill nav-mega): fixed, opaque, on the page's .wrap. "Find" opens
// the curated filters a Seeker uses most (STORY-08); the kit's system.js adds the phone sheet.
// Signed-in visitors never see it: proxy.ts sends them from / to their portal (STORY-03).
export function LandingNav() {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <a className="nav__logo" href="#top">
          <WorqMark className="wq-logo" />
          Worq
        </a>
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <Link className="nav__link" href="/spaces">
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
                <Link className="menu-card span-3 start-10" href="/spaces">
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
                </Link>
              </div>
            </div>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#how-it-works">
              How it works
            </a>
          </div>
          <div className="nav__item">
            <Link className="nav__link" href="/for-hosts">
              Hosts
            </Link>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#faq">
              Questions
            </a>
          </div>
        </nav>
        <div className="nav__actions">
          <Link className="nav__link" href="/login">
            Sign in
          </Link>
          <Link className="btn btn--primary" href="/spaces">
            Find a seat
          </Link>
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
