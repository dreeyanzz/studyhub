'use client'

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
} from 'framer-motion'
import { Camera, Keyboard, QrCode } from 'lucide-react'

import {
  HOST_INDICATOR_SPRING,
  HOST_SPRING,
} from '@/app/(dashboard)/host/_components/host-motion'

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
}

/**
 * Interactive Host Check-in portal shell managing capability-detected Camera Scanner
 * vs Manual Entry tabs, Server Action submission, and C1–C7 banners (STORY-10 design §3, STORY-17).
 */
export function CheckInShell({ spaceId, spaceName }: CheckInShellProps) {
  const shouldReduceMotion = useReducedMotion()
  const supportsScanner = useSyncExternalStore(
    noopSubscribe,
    getBarcodeDetectorSupport,
    getServerBarcodeSupport,
  )
  const [selectedTab, setSelectedTab] = useState<CheckInTab | null>(null)
  const [result, setResult] = useState<CheckInResult | null>(null)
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
      }
      if (source === 'manual') setManualAnswerCount((prev) => prev + 1)
    })
  }

  return (
    <MotionConfig reducedMotion="user">
      <div data-ui="checkin-station" className="grid w-full gap-4">
        <CheckInResultBanner spaceId={spaceId} result={result} answerKey={answerCount} />

        <div className="wq-hs-panel grid gap-4 p-5 text-[#173c2d] sm:p-6">
          <div className="flex items-start justify-between gap-3 rounded-[12px] bg-[#f8f9f3] p-4">
            <div className="space-y-1">
              <p className="font-heading text-[20px] leading-tight font-semibold tracking-tight text-[#173c2d]">
                Verify booking at {spaceName}
              </p>
              <p className="text-[14px] text-[#3c4d41]">
                Scan the QR code or enter the booking token.
              </p>
            </div>
            <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#215c3f]/22 bg-[#eff4e8] text-[#215c3f]">
              <QrCode className="size-5" aria-hidden="true" />
            </span>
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
                <div className="border-t border-[#173c2d]/13 pt-4">
                  <p className="mb-3 font-mono text-[13px] font-medium text-[#3c4d41]">
                    Or type the booking token manually
                  </p>
                  <ManualEntryForm
                    key={`fallback-${formResetKey}`}
                    inputRef={tokenInputRef}
                    onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
                    isPending={isPending}
                  />
                </div>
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
        </div>
      </div>
    </MotionConfig>
  )
}
