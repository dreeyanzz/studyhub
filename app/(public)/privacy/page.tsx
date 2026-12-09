import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Link from 'next/link'

// Worq /privacy legal page (STORY-21, STORY-17, D-100): rebuilt on the Worq taste-skill kit
// with an editorial document layout preserving all existing policy statements verbatim.
export const metadata: Metadata = {
  title: { absolute: 'Worq: privacy policy for Seekers and Hosts' },
  description:
    'How Worq collects, uses, and protects account, Google sign-in, and reservation data for study and co-working Spaces.',
  openGraph: {
    type: 'website',
    title: 'Worq: privacy policy for Seekers and Hosts',
    description:
      'How Worq handles account profiles, Google sign-in scopes, Supabase Row-Level Security, and Stripe reservation fees.',
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Worq Privacy Policy',
      },
    ],
  },
  twitter: { card: 'summary_large_image' },
  other: {
    'page-type': 'software',
    'site-kind': 'software',
    'theme-color': '#f8f9f3',
  },
}

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

const SUMMARY_ROWS = [
  ['Account profile', 'Email, display name, role, optional phone'],
  ['Google OAuth scopes', 'openid, email, profile only'],
  ['Database protection', 'Supabase Postgres with Row-Level Security'],
  ['Reservation fees', 'Processed by Stripe; card details never stored'],
  ['Host map lookup', 'OpenStreetMap Nominatim when Host clicks Find on map'],
] as const

const SCOPE_ROWS = [
  ['Requested scopes', 'openid · email · profile'],
  ['Not requested', 'Gmail · Contacts · Calendar · Drive'],
  ['Access boundary', 'Row-Level Security in Supabase Postgres'],
  ['Payment processor', 'Stripe (no card numbers stored)'],
] as const

const POLICY_NAV = [
  ['#collects', '1. What Worq collects'],
  ['#google-scope', '2. Google sign-in scope'],
  ['#protection', '3. How your data is used and protected'],
  ['#policy-contact', '4. Contact'],
] as const

