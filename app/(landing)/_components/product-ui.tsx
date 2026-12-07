import type { CSSProperties } from 'react'

// Worq's own screens, drawn as live HTML for the landing page (STORY-17). Each mirrors a real
// screen: the Host's seat map and its four unit states (STORY-07, FR-3.1), the freshness line
// (lib/space/freshness.ts, D-051), discovery filters (STORY-08), the hold panel and its windows
// (STORY-09, D-049, D-067) and the Host's layout builder (STORY-05, STORY-12). Names are synthetic
// (D-013). Every window is one picture to assistive tech (role="img"), so its parts stay silent.
// Pending Payment is drawn in brass here, as on the live Seeker seat map (space-profile.css), not the
// Host portal's purple: the landing page keeps violet out of its palette (taste-skill house rule).

export type UnitState = 'available' | 'pending' | 'reserved' | 'occupied'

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

const HALL: Unit[] = [
  { label: 'S1', state: 'available', col: 1, row: 1 },
  { label: 'S2', state: 'occupied', col: 2, row: 1 },
  { label: 'S3', state: 'available', col: 3, row: 1 },
  { label: 'S4', state: 'reserved', col: 4, row: 1 },
  { label: 'D1', state: 'available', col: 6, row: 1 },
  { label: 'S5', state: 'occupied', col: 1, row: 2 },
  { label: 'S6', state: 'available', col: 2, row: 2 },
  { label: 'S7', state: 'pending', col: 3, row: 2 },
  { label: 'S8', state: 'available', col: 4, row: 2 },
  { label: 'D2', state: 'occupied', col: 6, row: 2 },
  { label: 'R1', state: 'reserved', col: 1, row: 3, span: 2 },
  { label: 'R2', state: 'available', col: 3, row: 3, span: 2 },
  { label: 'D3', state: 'available', col: 6, row: 3 },
]

function UnitTile({ unit }: { unit: Unit }) {
  const style: CSSProperties = {
    gridColumn: `${unit.col} / span ${unit.span ?? 1}`,
    gridRow: unit.row,
  }
  return (
    <span
      className="wq-unit"
      data-st={unit.state}
      data-selected={unit.selected ? '' : undefined}
      style={style}
    >
      <b>{unit.label}</b>
    </span>
  )
}

export function SeatLegend() {
  return (
    <span className="wq-legend">
      {(Object.keys(STATE_LABEL) as UnitState[]).map((state) => (
        <span key={state} data-st={state}>
          {STATE_LABEL[state]}
        </span>
      ))}
    </span>
  )
}

export function SeatGrid({
  units = HALL,
  selected,
}: {
  units?: Unit[]
  selected?: string
}) {
  return (
    <span className="wq-grid">
      {units.map((unit) => (
        <UnitTile
          key={unit.label}
          unit={{ ...unit, selected: unit.label === selected }}
        />
      ))}
    </span>
  )
}

function WindowBar({ crumb, here }: { crumb: string; here: string }) {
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
    </span>
  )
}

/** The hero's window: one Space's seat map as the Host keeps it. */
export function SeatMapWindow() {
  return (
    <div
      className="ui ui-panel wq-window"
      role="img"
      aria-label="Kapihan Study Hall's seat map, Host-updated 4 minutes ago: seats S1 to S8, standing desks D1 to D3 and rooms R1 and R2, each marked Available, Pending Payment, Reserved or Occupied. Seat S7 is on hold (Pending Payment) with 09:42 left to pay."
    >
      <WindowBar crumb="Spaces" here="Kapihan Study Hall" />
      <span className="wq-window__body">
        <span className="wq-space-head">
          <span className="wq-space-head__name">Kapihan Study Hall</span>
          <span className="ui-chip ui-chip--accent ui-chip--live">
            Host-updated · 4 min ago
          </span>
        </span>
        <span className="wq-tags">
          <span className="ui-chip">Noise: Silent Study</span>
          <span className="ui-chip">Wi-Fi: Fast (50+ Mbps)</span>
          <span className="ui-chip">Outlets: Every Seat</span>
        </span>
        <SeatLegend />
        <SeatGrid selected="S7" />
      </span>
    </div>
  )
}

