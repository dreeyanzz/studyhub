import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BookOpen,
  Clock,
  LayoutGrid,
  MapPin,
  PiggyBank,
  Plug,
  QrCode,
  Search,
  ShieldCheck,
  Wifi,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { HeroSketchPattern } from './_components/hero-sketch-pattern'
import { StartupLamp } from './_components/startup-lamp'
import { TypingFocusHeadline } from './_components/typing-focus-headline'
import './discovery.css'

// Campus shortcuts: each query is an alias in lib/geo/campuses.ts, so /spaces
// centers the map on that campus (STORY-08, FR-1.1).
const popularSearches = [
  { label: 'USC Talamban', q: 'usc talamban' },
  { label: 'CIT-U', q: 'cit-u' },
  { label: 'UP Cebu', q: 'up cebu' },
  { label: 'USJ-R', q: 'usjr' },
] as const

// Browse by need: real filter links into /spaces using STORY-08's query params
// (curated tag ids from the geo_and_tags migration, and the price tier enum).
const needs = [
  {
    title: 'Silent study',
    text: 'Strictly quiet rooms for reviewers, readings and exam weeks.',
    href: '/spaces?tags=noise_silent',
    icon: BookOpen,
  },
  {
    title: 'Fast Wi-Fi',
    text: '50+ Mbps for video calls, uploads and research-heavy nights.',
    href: '/spaces?tags=wifi_fast',
    icon: Wifi,
  },
  {
    title: 'Outlet at every seat',
    text: 'No hunting for a plug. Every desk has its own power outlet.',
    href: '/spaces?tags=outlets_all',
    icon: Plug,
  },
  {
    title: 'Budget-friendly',
    text: 'Spaces in the budget price tier for long study sessions.',
    href: '/spaces?price=budget',
    icon: PiggyBank,
  },
] as const

// Order follows the Seeker journey: search, pick a unit, hold and check in.
const workflowCards = [
  {
    step: '01',
    title: 'Verified Spaces & Tags',
    text: 'Search the map near your campus. Every Space is verified by an Administrator and filterable by Wi-Fi, outlets, quietness and price tier.',
    icon: MapPin,
  },
  {
    step: '02',
    title: 'Snap-Grid Seat Map',
    text: "Open a Space's floor plan to see which seats, standing desks and rooms are open before you travel.",
    icon: LayoutGrid,
  },
  {
    step: '03',
    title: 'Reserve-Now Holds',
    text: 'Hold your exact unit with a sandbox reservation fee, arrive within your wait window, and check in with your booking QR.',
    icon: QrCode,
  },
] as const

// D-033: illustrative study environment gallery, never inventory or interactive cards.
const environments = [
  {
    title: 'The reading room',
    kind: 'Quiet Library',
    image: 'library',
    height: 1067,
    text: 'Long oak tables, natural daylight, and uninterrupted silence for deep reading.',
  },
  {
    title: 'Coffee & chapters',
    kind: 'Ambient Café',
    image: 'cafe',
    height: 2387,
    text: 'Warm ambient light and espresso within reach for your next draft.',
  },
  {
    title: 'The shared desk',
    kind: 'Co-Working Studio',
    image: 'workspace',
    height: 1067,
    text: 'Ergonomic desks, fast Wi-Fi, and power outlets at every seat.',
  },
] as const

// Decorative seat map in the hero visual (aria-hidden, D-002): no live counts.
const miniUnits = [
  'open',
  'taken',
  'open',
  'open',
  'taken',
  'open',
  'taken',
  'open',
  'selected',
  'open',
  'open',
  'taken',
] as const

