'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { MotionConfig } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, Camera, CheckCircle2, Clock, Keyboard, UserPlus } from 'lucide-react'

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

type CheckInMode = 'camera' | 'manual'

/**
 * Interactive Host Check-in portal shell featuring a camera-first 2-mode check-in
 * workspace (Deep Pine Optical QR Scanner default, Manual Booking Code on selection),
 * 1-second ticking Manila desk clock, Boarding-Pass Arrival Ticket, and Front-Desk
 * Walk-In shortcut (STORY-10 design §3, STORY-17).
 */
export function CheckInShell({ spaceId, spaceName }: CheckInShellProps) {
  const [mode, setMode] = useState<CheckInMode>('camera')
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
  // Also focus the input whenever the Host switches to the manual booking code tab.
  useEffect(() => {
    if (mode === 'manual') tokenInputRef.current?.focus()
  }, [mode, manualAnswerCount])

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

  function switchToManual() {
    handleSelectMode('manual')
  }

  function handleSelectMode(nextMode: CheckInMode) {
    setMode(nextMode)
    setResult((prev) => (prev && prev.outcome !== 'success' ? null : prev))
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
          <div className="space-y-3.5">
            <div>
              <h2 className="font-heading text-[20px] leading-tight font-semibold tracking-tight text-[#173c2d]">
                Verify booking at {spaceName}
              </h2>
              <p className="mt-1 text-[13px] text-[#3c4d41]">
                {mode === 'camera'
                  ? 'Scan the Seeker QR pass with your camera or upload a QR screenshot.'
                  : 'Type or paste the 12-character code from the Seeker hold card.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Check-in method"
              className="grid w-full grid-cols-2 gap-1 rounded-[12px] border border-[#173c2d]/14 bg-[#f3f5ec] p-1"
            >
              <button
                type="button"
                role="tab"
                id="checkin-tab-camera"
                aria-selected={mode === 'camera'}
                aria-controls="checkin-panel-camera"
                onClick={() => handleSelectMode('camera')}
                className={
                  mode === 'camera'
                    ? 'inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-[9px] bg-[#102b20] px-3 text-center text-[13px] font-semibold text-[#f8f9f3] shadow-xs'
                    : 'inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-[9px] bg-transparent px-3 text-center text-[13px] font-semibold text-[#3c4d41] hover:text-[#173c2d]'
                }
              >
                <Camera className="size-4 shrink-0" aria-hidden="true" />
                <span>QR Camera</span>
              </button>
              <button
                type="button"
                role="tab"
                id="checkin-tab-manual"
                aria-selected={mode === 'manual'}
                aria-controls="checkin-panel-manual"
                onClick={() => handleSelectMode('manual')}
                className={
                  mode === 'manual'
                    ? 'inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-[9px] bg-[#102b20] px-3 text-center text-[13px] font-semibold text-[#f8f9f3] shadow-xs'
                    : 'inline-flex min-h-12 min-w-0 flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-[9px] bg-transparent px-3 text-center text-[13px] font-semibold text-[#3c4d41] hover:text-[#173c2d]'
                }
              >
                <Keyboard className="size-4 shrink-0" aria-hidden="true" />
                <span>Booking Code</span>
              </button>
            </div>
          </div>

          {mode === 'camera' ? (
            <section
              id="checkin-panel-camera"
              role="tabpanel"
              aria-labelledby="checkin-tab-camera"
            >
              <CameraScanner
                onDetected={(rawToken) => handleSubmitToken(rawToken, 'camera')}
                isPending={isPending}
                onUseManual={switchToManual}
              />
            </section>
          ) : (
            <section
              id="checkin-panel-manual"
              role="tabpanel"
              aria-labelledby="checkin-tab-manual"
              className="rounded-[16px] border border-[#173c2d]/14 bg-[#f8f9f3] p-5 sm:p-6"
            >
              <ManualEntryForm
                key={`manual-${formResetKey}`}
                inputRef={tokenInputRef}
                onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
                onClear={handleClearManual}
                isPending={isPending}
              />
            </section>
          )}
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
                className="group flex min-h-12 items-center justify-between gap-3 text-[#173c2d]"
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
                  className="inline-flex min-h-12 items-center px-1 text-[13px] font-semibold text-[#215c3f] underline underline-offset-4 hover:text-[#184730]"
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