type SpaceRow = {
  initials: string
  tone: number
  name: string
  detail: string
  open: string
  state: 'open' | 'few' | 'full'
  fresh: string
}

const SPACES: SpaceRow[] = [
  {
    initials: 'KS',
    tone: 1,
    name: 'Kapihan Study Hall',
    detail: '0.4 km · Silent · Fast Wi-Fi',
    open: '6 open',
    state: 'open',
    fresh: '4m',
  },
  {
    initials: 'LC',
    tone: 3,
    name: 'Ledger Co-working',
    detail: '0.9 km · Outlets at every seat',
    open: '11 open',
    state: 'open',
    fresh: '2m',
  },
  {
    initials: 'TS',
    tone: 4,
    name: 'Tala Study Café',
    detail: '1.1 km · Open late',
    open: '2 open',
    state: 'few',
    fresh: '9m',
  },
  {
    initials: 'BD',
    tone: 2,
    name: 'Bayanihan Desks',
    detail: '1.3 km · Quiet · Rooms',
    open: 'Full',
    state: 'full',
    fresh: '1m',
  },
  {
    initials: 'GH',
    tone: 5,
    name: 'Gridline Hub',
    detail: '1.6 km · Open 24 hours',
    open: '8 open',
    state: 'open',
    fresh: '12m',
  },
  {
    initials: 'SR',
    tone: 3,
    name: 'Sampaguita Reading Room',
    detail: '1.8 km · Silent',
    open: '3 open',
    state: 'few',
    fresh: '6m',
  },
  {
    initials: 'HC',
    tone: 1,
    name: 'Habi Co-work',
    detail: '2.2 km · Standing desks',
    open: '5 open',
    state: 'open',
    fresh: '3m',
  },
  {
    initials: 'LS',
    tone: 4,
    name: 'Lamesa Study Lounge',
    detail: '2.5 km · Budget',
    open: 'Full',
    state: 'full',
    fresh: '8m',
  },
  {
    initials: 'PW',
    tone: 2,
    name: 'Pinto Workspace',
    detail: '2.9 km · Ultra-fast Wi-Fi',
    open: '4 open',
    state: 'open',
    fresh: '15m',
  },
  {
    initials: 'NA',
    tone: 5,
    name: 'North Wing Annex',
    detail: '3.4 km · Rooms for four',
    open: '1 open',
    state: 'few',
    fresh: '21m',
  },
]

