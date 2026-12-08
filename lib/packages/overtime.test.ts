import { describe, expect, it } from 'vitest'

import {
  computeOpenTimeFee,
  computeOvertimeFee,
  computeStayTracker,
  formatDurationCompact,
  formatPackageDuration,
} from './overtime'

describe('overtime and stay tracker logic (STORY-17)', () => {
  it('formats compact and package durations accurately', () => {
    expect(formatDurationCompact(0)).toBe('0m')
    expect(formatDurationCompact(45)).toBe('45m')
    expect(formatDurationCompact(60)).toBe('1h')
    expect(formatDurationCompact(135)).toBe('2h 15m')

    expect(formatPackageDuration(30)).toBe('30 mins')
    expect(formatPackageDuration(60)).toBe('1 hr')
    expect(formatPackageDuration(240)).toBe('4 hrs')
    expect(formatPackageDuration(90)).toBe('1 hr 30 mins')
  })

  it('applies a 5-minute grace period and charges per started hour', () => {
    expect(computeOvertimeFee(0, 50)).toEqual({ billableHours: 0, feePhp: 0 })
    expect(computeOvertimeFee(5, 50)).toEqual({ billableHours: 0, feePhp: 0 })
    expect(computeOvertimeFee(6, 50)).toEqual({ billableHours: 1, feePhp: 50 })
    expect(computeOvertimeFee(60, 50)).toEqual({ billableHours: 1, feePhp: 50 })
    expect(computeOvertimeFee(61, 50)).toEqual({ billableHours: 2, feePhp: 100 })
    expect(computeOvertimeFee(125, 80)).toEqual({ billableHours: 3, feePhp: 240 })
  })

  it('computes open-time mode when no package duration is set', () => {
    const start = '2026-12-08T08:00:00.000Z'
    const now = Date.parse('2026-12-08T09:15:00.000Z')
    const snap = computeStayTracker({
      checkedInAt: start,
      packageDurationMinutes: null,
      nowMs: now,
    })

    expect(snap.phase).toBe('open_time')
    expect(snap.elapsedMinutes).toBe(75)
    expect(snap.elapsedLabel).toBe('1h 15m')
    expect(snap.overtimeFeePhp).toBe(0)
  })

  it('tracks active, ending_soon, grace, and overtime phases for a fixed package', () => {
    const start = '2026-12-08T08:00:00.000Z'
    const startMs = Date.parse(start)

    // 1h into a 4h (240m) package -> active
    const active = computeStayTracker({
      checkedInAt: start,
      packageDurationMinutes: 240,
      overtimeRatePhp: 50,
      nowMs: startMs + 60 * 60_000,
    })
    expect(active.phase).toBe('active')
    expect(active.remainingMinutes).toBe(180)
    expect(active.remainingLabel).toBe('3h left')
    expect(active.overtimeFeePhp).toBe(0)

    // 230m into 240m -> ending_soon (10m left)
    const soon = computeStayTracker({
      checkedInAt: start,
      packageDurationMinutes: 240,
      overtimeRatePhp: 50,
      nowMs: startMs + 230 * 60_000,
    })
    expect(soon.phase).toBe('ending_soon')
    expect(soon.remainingLabel).toBe('10m left')

    // 244m into 240m -> grace (4m over, ₱0)
    const grace = computeStayTracker({
      checkedInAt: start,
      packageDurationMinutes: 240,
      overtimeRatePhp: 50,
      nowMs: startMs + 244 * 60_000,
    })
    expect(grace.phase).toBe('grace')
    expect(grace.overtimeFeePhp).toBe(0)

    // 262m into 240m -> overtime (22m over -> 1 billable hr -> ₱50)
    const over = computeStayTracker({
      checkedInAt: start,
      packageDurationMinutes: 240,
      overtimeRatePhp: 50,
      nowMs: startMs + 262 * 60_000,
    })
    expect(over.phase).toBe('overtime')
    expect(over.overtimeMinutes).toBe(22)
    expect(over.billableOvertimeHours).toBe(1)
    expect(over.overtimeFeePhp).toBe(50)
  })

  it('computes open-time pay-as-you-stay fees per started hour with a 1-hour minimum', () => {
    expect(computeOpenTimeFee(0, 50)).toEqual({ billableHours: 1, feePhp: 50 })
    expect(computeOpenTimeFee(25, 60)).toEqual({ billableHours: 1, feePhp: 60 })
    expect(computeOpenTimeFee(60, 60)).toEqual({ billableHours: 1, feePhp: 60 })
    expect(computeOpenTimeFee(61, 60)).toEqual({ billableHours: 2, feePhp: 120 })
    expect(computeOpenTimeFee(130, 50)).toEqual({ billableHours: 3, feePhp: 150 })
    expect(computeOpenTimeFee(90, 0)).toEqual({ billableHours: 0, feePhp: 0 })
  })
})
