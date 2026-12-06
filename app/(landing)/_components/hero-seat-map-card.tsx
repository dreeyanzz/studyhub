'use client'

import { ArrowRight, Clock, Wifi, Zap } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'

import { useLandingTheme } from './landing-theme'

type SeatState = 'available' | 'pending' | 'reserved' | 'occupied'

interface LampUnit {
  id: string
  label: string
  zone: string
  state: SeatState
}

const DEFAULT_UNIT: LampUnit = {
  id: 'S4',
  label: 'S4',
  zone: 'Window desk',
  state: 'available',
}

const LAMP_UNITS: LampUnit[] = [
  { id: 'S1', label: 'S1', zone: 'Window desk', state: 'available' },
  { id: 'S2', label: 'S2', zone: 'Window desk', state: 'available' },
  { id: 'S3', label: 'S3', zone: 'Silent row', state: 'occupied' },
  DEFAULT_UNIT,
  { id: 'S5', label: 'S5', zone: 'Silent row', state: 'reserved' },
  { id: 'S6', label: 'S6', zone: 'Acoustic booth', state: 'available' },
  { id: 'S7', label: 'S7', zone: 'Acoustic booth', state: 'pending' },
  { id: 'S8', label: 'S8', zone: 'Quiet corner', state: 'available' },
]

const WAIT_WINDOWS = [15, 30, 60, 120] as const

