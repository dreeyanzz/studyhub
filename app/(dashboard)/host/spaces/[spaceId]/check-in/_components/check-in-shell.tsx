'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { MotionConfig } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Clock, Keyboard, UserPlus } from 'lucide-react'

import { formatManilaTime } from '@/lib/reservations/format'

import { WorkspaceWindow } from '../../_components/workspace-window'
import { checkInAction, type CheckInResult } from '../actions'
import { CameraScanner } from './camera-scanner'
import { CheckInResultBanner, formatStopwatchHms } from './check-in-result-banner'
import { ManualEntryForm } from './manual-entry-form'

interface CheckInShellProps {
  spaceId: string
  spaceName: string
}

interface RecentCheckInEntry {
  id: string
  unitLabel: string
  zoneName: string | null
  checkedInAt: string
  startedAtMs: number
  source: 'camera' | 'manual'
}

function formatManilaClockWithSeconds(nowMs: number): string {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(new Date(nowMs))
}

/**
 * Interactive Host Check-in portal shell combining the Deep Pine Optical QR Scanner
 * (BarcodeDetector + jsQR fallback), compact inline Manual Entry bar, 1-second ticking
 * Manila desk clock, Arrival Ticket confirmation, and Front-Desk Walk-In shortcut
 * (STORY-10 design §3, STORY-17).
 */
