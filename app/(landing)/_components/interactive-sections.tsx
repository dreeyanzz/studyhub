'use client'

import { ShieldCheck, SlidersHorizontal, Star, Wifi, Zap } from 'lucide-react'
import { useState } from 'react'

const HOURS_OPTIONS = ['Open now', 'Open late', 'Open 24h'] as const
const AMENITY_OPTIONS = [
  { id: 'silent', label: 'Silent Study', icon: SlidersHorizontal },
  { id: 'wifi', label: '50+ Mbps Wi-Fi', icon: Wifi },
  { id: 'outlets', label: 'Outlets at every seat', icon: Zap },
] as const

export function InteractiveFilterBento() {
  const [radiusKm, setRadiusKm] = useState<number>(5)
  const [activeHour, setActiveHour] = useState<string>('Open now')
  const [activeAmenities, setActiveAmenities] = useState<string[]>([
    'silent',
    'wifi',
    'outlets',
  ])

  const toggleAmenity = (id: string) => {
    setActiveAmenities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Card 1: Full-width Interactive Campus Radius Slider */}
      <article className="grid grid-cols-1 items-center gap-6 rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-6 shadow-sm transition-shadow hover:shadow-md lg:col-span-12 lg:grid-cols-12 lg:p-7">
        <div className="space-y-2 lg:col-span-5">
          <h3 className="font-heading text-xl font-bold text-[var(--l-ink,#173c2d)]">
            Finds study seats near your campus
          </h3>
          <p className="text-sm leading-relaxed text-[var(--l-muted,#536356)]">
            Set a radius from 0.5 to 50 km around a campus or where you stand.
          </p>
        </div>
        <div className="space-y-3 rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-bg,#f8f9f3)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--l-muted,#536356)]">
            <label htmlFor="landing-radius-slider">Distance radius</label>
            <span className="rounded-none bg-[var(--l-accent,#215c3f)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--l-accent-ink,#f8f9f3)] tabular-nums">
              {radiusKm} km
            </span>
          </div>
          <input
            id="landing-radius-slider"
            type="range"
            min={0.5}
            max={50}
            step={0.5}
            value={radiusKm}
            onChange={(e) => setRadiusKm(Number(e.target.value))}
            className="h-2 w-full cursor-pointer accent-[var(--l-accent,#215c3f)]"
          />
          <div className="flex justify-between font-mono text-[11px] text-[var(--l-muted,#536356)] tabular-nums">
            <span>0.5 km</span>
            <span>25 km</span>
            <span>50 km</span>
          </div>
        </div>
      </article>

      {/* Card 2: Half-width Interactive Opening Hours */}
      <article className="flex flex-col justify-between gap-6 rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-6 shadow-sm transition-shadow hover:shadow-md lg:col-span-6">
        <div className="space-y-2">
          <h3 className="font-heading text-xl font-bold text-[var(--l-ink,#173c2d)]">
            Filters seats by opening hours
          </h3>
          <p className="text-sm leading-relaxed text-[var(--l-muted,#536356)]">
            Keep only Spaces open now, open late or open 24 hours.
          </p>
        </div>
        <div
          className="grid grid-cols-3 gap-2 rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-bg,#f8f9f3)] p-4"
          role="group"
          aria-label="Filter by opening hours"
        >
          {HOURS_OPTIONS.map((opt) => {
            const isActive = activeHour === opt
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setActiveHour(opt)}
                aria-pressed={isActive}
                className={`cursor-pointer rounded-full p-3 text-center text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--l-accent,#215c3f)] text-[var(--l-accent-ink,#f8f9f3)] shadow-sm'
                    : 'border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] text-[var(--l-ink,#173c2d)] hover:bg-[var(--l-surface,#e5eddc)]'
                }`}
              >
                {opt}
              </button>
            )
          })}
        </div>
      </article>

      {/* Card 3: Half-width Interactive Room Amenities */}
      <article className="flex flex-col justify-between gap-6 rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-6 shadow-sm transition-shadow hover:shadow-md lg:col-span-6">
        <div className="space-y-2">
          <h3 className="font-heading text-xl font-bold text-[var(--l-ink,#173c2d)]">
            Matches seats on noise, Wi-Fi and outlets
          </h3>
          <p className="text-sm leading-relaxed text-[var(--l-muted,#536356)]">
            Silent study, 50+ Mbps Wi-Fi, an outlet at every seat.
          </p>
        </div>
        <div
          className="flex flex-wrap gap-2 rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-bg,#f8f9f3)] p-4"
          role="group"
          aria-label="Toggle amenity filters"
        >
          {AMENITY_OPTIONS.map((item) => {
            const Icon = item.icon
            const isActive = activeAmenities.includes(item.id)
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => toggleAmenity(item.id)}
                aria-pressed={isActive}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[var(--l-accent,#215c3f)] text-[var(--l-accent-ink,#f8f9f3)] shadow-sm'
                    : 'border border-[var(--l-border,rgba(23,60,45,0.15))] bg-[var(--l-card,#ffffff)] text-[var(--l-muted,#536356)] hover:text-[var(--l-ink,#173c2d)]'
                }`}
              >
                <Icon className="size-3.5" aria-hidden="true" />
                {item.label}
              </button>
            )
          })}
        </div>
      </article>

      {/* Card 4: Full-width Checked-in Reviews */}
      <article className="grid grid-cols-1 items-center gap-6 rounded-none border border-[var(--l-border,rgba(23,60,45,0.12))] bg-[var(--l-card,#ffffff)] p-6 shadow-sm transition-shadow hover:shadow-md lg:col-span-12 lg:grid-cols-12 lg:p-7">
        <div className="space-y-2 lg:col-span-5">
          <h3 className="font-heading text-xl font-bold text-[var(--l-ink,#173c2d)]">
            Collects one review per checked-in hold
          </h3>
          <p className="text-sm leading-relaxed text-[var(--l-muted,#536356)]">
            Only a Seeker who checked in can review, so ratings come from people who sat
            there.
          </p>
        </div>
        <div className="space-y-2.5 rounded-none border border-[var(--l-border,rgba(23,60,45,0.1))] bg-[var(--l-bg,#f8f9f3)] p-5 lg:col-span-7">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[var(--l-ink,#173c2d)]">
              Kapihan Study Hall · S6
            </span>
            <span className="rounded-none bg-[var(--l-surface,#e5eddc)] px-2.5 py-0.5 font-mono font-medium text-[var(--l-ink,#173c2d)]">
              Checked in 14:05
            </span>
          </div>
          <div className="flex items-center gap-1" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={`size-4 ${
                  n <= 4
                    ? 'fill-[#b79248] text-[#b79248]'
                    : 'fill-[var(--l-border,rgba(23,60,45,0.15))] text-[var(--l-border,rgba(23,60,45,0.15))]'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-[var(--l-muted,#536356)]">
            “Quiet desk near the window and reliable outlets.”
          </p>
        </div>
      </article>
    </div>
  )
}

type HostDeskState = 'Available' | 'Occupied' | 'Reserved'

const INITIAL_HOST_UNITS: { id: string; state: HostDeskState }[] = [
  { id: 'S1', state: 'Available' },
  { id: 'S2', state: 'Available' },
  { id: 'S3', state: 'Occupied' },
  { id: 'S4', state: 'Reserved' },
]

export function InteractiveHostDesk() {
  const [units, setUnits] = useState(INITIAL_HOST_UNITS)
  const [lastNote, setLastNote] = useState('S3 marked Occupied by walk-in')

  const toggleUnit = (id: string) => {
    setUnits((prev) =>
      prev.map((u) => {
        if (u.id !== id || u.state === 'Reserved') return u
        const next: HostDeskState = u.state === 'Available' ? 'Occupied' : 'Available'
        setLastNote(`${id} marked ${next} from front desk`)
        return { ...u, state: next }
      }),
    )
  }

  return (
    <div className="rounded-none border border-white/15 bg-white/8 p-5 text-[#f8f9f3] shadow-2xl backdrop-blur-md lg:col-span-7">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/12 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold text-white/65 uppercase">
            Host Desk · Tap a seat to toggle
          </p>
          <p className="font-heading text-lg font-bold text-white">Live floor control</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-none bg-[#e7cb83]/18 px-3 py-1 text-xs font-semibold text-[#f7e7b6]">
          <ShieldCheck className="size-3.5 text-[#e7cb83]" aria-hidden="true" />
          Verified Space
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
        {units.map((u) => {
          const isReserved = u.state === 'Reserved'
          const cls =
            u.state === 'Available'
              ? 'border-[#7bd19b]/45 bg-[#1b4734]/80 text-[#f8f9f3] hover:border-[#e7cb83]'
              : u.state === 'Occupied'
                ? 'border-white/15 bg-[#0a1c14] text-white/75 hover:border-white/35'
                : 'border-[#7aa6d4]/45 bg-[#294969]/70 text-[#dfe9f3]'
          return (
            <button
              key={u.id}
              type="button"
              disabled={isReserved}
              onClick={() => toggleUnit(u.id)}
              className={`rounded-none border p-3.5 text-left transition-all ${cls} ${
                isReserved ? 'cursor-default' : 'cursor-pointer'
              }`}
            >
              <p className="font-heading text-sm font-bold">{u.id}</p>
              <p className="mt-2 text-xs font-medium opacity-85">{u.state}</p>
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-none border border-white/10 bg-white/6 px-4 py-3 text-xs text-white/75">
        <span>{lastNote}</span>
        <span className="font-mono font-medium text-[#e7cb83]">Updated just now</span>
      </div>
    </div>
  )
}
