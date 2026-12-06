'use client'

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from 'react'
import { Camera, Keyboard } from 'lucide-react'

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { cn } from '@/lib/utils'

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
 * vs Manual Entry tabs, Server Action submission, and C1–C7 banners (STORY-10 design §3).
 */
export function CheckInShell({ spaceId, spaceName }: CheckInShellProps) {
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
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
      <Card className="overflow-hidden rounded-xl border border-foreground/11 bg-card p-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
        <div className="flex items-center gap-3 border-b border-foreground/10 bg-surface-subtle/60 px-4 py-2.5">
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
            <span className="size-2.5 rounded-full bg-foreground/15" />
          </span>
          <span className="text-xs text-muted-foreground">
            Host <span className="mx-1 opacity-50">/</span>{' '}
            <strong className="font-medium text-foreground">Check-in desk</strong>
          </span>
        </div>

        <CardHeader className="space-y-1 px-5 pt-5 pb-3">
          <CardTitle className="font-heading text-lg font-medium tracking-[-0.015em]">
            Verify booking at {spaceName}
          </CardTitle>
          <CardDescription>Scan the QR code or enter the booking code.</CardDescription>
        </CardHeader>

        <CardContent className="space-y-5 px-5 pb-6">
          {supportsScanner ? (
            <div
              role="tablist"
              aria-label="Check-in methods"
              className="grid grid-cols-2 gap-1 rounded-lg border border-foreground/12 bg-surface-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                id="tab-camera-scanner"
                aria-selected={activeTab === 'scanner'}
                aria-controls="panel-camera-scanner"
                onClick={() => setSelectedTab('scanner')}
                className={cn(
                  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-3 py-2 text-center text-sm font-medium whitespace-normal transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none',
                  activeTab === 'scanner'
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                )}
              >
                <Camera className="size-4 shrink-0" aria-hidden="true" />
                Camera Scanner
              </button>

              <button
                type="button"
                role="tab"
                id="tab-manual-entry"
                aria-selected={activeTab === 'manual'}
                aria-controls="panel-manual-entry"
                onClick={() => setSelectedTab('manual')}
                className={cn(
                  'inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-3 py-2 text-center text-sm font-medium whitespace-normal transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none',
                  activeTab === 'manual'
                    ? 'bg-primary text-primary-foreground shadow-2xs'
                    : 'text-muted-foreground hover:bg-card hover:text-foreground',
                )}
              >
                <Keyboard className="size-4 shrink-0" aria-hidden="true" />
                Manual Entry
              </button>
            </div>
          ) : (
            <p className="rounded-lg border border-foreground/10 bg-surface-subtle px-4 py-3 text-sm text-muted-foreground">
              This browser can&apos;t scan QR codes. Type the code instead.
            </p>
          )}

          {activeTab === 'scanner' && supportsScanner ? (
            <div
              id="panel-camera-scanner"
              role="tabpanel"
              aria-labelledby="tab-camera-scanner"
              className="space-y-6"
            >
              <CameraScanner
                onDetected={(rawToken) => handleSubmitToken(rawToken, 'camera')}
                isPending={isPending}
                onUseManual={() => setSelectedTab('manual')}
              />
              <div className="border-t border-foreground/10 pt-4">
                <p className="mb-3 text-xs font-medium text-muted-foreground">
                  Or type the booking token manually
                </p>
                <ManualEntryForm
                  key={`fallback-${formResetKey}`}
                  inputRef={tokenInputRef}
                  onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
                  isPending={isPending}
                />
              </div>
            </div>
          ) : (
            // A tab panel only where there are tabs: without a QR reader, manual entry
            // is the whole page.
            <div
              id="panel-manual-entry"
              role={supportsScanner ? 'tabpanel' : undefined}
              aria-labelledby={supportsScanner ? 'tab-manual-entry' : undefined}
            >
              <ManualEntryForm
                key={`manual-${formResetKey}`}
                inputRef={tokenInputRef}
                onSubmitToken={(rawToken) => handleSubmitToken(rawToken, 'manual')}
                isPending={isPending}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <CheckInResultBanner spaceId={spaceId} result={result} answerKey={answerCount} />

        {!result ? (
          <div className="rounded-xl border border-foreground/11 bg-card p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_1px_2px_rgba(23,60,45,0.05)]">
            <h2 className="font-heading text-base font-medium text-foreground">
              Arrival verification
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Checking in a Seeker&apos;s 12-character booking code marks their unit
              Occupied and confirms their arrival within the wait window.
            </p>
            <dl className="mt-4 divide-y divide-foreground/8 border-t border-foreground/10 text-xs">
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">Desk status</dt>
                <dd className="font-mono font-medium text-foreground">
                  Ready for arrival
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-muted-foreground">Accepted format</dt>
                <dd className="font-mono font-medium text-foreground">
                  QR or XXXX-XXXX-XXXX
                </dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>
    </div>
  )
}
