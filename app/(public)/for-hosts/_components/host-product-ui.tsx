import type { CSSProperties } from 'react'

// Worq Host workspace screens drawn as live HTML for /for-hosts (STORY-17, D-100).
// Every visual mirrors an implemented Host portal screen (STORY-05, STORY-07, STORY-09,
// STORY-10, STORY-12, STORY-13, STORY-15) with synthetic names (D-013), exact GLOSSARY
// terminology, and role="img" + aria-label so assistive tech reads each frame as one image.

type UnitState = 'available' | 'pending' | 'reserved' | 'occupied'

type Unit = {
  label: string
  state: UnitState
  col: number
  row: number
  span?: number
  selected?: boolean
}

const STATE_LABEL: Record<UnitState, string> = {
  available: 'Available',
  pending: 'Pending Payment',
  reserved: 'Reserved',
  occupied: 'Occupied',
}

const HERO_UNITS: Unit[] = [
  { label: 'S1', state: 'available', col: 1, row: 1 },
  { label: 'S2', state: 'occupied', col: 2, row: 1 },
  { label: 'S3', state: 'available', col: 3, row: 1 },
  { label: 'S4', state: 'reserved', col: 4, row: 1 },
  { label: 'D1', state: 'available', col: 6, row: 1 },
  { label: 'S5', state: 'occupied', col: 1, row: 2 },
  { label: 'S6', state: 'available', col: 2, row: 2, selected: true },
  { label: 'S7', state: 'pending', col: 3, row: 2 },
  { label: 'S8', state: 'available', col: 4, row: 2 },
  { label: 'D2', state: 'occupied', col: 6, row: 2 },
  { label: 'R1', state: 'reserved', col: 1, row: 3, span: 2 },
  { label: 'R2', state: 'available', col: 3, row: 3, span: 2 },
  { label: 'D3', state: 'available', col: 6, row: 3 },
]

function WindowBar({
  crumb,
  here,
  meta,
}: {
  crumb: string
  here: string
  meta?: string
}) {
  return (
    <span className="ui-win__bar">
      <span className="ui-dots" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span className="ui-win__crumb">
        {crumb} <i>/</i> <b>{here}</b>
      </span>
      <span className="ui-spacer" />
      {meta && <span className="wq-fh-win__meta">{meta}</span>}
    </span>
  )
}

function UnitTile({ unit }: { unit: Unit }) {
  const style: CSSProperties = {
    gridColumn: `${unit.col} / span ${unit.span ?? 1}`,
    gridRow: unit.row,
  }
  return (
    <span
      className="wq-fh-unit"
      data-st={unit.state}
      data-selected={unit.selected ? '' : undefined}
      style={style}
    >
      <b>{unit.label}</b>
    </span>
  )
}

function SeatLegend() {
  return (
    <span className="wq-fh-legend">
      {(Object.keys(STATE_LABEL) as UnitState[]).map((state) => (
        <span key={state} data-st={state}>
          {STATE_LABEL[state]}
        </span>
      ))}
    </span>
  )
}