function SpacesList() {
  return (
    <div className="ui ui-panel ui-win" data-ui="window">
      <div className="ui-win__bar">
        <span className="ui-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="ui-win__crumb">
          Worq <i>/</i> <b>Spaces</b>
        </span>
        <span className="ui-spacer" />
        <span className="ui-win__search" aria-hidden="true">
          <svg className="ui-icon" viewBox="0 0 16 16">
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" />
          </svg>
          <span className="ui-win__ph">Search</span>
        </span>
      </div>
      <div className="ui-win__body">
        <nav className="ui-win__side" aria-hidden="true">
          <span className="ui-win__nav is-on">
            Within 5 km<em>24</em>
          </span>
          <span className="ui-win__nav">
            Open now<em>18</em>
          </span>
          <span className="ui-win__nav">
            Open late<em>7</em>
          </span>
          <span className="ui-win__label">Tags</span>
          <span className="ui-win__nav">
            <span className="ui-win__hash">#</span>Silent
          </span>
          <span className="ui-win__nav">
            <span className="ui-win__hash">#</span>Fast Wi-Fi
          </span>
          <span className="ui-win__nav">
            <span className="ui-win__hash">#</span>Outlets
          </span>
        </nav>
        <div className="ui-win__main">
          <div className="ui-win__cols" aria-hidden="true">
            <span>Space</span>
            <span>Distance and tags</span>
            <span>Units</span>
            <span>Updated</span>
          </div>
          <ul className="ui-win__rows">
            {SPACES.map((space, index) => (
              <li
                key={space.name}
                className={index === 0 ? 'ui-win__row is-on' : 'ui-win__row'}
                data-row=""
              >
                <span className="ui-avatar" data-tone={space.tone}>
                  {space.initials}
                </span>
                <span className="ui-win__who">{space.name}</span>
                <span className="ui-win__sub">{space.detail}</span>
                <span
                  className={
                    space.state === 'full'
                      ? 'ui-win__st is-done'
                      : space.state === 'few'
                        ? 'ui-win__st is-you'
                        : 'ui-win__st'
                  }
                  data-st=""
                >
                  {space.open}
                </span>
                <span className="ui-win__age">{space.fresh}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

/** The app frame: the Spaces list beside the open Space and its hold panel. */
export function SpacesAppFrame() {
  return (
    <div
      className="ui app fill"
      role="img"
      aria-label="Worq's Spaces list within 5 km, sorted by distance, beside Kapihan Study Hall's seat map with seat S6 picked and the hold panel showing a 30-minute wait window and a ₱50.00 reservation fee."
    >
      <div className="app__pane app__pane--list">
        <SpacesList />
      </div>
      <div className="app__pane app__pane--open">
        <div className="ui ui-panel wq-open">
          <WindowBar crumb="Spaces" here="Kapihan Study Hall" />
          <span className="wq-window__body">
            <span className="wq-space-head">
              <span className="wq-space-head__name">Kapihan Study Hall</span>
              <span className="ui-chip ui-chip--accent">Host-updated · 4 min ago</span>
            </span>
            <span className="wq-open__meta">
              0.4 km · Open until 22:00 · Verified Space
            </span>
            <SeatLegend />
            <SeatGrid selected="S6" />
            <span className="wq-hold">
              <span className="wq-hold__row">
                <span>Unit</span>
                <b>S6 · Seat · Available</b>
              </span>
              <span className="wq-hold__row">
                <span>Wait window</span>
                <b>30 min</b>
              </span>
              <span className="wq-hold__row">
                <span>Reservation fee</span>
                <b>₱50.00</b>
              </span>
              <span className="wq-hold__row wq-hold__act">
                <span className="ui-btn ui-btn--accent">Hold S6</span>
                <span className="wq-muted">Pay within 10 minutes</span>
              </span>
            </span>
          </span>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- filter panels */

export function RadiusPanel() {
  return (
    <div
      className="ui ui-panel wq-mini"
      role="img"
      aria-label="The location filter: near USC Talamban, radius 2 km of 0.5 to 50 km."
    >
      <span className="wq-mini__field">
        <svg className="ui-icon" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14Z" />
          <circle cx="8" cy="6.5" r="1.6" />
        </svg>
        Near USC Talamban
      </span>
      <span className="wq-mini__label">
        <span>Radius</span>
        <b>2 km</b>
      </span>
      <span className="wq-range" style={{ '--v': '18%' } as CSSProperties}>
        <i />
      </span>
      <span className="wq-mini__scale">
        <span>0.5 km</span>
        <span>50 km</span>
      </span>
      <span className="wq-mini__result">14 Spaces in range</span>
    </div>
  )
}

export function HoursPanel() {
  return (
    <div
      className="ui ui-panel wq-mini"
      role="img"
      aria-label="The hours filter with Open now picked, listing Spaces open until 22:00 and around the clock."
    >
      <span className="wq-chips">
        <span className="ui-chip ui-chip--accent">Open now</span>
        <span className="ui-chip">Open late</span>
        <span className="ui-chip">Open 24 hours</span>
      </span>
      <span className="wq-mini__list">
        <span>
          <b>Kapihan Study Hall</b>
          <i>Until 22:00</i>
        </span>
        <span>
          <b>Gridline Hub</b>
          <i>Open 24 hours</i>
        </span>
        <span>
          <b>Tala Study Café</b>
          <i>Until 02:00</i>
        </span>
        <span>
          <b>Ledger Co-working</b>
          <i>Until 20:00</i>
        </span>
      </span>
    </div>
  )
}

export function TagsPanel() {
  const tags: [string, boolean][] = [
    ['Noise: Silent Study', true],
    ['Wi-Fi: Fast (50+ Mbps)', true],
    ['Outlets: Every Seat', true],
    ['Outlets: Shared / Common', false],
    ['Wi-Fi: Ultra-Fast (100+ Mbps)', false],
  ]
  return (
    <div
      className="ui ui-panel wq-mini"
      role="img"
      aria-label="Tag filters: Silent Study, Fast Wi-Fi and Outlets at every seat switched on."
    >
      {tags.map(([label, on]) => (
        <span key={label} className="wq-toggle" data-on={on ? '' : undefined}>
          <span>{label}</span>
          <i />
        </span>
      ))}
    </div>
  )
}

export function ReviewPanel() {
  return (
    <div
      className="ui ui-panel wq-mini"
      role="img"
      aria-label="The review form for a checked-in visit to Kapihan Study Hall, seat S6, with four of five stars picked."
    >
      <span className="wq-mini__label">
        <span>Your visit</span>
        <b>Checked in 14:05</b>
      </span>
      <span className="wq-mini__field">Kapihan Study Hall · S6</span>
      <span className="wq-stars" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <svg key={n} viewBox="0 0 16 16" data-on={n <= 4 ? '' : undefined}>
            <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6Z" />
          </svg>
        ))}
      </span>
      <span className="wq-mini__area">Write what the next Seeker should know</span>
      <span className="wq-mini__act">
        <span className="ui-btn ui-btn--accent">Post review</span>
        <span className="wq-muted">One per visit</span>
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- the hold, step by step */

export function StepPick() {
  return (
    <div
      className="ui ui-panel wq-step"
      role="img"
      aria-label="Seat S6 picked on Kapihan Study Hall's seat map."
    >
      <WindowBar crumb="Kapihan Study Hall" here="Seat map" />
      <span className="wq-window__body">
        <SeatLegend />
        <SeatGrid selected="S6" />
        <span className="wq-hold__row wq-hold__act">
          <span className="ui-btn ui-btn--accent">Hold S6</span>
          <span className="wq-muted">Seat · Quiet zone</span>
        </span>
      </span>
    </div>
  )
}

export function StepPay() {
  return (
    <div
      className="ui ui-panel wq-step"
      role="img"
      aria-label="The hold on S6 is Pending Payment, with 9 minutes 42 seconds left to pay the ₱50.00 reservation fee."
    >
      <WindowBar crumb="Holds" here="S6" />
      <span className="wq-window__body wq-pay">
        <span className="wq-pay__state" data-st="pending">
          Pending Payment
        </span>
        <span className="wq-pay__clock">09:42</span>
        <span className="wq-muted">left in the payment window</span>
        <span className="wq-hold">
          <span className="wq-hold__row">
            <span>Unit</span>
            <b>S6 · Kapihan Study Hall</b>
          </span>
          <span className="wq-hold__row">
            <span>Reservation fee</span>
            <b>₱50.00</b>
          </span>
        </span>
        <span className="ui-btn ui-btn--accent wq-pay__btn">Pay ₱50.00 by card</span>
      </span>
    </div>
  )
}

// A fixed 21 by 21 pattern in the shape of a QR code (three finder squares), not a scannable code.
const QR_CELLS = (() => {
  const cells: [number, number][] = []
  const finder = (x: number, y: number) =>
    x >= 0 &&
    x < 7 &&
    y >= 0 &&
    y < 7 &&
    (x === 0 || x === 6 || y === 0 || y === 6 || (x > 1 && x < 5 && y > 1 && y < 5))
  for (let y = 0; y < 21; y++) {
    for (let x = 0; x < 21; x++) {
      const inFinder = finder(x, y) || finder(x - 14, y) || finder(x, y - 14)
      const nearFinder = (x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)
      const on = inFinder || (!nearFinder && (x * 7 + y * 13 + x * y) % 5 < 2)
      if (on) cells.push([x, y])
    }
  }
  return cells
})()

export function StepArrive() {
  return (
    <div
      className="ui ui-panel wq-step"
      role="img"
      aria-label="The Reserved hold on S6 with its booking QR and token, and a wait window ending at 15:30."
    >
      <WindowBar crumb="Holds" here="S6" />
      <span className="wq-window__body wq-ticket">
        <span className="wq-pay__state" data-st="reserved">
          Reserved
        </span>
        <svg className="wq-qr" viewBox="-1 -1 23 23" aria-hidden="true">
          {QR_CELLS.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />
          ))}
        </svg>
        <span className="wq-ticket__token">WQ7F-K29D</span>
        <span className="wq-hold">
          <span className="wq-hold__row">
            <span>Wait window ends</span>
            <b>15:30</b>
          </span>
          <span className="wq-hold__row">
            <span>Show at the desk</span>
            <b>QR or booking token</b>
          </span>
        </span>
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- the Host's builder */

export function HostBuilder() {
  const placed: Unit[] = [
    { label: 'S1', state: 'available', col: 1, row: 1 },
    { label: 'S2', state: 'available', col: 2, row: 1 },
    { label: 'S3', state: 'occupied', col: 3, row: 1 },
    { label: 'S4', state: 'available', col: 4, row: 1 },
    { label: 'S5', state: 'reserved', col: 1, row: 2 },
    { label: 'S6', state: 'available', col: 2, row: 2 },
    { label: 'S7', state: 'available', col: 3, row: 2 },
    { label: 'S8', state: 'occupied', col: 4, row: 2 },
    { label: 'R1', state: 'available', col: 1, row: 4, span: 2 },
    { label: 'D1', state: 'available', col: 6, row: 1 },
    { label: 'D2', state: 'available', col: 6, row: 2 },
  ]
  return (
    <div
      className="ui ui-panel wq-builder"
      role="img"
      aria-label="The Host's seat map builder: a snap grid with seats, standing desks and a room placed, a tool palette, and a note that S3 was just marked Occupied by a walk-in."
    >
      <WindowBar crumb="Host" here="Seat map" />
      <span className="wq-builder__body">
        <span className="wq-builder__tools">
          <span className="wq-tool is-on">Seat</span>
          <span className="wq-tool">Standing desk</span>
          <span className="wq-tool">Room</span>
          <span className="wq-tool">Zone</span>
        </span>
        <span className="wq-builder__canvas">
          <SeatGrid units={placed} />
          <span className="wq-ghost" aria-hidden="true">
            S9
          </span>
        </span>
      </span>
      <span className="wq-note">
        <span className="ui-chip ui-chip--accent">Occupancy</span>
        <span>
          <b>S3 marked Occupied</b>
          <i>Walk-in · just now</i>
        </span>
      </span>
    </div>
  )
}

/* ---------------------------------------------------------------- the hold's receipt (FAQ) */

export function HoldReceipt() {
  return (
    <div
      className="ui ui-panel wq-mini wq-receipt"
      role="img"
      aria-label="A hold's receipt: seat S6 at Kapihan Study Hall, a ₱50.00 reservation fee paid by card, a 10-minute payment window and a 30-minute wait window."
    >
      <span className="wq-mini__label">
        <span>Hold</span>
        <span className="wq-pay__state" data-st="reserved">
          Reserved
        </span>
      </span>
      <span className="wq-space-head__name">S6 · Kapihan Study Hall</span>
      <span className="wq-hold">
        <span className="wq-hold__row">
          <span>Reservation fee</span>
          <b>₱50.00 · card</b>
        </span>
        <span className="wq-hold__row">
          <span>Payment window</span>
          <b>10 min</b>
        </span>
        <span className="wq-hold__row">
          <span>Wait window</span>
          <b>30 min</b>
        </span>
      </span>
    </div>
  )
}
