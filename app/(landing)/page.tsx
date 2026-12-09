import type { Metadata } from 'next'
import type { CSSProperties, ReactNode } from 'react'
import Link from 'next/link'

import {
  HeroParallaxPhoto,
  HeroStageMotion,
  LandingScrollProgress,
  ScrollReveal,
  ScrollShowcaseFrame,
} from './_components/landing-motion'
import {
  HoldReceipt,
  HostBuilder,
  HoursPanel,
  RadiusPanel,
  ReviewPanel,
  SeatMapWindow,
  SpacesAppFrame,
  StepArrive,
  StepPay,
  StepPick,
  TagsPanel,
} from './_components/product-ui'

// The Seeker-centered landing page (STORY-17, FR-1.1), rebuilt on the taste-skill system.
// Deal: hero split (one window), nav-mega, footer-columns, close-type, rhythm surface-pairs,
// buttons tonal, the Worq mark, lit ground sage, palette from the Worq brand (globals.css),
// moment pinned-chapters on #how-it-works. Every fact on the page comes from the code:
// ₱50 fee and 10-minute payment window (reservation_settings, D-049), 15 to 120-minute wait
// window (WAIT_WINDOW_MINUTES, D-067), the no-show rule (GLOSSARY), one active hold per Seeker,
// and one review per checked-in visit (D-087). Links below the hero do not prefetch: the nav and hero
// prefetch /spaces on load, and a Link watched as it scrolls into view reads to the checker as a reveal.
export const metadata: Metadata = {
  title: { absolute: 'Worq: study and co-working seats you can hold' },
  description:
    'Find a study or co-working Space on a Host-updated seat map and hold an exact desk for a ₱50 reservation fee.',
  openGraph: {
    type: 'website',
    title: 'Worq: study and co-working seats you can hold',
    description: 'Pick an open desk on the Host’s seat map and hold it before you leave.',
    // The hero's first screen, shot at 1440 x 900 by the taste-skill's shoot script.
    images: [
      {
        url: '/images/public-landing/share.jpg',
        width: 1440,
        height: 900,
        alt: 'Kapihan Study Hall’s seat map in Worq',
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

const FILTERS = [
  {
    title: 'Finds study seats near your campus',
    body: 'Set a radius from 0.5 to 50 km around a campus or where you stand.',
    panel: <RadiusPanel />,
  },
  {
    title: 'Filters seats by opening hours',
    body: 'Keep only Spaces open now, open late or open 24 hours.',
    panel: <HoursPanel />,
  },
  {
    title: 'Matches seats on noise, Wi-Fi and outlets',
    body: 'Silent study, 50+ Mbps Wi-Fi, an outlet at every seat.',
    panel: <TagsPanel />,
  },
  {
    title: 'Collects one review per checked-in hold',
    body: 'Only a Seeker who checked in can review, so ratings come from people who sat there.',
    panel: <ReviewPanel />,
  },
]

const STEPS = [
  {
    title: 'Pick a unit on the seat map',
    body: 'Tap an Available seat, standing desk or room.',
    visual: <StepPick />,
  },
  {
    title: 'Pay within 10 minutes',
    body: 'The unit shows Pending Payment until the ₱50 fee clears.',
    visual: <StepPay />,
  },
  {
    title: 'Arrive before your hold’s wait window ends',
    body: 'Choose 15 to 120 minutes. Miss it and the unit goes back on the map; the fee is forfeited.',
    visual: <StepArrive />,
  },
]

const QUESTIONS = [
  ['What does a hold cost?', '₱50, paid by card when you hold the unit.'],
  [
    'How long is a hold’s payment window?',
    '10 minutes. Unpaid, the unit goes back to Available.',
  ],
  [
    'What if I miss my hold’s wait window?',
    'The unit is released and the fee is forfeited.',
  ],
  ['Can I hold two seats at once?', 'No. One active hold per Seeker.'],
  ['Who verifies each study Space?', 'An Administrator, before it shows on the map.'],
]

export default function Home() {
  return (
    <main id="top" tabIndex={-1} className="wq-landing-ambient">
      <LandingScrollProgress />
      <section
        className="hero hero--split wq-lp-hero"
        data-enter
        aria-labelledby="hero-h"
      >
        <HeroParallaxPhoto />
        <div className="wq-lp-hero__veil" aria-hidden="true" />
        <div className="wrap">
          <div className="hero-text hero__grid wq-hero-centered grid">
            <ScrollReveal className="hero__text span-5" y={18}>
              <h1 id="hero-h" className="wq-lp-h1">
                Your exact study desk,{' '}
                <span className="wq-lp-h1__accent">held before you leave.</span>
              </h1>

              <p className="hero__lead wq-lp-lead">
                Skip the café seat-hunt. See live Host-updated floor plans across Cebu,
                pick your exact desk or quiet room, and hold your spot in seconds.
              </p>

              <div className="btn-row">
                <Link className="btn btn--primary wq-lp-cta" href="/spaces">
                  Find a seat{arrow}
                </Link>
                <a className="btn btn--secondary" href="#how-it-works">
                  See how holds work
                </a>
              </div>
            </ScrollReveal>

            <HeroStageMotion
              className="hero__media span-6 wq-hero-media wq-lp-stage start-7"
              floatTicket={
                <>
                  <div className="ly-float__row">
                    <span className="ly-live">S7 on hold</span>
                    <span>Pending Payment</span>
                  </div>
                  <div className="ly-float__title">Pay within 09:42 to keep it</div>
                </>
              }
            >
              <SeatMapWindow />
            </HeroStageMotion>
          </div>
        </div>
      </section>

      <section className="section" id="spaces" aria-labelledby="spaces-h">
        <div className="wrap">
          <div className="grid">
            <ScrollReveal className="span-5">
              <h2 id="spaces-h">Spaces near you, each with its seat map</h2>
            </ScrollReveal>
            <ScrollReveal className="span-6 stack-4 start-7" delay={0.08}>
              <p>
                Search Verified Spaces by campus or address, then log in to open a Space
                and see which units are Available, Pending Payment, Reserved or Occupied.
              </p>
              <Link prefetch={false} className="link" href="/spaces">
                Search Spaces near you
              </Link>
            </ScrollReveal>
          </div>
          <ScrollShowcaseFrame>
            <SpacesAppFrame />
          </ScrollShowcaseFrame>
        </div>
      </section>

      <section
        className="section g2"
        id="filters"
        style={{ '--hm': 2 } as CSSProperties}
        aria-labelledby="filters-h"
      >
        <div className="wrap">
          <div className="group">
            <ScrollReveal className="section-head">
              <h2 id="filters-h">
                Filters for the way you study.{' '}
                <span className="muted">Narrow the map before you leave.</span>
              </h2>
              <Link prefetch={false} className="link" href="/spaces">
                Search Spaces with these filters
              </Link>
            </ScrollReveal>
            <div className="grid">
              {FILTERS.slice(0, 2).map((filter, idx) => (
                <FilterCard key={filter.title} delay={idx * 0.08} {...filter} />
              ))}
            </div>
          </div>
          <div className="grid">
            {FILTERS.slice(2).map((filter, idx) => (
              <FilterCard key={filter.title} delay={idx * 0.08} {...filter} />
            ))}
          </div>
        </div>
      </section>

      <section
        className="section ground-surface"
        id="how-it-works"
        style={{ '--h': 2 } as CSSProperties}
        data-moment="pinned-chapters"
        aria-labelledby="how-h"
      >
        <div className="wrap mo-pc__grid">
          <div className="mo-pc__text">
            <h2 id="how-h">How a hold works, in three steps</h2>
            <ol className="mo-pc__steps">
              {STEPS.map((step) => (
                <li key={step.title} className="mo-pc__step">
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                  <figure className="mo-pc__visual">{step.visual}</figure>
                </li>
              ))}
            </ol>
            <a className="link" href="#faq">
              Read the hold questions
            </a>
          </div>
          <div className="mo-pc__visuals frame" />
        </div>
      </section>

      <section className="section ground-surface" id="hosts" aria-labelledby="hosts-h">
        <div className="wrap">
          <div className="grid">
            <ScrollReveal className="span-5 stack-5">
              <h2 id="hosts-h">Seat maps that Hosts keep current</h2>
              <p className="t-lead">
                Hosts lay out units on a snap grid and mark walk-ins Occupied in one tap.
                Seekers see each change with the time it was made.
              </p>
              <ul className="wq-facts">
                <li>Snap-grid layout builder</li>
                <li>Occupancy overrides from the desk</li>
                <li>QR check-in at arrival</li>
              </ul>
              <Link prefetch={false} className="link" href="/for-hosts">
                See Worq for Hosts
              </Link>
            </ScrollReveal>
            <ScrollShowcaseFrame className="frame frame--split frame--lit span-6 wq-builder-frame start-7">
              <HostBuilder />
            </ScrollShowcaseFrame>
          </div>
        </div>
      </section>

      <section className="section" id="faq" aria-labelledby="faq-h">
        <div className="wrap">
          <div className="wq-faq-grid grid">
            <ScrollReveal className="span-5 stack-4 wq-faq-side">
              <h2 id="faq-h">Questions about holds and fees</h2>
              <div className="frame frame--lit wq-receipt-frame">
                <HoldReceipt />
              </div>
            </ScrollReveal>
            <div className="faq wq-lp-faq span-6 start-7">
              {QUESTIONS.map(([question, answer], idx) => (
                <ScrollReveal key={question} delay={idx * 0.05} y={14}>
                  <details className="faq__item wq-lp-faq__item" open={idx === 0}>
                    <summary className="wq-lp-faq__q">
                      <h3>{question}</h3>
                      <span className="wq-lp-faq__chev" aria-hidden="true">
                        +
                      </span>
                    </summary>
                    <p className="wq-lp-faq__a">{answer}</p>
                  </details>
                </ScrollReveal>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

function FilterCard({
  title,
  body,
  panel,
  delay = 0,
}: {
  title: string
  body: string
  panel: ReactNode
  delay?: number
}) {
  return (
    <ScrollReveal className="span-6" delay={delay}>
      <article className="card card--row card--open wq-lp-card">
        <h3>{title}</h3>
        <p>{body}</p>
        <div className="panel">
          <div className="stage stage--fade-b">
            <div className="at-rise fit wq-fit">{panel}</div>
          </div>
        </div>
      </article>
    </ScrollReveal>
  )
}
