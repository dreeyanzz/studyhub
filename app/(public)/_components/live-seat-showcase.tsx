'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  CheckCircle2,
  PlugZap,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wifi,
} from 'lucide-react'

import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ShowcaseSeat {
  id: string
  state: 'open' | 'taken' | 'reserved'
  perk: string
}

interface SpaceArchetype {
  id: 'library' | 'studio' | 'cafe'
  tab: string
  name: string
  location: string
  image: string
  openCount: string
  freshness: string
  fee: string
  tags: string[]
  defaultSeat: string
  seats: ShowcaseSeat[]
}

const ARCHETYPES: SpaceArchetype[] = [
  {
    id: 'library',
    tab: 'Quiet Library',
    name: 'Acacia Reading Hall',
    location: 'Cebu City · Near USC Main',
    image: '/images/public-landing/library.webp',
    openCount: '8 / 12 Open',
    freshness: 'Updated 2m ago',
    fee: '₱40',
    tags: ['Silent Zone', '200 Mbps Wi-Fi', 'Power Outlets'],
    defaultSeat: 'A4',
    seats: [
      { id: 'A1', state: 'open', perk: 'Window Daylight' },
      { id: 'A2', state: 'taken', perk: 'Occupied' },
      { id: 'A3', state: 'open', perk: 'Desk Lamp + Outlet' },
      { id: 'A4', state: 'open', perk: 'Corner Quiet Desk' },
      { id: 'A5', state: 'reserved', perk: 'Held · 15m' },
      { id: 'A6', state: 'open', perk: 'Power Outlet' },
      { id: 'B1', state: 'taken', perk: 'Occupied' },
      { id: 'B2', state: 'open', perk: 'Reading Lamp' },
      { id: 'B3', state: 'open', perk: 'Oak Table' },
      { id: 'B4', state: 'taken', perk: 'Occupied' },
      { id: 'B5', state: 'open', perk: 'Power Outlet' },
      { id: 'B6', state: 'open', perk: 'Quiet Booth' },
    ],
  },
  {
    id: 'studio',
    tab: 'Co-Working Studio',
    name: 'Kalmado Workloft',
    location: 'Cebu IT Park · Lahug',
    image: '/images/public-landing/workspace.webp',
    openCount: '7 / 12 Open',
    freshness: 'Updated just now',
    fee: '₱60',
    tags: ['300 Mbps Fiber', 'Ergonomic Chairs', '24/7 Access'],
    defaultSeat: 'B2',
    seats: [
      { id: 'A1', state: 'taken', perk: 'Occupied' },
      { id: 'A2', state: 'open', perk: 'Standing Desk' },
      { id: 'A3', state: 'open', perk: 'Dual Outlet' },
      { id: 'A4', state: 'reserved', perk: 'Held · 10m' },
      { id: 'A5', state: 'open', perk: 'Ergonomic Pod' },
      { id: 'A6', state: 'taken', perk: 'Occupied' },
      { id: 'B1', state: 'open', perk: 'Monitor Ready' },
      { id: 'B2', state: 'open', perk: 'Focus Desk + Outlet' },
      { id: 'B3', state: 'taken', perk: 'Occupied' },
      { id: 'B4', state: 'open', perk: 'Shared Table' },
      { id: 'B5', state: 'open', perk: 'Acoustic Nook' },
      { id: 'B6', state: 'taken', perk: 'Occupied' },
    ],
  },
  {
    id: 'cafe',
    tab: 'Ambient Café',
    name: 'Talisay Brew & Study',
    location: 'Banilad · Near Talamban',
    image: '/images/public-landing/cafe.webp',
    openCount: '6 / 12 Open',
    freshness: 'Updated 5m ago',
    fee: '₱50',
    tags: ['Warm Lighting', 'Power at Wall', 'Espresso Bar'],
    defaultSeat: 'A3',
    seats: [
      { id: 'A1', state: 'open', perk: 'Bar Window' },
      { id: 'A2', state: 'taken', perk: 'Occupied' },
      { id: 'A3', state: 'open', perk: 'Booth + Outlet' },
      { id: 'A4', state: 'taken', perk: 'Occupied' },
      { id: 'A5', state: 'open', perk: 'Warm Lamp' },
      { id: 'A6', state: 'reserved', perk: 'Held · 20m' },
      { id: 'B1', state: 'taken', perk: 'Occupied' },
      { id: 'B2', state: 'open', perk: 'Corner Nook' },
      { id: 'B3', state: 'open', perk: 'Patio Table' },
      { id: 'B4', state: 'taken', perk: 'Occupied' },
      { id: 'B5', state: 'taken', perk: 'Occupied' },
      { id: 'B6', state: 'open', perk: 'Power Bench' },
    ],
  },
]

/**
 * Interactive Hero Product Showcase (STORY-17):
 * Lets visitors switch between verified Space archetypes, click open seats
 * on a 6-column snap grid, and preview the live Worq Booking QR pass.
 */