const STATE_LABEL: Record<SeatState, string> = {
  available: 'Available',
  pending: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

const SEAT_STYLE: Record<SeatState, string> = {
  available:
    'border-[#7bd19b]/55 bg-[#1b4734]/85 text-[#f8f9f3] hover:border-[#e7cb83] hover:bg-[#215c3f]',
  pending:
    'border-dashed border-[#e7cb83] bg-[#e7cb83]/20 text-[#f7e7b6] hover:bg-[#e7cb83]/32',
  reserved: 'border-[#7aa6d4]/50 bg-[#294969]/75 text-[#dfe9f3] opacity-90',
  occupied: 'border-white/15 bg-[#0a1c14]/90 text-white/70',
}

const BADGE_STYLE: Record<SeatState, string> = {
  available: 'border-[#7bd19b]/35 bg-[#215c3f] text-[#f8f9f3]',
  pending: 'border-[#e7cb83]/60 bg-[#e7cb83] text-[#173c2d]',
  reserved: 'border-[#7aa6d4]/45 bg-[#294969] text-[#dfe9f3]',
  occupied: 'border-white/15 bg-white/10 text-white/80',
}

export function HeroSeatMapCard() {
  const [selectedId, setSelectedId] = useState<string>('S4')
  const [waitMinutes, setWaitMinutes] = useState<number>(30)
  const { isDark } = useLandingTheme()
  const lampLit = !isDark

  const selected = LAMP_UNITS.find((u) => u.id === selectedId) ?? DEFAULT_UNIT
  const availableCount = LAMP_UNITS.filter((u) => u.state === 'available').length

  return (
    <div
      className="relative mx-auto flex w-full max-w-[520px] flex-col items-center text-[#f8f9f3]"
      aria-label="Study lamp seat map preview for Kapihan Study Hall"
    >
      {/* Brass Finial & Socket Cap */}
      <div
        aria-hidden="true"
        className="size-3.5 rounded-full border border-[#f7e7b6]/80 bg-gradient-to-b from-[#f7e7b6] to-[#a5802c] shadow-sm"
      />
      <div
        aria-hidden="true"
        className="h-2.5 w-10 rounded-t-lg border border-b-0 border-[#e7cb83]/60 bg-gradient-to-r from-[#8c6d27] via-[#e7cb83] to-[#8c6d27]"
      />

      {/* Curved Banker Lamp Shade */}
      <div className="relative z-10 w-[84%] rounded-t-[4rem] rounded-b-2xl border-2 border-[#e7cb83]/55 bg-gradient-to-b from-[#215c3f] via-[#173c2d] to-[#102b20] px-4 pt-5 pb-4 shadow-2xl shadow-black/45 sm:w-[78%] sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-lg font-bold tracking-tight text-white sm:text-xl">
              Kapihan Study Hall
            </h2>
            <p className="text-xs text-white/75 tabular-nums sm:text-sm">
              Open until 23:00 · {availableCount} of 8 seats open
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-none border border-[#e7cb83]/45 bg-[#0a1c14]/70 px-3 py-1 font-mono text-[11px] font-medium text-[#f7e7b6]">
            <span
              className="size-2 rounded-none bg-[#e7cb83] motion-safe:animate-pulse"
              aria-hidden="true"
            />
            Host-updated · 4 min ago
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="rounded-none border border-white/15 bg-white/8 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
            Silent Study
          </span>
          <span className="inline-flex items-center gap-1 rounded-none border border-white/15 bg-white/8 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
            <Wifi className="size-3 text-[#e7cb83]" aria-hidden="true" />
            50+ Mbps
          </span>
          <span className="inline-flex items-center gap-1 rounded-none border border-white/15 bg-white/8 px-2.5 py-0.5 text-[11px] font-medium text-white/90">
            <Zap className="size-3 text-[#e7cb83]" aria-hidden="true" />
            Outlets at every seat
          </span>
        </div>

        {/* Glowing Lamp Rim */}
        <div
          aria-hidden="true"
          className={`mt-4 h-1.5 w-full rounded-full transition-all duration-300 ${
            lampLit
              ? 'bg-gradient-to-r from-[#e7cb83]/30 via-[#f7e7b6] to-[#e7cb83]/30 shadow-[0_4px_24px_rgba(231,203,131,0.85)]'
              : 'bg-[#e7cb83]/25 shadow-none'
          }`}
        />
      </div>

      {/* Flared Conical Light Beam Pool (Interactive Seats) */}
      <div className="relative w-full">
        {/* Flared Cone Glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 -top-3 bottom-0 transition-opacity duration-300 ${
            lampLit ? 'opacity-100' : 'opacity-20'
          } bg-[radial-gradient(ellipse_70%_75%_at_50%_20%,rgba(231,203,131,0.24),rgba(33,92,63,0.10)_45%,transparent_70%)]`}
        />

        <div
          className={`relative mx-auto w-[96%] rounded-t-xl rounded-b-3xl border-x border-b px-4 pt-6 pb-5 shadow-2xl shadow-black/25 backdrop-blur-md transition-colors duration-300 sm:px-6 sm:pt-7 ${
            lampLit
              ? 'border-[#e7cb83]/35 bg-gradient-to-b from-[#173c2d]/95 via-[#102b20]/96 to-[#0a1c14]'
              : 'border-white/12 bg-[#091811]/95'
          }`}
        >
          {/* Availability Legend */}
          <div
            className="mb-3.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-white/75"
            aria-label="Seat availability states"
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-[#7bd19b]/60 bg-[#215c3f]"
                aria-hidden="true"
              />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-dashed border-[#e7cb83] bg-[#e7cb83]/25"
                aria-hidden="true"
              />
              Pending Payment
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-[#7aa6d4] bg-[#294969]"
                aria-hidden="true"
              />
              Reserved
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="size-2.5 rounded-xs border border-white/25 bg-[#0a1c14]"
                aria-hidden="true"
              />
              Occupied
            </span>
          </div>

          {/* 8 Interactive Seats bathed in the lamp's pool of light */}
          <div
            role="group"
            aria-label="Floor plan units"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {LAMP_UNITS.map((unit) => {
              const isSelected = unit.id === selected.id
              const isClickable = unit.state === 'available' || unit.state === 'pending'
              return (
                <button
                  key={unit.id}
                  type="button"
                  disabled={!isClickable}
                  onClick={() => isClickable && setSelectedId(unit.id)}
                  aria-pressed={isSelected}
                  className={`relative flex min-h-[64px] flex-col justify-between rounded-none border p-2.5 text-left transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83] ${SEAT_STYLE[unit.state]} hover:z-20 hover:-translate-y-1.5 hover:scale-[1.06] hover:shadow-[0_14px_26px_-8px_rgba(0,0,0,0.65),0_0_0_2px_rgba(231,203,131,0.8)] ${
                    isSelected
                      ? 'ring-2 ring-[#e7cb83] ring-offset-2 ring-offset-[#102b20]'
                      : ''
                  } ${isClickable ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <span className="flex w-full items-center justify-between">
                    <span className="font-heading text-sm font-bold tabular-nums">
                      {unit.label}
                    </span>
                    <span
                      className={`size-2 rounded-full ${
                        unit.state === 'occupied'
                          ? 'bg-white/30'
                          : unit.state === 'pending'
                            ? 'bg-[#e7cb83]'
                            : unit.state === 'reserved'
                              ? 'bg-[#7aa6d4]'
                              : 'bg-[#7bd19b]'
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="text-[11px] font-medium opacity-85">{unit.zone}</span>
                  <span className="sr-only">, {STATE_LABEL[unit.state]}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Brass Lamp Neck / Stem */}
      <div
        aria-hidden="true"
        className="h-5 w-4 border-x border-[#e7cb83]/45 bg-gradient-to-r from-[#8c6d27] via-[#e7cb83] to-[#8c6d27]"
      />
      <div
        aria-hidden="true"
        className="h-2 w-16 rounded-t-full border border-b-0 border-[#e7cb83]/45 bg-gradient-to-r from-[#8c6d27] via-[#e7cb83] to-[#8c6d27]"
      />

      {/* Stepped Weighted Pedestal Base (Interactive Wait Window + Hold CTA) */}
      <div className="w-[88%] rounded-t-[2.25rem] rounded-b-2xl border-2 border-[#e7cb83]/45 bg-gradient-to-b from-[#173c2d] to-[#0b1f16] p-4 shadow-xl shadow-black/45 sm:w-[84%] sm:px-5">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-heading text-sm font-bold text-white">
                Unit {selected.label} · {selected.zone}
              </span>
              <span
                className={`inline-flex items-center rounded-none border px-2.5 py-0.5 text-[11px] font-semibold ${BADGE_STYLE[selected.state]}`}
              >
                {STATE_LABEL[selected.state]}
              </span>
            </div>

            {selected.state === 'pending' ? (
              <p className="flex items-center gap-1.5 text-xs text-white/80 tabular-nums">
                <Clock className="size-3.5 shrink-0 text-[#e7cb83]" aria-hidden="true" />
                <span>On hold — Pay within 10 minutes (09:42 left) to keep it.</span>
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-white/75 tabular-nums">
                  ₱50 · Wait window:
                </span>
                <div
                  className="inline-flex items-center gap-1"
                  role="group"
                  aria-label="Wait window minutes"
                >
                  {WAIT_WINDOWS.map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setWaitMinutes(mins)}
                      aria-pressed={waitMinutes === mins}
                      className={`inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-full border px-2.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                        waitMinutes === mins
                          ? 'border-[#e7cb83] bg-[#e7cb83]/22 text-[#f7e7b6]'
                          : 'border-white/15 bg-white/5 text-white/75 hover:text-white'
                      }`}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/spaces"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#e7cb83] px-5 font-heading text-sm font-bold text-[#173c2d] transition-colors hover:bg-[#f0d797] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7cb83]"
          >
            Hold {selected.label} · {waitMinutes}m
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}
