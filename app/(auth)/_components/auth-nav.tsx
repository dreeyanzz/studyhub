'use client'

import Link from 'next/link'

import { WorqMark } from '@/components/brand/worq-mark'

/**
 * Fixed opaque Worq header for /login, /register, and /choose-role (taste-skill nav),
 * carrying the exact visual system of LandingNav and DiscoveryNav.
 */
export function AuthNav() {
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <Link className="nav__logo" href="/">
          <WorqMark className="wq-logo" />
          Worq
        </Link>
        <nav className="nav__links" aria-label="Main">
          <div className="nav__item">
            <Link className="nav__link" href="/spaces">
              Spaces
            </Link>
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
        </nav>
        <div className="nav__actions">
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
