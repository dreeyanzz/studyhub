import type { Metadata } from 'next'
import { ArrowRight, CheckCircle2, ChevronDown, Plus, QrCode } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'

import { HeroSeatMapCard } from './_components/hero-seat-map-card'
import { HeroTypewriterHeadline } from './_components/hero-typewriter-headline'
import {
  InteractiveFilterBento,
  InteractiveHostDesk,
} from './_components/interactive-sections'
import { LampScrollStage } from './_components/lamp-scroll-stage'
import { SpacesShowcase } from './_components/spaces-showcase'

export const metadata: Metadata = {
  title: { absolute: 'Worq: study and co-working seats you can hold' },
  description:
    'Find a study or co-working Space on a Host-updated seat map and hold an exact desk for a ₱50 reservation fee.',
  openGraph: {
    type: 'website',
    title: 'Worq: study and co-working seats you can hold',
    description: 'Pick an open desk on the Host’s seat map and hold it before you leave.',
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
] as const

export default function Home() {
  return (
    <main
      id="top"
      className="overflow-x-hidden bg-[var(--l-bg,#f8f9f3)] text-[var(--l-ink,#173c2d)] transition-colors duration-300"
    >
      {/* Section 1: Atmospheric Hero (White Gradient in Light Mode / Deep Pine in Dark Mode) + Study Lamp Seat Map */}
      <section
        aria-labelledby="hero-h"
        className="relative overflow-x-clip bg-[var(--l-bg,#ffffff)] pt-24 pb-10 text-[var(--l-hero-ink,#173c2d)] transition-colors duration-300 sm:pt-24 sm:pb-10 lg:pt-24 lg:pb-10"
      >
        <Image
          src="/images/public-landing/hero-study-hall.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-all duration-300"
          style={{
            backgroundImage:
              'var(--l-hero-bg, linear-gradient(105deg, rgba(255,255,255,0.92) 0%, rgba(248,249,243,0.82) 48%, rgba(248,249,243,0.68) 100%))',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_75%_25%,rgba(33,92,63,0.10),transparent_70%),radial-gradient(ellipse_45%_40%_at_18%_85%,rgba(231,203,131,0.16),transparent_65%)]"
        />

        <div className="relative mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 space-y-6 lg:col-span-6">
              <HeroTypewriterHeadline />

              <p className="max-w-lg text-base leading-relaxed text-[var(--l-hero-muted,#4a5b4e)] sm:text-lg">
                See live Host-updated seat maps before you leave. Pick your exact desk,
                hold it ahead, and walk right in.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/spaces"
                  className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[var(--l-hero-cta-bg,#215c3f)] px-6 py-3 font-heading text-sm font-bold text-[var(--l-hero-cta-ink,#f8f9f3)] shadow-lg shadow-black/15 transition-opacity hover:opacity-92 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--l-hero-accent,#215c3f)]"
                >
                  Find a seat
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-12 items-center rounded-full border border-[var(--l-hero-pill-border,rgba(23,60,45,0.18))] bg-[var(--l-hero-pill-bg,rgba(255,255,255,0.92))] px-5 py-3 font-heading text-sm font-semibold text-[var(--l-hero-ink,#173c2d)] backdrop-blur-md transition-opacity hover:opacity-85"
                >
                  See how holds work
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <HeroSeatMapCard />
            </div>
          </div>

          <div className="mt-5 flex flex-col items-center">
            <span
              aria-hidden="true"
              className="h-5 w-px bg-gradient-to-b from-[#e7cb83] via-[#e7cb83]/60 to-transparent"
            />
            <a
              href="#spaces"
              className="inline-flex min-h-12 items-center gap-1.5 rounded-full border border-[var(--l-hero-pill-border,rgba(23,60,45,0.18))] bg-[var(--l-hero-pill-bg,rgba(255,255,255,0.92))] px-4 py-2 font-heading text-xs font-medium text-[var(--l-hero-ink,#173c2d)] backdrop-blur-sm transition-opacity hover:opacity-85"
            >
              <span>See Spaces near you</span>
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      {/* Section 2: Spaces Near You Interactive Showcase (illuminated by the Study Lamp scroll beam) */}
      <section
        id="spaces"
        aria-labelledby="spaces-h"
        className="relative overflow-hidden border-b border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-section-spaces,#ffffff)] bg-[radial-gradient(ellipse_55%_45%_at_12%_18%,rgba(33,92,63,0.07),transparent_70%),radial-gradient(ellipse_50%_45%_at_88%_82%,rgba(231,203,131,0.12),transparent_70%)] py-16 transition-colors duration-300 lg:py-24"
      >
        <LampScrollStage>
          <div className="mx-auto w-full max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h2
                  id="spaces-h"
                  className="font-heading text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-[var(--l-ink,#173c2d)] sm:text-4xl"
                >
                  Spaces near you,{' '}
                  <span className="text-[var(--l-accent,#215c3f)]">
                    each with its seat map
                  </span>
                </h2>
              </div>
              <div className="space-y-3 lg:col-span-6">
                <p className="text-base leading-relaxed text-[var(--l-muted,#536356)]">
                  Search by campus or address, then open a Space to see which units are
                  Available, Pending Payment, Reserved or Occupied.
                </p>
                <Link
                  prefetch={false}
                  href="/spaces"
                  className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-[var(--l-accent,#215c3f)] underline-offset-4 hover:underline"
                >
                  Search Spaces near you
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <SpacesShowcase />
          </div>
        </LampScrollStage>
      </section>

      {/* Section 3: Asymmetric Feature Bento Grid */}
      <section
        id="filters"
        aria-labelledby="filters-h"
        className="relative overflow-hidden py-16 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(123,209,155,0.08)_1px,transparent_1px)] [background-size:26px_26px]"
        />
        <div className="relative mx-auto w-full max-w-7xl space-y-10 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2
              id="filters-h"
              className="max-w-xl font-heading text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-[var(--l-ink,#173c2d)] sm:text-4xl"
            >
              Filters for the way you study.{' '}
              <span className="font-semibold text-[var(--l-muted,#536356)]">
                Narrow the map before you leave.
              </span>
            </h2>
            <Link
              prefetch={false}
              href="/spaces"
              className="inline-flex min-h-12 items-center gap-1.5 text-sm font-semibold text-[var(--l-accent,#215c3f)] underline-offset-4 hover:underline"
            >
              Search Spaces with these filters
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <InteractiveFilterBento />
        </div>
      </section>

      {/* Section 4: Vertical 3-Step Hold Timeline */}
      <section
        id="how-it-works"
        aria-labelledby="how-h"
        className="border-y border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-section-how,rgba(229,237,220,0.7))] py-16 transition-colors duration-300 lg:py-24"
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="space-y-4 lg:col-span-5">
            <h2
              id="how-h"
              className="font-heading text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-[var(--l-ink,#173c2d)] sm:text-4xl"
            >
              How a hold works,{' '}
              <span className="text-[var(--l-accent,#215c3f)]">in three steps</span>
            </h2>
            <p className="text-base leading-relaxed text-[var(--l-muted,#536356)]">
              Pick your desk, lock it in with a ₱50 fee, and check in with your QR pass.
            </p>
            <a
              href="#faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--l-accent,#215c3f)] underline-offset-4 hover:underline"
            >
              Read the hold questions
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          </div>

          <ol className="relative space-y-6 before:absolute before:top-4 before:bottom-4 before:left-5 before:w-0.5 before:bg-[var(--l-accent,#215c3f)]/30 lg:col-span-7">
            <li className="relative pl-14">
              <span className="absolute top-1 left-0 inline-flex size-10 items-center justify-center rounded-none border-2 border-[var(--l-surface,#e5eddc)] bg-[var(--l-accent,#215c3f)] font-mono text-sm font-bold text-[var(--l-accent-ink,#f8f9f3)]">
                1
              </span>
              <div className="rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-5 shadow-sm">
                <h3 className="font-heading text-lg font-bold text-[var(--l-ink,#173c2d)]">
                  Pick a unit on the seat map
                </h3>
                <p className="mt-1 text-sm text-[var(--l-muted,#536356)]">
                  Tap an Available seat, standing desk or room.
                </p>
              </div>
            </li>

            <li className="relative pl-14">
              <span className="absolute top-1 left-0 inline-flex size-10 items-center justify-center rounded-none border-2 border-[var(--l-surface,#e5eddc)] bg-[var(--l-accent,#215c3f)] font-mono text-sm font-bold text-[var(--l-accent-ink,#f8f9f3)]">
                2
              </span>
              <div className="rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-5 shadow-sm">
                <h3 className="font-heading text-lg font-bold text-[var(--l-ink,#173c2d)]">
                  Pay within 10 minutes
                </h3>
                <p className="mt-1 text-sm text-[var(--l-muted,#536356)]">
                  The unit shows Pending Payment until the ₱50 fee clears.
                </p>
              </div>
            </li>

            <li className="relative pl-14">
              <span className="absolute top-1 left-0 inline-flex size-10 items-center justify-center rounded-none border-2 border-[var(--l-surface,#e5eddc)] bg-[#e7cb83] font-mono text-sm font-bold text-[#173c2d]">
                3
              </span>
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-5 shadow-sm">
                <div className="max-w-md space-y-1">
                  <h3 className="font-heading text-lg font-bold text-[var(--l-ink,#173c2d)]">
                    Arrive before your hold’s wait window ends
                  </h3>
                  <p className="text-sm text-[var(--l-muted,#536356)]">
                    Choose 15 to 120 minutes. Miss it and the unit goes back on the map;
                    the fee is forfeited.
                  </p>
                </div>
                <QrCode
                  className="size-8 shrink-0 text-[var(--l-accent,#215c3f)]"
                  aria-hidden="true"
                />
              </div>
            </li>
          </ol>
        </div>
      </section>

      {/* Section 5: Deep-Pine Host Studio Band with Diagonal Stripes */}
      <section
        id="hosts"
        aria-labelledby="hosts-h"
        className="relative overflow-hidden bg-[#102b20] py-16 text-[#f8f9f3] lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 h-[420px] w-[420px] rotate-12 opacity-15"
          style={{
            backgroundImage:
              'repeating-linear-gradient(135deg, #215c3f 0 18px, #e7cb83 18px 26px, transparent 26px 44px)',
          }}
        />
        <div className="relative mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="space-y-6 lg:col-span-5">
            <h2
              id="hosts-h"
              className="font-heading text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-balance text-white sm:text-4xl"
            >
              Seat maps that Hosts <span className="text-[#e7cb83]">keep current</span>
            </h2>
            <p className="text-base leading-relaxed text-white/80">
              Hosts lay out units on a snap grid and mark walk-ins Occupied in one tap.
              Seekers see each change with the time it was made.
            </p>
            <ul className="space-y-3 text-sm text-white/90">
              <li className="flex items-center gap-2.5 border-t border-white/15 pt-3">
                <CheckCircle2 className="size-4 text-[#e7cb83]" aria-hidden="true" />
                Snap-grid layout builder
              </li>
              <li className="flex items-center gap-2.5 border-t border-white/15 pt-3">
                <CheckCircle2 className="size-4 text-[#e7cb83]" aria-hidden="true" />
                Occupancy overrides from the desk
              </li>
              <li className="flex items-center gap-2.5 border-t border-white/15 pt-3">
                <CheckCircle2 className="size-4 text-[#e7cb83]" aria-hidden="true" />
                QR check-in at arrival
              </li>
            </ul>
            <div>
              <Link
                prefetch={false}
                href="/for-hosts"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e7cb83] px-6 py-3 font-heading text-sm font-bold text-[#173c2d] shadow-md transition-colors hover:bg-[#f0d797]"
              >
                See Worq for Hosts
              </Link>
            </div>
          </div>

          <InteractiveHostDesk />
        </div>
      </section>

      {/* Section 6: Unified FAQ Card + Hold Receipt */}
      <section
        id="faq"
        aria-labelledby="faq-h"
        className="bg-[var(--l-section-faq,#ffffff)] bg-[radial-gradient(ellipse_50%_45%_at_85%_15%,rgba(231,203,131,0.14),transparent_70%),radial-gradient(ellipse_45%_45%_at_15%_85%,rgba(33,92,63,0.08),transparent_70%)] py-16 transition-colors duration-300 lg:py-24"
      >
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="space-y-6 lg:col-span-5">
            <h2
              id="faq-h"
              className="font-heading text-3xl leading-[1.08] font-extrabold tracking-[-0.03em] text-[var(--l-ink,#173c2d)] sm:text-4xl"
            >
              Questions about holds and fees
            </h2>

            <div className="rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-bg,#f8f9f3)] p-6">
              <div className="flex items-center justify-between border-b border-[var(--l-border,rgba(23,60,45,0.1))] pb-3 text-xs">
                <span className="font-mono font-semibold text-[var(--l-muted,#536356)] uppercase">
                  Hold receipt
                </span>
                <span className="rounded-none bg-[#dfe9f3] px-2.5 py-0.5 font-semibold text-[#1f3a54]">
                  Reserved
                </span>
              </div>
              <p className="mt-4 font-heading text-lg font-bold text-[var(--l-ink,#173c2d)]">
                S6 · Kapihan Study Hall
              </p>
              <dl className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between border-b border-[var(--l-border,rgba(23,60,45,0.1))] pb-2">
                  <dt className="text-[var(--l-muted,#536356)]">Reservation fee</dt>
                  <dd className="font-semibold text-[var(--l-ink,#173c2d)] tabular-nums">
                    ₱50.00 · card
                  </dd>
                </div>
                <div className="flex justify-between border-b border-[var(--l-border,rgba(23,60,45,0.1))] pb-2">
                  <dt className="text-[var(--l-muted,#536356)]">Payment window</dt>
                  <dd className="font-semibold text-[var(--l-ink,#173c2d)] tabular-nums">
                    10 min
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[var(--l-muted,#536356)]">Wait window</dt>
                  <dd className="font-semibold text-[var(--l-ink,#173c2d)] tabular-nums">
                    30 min
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="divide-y divide-[var(--l-border,rgba(23,60,45,0.12))] rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-bg,#f8f9f3)] px-6 py-2 lg:col-span-7">
            {QUESTIONS.map(([question, answer], idx) => (
              <details key={question} className="group py-4" open={idx === 0}>
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-heading text-lg font-semibold text-[var(--l-ink,#173c2d)]">
                  <span>{question}</span>
                  <Plus
                    className="size-5 shrink-0 text-[var(--l-muted,#536356)] transition-transform duration-200 group-open:rotate-45"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 pr-8 text-sm leading-relaxed text-[var(--l-muted,#536356)]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </main>
  )
}