export default function PrivacyPage() {
  return (
    <main id="top" className="wq-pr-page">
      <section
        className="hero hero--split wq-pr-hero"
        data-enter
        aria-labelledby="privacy-h"
      >
        <div className="wrap">
          <div className="hero-text hero__grid wq-pr-hero-grid grid">
            <div className="hero__text span-5">
              <h1 id="privacy-h">Worq Privacy Policy</h1>
              <p className="hero__lead">
                Last updated November 24, 2026. How Worq handles account, Google sign-in,
                and reservation data for Seekers and Hosts.
              </p>
              <div className="btn-row">
                <Link className="btn btn--primary" href="/spaces">
                  Find a seat{arrow}
                </Link>
                <Link className="btn btn--secondary" href="/">
                  See Worq home
                </Link>
              </div>
            </div>

            <div className="hero__media span-6 wq-pr-hero-media start-7" data-visual="">
              <div
                className="ui ui-panel wq-pr-summary"
                data-ui="window"
                role="img"
                aria-label="Summary of Worq privacy practices: collects email, display name, role, and optional phone; requests only openid, email, and profile scopes for Google sign-in; stores records in Supabase Postgres with Row-Level Security; processes reservation fees via Stripe without storing card details."
              >
                <span className="ui-win__bar">
                  <span className="ui-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="ui-win__crumb">
                    Worq <i>/</i> <b>Data handling summary</b>
                  </span>
                  <span className="ui-spacer" />
                </span>
                <span className="wq-pr-summary__body">
                  <span className="wq-pr-summary__head">
                    <span className="wq-pr-summary__title">
                      Privacy &amp; Data Protection
                    </span>
                    <span className="ui-chip ui-chip--accent">Updated Nov 24, 2026</span>
                  </span>
                  <span className="wq-fh-rows">
                    {SUMMARY_ROWS.map(([label, detail]) => (
                      <span key={label} className="wq-fh-row">
                        <span>{label}</span>
                        <b>{detail}</b>
                      </span>
                    ))}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section
        className="section wq-pr-doc"
        id="policy"
        style={{ '--hm': 2 } as CSSProperties}
        aria-labelledby="policy-h"
      >
        <div className="wrap">
          <div className="wq-pr-doc-grid grid">
            <div className="span-5 wq-pr-rail">
              <h2 id="policy-h">Policy clauses</h2>
              <p>
                Account fields, Google sign-in scopes, Postgres safeguards, and deletion
                contact in one document.
              </p>
              <nav aria-label="Privacy Policy sections" className="wq-pr-toc">
                {POLICY_NAV.map(([href, label]) => (
                  <a key={href} href={href} className="link">
                    {label}
                  </a>
                ))}
              </nav>
              <div className="frame frame--lit wq-pr-scope-frame" data-visual="">
                <div
                  className="ui ui-panel wq-fh-mini wq-pr-scope-card"
                  role="img"
                  aria-label="Worq OAuth and storage boundary summary: requests openid, email, and profile only; never requests Gmail, Contacts, Calendar, or Drive; enforces Row-Level Security in Supabase Postgres and processes fees via Stripe."
                >
                  <span className="wq-fh-mini__label">
                    <span>Data boundaries</span>
                    <span className="ui-chip ui-chip--accent">Minimal scope</span>
                  </span>
                  <span className="wq-fh-rows">
                    {SCOPE_ROWS.map(([label, value]) => (
                      <span key={label} className="wq-fh-row">
                        <span>{label}</span>
                        <b>{value}</b>
                      </span>
                    ))}
                  </span>
                </div>
              </div>
            </div>

            <article className="span-6 wq-pr-clauses start-7">
              <section id="collects" className="wq-pr-clause">
                <h3>1. What Worq collects</h3>
                <p>
                  Worq is a study and co-working seat discovery and reserve-now web
                  application. When you create an account using email and password or{' '}
                  <strong>Continue with Google</strong>, we collect only your email
                  address, display name, and the account role you choose (Seeker or Host).
                  You may optionally add a phone number in your profile.
                </p>
              </section>

              <section id="google-scope" className="wq-pr-clause">
                <h3>2. Google sign-in scope</h3>
                <p>
                  When you sign in with Google, Worq requests only standard basic profile
                  scopes (<code className="wq-pr-code">openid</code>,{' '}
                  <code className="wq-pr-code">email</code>, and{' '}
                  <code className="wq-pr-code">profile</code>) through Supabase Auth to
                  verify your identity and pre-fill your display name. Worq never requests
                  access to your Gmail messages, contacts, calendar, or Google Drive
                  files.
                </p>
              </section>

              <section id="protection" className="wq-pr-clause">
                <h3>3. How your data is used and protected</h3>
                <p>
                  Your account profile, Space listings, seat holds, check-ins, and reviews
                  are stored in Supabase Postgres protected by Row-Level Security so only
                  you (and platform Administrators where moderation requires it) can
                  access private account records. Reservation fees are processed by
                  Stripe; Worq never sees or stores your card details. When a Host clicks{' '}
                  <strong>Find on map</strong> or places a map pin to look up a Space
                  address, that Space address or coordinate is sent to OpenStreetMap
                  Nominatim to resolve the location.
                </p>
              </section>

              <section id="policy-contact" className="wq-pr-clause">
                <h3>4. Contact</h3>
                <p>
                  Questions or account deletion requests can be sent to the Worq team by
                  email:
                </p>
                <div className="wq-pr-contact-links">
                  <a href="mailto:worq.team.ph@gmail.com" className="link">
                    worq.team.ph@gmail.com
                  </a>
                  <Link prefetch={false} href="/spaces" className="link">
                    Find Verified Spaces
                  </Link>
                </div>
              </section>
            </article>
          </div>
        </div>
      </section>
    </main>
  )
}
