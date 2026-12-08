'use client'

import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion'
import Link from 'next/link'
import { Camera, Keyboard } from 'lucide-react'

import {
  HOST_INDICATOR_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'

import { WorkspaceWindow } from '../../_components/workspace-window'
import { checkInAction, type CheckInResult } from '../actions'
import { CameraScanner } from './camera-scanner'
import { CheckInResultBanner } from './check-in-result-banner'
import { ManualEntryForm } from './manual-entry-form'

const noopSubscribe = () => () => {}

function getBarcodeDetectorSupport(): boolean {
  return typeof window !== 'undefined' && 'BarcodeDetector' in window
}

function getServerBarcodeSupport(): boolean {
  return false
}

type CheckInTab = 'scanner' | 'manual'

interface CheckInShellProps {
  spaceId: string
  spaceName: string
  /** Fixed station values shown under the Arrival verification card (the page draws them). */
  specifications?: ReactNode
}

/**
 * Interactive Host Check-in portal shell managing capability-detected Camera Scanner
 * vs Manual Entry tabs, Server Action submission, and C1–C7 banners (STORY-10 design §3, STORY-17).
 * Laid out as Luke's #496 check-in: the scanner in a window frame on the left; the answer banner,
 * the Arrival verification card and the station specifications on the right.
 */
export function CheckInShell({ spaceId, spaceName, specifications }: CheckInShellProps) {
  const shouldReduceMotion = useReducedMotion()
  const supportsScanner = useSyncExternalStore(
    noopSubscribe,
    getBarcodeDetectorSupport,
    getServerBarcodeSupport,
  )
  const [selectedTab, setSelectedTab] = useState<CheckInTab | null>(null)
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [recentCheckIns, setRecentCheckIns] = useState<
    Array<{ id: string; unitLabel: string; checkedInAt: string }>
  >([])
  // Counts answers, so the banner announces the same answer twice in a row too.
  const [answerCount, setAnswerCount] = useState(0)
  const [formResetKey, setFormResetKey] = useState(0)
  // Counts answers to codes typed by hand, after which focus goes back to the field.
  const [manualAnswerCount, setManualAnswerCount] = useState(0)
  const tokenInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  const activeTab: CheckInTab = supportsScanner ? (selectedTab ?? 'scanner') : 'manual'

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
        const timeLabel = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })
        setRecentCheckIns((prev) =>
          [
            {
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              unitLabel: outcome.unitLabel,
              checkedInAt: timeLabel,
            },
            ...prev,
          ].slice(0, 6),
        )
      }
      if (source === 'manual') setManualAnswerCount((prev) => prev + 1)
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-ui="checkin-station" className="wq-ws-split w-full">
        <WorkspaceWindow
          here="Check-in desk"
          bodyClassName="grid gap-4 text-[#173c2d] sm:p-6"
        >
          <div className="space-y-1">
            <h2 className="font-heading text-[20px] leading-tight font-semibold tracking-tight text-[#173c2d]">
              Verify booking at {spaceName}
            </h2>
            <p className="text-[14px] text-[#3c4d41]">
              Scan the QR code or enter the booking code.
            </p>
          </div>

          {supportsScanner ? (
            <LayoutGroup id="checkin-method-tabs">
              <div
                role="tablist"
                aria-label="Check-in methods"
                className="wq-op-switch grid grid-cols-2"
              >
                <button
                  type="button"
                  role="tab"
                  id="tab-camera-scanner"
                  aria-selected={activeTab === 'scanner'}
                  aria-controls="panel-camera-scanner"
                  data-active={activeTab === 'scanner' ? 'true' : undefined}
                  onClick={() => setSelectedTab('scanner')}
                  className="wq-op-switch__opt w-full"
                >
                  {activeTab === 'scanner' ? (
                    <motion.span
                      layoutId="checkin-method-pill"
                      aria-hidden="true"
                      className="wq-op-switch__pill"
                      transition={
                        shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                      }
                    />
                  ) : null}
                  <Camera className="relative z-10 size-4 shrink-0" aria-hidden="true" />
                  <span className="relative z-10">Camera Scanner</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  id="tab-manual-entry"
                  aria-selected={activeTab === 'manual'}
                  aria-controls="panel-manual-entry"
                  data-active={activeTab === 'manual' ? 'true' : undefined}
                  onClick={() => setSelectedTab('manual')}
                  className="wq-op-switch__opt w-full"
                >
                  {activeTab === 'manual' ? (
                    <motion.span
                      layoutId="checkin-method-pill"
                      aria-hidden="true"
                      className="wq-op-switch__pill"
                      transition={
                        shouldReduceMotion ? { duration: 0 } : HOST_INDICATOR_SPRING
                      }
                    />
                  ) : null}
                  <Keyboard
                    className="relative z-10 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="relative z-10">Manual Entry</span>
                </button>
              </div>
            </LayoutGroup>
          ) : (
            <p className="rounded-[12px] border border-[#173c2d]/15 bg-[#f8f9f3] px-4 py-3 text-[14px] text-[#3c4d41]">
              This browser can&apos;t scan QR codes. Type the code instead.
            </p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {activeTab === 'scanner' && supportsScanner ? (
              <motion.div
                key="scanner-tab"
                id="panel-camera-scanner"
                role="tabpanel"
                aria-labelledby="tab-camera-scanner"
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={HOST_SPRING}
                className="space-y-5"
              >
                <CameraScanner
                  onDetected={(rawToken) => handleSubmitToken(rawToken, 'camera')}
                  isPending={isPending}
                  onUseManual={() => setSelectedTab('manual')}
                />
              </motion.div>
            ) : (
              // A tab panel only where there are tabs: without a QR reader, manual entry
              // is the whole page.
              <motion.div
                key="manual-tab"
                id="panel-manual-entry"
                role={supportsScanner ? 'tabpanel' : undefined}
                aria-labelledby={supportsScanner ? 'tab-manual-entry' : undefined}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? undefined : { opacity: 0, y: -4 }}
                transition={HOST_SPRING}
              >
                <ManualEntryForm
                  key={`manual-${formResetKey}`}
                  inputRef={tokenInputRef}
                  onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
                  isPending={isPending}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </WorkspaceWindow>

        <div className="grid gap-4">
          <CheckInResultBanner
            spaceId={spaceId}
            result={result}
            answerKey={answerCount}
          />

          {!result ? (
            <section
              aria-labelledby="arrival-verification-heading"
              className="wq-hs-panel grid gap-3 p-4 sm:p-5"
            >
              <h2
                id="arrival-verification-heading"
                className="font-heading text-[17px] font-semibold text-[#173c2d]"
              >
                Arrival verification
              </h2>
              <p className="text-[14px] leading-relaxed text-[#3c4d41]">
                Checking in a Seeker&apos;s 12-character booking code marks their unit
                Occupied and confirms their arrival within the wait window.
              </p>
              <dl className="divide-y divide-[#173c2d]/10 border-t border-[#173c2d]/12 text-[13px]">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <dt className="text-[#3c4d41]">Desk status</dt>
                  <dd className="font-mono font-medium text-[#173c2d]">
                    Ready for arrival
                  </dd>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                  <dt className="text-[#3c4d41]">Accepted format</dt>
                  <dd className="font-mono font-medium text-[#173c2d]">
                    QR or XXXX-XXXX-XXXX
                  </dd>
                </div>
              </dl>
            </section>
          ) : null}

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
                  Recent check-ins (this shift)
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
                    className="flex items-center justify-between gap-2 py-2"
                  >
                    <span className="font-medium text-[#173c2d]">
                      Unit {entry.unitLabel}
                    </span>
                    <span className="font-mono text-[12px] text-[#3c4d41] tabular-nums">
                      {entry.checkedInAt}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {specifications}
        </div>
      </div>
    </MotionConfig>
  )
}