export function CheckInShell({ spaceId, spaceName }: CheckInShellProps) {
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [lastSuccessMeta, setLastSuccessMeta] = useState<{
    timeLabel: string
    startedAtMs: number
  } | null>(null)
  const [recentCheckIns, setRecentCheckIns] = useState<RecentCheckInEntry[]>([])
  const [deskNowMs, setDeskNowMs] = useState<number | null>(null)
  // Counts answers, so the banner announces the same answer twice in a row too.
  const [answerCount, setAnswerCount] = useState(0)
  const [formResetKey, setFormResetKey] = useState(0)
  // Counts answers to codes typed by hand, after which focus goes back to the field.
  const [manualAnswerCount, setManualAnswerCount] = useState(0)
  const tokenInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const tick = () => setDeskNowMs(Date.now())
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  // A successful check-in replaces the form, which drops focus to the page. Put it back
  // in the field so a Host at the desk can type the next code (design §3, Accessibility).
  // Not after a camera scan: focusing the field there would open a phone's keyboard.
  useEffect(() => {
    if (manualAnswerCount > 0) tokenInputRef.current?.focus()
  }, [manualAnswerCount])

  function handleSubmitToken(rawToken: string, source: 'camera' | 'manual') {
    startTransition(async () => {
      const outcome = await checkInAction(spaceId, rawToken)
      setResult(outcome)
      setAnswerCount((prev) => prev + 1)
      if (outcome.outcome === 'success') {
        setFormResetKey((prev) => prev + 1)
        const now = new Date()
        // Manila time whatever the device's zone (D-048).
        const timeLabel = formatManilaTime(now)
        const startedAtMs = now.getTime()
        setLastSuccessMeta({ timeLabel, startedAtMs })
        setRecentCheckIns((prev) =>
          [
            {
              id: `${startedAtMs}-${Math.random().toString(36).slice(2, 6)}`,
              unitLabel: outcome.unitLabel,
              zoneName: outcome.zoneName,
              checkedInAt: timeLabel,
              startedAtMs,
              source,
            },
            ...prev,
          ].slice(0, 6),
        )
      } else {
        setLastSuccessMeta(null)
      }
      if (source === 'manual') setManualAnswerCount((prev) => prev + 1)
    })
  }

  function focusManualInput() {
    tokenInputRef.current?.focus()
    tokenInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  function handleScanNext() {
    setResult(null)
    setLastSuccessMeta(null)
  }

  function handleClearManual() {
    setResult((prev) => (prev && prev.outcome !== 'success' ? null : prev))
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-ui="checkin-station" className="wq-ws-split w-full">
        <WorkspaceWindow
          here="Check-in desk"
          bodyClassName="grid gap-5 text-[#173c2d] sm:p-6"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-heading text-[20px] leading-tight font-semibold tracking-tight text-[#173c2d]">
              Verify booking at {spaceName}
            </h2>
            <span className="font-mono text-[12px] font-medium text-[#3c4d41]">
              QR or 12-char code
            </span>
          </div>

          <section aria-label="Camera QR scanner">
            <CameraScanner
              onDetected={(rawToken) => handleSubmitToken(rawToken, 'camera')}
              isPending={isPending}
              onUseManual={focusManualInput}
            />
          </section>

          <div className="relative flex items-center gap-3" aria-hidden="true">
            <div className="h-px flex-1 bg-[#173c2d]/14" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#3c4d41] uppercase">
              <Keyboard className="size-3.5 text-[#215c3f]" />
              <span>Or enter booking code</span>
            </span>
            <div className="h-px flex-1 bg-[#173c2d]/14" />
          </div>

          <section aria-label="Manual booking code entry">
            <ManualEntryForm
              key={`manual-${formResetKey}`}
              inputRef={tokenInputRef}
              onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
              onClear={handleClearManual}
              isPending={isPending}
            />
          </section>
        </WorkspaceWindow>

        <div className="grid content-start gap-4">
          <CheckInResultBanner
            spaceId={spaceId}
            result={result}
            answerKey={answerCount}
            checkedInTimeLabel={lastSuccessMeta?.timeLabel ?? null}
            checkedInAtMs={lastSuccessMeta?.startedAtMs ?? null}
            onScanNext={handleScanNext}
          />

          {/* Unified Minimal Front-Desk Terminal Card */}
          <section
            aria-labelledby="arrival-verification-heading"
            className="wq-hs-panel overflow-hidden p-0"
          >
            {/* Manila Front-Desk Clock Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#173c2d]/10 bg-[#f8f9f3] px-5 py-4">
              <div>
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                  <span aria-hidden="true" className="size-2 rounded-full bg-[#215c3f]" />
                  <span>Ready for arrival</span>
                </p>
                <h2
                  id="arrival-verification-heading"
                  className="mt-0.5 font-heading text-[17px] font-semibold text-[#173c2d]"
                >
                  Front-desk status
                </h2>
              </div>

              <div className="text-right">
                <p className="inline-flex items-center gap-1 font-mono text-[11px] text-[#3c4d41] uppercase">
                  <Clock className="size-3 text-[#215c3f]" aria-hidden="true" />
                  <span>Manila</span>
                </p>
                <p
                  className="font-mono text-[17px] font-bold tracking-tight text-[#173c2d] tabular-nums"
                  suppressHydrationWarning
                >
                  {deskNowMs ? formatManilaClockWithSeconds(deskNowMs) : '--:--:--'}
                </p>
              </div>
            </div>

            {/* Clean 3-Step Visual Arrival Flow */}
            <ol className="grid grid-cols-3 divide-x divide-[#173c2d]/10 bg-[#ffffff] text-center">
              <li className="px-3 py-3.5">
                <span className="font-mono text-[11px] font-bold text-[#215c3f]">01</span>
                <p className="mt-0.5 text-[12px] font-semibold text-[#173c2d]">Scan QR</p>
              </li>
              <li className="px-3 py-3.5">
                <span className="font-mono text-[11px] font-bold text-[#215c3f]">02</span>
                <p className="mt-0.5 text-[12px] font-semibold text-[#173c2d]">
                  Unit Occupied
                </p>
              </li>
              <li className="px-3 py-3.5">
                <span className="font-mono text-[11px] font-bold text-[#215c3f]">03</span>
                <p className="mt-0.5 text-[12px] font-semibold text-[#173c2d]">
                  Clock Starts
                </p>
              </li>
            </ol>

            {/* Walk-in Shortcut Footer */}
            <div className="border-t border-[#173c2d]/10 bg-[#faf3de]/45 px-5 py-3.5">
              <Link
                href={`/host/spaces/${spaceId}/occupancy`}
                className="group flex min-h-11 items-center justify-between gap-3 text-[#173c2d]"
              >
                <span className="flex items-center gap-2.5">
                  <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-[#102b20] text-[#e7cb83]">
                    <UserPlus className="size-4" aria-hidden="true" />
                  </span>
                  <span className="text-left">
                    <span className="block text-[13px] font-semibold text-[#173c2d]">
                      Walk-in guest without a QR code?
                    </span>
                    <span className="block text-[12px] text-[#3c4d41]">
                      Seat directly on the Occupancy console
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="size-4 shrink-0 text-[#215c3f] transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            </div>
          </section>

          {recentCheckIns.length > 0 ? (
            <section
              aria-labelledby="recent-checkins-heading"
              className="wq-hs-panel grid gap-2.5 p-4 sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <h2
                  id="recent-checkins-heading"
                  className="font-heading text-[16px] font-semibold text-[#173c2d]"
                >
                  Checked in from this screen
                </h2>
                <Link
                  href={`/host/spaces/${spaceId}/occupancy`}
                  className="inline-flex min-h-11 items-center px-1 text-[13px] font-semibold text-[#215c3f] underline underline-offset-4 hover:text-[#184730]"
                >
                  Occupancy
                </Link>
              </div>
              <ul className="divide-y divide-[#173c2d]/10 text-[14px]">
                {recentCheckIns.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span className="inline-flex items-center gap-2 font-medium text-[#173c2d]">
                      <CheckCircle2
                        className="size-4 shrink-0 text-[#215c3f]"
                        aria-hidden="true"
                      />
                      <span>
                        Unit {entry.unitLabel}
                        {entry.zoneName ? (
                          <span className="font-normal text-[#3c4d41]">
                            {' '}
                            · {entry.zoneName}
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2 font-mono text-[12px] text-[#3c4d41] tabular-nums">
                      <span
                        className="rounded-md bg-[#102b20] px-2 py-0.5 text-[11px] font-semibold text-[#e7cb83]"
                        suppressHydrationWarning
                      >
                        {formatStopwatchHms(
                          entry.startedAtMs,
                          Math.max(deskNowMs ?? entry.startedAtMs, entry.startedAtMs),
                        )}
                      </span>
                      <span className="rounded-md bg-[#eff4e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#215c3f] uppercase">
                        {entry.source === 'camera' ? 'QR' : 'Code'}
                      </span>
                      <span>{entry.checkedInAt}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </MotionConfig>
  )
}
