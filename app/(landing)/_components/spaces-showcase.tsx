'use client'

import { ArrowRight, MapPin } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

interface ShowcaseHub {
  name: string
  area: string
  open: string
  seats: string
  available: number
  total: number
  tags: string[]
  image: string
  imageAlt: string
  highlight: string
}

const DEFAULT_HUB: ShowcaseHub = {
  name: 'Kapihan Study Hall',
  area: 'Lahug · 0.4 km',
  open: 'Open until 23:00',
  seats: '5 of 8 open',
  available: 5,
  total: 8,
  tags: ['Silent Study', '50+ Mbps', 'Outlets'],
  image: '/images/public-landing/library.webp',
  imageAlt: 'Rows of study desks inside Kapihan Study Hall',
  highlight: 'Window desks and silent booths · Host-updated 4 min ago',
}

const FEATURED_HUBS: ShowcaseHub[] = [
  DEFAULT_HUB,
  {
    name: 'Lamp & Desk',
    area: 'IT Park · 0.9 km',
    open: 'Open 24 hours',
    seats: '12 of 24 open',
    available: 12,
    total: 24,
    tags: ['24 Hours', '100+ Mbps', 'Ergonomic'],
    image: '/images/public-landing/library.webp',
    imageAlt: '24-hour co-working desks inside Lamp & Desk',
    highlight: 'Ergonomic chairs and dual-band fiber · Open overnight',
  },
  {
    name: 'Quiet Room South',
    area: 'Urgello · 1.2 km',
    open: 'Open until 02:00',
    seats: '6 of 14 open',
    available: 6,
    total: 14,
    tags: ['Silent Study', 'Outlets', 'Budget'],
    image: '/images/public-landing/library.webp',
    imageAlt: 'Individual study carrels inside Quiet Room South',
    highlight: 'Strict quiet zone near campus · Outlets at every seat',
  },
]

export function SpacesShowcase() {
  const [activeName, setActiveName] = useState<string>(DEFAULT_HUB.name)
  const activeHub = FEATURED_HUBS.find((hub) => hub.name === activeName) ?? DEFAULT_HUB

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-none border border-[var(--l-border,rgba(23,60,45,0.14))] bg-[var(--l-bg,#f8f9f3)] shadow-xl shadow-black/10 lg:grid-cols-12">
      <div
        className="min-w-0 divide-y divide-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-card,#ffffff)] lg:col-span-5"
        role="tablist"
        aria-label="Featured study Spaces"
      >
        {FEATURED_HUBS.map((hub) => {
          const isActive = hub.name === activeHub.name
          return (
            <button
              key={hub.name}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveName(hub.name)}
              className={`flex w-full cursor-pointer flex-col gap-2.5 p-5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--l-accent,#215c3f)] ${
                isActive
                  ? 'border-l-4 border-l-[var(--l-accent,#215c3f)] bg-[var(--l-surface,#e5eddc)]/55'
                  : 'hover:bg-[var(--l-bg,#f8f9f3)]'
              }`}
            >
              <div className="flex w-full flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-heading text-base font-bold text-[var(--l-ink,#173c2d)]">
                    {hub.name}
                  </h3>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--l-muted,#536356)] tabular-nums">
                    <MapPin
                      className="size-3.5 text-[var(--l-accent,#215c3f)]"
                      aria-hidden="true"
                    />
                    <span>{hub.area}</span>
                  </p>
                </div>
                <span
                  className={`rounded-none px-2.5 py-1 text-xs font-semibold tabular-nums ${
                    isActive
                      ? 'bg-[var(--l-accent,#215c3f)] text-[var(--l-accent-ink,#f8f9f3)]'
                      : 'bg-[var(--l-surface,#e5eddc)] text-[var(--l-ink,#173c2d)]'
                  }`}
                >
                  {hub.seats}
                </span>
              </div>

              <div className="flex w-full flex-wrap items-center gap-1.5">
                {hub.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-bg,#f8f9f3)] px-2 py-0.5 text-[11px] font-medium text-[var(--l-muted,#536356)]"
                  >
                    {tag}
                  </span>
                ))}
                <span className="ml-auto text-xs font-medium text-[var(--l-accent,#215c3f)]">
                  {hub.open}
                </span>
              </div>
            </button>
          )
        })}
      </div>

      <div className="relative flex flex-col justify-between gap-4 bg-[radial-gradient(ellipse_80%_70%_at_80%_15%,rgba(33,92,63,0.16),transparent_70%)] p-6 lg:col-span-7">
        <div className="overflow-hidden rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] shadow-sm">
          <Image
            src={activeHub.image}
            alt={activeHub.imageAlt}
            width={1200}
            height={675}
            sizes="(min-width: 64rem) 50vw, 100vw"
            className="aspect-[16/9] w-full object-cover"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-card,#ffffff)] px-4 py-3.5 shadow-2xs">
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-2 text-sm">
              <span
                className="size-2.5 shrink-0 rounded-full bg-[var(--l-accent,#215c3f)]"
                aria-hidden="true"
              />
              <span className="font-heading font-bold text-[var(--l-ink,#173c2d)]">
                {activeHub.name}
              </span>
            </div>
            <p className="text-xs text-[var(--l-muted,#536356)]">{activeHub.highlight}</p>
          </div>
          <Link
            prefetch={false}
            href="/spaces"
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--l-accent,#215c3f)] px-4 font-heading text-xs font-semibold text-[var(--l-accent-ink,#f8f9f3)] transition-opacity hover:opacity-90"
          >
            Open live map
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
