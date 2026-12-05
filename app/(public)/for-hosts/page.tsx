import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'

import { HostDeskPreview } from './_components/host-desk-preview'
import {
  HostBuilderHeroWindow,
  HostHoldTermsCard,
  OccupancyCardMock,
  ProfileTagsCardMock,
  ProtectionPaymentMock,
  ProtectionReleaseMock,
  ProtectionWaitMock,
  SnapGridCardMock,
  VerificationProfileMock,
  VerifiedReviewsCardMock,
} from './_components/host-product-ui'

// Worq /for-hosts marketing page (STORY-17, D-100): rebuilt on the Worq taste-skill kit.
// Deal: hero centred (HostBuilderHeroWindow), nav, footer-columns + close-type (liquid-type),
// rhythm surface-pairs, buttons tonal, WorqMark, lit ground sage, pinned-chapters on
// #hold-protection. Every fact comes from the codebase (₱50 fee, 10-minute payment window,
// 15–120 minute wait window, Administrator verification before listing).
export const metadata: Metadata = {
  title: { absolute: 'Worq for Hosts: seat maps and holds for study Spaces' },
  description:
    'Turn your study or co-working Space into a snap-grid seat map with ₱50 reserve-now holds, one-tap occupancy updates, and QR check-in.',
  openGraph: {
    type: 'website',
    title: 'Worq for Hosts: seat maps and holds for study Spaces',
    description:
      'Map every unit on a snap grid, update walk-in occupancy in one tap, and verify Seeker holds with QR check-in.',
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Worq Host snap-grid seat-map builder',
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

const CAPABILITIES = [
  {
    title: 'Build a snap-grid seat map',
    body: 'Arrange seats, standing desks, and group rooms into named zones without editing code.',
    placement: 'at-corner fit wq-fh-fit',
    panel: <SnapGridCardMock />,
  },
  {
    title: 'Publish curated Space filters',
    body: 'Set opening hours, Wi-Fi speed, outlet coverage, and noise level so Seekers find the right room.',
    placement: 'at-rise fit wq-fh-fit',
    panel: <ProfileTagsCardMock />,
  },
  {
    title: 'Update seat states in one tap',
    body: 'Switch any unit between Available and Occupied and refresh your Host-updated timestamp at once.',
    placement: 'at-right fit wq-fh-fit',
    panel: <OccupancyCardMock />,
  },
  {
    title: 'Earn checked-in Seeker reviews',
    body: 'Only Seekers who completed check-in can rate quietness, Wi-Fi reliability, cleanliness, and comfort.',
    placement: 'at-rise fit wq-fh-fit wq-fh-fit--low',
    panel: <VerifiedReviewsCardMock />,
  },
] as const

const PROTECTION_STEPS = [
  {
    title: 'Lock the seat for a 10-minute payment window',
    body: 'The unit moves to Pending Payment during checkout. Unpaid holds release back to Available.',
    visual: <ProtectionPaymentMock />,
  },
  {
    title: 'Hold the seat for 15 to 120 minutes',
    body: 'Paid holds stay Reserved while the Seeker travels to your Space.',
    visual: <ProtectionWaitMock />,
  },
  {
    title: 'Scan booking tokens at the desk',
    body: 'Verify the QR code to mark Occupied. Missed wait windows reopen the unit and forfeit the fee.',
    visual: <ProtectionReleaseMock />,
  },
] as const

const ONBOARDING_STEPS = [
  [
    '01 · Create your Space',
    'Add your name, address, map pin, opening hours, and price tier.',
  ],
  [
    '02 · Build your seat map',
    'Place seats, standing desks, and rooms on the snap grid with tags.',
  ],
  ['03 · Pass Space verification', 'Reviewed by an Administrator before going public.'],
  [
    '04 · Run your front desk',
    'Toggle walk-ins in one tap and scan arriving Seekers in.',
  ],
] as const

const HOST_FAQ = [
  [
    'Do I need occupancy sensors or hardware?',
    'No. Worq runs in any phone or laptop browser at your desk.',
  ],
  [
    'What happens to a seat on a no-show?',
    'When the wait window ends, the unit reopens and the ₱50 fee is forfeited.',
  ],
  [
    'How does the ₱50 seat hold fee work?',
    'Seekers pay a ₱50 fee through Stripe to hold an open unit.',
  ],
  [
    'Why do new Spaces start as Pending?',
    'An Administrator reviews new Spaces and map-pin edits before they go public.',
  ],
] as const

export default function ForHostsPage() {
  return (
    <main id="top" className="wq-fh-page">
      <section
        className="hero hero--centred"
        data-enter
        aria-labelledby="hosts-hero-title"
      >
        <div className="wrap">
          <div className="hero-text">
            <div className="hero__c">
              <h1 id="hosts-hero-title">Host seat maps for study Spaces</h1>
              <p className="hero__lead">
                Map every unit on a snap grid, guarantee arrivals with ₱50 reserve-now
                holds, and update walk-in occupancy from any front-desk browser.
              </p>
              <div className="btn-row">
                <Link className="btn btn--primary" href="/register?role=host">
                  List your Space{arrow}
                </Link>
                <Link className="btn btn--secondary" href="/login">
                  Sign in as Host
                </Link>
              </div>
            </div>
            <HostBuilderHeroWindow />
          </div>
        </div>
      </section>

      <section className="section" id="desk-controls" aria-labelledby="desk-h">
        <div className="wrap">
          <div className="grid">
            <h2 id="desk-h" className="span-5">
              Front-desk occupancy and QR check-in
            </h2>
            <div className="span-6 stack-4 start-7">
              <p>
                Toggle any unit for walk-ins and verify booking tokens in one browser.
                Each change updates your Host-updated timestamp.
              </p>
              <Link prefetch={false} className="link" href="/spaces">
                See Verified Spaces on the map
              </Link>
            </div>
          </div>
          <HostDeskPreview />
        </div>
      </section>

      <section
        className="section g2"
        id="capabilities"
        style={{ '--hm': 2 } as CSSProperties}
        aria-labelledby="capabilities-h"
      >
        <div className="wrap">
          <div className="group">
            <div className="section-head">
              <h2 id="capabilities-h">
                Seat-map tools for daily operations.{' '}
                <span className="muted">Built for cafes and study Spaces.</span>
              </h2>
              <a className="link" href="#hold-protection">
                See how hold windows work
              </a>
            </div>
            <div className="grid">
              {CAPABILITIES.slice(0, 2).map((item) => (
                <CapabilityCard key={item.title} {...item} />
              ))}
            </div>
          </div>
          <div className="grid">
            {CAPABILITIES.slice(2).map((item) => (
              <CapabilityCard key={item.title} {...item} />
            ))}
          </div>
        </div>
      </section>

      <section
        className="section ground-surface"
        id="hold-protection"
        style={{ '--h': 2 } as CSSProperties}
        data-moment="pinned-chapters"
        aria-labelledby="protection-h"
      >
        <div className="wrap mo-pc__grid">
          <div className="mo-pc__text">
            <h2 id="protection-h">How hold windows protect seats</h2>
            <ol className="mo-pc__steps">
              {PROTECTION_STEPS.map((step) => (
                <li key={step.title} className="mo-pc__step">
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  <figure className="mo-pc__visual">{step.visual}</figure>
                </li>
              ))}
            </ol>
            <a className="link" href="#onboarding">
              See verification steps
            </a>
          </div>
          <div className="mo-pc__visuals frame" />
        </div>
      </section>

      <section
        className="section ground-surface"
        id="onboarding"
        aria-labelledby="onboarding-h"
      >
        <div className="wrap">
          <div className="grid">
            <div className="span-5 stack-5">
              <h2 id="onboarding-h">Four steps to a Verified Space</h2>
              <p className="t-lead">
                Set up your Space profile and snap-grid seat map in minutes. Every listing
                is reviewed by an Administrator before going public.
              </p>
              <ol className="wq-fh-facts">
                {ONBOARDING_STEPS.map(([step, detail]) => (
                  <li key={step}>
                    <strong>{step}</strong>
                    <span>{detail}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div className="frame frame--split frame--lit span-6 wq-fh-verify-frame start-7">
              <VerificationProfileMock />
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-h">
        <div className="wrap">
          <div className="wq-fh-faq-grid grid">
            <div className="span-5 stack-4 wq-fh-faq-side">
              <h2 id="faq-h">Questions about Host terms</h2>
              <div className="frame frame--lit wq-fh-terms-frame">
                <HostHoldTermsCard />
              </div>
            </div>
            <div className="faq span-6 start-7">
              {HOST_FAQ.map(([question, answer]) => (
                <div key={question} className="faq__item">
                  <h3>{question}</h3>
                  <p>{answer}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function CapabilityCard({
  title,
  body,
  placement,
  panel,
}: {
  title: string
  body: string
  placement: string
  panel: ReactNode
}) {
  return (
    <article className="card card--row card--open span-6">
      <h3>{title}</h3>
      <p>{body}</p>
      <div className="panel">
        <div className="stage stage--fade-b">
          <div className={placement}>{panel}</div>
        </div>
      </div>
    </article>
  )
}
