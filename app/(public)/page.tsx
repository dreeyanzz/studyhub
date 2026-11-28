import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Compass,
  LayoutGrid,
  QrCode,
  Search,
  Sparkles,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { HeroSketchPattern } from './_components/hero-sketch-pattern'
import { StartupLamp } from './_components/startup-lamp'
import { TypingFocusHeadline } from './_components/typing-focus-headline'
import './discovery.css'

// D-033: illustrative study environment gallery, never inventory or interactive cards.
const environments = [
  {
    title: 'The reading room',
    kind: 'Quiet Library',
    image: 'library',
    crop: 'object-center',
    text: 'Long oak tables, natural daylight, and uninterrupted silence for deep reading.',
  },
  {
    title: 'Coffee & chapters',
    kind: 'Ambient Café',
    image: 'cafe',
    crop: 'object-center',
    text: 'Warm ambient light and espresso within reach for your next draft.',
  },
  {
    title: 'The shared desk',
    kind: 'Co-Working Studio',
    image: 'workspace',
    crop: 'object-left',
    text: 'Ergonomic desks, fast Wi-Fi, and power outlets at every seat.',
  },
] as const

const workflowCards = [
  {
    step: '01',
    title: 'Snap-Grid Seat Map',
    text: 'Hosts publish their floor plan on a 6-column snap grid, so you see open desks, standing tables, and rooms before you travel.',
  },
  {
    step: '02',
    title: 'Verified Spaces & Tags',
    text: 'Every Space is verified by an Administrator and filterable by curated Wi-Fi, power outlet, quietness, and price-tier tags.',
  },
  {
    step: '03',
    title: 'Reserve-Now Holds',
    text: 'Hold your exact seat with a sandbox reservation fee, walk in within your wait window, and check in with your booking QR.',
  },
] as const

const stageUnits = [
  { id: 'S1', state: 'open' },
  { id: 'S2', state: 'open' },
  { id: 'S3', state: 'taken' },
  { id: 'S4', state: 'selected' },
  { id: 'S5', state: 'open' },
  { id: 'S6', state: 'reserved' },
] as const