/** Hero centred window: Snap-grid seat-map builder for a study Space. */
export function HostBuilderHeroWindow() {
  return (
    <div
      className="hero__window wq-fh-hero-window"
      data-visual=""
      role="img"
      aria-label="Worq Host snap-grid seat-map builder showing Kapihan Study Hall with zones Quiet Zone and Standing Row, curated tags for Wi-Fi, outlets and noise, and units S1 to S8, standing desks D1 to D3, and rooms R1 and R2 across Available, Pending Payment, Reserved, and Occupied states."
    >
      <div
        className="ly-piece ui ui-panel wq-fh-hero-win"
        data-visual=""
        aria-hidden="true"
      >
        <WindowBar crumb="Host" here="Kapihan seat map" meta="Host-updated · 4 min ago" />
        <div className="wq-fh-hero-win__body">
          <div className="wq-fh-hero-win__side">
            <span className="wq-fh-side-label">Zones</span>
            <span className="wq-fh-tool is-on">Quiet Zone · 8</span>
            <span className="wq-fh-tool">Standing Row · 3</span>
            <span className="wq-fh-tool">Group Rooms · 2</span>
            <span className="wq-fh-side-label">Curated tags</span>
            <span className="ui-chip ui-chip--accent">Wi-Fi: Fast (50+ Mbps)</span>
            <span className="ui-chip">Outlets: Every Seat</span>
            <span className="ui-chip">Noise: Silent Study</span>
          </div>
          <div className="wq-fh-hero-win__canvas">
            <div className="wq-fh-canvas-bar">
              <SeatLegend />
            </div>
            <div className="wq-fh-grid">
              {HERO_UNITS.map((unit) => (
                <UnitTile key={unit.label} unit={unit} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- Capability 2x2 panels */

export function SnapGridCardMock() {
  const placed: Unit[] = [
    { label: 'S1', state: 'available', col: 1, row: 1 },
    { label: 'S2', state: 'available', col: 2, row: 1 },
    { label: 'S3', state: 'occupied', col: 3, row: 1 },
    { label: 'D1', state: 'available', col: 6, row: 1 },
    { label: 'S4', state: 'reserved', col: 1, row: 2 },
    { label: 'S5', state: 'available', col: 2, row: 2, selected: true },
    { label: 'R1', state: 'available', col: 1, row: 3, span: 2 },
    { label: 'D2', state: 'available', col: 6, row: 2 },
  ]
  return (
    <div
      className="ui ui-panel wq-fh-mini"
      role="img"
      aria-label="Snap-grid builder showing Quiet Zone units S1 to S5, standing desks D1 and D2, and group room R1."
    >
      <span className="wq-fh-mini__label">
        <span>Snap grid · Quiet Zone</span>
        <b>8 units placed</b>
      </span>
      <span className="wq-fh-mini__grid-wrap">
        <span className="wq-fh-grid">
          {placed.map((unit) => (
            <UnitTile key={unit.label} unit={unit} />
          ))}
        </span>
      </span>
    </div>
  )
}

export function ProfileTagsCardMock() {
  const tags: [string, boolean][] = [
    ['Noise: Silent Study', true],
    ['Wi-Fi: Fast (50+ Mbps)', true],
    ['Outlets: Every Seat', true],
    ['Open late · until 22:00', true],
    ['Price tier: Budget', false],
  ]
  return (
    <div
      className="ui ui-panel wq-fh-mini"
      role="img"
      aria-label="Curated tags and Space profile settings: Silent Study, Fast Wi-Fi 50+ Mbps, Outlets at Every Seat, and Open late until 22:00 enabled."
    >
      <span className="wq-fh-mini__label">
        <span>Curated filters</span>
        <b>4 active</b>
      </span>
      {tags.map(([label, on]) => (
        <span key={label} className="wq-fh-toggle" data-on={on ? '' : undefined}>
          <span>{label}</span>
          <i />
        </span>
      ))}
    </div>
  )
}

export function OccupancyCardMock() {
  const rows: [string, UnitState, string][] = [
    ['A1 · Seat', 'available', 'Available'],
    ['A2 · Seat', 'occupied', 'Occupied'],
    ['S1 · Standing desk', 'available', 'Available'],
    ['R1 · Room (4)', 'reserved', 'Reserved'],
  ]
  return (
    <div
      className="ui ui-panel wq-fh-mini"
      role="img"
      aria-label="Host occupancy panel showing Host-updated 2 minutes ago with units A1 Available, A2 Occupied, S1 Available, and R1 Reserved."
    >
      <span className="wq-fh-mini__label">
        <span>Occupancy</span>
        <span className="ui-chip ui-chip--accent">Host-updated · 2 min ago</span>
      </span>
      <span className="wq-fh-mini__list">
        {rows.map(([unit, state, label]) => (
          <span key={unit}>
            <b>{unit}</b>
            <span className="wq-fh-status" data-st={state}>
              {label}
            </span>
          </span>
        ))}
      </span>
    </div>
  )
}

export function VerifiedReviewsCardMock() {
  const criteria: [string, string][] = [
    ['Quietness', '5 / 5'],
    ['Wi-Fi reliability', '5 / 5'],
    ['Cleanliness', '4 / 5'],
    ['Comfort', '5 / 5'],
  ]
  return (
    <div
      className="ui ui-panel wq-fh-mini"
      role="img"
      aria-label="Verified visit review summary for Unit S6 showing Seeker ratings for quietness, Wi-Fi reliability, cleanliness, and comfort."
    >
      <span className="wq-fh-mini__label">
        <span>Checked-in visit · S6</span>
        <span className="ui-chip ui-chip--accent">One per visit</span>
      </span>
      <span className="wq-fh-mini__list">
        {criteria.map(([name, score]) => (
          <span key={name}>
            <b>{name}</b>
            <i>{score}</i>
          </span>
        ))}
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- Pinned-chapters hold protection */

export function ProtectionPaymentMock() {
  return (
    <div
      className="ui ui-panel wq-fh-step"
      role="img"
      aria-label="Unit S6 locked in Pending Payment with 9 minutes 42 seconds remaining in the 10-minute payment window."
    >
      <WindowBar crumb="Holds" here="S6 · Payment" />
      <span className="wq-fh-step__body">
        <span className="wq-fh-status" data-st="pending">
          Pending Payment
        </span>
        <span className="wq-fh-clock">09:42</span>
        <span className="wq-fh-muted">remaining in the 10-minute payment window</span>
        <span className="wq-fh-rows">
          <span className="wq-fh-row">
            <span>Unit locked</span>
            <b>S6 · Quiet Zone</b>
          </span>
          <span className="wq-fh-row">
            <span>Reservation fee</span>
            <b>₱50.00 · Stripe</b>
          </span>
          <span className="wq-fh-row">
            <span>If unpaid at 00:00</span>
            <b>Returns to Available</b>
          </span>
        </span>
      </span>
    </div>
  )
}

export function ProtectionWaitMock() {
  return (
    <div
      className="ui ui-panel wq-fh-step"
      role="img"
      aria-label="Unit S6 marked Reserved with a 30-minute Seeker-selected travel wait window ending at 15:30."
    >
      <WindowBar crumb="Holds" here="S6 · Wait window" />
      <span className="wq-fh-step__body">
        <span className="wq-fh-status" data-st="reserved">
          Reserved
        </span>
        <span className="wq-fh-clock">30 min</span>
        <span className="wq-fh-muted">Seeker-set travel wait window (15 to 120 min)</span>
        <span className="wq-fh-rows">
          <span className="wq-fh-row">
            <span>Arrival deadline</span>
            <b>15:30 Asia/Manila</b>
          </span>
          <span className="wq-fh-row">
            <span>Fee status</span>
            <b>₱50.00 paid</b>
          </span>
          <span className="wq-fh-row">
            <span>Booking token</span>
            <b>WQ7F-K29D</b>
          </span>
        </span>
      </span>
    </div>
  )
}

export function ProtectionReleaseMock() {
  return (
    <div
      className="ui ui-panel wq-fh-step"
      role="img"
      aria-label="Front-desk arrival outcome: scanning booking token WQ7F-K29D sets S6 to Occupied; a lapsed wait window releases S6 to Available and forfeits the ₱50 reservation fee."
    >
      <WindowBar crumb="Check-In" here="Arrival or lapse" />
      <span className="wq-fh-step__body">
        <span className="wq-fh-status" data-st="occupied">
          Occupied · Checked in
        </span>
        <span className="wq-fh-token">WQ7F-K29D</span>
        <span className="wq-fh-muted">Scanned at desk or entered by token</span>
        <span className="wq-fh-rows">
          <span className="wq-fh-row">
            <span>On-time check-in</span>
            <b>Reserved → Occupied</b>
          </span>
          <span className="wq-fh-row">
            <span>Missed wait window</span>
            <b>Unit released to Available</b>
          </span>
          <span className="wq-fh-row">
            <span>No-show fee rule</span>
            <b>₱50.00 fee forfeited</b>
          </span>
        </span>
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- Onboarding & FAQ frames */

export function VerificationProfileMock() {
  const checklist: [string, string][] = [
    ['Space details & map pin', 'Complete'],
    ['Snap-grid seat map (13 units)', 'Complete'],
    ['Space photos & curated tags', 'Complete'],
    ['Administrator verification', 'Verified'],
  ]
  return (
    <div
      className="ui ui-panel wq-fh-verify"
      role="img"
      aria-label="Kapihan Study Hall profile verification checklist: Space details and map pin, snap-grid seat map with 13 units, photos and curated tags, and Administrator verification set to Verified."
    >
      <WindowBar crumb="Host" here="Verification" />
      <span className="wq-fh-verify__body">
        <span className="wq-fh-space-head">
          <span className="wq-fh-space-name">Kapihan Study Hall</span>
          <span className="wq-fh-status" data-st="available">
            Verified Space
          </span>
        </span>
        <span className="wq-fh-muted">Talamban · Open 08:00 – 22:00 · Budget tier</span>
        <span className="wq-fh-mini__chips">
          <span className="ui-chip">Noise: Silent Study</span>
          <span className="ui-chip">Wi-Fi: Fast (50+ Mbps)</span>
          <span className="ui-chip">Outlets: Every Seat</span>
        </span>
        <span className="wq-fh-rows">
          {checklist.map(([item, status]) => (
            <span key={item} className="wq-fh-row">
              <span>{item}</span>
              <b>{status}</b>
            </span>
          ))}
        </span>
      </span>
    </div>
  )
}

export function HostHoldTermsCard() {
  return (
    <div
      className="ui ui-panel wq-fh-mini wq-fh-terms"
      role="img"
      aria-label="Summary of Worq Host ground rules: ₱50 reservation fee via Stripe, 10-minute payment window, 15 to 120-minute wait window, and browser-only desk control."
    >
      <span className="wq-fh-mini__label">
        <span>Host terms</span>
        <span className="wq-fh-status" data-st="available">
          Verified Spaces
        </span>
      </span>
      <span className="wq-fh-space-name">Standard hold rules</span>
      <span className="wq-fh-rows">
        <span className="wq-fh-row">
          <span>Hardware required</span>
          <b>Any browser</b>
        </span>
        <span className="wq-fh-row">
          <span>Reservation fee</span>
          <b>₱50.00 · Stripe</b>
        </span>
        <span className="wq-fh-row">
          <span>Payment window</span>
          <b>10 min</b>
        </span>
        <span className="wq-fh-row">
          <span>Wait window bounds</span>
          <b>15 – 120 min</b>
        </span>
      </span>
    </div>
  )
}