export default function Home() {
  return (
    <div className="discovery-home">
      <StartupLamp />

      {/* 1. Search-first hero (SRS §3.7.1: plain GET form, works before JavaScript) */}
      <section className="worq-hero" aria-labelledby="hero-title">
        <HeroSketchPattern />
        <div className="discovery-container worq-container worq-hero-grid">
          <div>
            <p className="worq-eyebrow">
              <MapPin aria-hidden="true" size={16} />
              Study spaces across Metro Cebu
            </p>
            <h1 id="hero-title" className="worq-display">
              Find your seat.
              <br />
              <TypingFocusHeadline />
            </h1>

            <p className="worq-lead">
              Search verified libraries, quiet cafés and co-working desks near your
              campus. See the seat map, pick an open unit, and hold it before you head
              out.
            </p>

            <form
              action="/spaces"
              method="get"
              role="search"
              aria-label="Search study Spaces"
              className="worq-search"
            >
              <div className="worq-search-field">
                <label htmlFor="hero-search-input" className="sr-only">
                  Search by campus, city, or Space name
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  id="hero-search-input"
                  name="q"
                  type="search"
                  maxLength={100}
                  placeholder="Campus, city, or Space name"
                  className="min-h-12 w-full min-w-0 rounded-xl bg-transparent pr-3 pl-12 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none"
                />
              </div>
              {/* cn(), so whitespace-normal replaces the base nowrap: the label wraps at 200% text (D-031). */}
              <button
                type="submit"
                className={cn(
                  buttonVariants(),
                  'h-auto min-h-12 max-w-full cursor-pointer rounded-xl px-6 py-2 font-semibold whitespace-normal hover:bg-primary-hover',
                )}
              >
                <span>Search Spaces</span>
                <ArrowRight aria-hidden="true" size={16} />
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-medium text-muted-foreground">
                Popular:
              </span>
              {popularSearches.map((item) => (
                <Link
                  key={item.q}
                  href={`/spaces?q=${encodeURIComponent(item.q)}`}
                  className="worq-chip"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/register"
                className="inline-flex items-center gap-1.5 rounded-lg font-semibold text-primary underline-offset-4 hover:underline"
              >
                Get Started <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
              <span className="text-sm text-muted-foreground">
                Free to sign up. Fees run in sandbox mode.
              </span>
            </div>
          </div>

          {/* Decorative product preview: illustrative only, never live inventory (D-002, D-033). */}
          <div className="worq-visual" aria-hidden="true">
            <div className="worq-visual-photo">
              <Image
                src="/images/public-landing/workspace.webp"
                alt=""
                width={1600}
                height={1067}
                sizes="(min-width: 64rem) 44vw, 100vw"
                className="object-left"
                priority
              />
            </div>

            <div className="worq-float worq-float-hold">
              <span className="worq-icon size-9 rounded-xl">
                <BadgeCheck size={18} />
              </span>
              <span>
                Verified Space
                <span className="block text-xs font-medium text-muted-foreground">
                  Snap-grid floor plan
                </span>
              </span>
            </div>

            <div className="worq-float worq-float-map">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Quiet zone
                  </p>
                  <p className="font-heading text-base font-semibold text-foreground">
                    Pick your seat
                  </p>
                </div>
                <QrCode className="text-primary" size={22} />
              </div>
              <div className="worq-mini-grid">
                {miniUnits.map((state, index) => (
                  <span key={index} className={`worq-unit is-${state}`} />
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Clock size={14} className="text-primary" />
                Hold it, then walk in
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Trust strip */}
      <section className="discovery-container worq-container" aria-label="Why Worq">
        <ul className="worq-trust">
          <li className="flex items-start gap-3">
            <span className="worq-icon" aria-hidden="true">
              <ShieldCheck size={20} />
            </span>
            <div>
              <p className="font-semibold text-foreground">Verified by Administrators</p>
              <p className="text-sm text-muted-foreground">
                Every Space is checked before it appears on the map.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="worq-icon" aria-hidden="true">
              <LayoutGrid size={20} />
            </span>
            <div>
              <p className="font-semibold text-foreground">The exact seat, not a guess</p>
              <p className="text-sm text-muted-foreground">
                Hosts keep their seat maps current so you know before you go.
              </p>
            </div>
          </li>
          <li className="flex items-start gap-3">
            <span className="worq-icon" aria-hidden="true">
              <QrCode size={20} />
            </span>
            <div>
              <p className="font-semibold text-foreground">Check in with a QR</p>
              <p className="text-sm text-muted-foreground">
                Show your booking QR at the front desk. No real money moves.
              </p>
            </div>
          </li>
        </ul>
      </section>

      {/* 3. Browse by need (#for-seekers) */}
      <section
        id="for-seekers"
        className="discovery-container worq-container worq-section scroll-mt-24"
        aria-labelledby="needs-title"
      >
        <div className="worq-section-head">
          <p className="worq-eyebrow">Browse by need</p>
          <h2 id="needs-title">Start from how you like to study.</h2>
          <p>Jump straight to the map with a filter already on.</p>
        </div>

        <ul className="worq-needs">
          {needs.map((need) => (
            <li key={need.href}>
              <Link href={need.href} className="worq-need">
                <span className="worq-icon" aria-hidden="true">
                  <need.icon size={20} />
                </span>
                <h3>{need.title}</h3>
                <p>{need.text}</p>
                <span className="worq-need-go">
                  Show Spaces <ArrowRight aria-hidden="true" size={16} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. How it works */}
      <section
        id="how-it-works"
        className="worq-steps-band scroll-mt-24"
        aria-labelledby="how-title"
      >
        <div className="discovery-container worq-container worq-section">
          <div className="worq-section-head">
            <p className="worq-eyebrow">How Worq works</p>
            <h2 id="how-title">From map search to your reserved desk.</h2>
            <p>Three steps, and you walk in knowing your seat is waiting.</p>
          </div>

          <ol className="worq-steps">
            {workflowCards.map((card) => (
              <li key={card.step} className="worq-step">
                <div className="worq-step-top">
                  <span className="worq-icon" aria-hidden="true">
                    <card.icon size={20} />
                  </span>
                  <span className="worq-step-num" aria-hidden="true">
                    {card.step}
                  </span>
                </div>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Illustrative environments bento (D-033) */}
      <section
        className="discovery-container worq-container worq-section"
        aria-labelledby="examples-title"
        aria-describedby="examples-note"
      >
        <div className="worq-section-head">
          <p className="worq-eyebrow">Environments</p>
          <h2 id="examples-title">Spaces shaped around how you study.</h2>
          <p id="examples-note">
            Illustrative study settings, not live listings. Browse verified Spaces on the
            map to see current seat availability.
          </p>
        </div>

        <ul className="worq-bento">
          {environments.map((item) => (
            <li key={item.title} className="worq-env">
              <Image
                src={`/images/public-landing/${item.image}.webp`}
                alt=""
                width={1600}
                height={item.height}
                sizes="(min-width: 56rem) 50vw, 100vw"
              />
              <div className="worq-env-copy">
                <span className="worq-env-kind">{item.kind}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 6. Closing call to action */}
      <section className="discovery-container worq-container" aria-labelledby="cta-title">
        <div className="worq-cta">
          <h2 id="cta-title">Your next study session starts on the map.</h2>
          <p>Find a verified Space near campus and hold an open seat in minutes.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/spaces"
              className={cn(
                buttonVariants({ variant: 'brass' }),
                'h-auto min-h-12 max-w-full rounded-xl px-7 py-2 font-bold whitespace-normal shadow-md',
              )}
            >
              Explore Spaces <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link
              href="/register"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-auto min-h-12 max-w-full rounded-xl border-white/30 bg-white/10 px-6 py-2 font-semibold whitespace-normal text-white hover:border-brass/70 hover:bg-white/15 hover:text-white',
              )}
            >
              Create a free account <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
