'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { MotionConfig } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, Keyboard, QrCode, UserPlus } from 'lucide-react'

import { formatManilaTime } from '@/lib/reservations/format'

import { WorkspaceWindow } from '../../_components/workspace-window'
import { checkInAction, type CheckInResult } from '../actions'
import { CameraScanner } from './camera-scanner'
import { CheckInResultBanner } from './check-in-result-banner'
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
  source: 'camera' | 'manual'
}

/**
 * Interactive Host Check-in portal shell combining the cross-browser QR Camera Scanner
 * (BarcodeDetector + jsQR fallback) and always-accessible Manual Entry form, paired
 * with instant C1–C7 confirmation banners and stay-timer feedback
 * (STORY-10 design §3, STORY-17).
 */
export function CheckInShell({ spaceId, spaceName }: CheckInShellProps) {
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [lastSuccessMeta, setLastSuccessMeta] = useState<{
    timeLabel: string
    startedAtMs: number
  } | null>(null)
  const [recentCheckIns, setRecentCheckIns] = useState<RecentCheckInEntry[]>([])
  // Counts answers, so the banner announces the same answer twice in a row too.
  const [answerCount, setAnswerCount] = useState(0)
  const [formResetKey, setFormResetKey] = useState(0)
  // Counts answers to codes typed by hand, after which focus goes back to the field.
  const [manualAnswerCount, setManualAnswerCount] = useState(0)
  const tokenInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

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
        setLastSuccessMeta({ timeLabel, startedAtMs: now.getTime() })
        setRecentCheckIns((prev) =>
          [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              unitLabel: outcome.unitLabel,
              zoneName: outcome.zoneName,
              checkedInAt: timeLabel,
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

  return (
    <MotionConfig reducedMotion="user">
      <div data-ui="checkin-station" className="wq-ws-split w-full">
        <WorkspaceWindow
          here="Check-in desk"
          bodyClassName="grid gap-5 text-[#173c2d] sm:p-6"
        >
          <div className="space-y-1">
            <h2 className="font-heading text-[20px] leading-tight font-semibold tracking-tight text-[#173c2d]">
              Verify booking at {spaceName}
            </h2>
            <p className="text-[14px] text-[#3c4d41]">
              Scan the Seeker&apos;s QR code with your camera or enter their 12-character
              code below.
            </p>
          </div>

          <section aria-label="Camera QR scanner">
            <CameraScanner
              onDetected={(rawToken) => handleSubmitToken(rawToken, 'camera')}
              isPending={isPending}
              onUseManual={focusManualInput}
            />
          </section>

          <div className="relative flex items-center gap-3 py-1" aria-hidden="true">
            <div className="h-px flex-1 bg-[#173c2d]/14" />
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[#3c4d41] uppercase">
              <Keyboard className="size-3.5 text-[#215c3f]" />
              <span>Or enter booking code manually</span>
            </span>
            <div className="h-px flex-1 bg-[#173c2d]/14" />
          </div>

          <section aria-label="Manual booking code entry">
            <ManualEntryForm
              key={`manual-${formResetKey}`}
              inputRef={tokenInputRef}
              onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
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

          {!result ? (
            <section
              aria-labelledby="arrival-verification-heading"
              className="wq-hs-panel grid gap-3 p-4 sm:p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#eff4e8] text-[#215c3f]">
                  <QrCode className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="arrival-verification-heading"
                    className="font-heading text-[17px] font-semibold text-[#173c2d]"
                  >
                    Arrival verification
                  </h2>
                  <p className="text-[12px] text-[#3c4d41]">
                    Automatic unit check-in &amp; stay timer start
                  </p>
                </div>
              </div>
              <p className="text-[14px] leading-relaxed text-[#3c4d41]">
                Scanning a Seeker&apos;s QR pass or entering their 12-character booking
                code immediately marks their reserved unit Occupied and starts their
                appointed stay counter.
              </p>
              <dl className="divide-y divide-[#173c2d]/10 border-t border-[#173c2d]/12 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <dt className="text-[#3c4d41]">Desk status</dt>
                  <dd className="inline-flex items-center gap-1.5 font-mono font-medium text-[#215c3f]">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-[#215c3f]"
                    />
                    <span>Ready for arrival</span>
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <dt className="text-[#3c4d41]">Accepted format</dt>
                  <dd className="font-mono font-medium text-[#173c2d]">
                    QR scan or XXXX-XXXX-XXXX
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <dt className="text-[#3c4d41]">Stay timer</dt>
                  <dd className="font-mono font-medium text-[#173c2d]">Starts on scan</dd>
                </div>
              </dl>
            </section>
          ) : null}

          <section
            aria-labelledby="walkin-shortcut-heading"
            className="wq-hs-panel grid gap-3 border-[#b79248]/35 bg-[#faf3de]/45 p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[#102b20] text-[#e7cb83]">
                <UserPlus className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <h2
                  id="walkin-shortcut-heading"
                  className="font-heading text-[16px] font-semibold text-[#173c2d]"
                >
                  Walk-in guest without a QR code?
                </h2>
                <p className="text-[13px] leading-relaxed text-[#3c4d41]">
                  Open the Occupancy console to seat walk-in visitors directly on an open
                  unit and track their stay.
                </p>
              </div>
            </div>
            <div>
              <Link
                href={`/host/spaces/${spaceId}/occupancy`}
                className="wq-hs-btn wq-hs-btn--outline w-full justify-between"
              >
                <span>Open Occupancy console</span>
                <ArrowRight
                  className="size-4 shrink-0 text-[#215c3f]"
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
