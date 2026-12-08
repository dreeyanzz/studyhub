import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { StayDurationTracker } from './stay-duration-tracker'

const BASE = Date.parse('2026-12-08T08:00:00.000Z')

describe('StayDurationTracker', () => {
  it('renders active seeker countdown with remaining time and progress bar', () => {
    const html = renderToStaticMarkup(
      <StayDurationTracker
        variant="seeker"
        checkedInAt="2026-12-08T08:00:00.000Z"
        packageName="Half Day"
        packageDurationMinutes={240}
        overtimeRatePhp={50}
        initialNowMs={BASE + 60 * 60_000}
      />,
    )

    expect(html).toContain('Half Day (4 hrs)')
    expect(html).toContain('On track')
    expect(html).toContain('3h left')
    expect(html).toContain('aria-valuenow="25"')
    expect(html).toContain('data-stay-phase="active"')
  })

  it('renders terracotta overtime alert and fee due for seeker when past grace period', () => {
    const html = renderToStaticMarkup(
      <StayDurationTracker
        variant="seeker"
        checkedInAt="2026-12-08T08:00:00.000Z"
        packageName="Hourly"
        packageDurationMinutes={60}
        overtimeRatePhp={75}
        initialNowMs={BASE + 80 * 60_000}
      />,
    )

    expect(html).toContain('Overtime')
    expect(html).toContain('role="alert"')
    expect(html).toContain('+₱75')
    expect(html).toContain('front desk')
    expect(html).toContain('data-stay-phase="overtime"')
  })

  it('renders compact host variant with live overtime fee pill', () => {
    const html = renderToStaticMarkup(
      <StayDurationTracker
        variant="host"
        checkedInAt="2026-12-08T08:00:00.000Z"
        packageName="Hourly"
        packageDurationMinutes={60}
        overtimeRatePhp={50}
        initialNowMs={BASE + 135 * 60_000}
      />,
    )

    expect(html).toContain('Hourly (1 hr)')
    expect(html).toContain('Overtime fee due')
    expect(html).toContain('+₱100')
  })

  it('renders open-time session with live running hourly estimate when Host rate is set', () => {
    const html = renderToStaticMarkup(
      <StayDurationTracker
        variant="seeker"
        checkedInAt="2026-12-08T08:00:00.000Z"
        packageDurationMinutes={null}
        overtimeRatePhp={60}
        initialNowMs={BASE + 75 * 60_000}
      />,
    )

    expect(html).toContain('Open-time session')
    expect(html).toContain('1h 15m')
    expect(html).toContain('Running Open-time total')
    expect(html).toContain('₱120')
    expect(html).toContain('data-stay-phase="open_time"')
  })
})