export function LiveSeatShowcase() {
  const [spaceId, setSpaceId] = useState<SpaceArchetype['id']>('library')
  const [selectedSeatId, setSelectedSeatId] = useState('A4')
  const prefersReducedMotion = useReducedMotion()

  const activeSpace = ARCHETYPES.find((a) => a.id === spaceId) ?? ARCHETYPES[0]!
  const activeSeat =
    activeSpace.seats.find((s) => s.id === selectedSeatId) ??
    activeSpace.seats.find((s) => s.id === activeSpace.defaultSeat) ??
    activeSpace.seats[0]!

  const handleSpaceChange = (next: SpaceArchetype) => {
    setSpaceId(next.id)
    setSelectedSeatId(next.defaultSeat)
  }

  return (
    <div className="wow-showcase-shell">
      {/* Top Bar: Space Archetype Switcher + Live Freshness Badge */}
      <div className="wow-showcase-topbar">
        <div
          role="tablist"
          aria-label="Preview verified Worq Space types"
          className="flex flex-wrap items-center gap-1 rounded-full bg-surface-subtle/90 p-1"
        >
          {ARCHETYPES.map((item) => {
            const active = item.id === spaceId
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSpaceChange(item)}
                className={cn(
                  'min-h-10 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:bg-white hover:text-foreground',
                )}
              >
                {item.tab}
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-semibold text-accent-foreground">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span>Admin Verified</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 font-medium text-muted-foreground">
            <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>{activeSpace.freshness}</span>
          </span>
        </div>
      </div>

      {/* Main 3-Column Bento Stage: Space Photo | 6-Col Snap Grid | Live QR Pass */}
      <div className="wow-showcase-grid">
        {/* Left: Space Photo + Tags */}
        <div className="wow-showcase-photo-card">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeSpace.id}
              initial={prefersReducedMotion ? false : { opacity: 0.4, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0.4 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <Image
                src={activeSpace.image}
                alt=""
                fill
                sizes="(min-width: 64rem) 28vw, 100vw"
                className="object-cover object-center"
                loading="eager"
              />
            </motion.div>
          </AnimatePresence>
          <div className="wow-showcase-photo-scrim" aria-hidden="true" />
          <div className="relative z-10 mt-auto space-y-2 p-4 text-white">
            <p className="text-[11px] font-semibold tracking-wider text-brass uppercase">
              {activeSpace.location}
            </p>
            <h2 className="font-heading text-xl font-bold tracking-tight text-white">
              {activeSpace.name}
            </h2>
            <ul className="flex flex-wrap gap-1.5 pt-0.5">
              {activeSpace.tags.map((tag) => (
                <li
                  key={tag}
                  className="rounded-full border border-white/20 bg-black/35 px-2.5 py-0.5 text-[11px] font-medium text-white/90 backdrop-blur-sm"
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Center: Interactive 6-Column Snap-Grid Seat Map */}
        <div className="wow-showcase-map-card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold tracking-wider text-primary uppercase">
                6-Column Snap Grid
              </p>
              <p className="font-heading text-base font-bold text-foreground">
                Click an open seat to preview
              </p>
            </div>
            <span className="rounded-full bg-accent px-3 py-1 font-mono text-xs font-bold text-accent-foreground">
              {activeSpace.openCount}
            </span>
          </div>

          <div
            role="group"
            aria-label={`Sample seat map for ${activeSpace.name}`}
            className="grid grid-cols-6 gap-2"
          >
            {activeSpace.seats.map((seat) => {
              const isSelected = seat.id === activeSeat.id
              const isOpen = seat.state === 'open'
              return (
                <button
                  key={seat.id}
                  type="button"
                  disabled={!isOpen}
                  aria-pressed={isSelected}
                  aria-label={`Seat ${seat.id}, ${seat.state === 'open' ? seat.perk : seat.state}`}
                  onClick={() => isOpen && setSelectedSeatId(seat.id)}
                  className={cn(
                    'flex aspect-square min-h-10 items-center justify-center rounded-xl border font-mono text-xs font-bold transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                    isSelected
                      ? 'scale-[1.04] border-primary bg-primary text-primary-foreground shadow-md'
                      : isOpen
                        ? 'cursor-pointer border-[#b5d6b0] bg-[#edf6ea] text-forest-mid hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-xs'
                        : seat.state === 'reserved'
                          ? 'cursor-not-allowed border-[#dfc585] bg-[#faf3de] text-[#6b4e16] opacity-85'
                          : 'cursor-not-allowed border-border bg-muted text-muted-foreground opacity-65',
                  )}
                >
                  {seat.id}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-[#b5d6b0] bg-[#edf6ea]" />
              Open
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-primary" />
              Selected
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-[#dfc585] bg-[#faf3de]" />
              Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm border border-border bg-muted" />
              Taken
            </span>
          </div>
        </div>

        {/* Right: Floating Deep-Pine Booking QR Pass Preview */}
        <div className="wow-showcase-pass-card">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-brass uppercase">
              <Sparkles className="size-3.5" aria-hidden="true" />
              <span>Instant Hold Pass</span>
            </span>
            <span className="rounded-full bg-white/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              Sandbox {activeSpace.fee}
            </span>
          </div>

          <div aria-live="polite" className="my-auto space-y-3 py-2">
            <div className="flex items-center gap-3">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brass font-mono text-base font-bold text-brass-foreground shadow-sm">
                {activeSeat.id}
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-bold text-white">
                  Seat {activeSeat.id} · {activeSeat.perk}
                </p>
                <p className="flex items-center gap-2 text-xs text-white/75">
                  <Wifi className="size-3.5 text-brass" aria-hidden="true" />
                  <PlugZap className="size-3.5 text-brass" aria-hidden="true" />
                  <span>Ready to hold now</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-white/12 bg-white/8 p-3">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-forest-deep">
                <QrCode className="size-7" aria-hidden="true" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="flex items-center gap-1 font-semibold text-white">
                  <CheckCircle2 className="size-3.5 text-brass" aria-hidden="true" />
                  <span>Front-desk QR ready</span>
                </p>
                <p className="text-white/70">Walk in within your wait window</p>
              </div>
            </div>
          </div>

          <Link
            href="/spaces"
            className={cn(
              buttonVariants({ variant: 'brass' }),
              'h-auto min-h-11 w-full rounded-xl px-4 py-2 text-xs font-bold whitespace-normal shadow-md',
            )}
          >
            Find &amp; hold a real seat <ArrowRight aria-hidden="true" size={14} />
          </Link>
        </div>
      </div>
    </div>
  )
}
