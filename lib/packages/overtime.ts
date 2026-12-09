/**
 * Pure stay-duration, package countdown, and overtime fee calculation logic (STORY-17).
 *
 * Rules:
 * - Package stay timer starts ONLY once the Seeker checks in (`checkedInAt`).
 * - Grace period: 5 minutes past `packageDurationMinutes` before overtime billing begins.
 * - Overtime billing: per started hour (`Math.ceil(overtimeMinutes / 60) * overtimeRatePhp`),
 *   settled at the study hub front desk upon check-out.
 */

export const OVERTIME_GRACE_MINUTES = 5
export const ENDING_SOON_THRESHOLD_MINUTES = 15
export const DEFAULT_OVERTIME_RATE_PHP = 50

export type StayPhase = 'open_time' | 'active' | 'ending_soon' | 'grace' | 'overtime'

export interface StayTrackerSnapshot {
  phase: StayPhase
  elapsedMinutes: number
  elapsedLabel: string
  packageDurationMinutes: number | null
  remainingMinutes: number | null
  remainingLabel: string | null
  endsAtIso: string | null
  progressPercent: number | null
  overtimeMinutes: number
  overtimeLabel: string | null
  billableOvertimeHours: number
  overtimeFeePhp: number
}

/** Formats minutes into concise human text (e.g. "45m", "1h 15m", "4h"). */
export function formatDurationCompact(totalMinutes: number): string {
  const safe = Math.max(0, Math.floor(totalMinutes))
  if (safe < 60) return `${safe}m`
  const hrs = Math.floor(safe / 60)
  const mins = safe % 60
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`
}

/** Formats minutes into readable label for package cards (e.g. "1 hr", "4 hrs", "1 hr 30 mins"). */
export function formatPackageDuration(minutes: number): string {
  const safe = Math.max(1, Math.floor(minutes))
  if (safe < 60) return `${safe} ${safe === 1 ? 'min' : 'mins'}`
  const hrs = Math.floor(safe / 60)
  const mins = safe % 60
  const hrLabel = `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`
  if (mins === 0) return hrLabel
  return `${hrLabel} ${mins} ${mins === 1 ? 'min' : 'mins'}`
}

/**
 * Computes billable hours and PHP charge for an Open-time (pay-as-you-stay) session.
 * Charges per started hour (minimum 1 hour once checked in) at the Host's hourly rate.
 */
export function computeOpenTimeFee(
  elapsedMinutes: number,
  hourlyRatePhp: number = DEFAULT_OVERTIME_RATE_PHP,
): { billableHours: number; feePhp: number } {
  const safeRate = Math.max(0, Math.floor(hourlyRatePhp))
  if (safeRate === 0) {
    return { billableHours: 0, feePhp: 0 }
  }
  const safeElapsed = Math.max(0, Math.floor(elapsedMinutes))
  const billableHours = Math.max(1, Math.ceil(safeElapsed / 60))
  return {
    billableHours,
    feePhp: billableHours * safeRate,
  }
}

/**
 * Computes billable overtime hours and PHP fee past the package duration.
 * Applies a 5-minute grace period, then charges per started hour.
 */
export function computeOvertimeFee(
  overtimeMinutes: number,
  overtimeRatePhp: number = DEFAULT_OVERTIME_RATE_PHP,
): { billableHours: number; feePhp: number } {
  const safeOvertime = Math.max(0, Math.floor(overtimeMinutes))
  const safeRate = Math.max(0, Math.floor(overtimeRatePhp))
  if (safeOvertime <= OVERTIME_GRACE_MINUTES || safeRate === 0) {
    return { billableHours: 0, feePhp: 0 }
  }
  const billableHours = Math.ceil(safeOvertime / 60)
  return {
    billableHours,
    feePhp: billableHours * safeRate,
  }
}

/**
 * Computes the complete live stay tracker snapshot for a checked-in Seeker or Host desk.
 */
export function computeStayTracker(params: {
  checkedInAt: string
  packageDurationMinutes: number | null
  overtimeRatePhp?: number | null
  nowMs?: number
}): StayTrackerSnapshot {
  const {
    checkedInAt,
    packageDurationMinutes,
    overtimeRatePhp = DEFAULT_OVERTIME_RATE_PHP,
    nowMs = Date.now(),
  } = params

  const checkedInMs = Date.parse(checkedInAt)
  const elapsedMinutes = Number.isNaN(checkedInMs)
    ? 0
    : Math.max(0, Math.floor((nowMs - checkedInMs) / 60_000))
  const elapsedLabel =
    elapsedMinutes < 1 ? 'Just checked in' : formatDurationCompact(elapsedMinutes)

  if (!packageDurationMinutes || packageDurationMinutes <= 0) {
    return {
      phase: 'open_time',
      elapsedMinutes,
      elapsedLabel,
      packageDurationMinutes: null,
      remainingMinutes: null,
      remainingLabel: null,
      endsAtIso: null,
      progressPercent: null,
      overtimeMinutes: 0,
      overtimeLabel: null,
      billableOvertimeHours: 0,
      overtimeFeePhp: 0,
    }
  }

  const endsAtIso = Number.isNaN(checkedInMs)
    ? null
    : new Date(checkedInMs + packageDurationMinutes * 60_000).toISOString()

  const remainingRaw = packageDurationMinutes - elapsedMinutes
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((elapsedMinutes / packageDurationMinutes) * 100)),
  )

  if (remainingRaw > ENDING_SOON_THRESHOLD_MINUTES) {
    return {
      phase: 'active',
      elapsedMinutes,
      elapsedLabel,
      packageDurationMinutes,
      remainingMinutes: remainingRaw,
      remainingLabel: `${formatDurationCompact(remainingRaw)} left`,
      endsAtIso,
      progressPercent,
      overtimeMinutes: 0,
      overtimeLabel: null,
      billableOvertimeHours: 0,
      overtimeFeePhp: 0,
    }
  }

  if (remainingRaw > 0) {
    return {
      phase: 'ending_soon',
      elapsedMinutes,
      elapsedLabel,
      packageDurationMinutes,
      remainingMinutes: remainingRaw,
      remainingLabel: `${formatDurationCompact(remainingRaw)} left`,
      endsAtIso,
      progressPercent,
      overtimeMinutes: 0,
      overtimeLabel: null,
      billableOvertimeHours: 0,
      overtimeFeePhp: 0,
    }
  }

  const overtimeMinutes = Math.max(0, elapsedMinutes - packageDurationMinutes)
  const { billableHours, feePhp } = computeOvertimeFee(
    overtimeMinutes,
    overtimeRatePhp ?? DEFAULT_OVERTIME_RATE_PHP,
  )

  const phase: StayPhase =
    overtimeMinutes <= OVERTIME_GRACE_MINUTES ? 'grace' : 'overtime'

  return {
    phase,
    elapsedMinutes,
    elapsedLabel,
    packageDurationMinutes,
    remainingMinutes: 0,
    remainingLabel:
      overtimeMinutes === 0
        ? 'Time up'
        : `+${formatDurationCompact(overtimeMinutes)} over`,
    endsAtIso,
    progressPercent: 100,
    overtimeMinutes,
    overtimeLabel:
      overtimeMinutes === 0
        ? 'Grace period'
        : `+${formatDurationCompact(overtimeMinutes)} overtime`,
    billableOvertimeHours: billableHours,
    overtimeFeePhp: feePhp,
  }
}