export default function Home() {
  return (
    <div className="discovery-home">
      <StartupLamp />

      {/* 1. Centered Luminous Daylight Aurora Hero + Elevated Glass Bento Product Stage */}
      <section className="aurora-hero" aria-labelledby="hero-title">
        <HeroSketchPattern />
        <div className="discovery-container aurora-hero-inner relative">
          <div className="aurora-hero-copy">
            <p className="aurora-pill">
              <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
              <span>Metro Cebu · Verified Study &amp; Co-Working Spaces</span>
            </p>

            <h1 id="hero-title" className="aurora-display">
              Find your seat.
              <br />
              <TypingFocusHeadline />
            </h1>

            <p className="aurora-lead">
              Explore verified study spaces, quiet cafés, and co-working desks. Check out
              updated seat maps and grab an open unit before you go.
            </p>

            {/* Centered Floating Frosted-Glass Search Capsule (Plain GET form, SRS §3.7.1) */}
            <form
              action="/spaces"
              method="get"
              role="search"
              aria-label="Search study Spaces"
              className="aurora-search-capsule"
            >
              <div className="aurora-search-field">
                <label htmlFor="hero-search-input" className="sr-only">
                  Search by campus, city, or Space name
                </label>
                <Search
                  className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-primary"
                  aria-hidden="true"
                />
                <input
                  id="hero-search-input"
                  name="q"
                  type="search"
                  maxLength={100}
                  placeholder="Search campus, city, or Space..."
                  className="min-h-12 w-full min-w-0 rounded-xl bg-transparent pr-3 pl-11 text-base text-foreground placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:text-sm"
                />
              </div>
              {/* cn(), so whitespace-normal replaces the base nowrap: the label wraps at 200% text (D-031). */}
              <button
                type="submit"
                className={cn(
                  buttonVariants(),
                  'h-auto min-h-12 max-w-full rounded-xl bg-gradient-to-r from-primary to-forest-mid px-6 py-2 font-semibold whitespace-normal text-white shadow-sm hover:from-primary-hover hover:to-forest-deep',
                )}
              >
                <span>Search Spaces</span>
                <ArrowRight aria-hidden="true" size={16} />
              </button>
            </form>

            <div className="aurora-quick-row justify-center">
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: 'ghost' }),
                  'h-auto min-h-12 max-w-full rounded-full px-4 py-2 font-semibold whitespace-normal text-foreground hover:bg-white/75',
                )}
              >
                Get Started <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Distinct Sculptural Pine-Emerald Architectural Stage Band with Looping Waves */}
      <section className="aurora-stage-band" aria-hidden="true">
        {/* Top layered animated green waves: transparent above so the aurora gradient flows into them */}
        <div className="pointer-events-none relative h-16 w-full overflow-hidden sm:h-24">
          <svg
            viewBox="0 0 2880 100"
            preserveAspectRatio="none"
            className="aurora-wave-track-slow absolute inset-y-0 left-0 h-full opacity-55"
          >
            <path
              d="M0,42 C240,88 480,88 720,42 C960,-4 1200,-4 1440,42 C1680,88 1920,88 2160,42 C2400,-4 2640,-4 2880,42 L2880,101 L0,101 Z"
              fill="#1b4b35"
            />
          </svg>
          <svg
            viewBox="0 0 2880 100"
            preserveAspectRatio="none"
            className="aurora-wave-track relative block h-full"
          >
            <path
              d="M0,56 C240,12 480,12 720,56 C960,100 1200,100 1440,56 C1680,12 1920,12 2160,56 C2400,100 2640,100 2880,56 L2880,101 L0,101 Z"
              fill="#133828"
            />
            <path
              d="M0,56 C240,12 480,12 720,56 C960,100 1200,100 1440,56 C1680,12 1920,12 2160,56 C2400,100 2640,100 2880,56"
              fill="none"
              stroke="rgba(231, 203, 131, 0.52)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>

        <div className="aurora-stage-surface">
          <div className="aurora-stage-inner relative space-y-6">
            <div className="mx-auto max-w-2xl space-y-2 text-center">
              <h2 className="font-heading text-2xl font-bold tracking-[-0.025em] text-white sm:text-4xl">
                Pick your exact desk before you step out.
              </h2>
              <p className="text-sm text-white/80 sm:text-base">
                Inspect real-time seat states across quiet study zones, standing desks,
                and group rooms at a glance.
              </p>
            </div>

            {/* Centerpiece Elevated Frosted-Glass Bento Product Stage (Illustrative, aria-hidden) */}
            <div className="aurora-stage">
              <div className="aurora-stage-main">
                <Image
                  src="/images/public-landing/library.webp"
                  alt=""
                  width={1600}
                  height={1067}
                  sizes="(min-width: 64rem) 56vw, 100vw"
                  loading="eager"
                />
                <div className="aurora-stage-float">
                  <span className="aurora-stage-dot" />
                  <span>Verified Space · Snap-Grid Floor Plan</span>
                </div>
              </div>

              <div className="aurora-stage-side">
                {/* Airy White-Glass Miniature Seat-Map Card */}
                <div className="aurora-stage-widget">
                  <div className="aurora-widget-top">
                    <div>
                      <p className="aurora-widget-eyebrow">Zone A · Quiet Desks</p>
                      <p className="aurora-widget-title">Seat Availability</p>
                    </div>
                    <span className="aurora-widget-pill">4 / 6 Open</span>
                  </div>

                  <div className="aurora-widget-grid">
                    {stageUnits.map((u) => (
                      <div key={u.id} className={`aurora-unit-tile is-${u.state}`}>
                        <span>{u.id}</span>
                      </div>
                    ))}
                  </div>

                  <div className="aurora-widget-foot">
                    <span>Selected: S4 · Power Outlet</span>
                    <span className="aurora-widget-mint">Ready to hold</span>
                  </div>
                </div>

                {/* Dual Ambient Photo Tiles */}
                <div className="aurora-stage-pair">
                  <div className="aurora-pair-tile">
                    <Image
                      src="/images/public-landing/cafe.webp"
                      alt=""
                      width={1600}
                      height={2387}
                      sizes="(min-width: 64rem) 18vw, 50vw"
                      loading="eager"
                    />
                    <span>Café Study</span>
                  </div>
                  <div className="aurora-pair-tile">
                    <Image
                      src="/images/public-landing/workspace.webp"
                      alt=""
                      width={1600}
                      height={1067}
                      sizes="(min-width: 64rem) 18vw, 50vw"
                      loading="eager"
                    />
                    <span>Shared Desk</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom animated green wave: transparent below so lower sage sections flow smoothly */}
        <div className="pointer-events-none relative -mt-px h-16 w-full overflow-hidden sm:h-24">
          <svg
            viewBox="0 0 2880 100"
            preserveAspectRatio="none"
            className="aurora-wave-track-bottom block h-full"
          >
            <path
              d="M0,-1 L2880,-1 L2880,44 C2640,88 2400,88 2160,44 C1920,0 1680,0 1440,44 C1200,88 960,88 720,44 C480,0 240,0 0,44 Z"
              fill="#102b20"
            />
            <path
              d="M0,44 C240,0 480,0 720,44 C960,88 1200,88 1440,44 C1680,0 1920,0 2160,44 C2400,88 2640,88 2880,44"
              fill="none"
              stroke="rgba(231, 203, 131, 0.45)"
              strokeWidth="2.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </section>

      {/* 2. Floating 3-Card Sculptural Feature Bento (#for-seekers) */}
      <section
        id="for-seekers"
        className="discovery-container aurora-pillars-wrap scroll-mt-24"
        aria-label="Key benefits"
      >
        <ol className="aurora-pillars">
          <li className="aurora-pillar-card">
            <div className="aurora-icon-orb is-emerald" aria-hidden="true">
              <Compass size={22} />
            </div>
            <h2>Find your focus</h2>
            <p>
              Search verified cafés, quiet libraries, and co-working desks around campuses
              and study hubs across Metro Cebu.
            </p>
          </li>
          <li className="aurora-pillar-card">
            <div className="aurora-icon-orb is-brass" aria-hidden="true">
              <LayoutGrid size={22} />
            </div>
            <h2>Pick your exact seat</h2>
            <p>
              Inspect Host-updated snap-grid layouts, operating hours, and curated amenity
              tags before heading out.
            </p>
          </li>
          <li className="aurora-pillar-card">
            <div className="aurora-icon-orb is-sage" aria-hidden="true">
              <QrCode size={22} />
            </div>
            <h2>Check in effortlessly</h2>
            <p>
              Hold your chosen desk with a sandbox fee and present your booking QR code or
              token at the front desk.
            </p>
          </li>
        </ol>
      </section>

      {/* 3. Light-Glass Curated Environments Gallery (D-033) */}
      <section
        className="discovery-container aurora-gallery-section"
        aria-labelledby="examples-title"
        aria-describedby="examples-note"
      >
        <div className="aurora-section-head">
          <p className="aurora-eyebrow">Environments</p>
          <h2 id="examples-title">Spaces shaped around how you study.</h2>
          <p id="examples-note" className="aurora-section-desc">
            Sample study settings to spark your day. Browse verified Spaces on the map to
            check current seat availability and hold an open unit.
          </p>
        </div>

        <ul className="aurora-gallery-grid">
          {environments.map((item) => (
            <li key={item.title} className="aurora-gallery-card">
              <div className="aurora-gallery-media">
                <Image
                  src={`/images/public-landing/${item.image}.webp`}
                  alt=""
                  width={1600}
                  height={item.image === 'cafe' ? 2387 : 1067}
                  sizes="(min-width: 64rem) 31vw, 100vw"
                  className={item.crop}
                />
              </div>
              <div className="aurora-gallery-glass">
                <span className="aurora-gallery-kind">{item.kind}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* 4. Deep Midnight Cosmos Luminous Glass Workflow (#how-it-works) */}
      <section
        id="how-it-works"
        className="aurora-cosmos-band"
        aria-labelledby="how-title"
      >
        <div className="discovery-container">
          <div className="aurora-cosmos-head">
            <p className="aurora-cosmos-eyebrow">How Worq Works</p>
            <h2 id="how-title">From map search to your reserved desk.</h2>
            <p className="aurora-cosmos-sub">
              Three transparent steps built around Host-updated occupancy and instant
              front-desk QR verification.
            </p>
          </div>

          <ol className="aurora-cosmos-grid">
            {workflowCards.map((card) => (
              <li key={card.step} className="aurora-cosmos-card">
                <span className="aurora-cosmos-step" aria-hidden="true">
                  {card.step}
                </span>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 5. Radiant Indigo-to-Midnight Host CTA Showcase (#for-hosts) */}
      <section
        id="for-hosts"
        className="discovery-container aurora-host-wrap scroll-mt-24"
        aria-labelledby="host-title"
      >
        <div className="aurora-host-banner">
          <div className="aurora-host-copy">
            <p className="aurora-host-eyebrow">For Space Hosts</p>
            <h2 id="host-title">Your Space. Their next breakthrough.</h2>
            <p className="aurora-host-desc">
              List your study hall, quiet café, or co-working floor. Build your snap-grid
              seat map once, update occupancy in one tap, and verify Seeker check-ins via
              QR.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/register?role=host"
                className={cn(
                  buttonVariants({ variant: 'brass' }),
                  'h-auto min-h-12 max-w-full rounded-xl px-7 py-2 font-bold whitespace-normal shadow-md',
                )}
              >
                Become a Host <ArrowRight aria-hidden="true" size={16} />
              </Link>
              <Link
                href="/for-hosts"
                className={cn(
                  buttonVariants({ variant: 'outline' }),
                  'h-auto min-h-12 max-w-full rounded-xl border-white/25 bg-white/10 px-6 py-2 font-semibold whitespace-normal text-white backdrop-blur hover:border-brass/60 hover:bg-white/18 hover:text-white',
                )}
              >
                For Hosts overview <ArrowUpRight aria-hidden="true" size={16} />
              </Link>
            </div>
          </div>

          <ul className="aurora-host-pills">
            <li>
              <span className="aurora-host-check" aria-hidden="true">
                <Check size={15} />
              </span>
              <div>
                <strong>Visual 6-column seat map</strong>
                <span>Arrange desks, standing tables, and rooms by zone.</span>
              </div>
            </li>
            <li>
              <span className="aurora-host-check" aria-hidden="true">
                <Check size={15} />
              </span>
              <div>
                <strong>One-tap occupancy updates</strong>
                <span>Keep walk-in and reserved seats accurate all day.</span>
              </div>
            </li>
            <li>
              <span className="aurora-host-check" aria-hidden="true">
                <Check size={15} />
              </span>
              <div>
                <strong>Instant QR &amp; token check-in</strong>
                <span>Scan Seeker passes directly from the Host check-in desk.</span>
              </div>
            </li>
          </ul>
        </div>
      </section>
    </div>
  )
}
