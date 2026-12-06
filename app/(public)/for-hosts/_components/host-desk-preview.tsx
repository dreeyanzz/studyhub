'use client'

import { useState } from 'react'

import type { SeatState, UnitType } from '@/lib/seat-map/grid'

interface DeskUnit {
  id: string
  label: string
  unitType: UnitType
  capacity?: number
  state: Extract<SeatState, 'available' | 'occupied'>
}

const INITIAL_DESK_UNITS: readonly DeskUnit[] = [
  { id: 'A1', label: 'A1', unitType: 'seat', state: 'available' },
  { id: 'A2', label: 'A2', unitType: 'seat', state: 'occupied' },
  { id: 'S1', label: 'S1', unitType: 'standing_desk', state: 'available' },
  { id: 'R1', label: 'R1 (4)', unitType: 'room', capacity: 4, state: 'available' },
]

const TYPE_LABEL: Record<UnitType, string> = {
  seat: 'Seat',
  standing_desk: 'Standing Desk',
  room: 'Room',
}

type CheckInStage = 'reserved' | 'occupied' | 'available'

const CHECKIN_STAGES: readonly { id: CheckInStage; label: string }[] = [
  { id: 'reserved', label: 'Reserved' },
  { id: 'occupied', label: 'Checked in' },
  { id: 'available', label: 'Checked out' },
]

/**
 * Interactive Host Front Desk preview for /for-hosts (STORY-17, D-100).
 * Built on the Worq taste-skill kit's two-pane .app.ui workspace frame, demonstrating
 * STORY-12 one-tap walk-in occupancy updates (D-002, D-051) and STORY-10 QR booking-token
 * check-in/check-out with 48px touch targets (D-031).
 */
export function HostDeskPreview() {
  const [units, setUnits] = useState<DeskUnit[]>(() => [...INITIAL_DESK_UNITS])
  const [freshnessLabel, setFreshnessLabel] = useState<string>('Host-updated · 4 min ago')
  const [deskAnnouncement, setDeskAnnouncement] = useState<string>('')
  const [checkInStage, setCheckInStage] = useState<CheckInStage>('reserved')

  const openCount = units.filter((u) => u.state === 'available').length

  function toggleWalkInUnit(unitId: string) {
    const target = units.find((u) => u.id === unitId)
    if (!target) return
    const nextState: DeskUnit['state'] =
      target.state === 'available' ? 'occupied' : 'available'

    setUnits((current) =>
      current.map((unit) => (unit.id === unitId ? { ...unit, state: nextState } : unit)),
    )
    setFreshnessLabel('Host-updated · just now')
    setDeskAnnouncement(
      `Unit ${target.label} marked ${nextState === 'available' ? 'Available' : 'Occupied'}.`,
    )
  }

  function advanceCheckIn() {
    if (checkInStage === 'reserved') {
      setCheckInStage('occupied')
      setFreshnessLabel('Host-updated · just now')
      setDeskAnnouncement('Booking token WRQ-4821 verified. Unit A3 is now Occupied.')
      return
    }
    if (checkInStage === 'occupied') {
      setCheckInStage('available')
      setFreshnessLabel('Host-updated · just now')
      setDeskAnnouncement('Unit A3 checked out and returned to Available.')
      return
    }
    setCheckInStage('reserved')
    setDeskAnnouncement('Hold WRQ-4821 reset to Reserved.')
  }

  return (
    <div
      data-testid="host-desk-preview"
      data-visual=""
      data-ui="window"
      className="ui ui-panel app fill wq-fh-desk"
    >
      {/* Pane A: One-Tap Walk-In Occupancy (STORY-12) */}
      <div className="wq-fh-desk__pane">
        <div className="ui-win__bar">
          <span className="ui-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="ui-win__crumb">
            Host <i>/</i> <b>Walk-ins</b>
          </span>
          <span className="ui-spacer" />
          <span className="wq-fh-desk__count">
            {openCount} of {units.length} Available
          </span>
        </div>

        <div className="wq-fh-desk__body">
          <div className="wq-fh-desk__head">
            <h3>Walk-in seat states</h3>
            <span
              data-testid="host-preview-freshness"
              className="ui-chip ui-chip--accent ui-chip--live"
            >
              {freshnessLabel}
            </span>
          </div>

          <ul className="wq-fh-desk__list">
            {units.map((unit) => {
              const isAvailable = unit.state === 'available'
              const nextActionLabel = isAvailable ? 'Mark Occupied' : 'Mark Available'

              return (
                <li key={unit.id} className="wq-fh-desk__row">
                  <div className="wq-fh-desk__unit-info">
                    <span className="wq-fh-desk__unit-name">
                      Unit {unit.label} <span>· {TYPE_LABEL[unit.unitType]}</span>
                    </span>
                    <span
                      className="wq-fh-status"
                      data-st={isAvailable ? 'available' : 'occupied'}
                    >
                      {isAvailable ? 'Available' : 'Occupied'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleWalkInUnit(unit.id)}
                    aria-label={`${nextActionLabel} for Unit ${unit.label}`}
                    className="btn btn--secondary wq-fh-desk__toggle"
                  >
                    {nextActionLabel}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {/* Pane B: QR Check-In Desk (STORY-10) */}
      <div className="wq-fh-desk__pane wq-fh-desk__pane--checkin">
        <div className="ui-win__bar">
          <span className="ui-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span className="ui-win__crumb">
            Check-In <i>/</i> <b>WRQ-4821</b>
          </span>
          <span className="ui-spacer" />
        </div>

        <div className="wq-fh-desk__body wq-fh-desk__body--checkin">
          <div className="wq-fh-desk__head">
            <h3>Booking token desk</h3>
            <span
              data-testid="host-checkin-stage-badge"
              className="wq-fh-status"
              data-st={checkInStage}
            >
              {checkInStage === 'reserved' && 'Reserved'}
              {checkInStage === 'occupied' && 'Occupied · Checked in'}
              {checkInStage === 'available' && 'Available · Checked out'}
            </span>
          </div>

          <ol aria-label="Check-in lifecycle" className="wq-fh-stepper">
            {CHECKIN_STAGES.map((stage) => {
              const active = stage.id === checkInStage
              return (
                <li
                  key={stage.id}
                  aria-current={active ? 'step' : undefined}
                  className={active ? 'is-active' : undefined}
                >
                  {stage.label}
                </li>
              )
            })}
          </ol>

          <dl className="wq-fh-checkin-meta">
            <div>
              <dt>Booking token</dt>
              <dd className="mono">WRQ-4821</dd>
            </div>
            <div>
              <dt>Unit</dt>
              <dd>Unit A3 · Seat</dd>
            </div>
            <div>
              <dt>Wait window</dt>
              <dd className="mono">
                {checkInStage === 'reserved'
                  ? '24 min remaining'
                  : checkInStage === 'occupied'
                    ? 'Arrived on time'
                    : 'Session ended'}
              </dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={advanceCheckIn}
            className="btn btn--primary wq-fh-desk__action"
          >
            {checkInStage === 'reserved' && 'Verify check-in'}
            {checkInStage === 'occupied' && 'Complete check-out'}
            {checkInStage === 'available' && 'Reset check-in'}
          </button>

          <p className="wq-fh-desk__note">
            No-shows reopen automatically when the wait window ends.
          </p>

          <p aria-live="polite" className="wq-sr-only">
            {deskAnnouncement}
          </p>
        </div>
      </div>
    </div>
  )
}
