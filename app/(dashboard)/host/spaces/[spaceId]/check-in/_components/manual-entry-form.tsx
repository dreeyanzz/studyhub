'use client'

import { useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, RotateCcw } from 'lucide-react'

import { HOST_INTERACTIVE_SPRING } from '@/app/(dashboard)/host/_components/host-motion'
import { Label } from '@/components/ui/label'
import { normalizeToken } from '@/lib/check-in/normalize'
import { cn } from '@/lib/utils'

const TOKEN_LENGTH = 12

/**
 * Formats user typing into uppercase Crockford-normalized 4-character blocks
 * (`ABCD-EFGH-JKMN`) while keeping Backspace seamless at hyphen boundaries.
 */
export function formatManualTokenInput(raw: string): string {
  const clean = normalizeToken(raw).slice(0, TOKEN_LENGTH)
  const blocks: string[] = []
  for (let i = 0; i < clean.length; i += 4) {
    blocks.push(clean.slice(i, i + 4))
  }
  return blocks.join('-')
}

interface ManualEntryFormProps {
  onSubmitToken: (rawToken: string) => void
  isPending: boolean
  /** Lets the shell put focus back in the field after an answer. */
  inputRef?: React.RefObject<HTMLInputElement | null>
}

/**
 * Keyboard-first manual booking token entry form (STORY-10 design §3, STORY-17, TSK-10.4).
 */
export function ManualEntryForm({
  onSubmitToken,
  isPending,
  inputRef: sharedRef,
}: ManualEntryFormProps) {
  const shouldReduceMotion = useReducedMotion()
  const [value, setValue] = useState('')
  const ownRef = useRef<HTMLInputElement>(null)
  const inputRef = sharedRef ?? ownRef

  const normalized = normalizeToken(value).slice(0, TOKEN_LENGTH)
  const canSubmit = normalized.length === TOKEN_LENGTH && !isPending
  const fillRatio = normalized.length / TOKEN_LENGTH

  function handleChange(nextRaw: string) {
    setValue(formatManualTokenInput(nextRaw))
  }

  function handleClear() {
    setValue('')
    inputRef.current?.focus()
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSubmit) return
    onSubmitToken(normalized)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label
            htmlFor="booking-token-input"
            className="text-[14px] font-semibold text-[#173c2d]"
          >
            Booking token
          </Label>
          <span
            className={cn(
              'font-mono text-[13px] font-medium tabular-nums',
              normalized.length === TOKEN_LENGTH ? 'text-[#215c3f]' : 'text-[#3c4d41]',
            )}
          >
            {normalized.length}/{TOKEN_LENGTH}
          </span>
        </div>

        <input
          ref={inputRef}
          id="booking-token-input"
          name="token"
          type="text"
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="ABCD-EFGH-JKMN"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          // No maxLength: it cut a pasted "ABCD - EFGH - JKMN" to "ABCD-EFGH" before the
          // spaces were dropped. formatManualTokenInput already stops at 12 characters.
          aria-describedby="booking-token-help"
          className="wq-op-input min-h-12 font-mono text-[19px] font-medium tracking-[0.14em] uppercase"
        />

        <div
          aria-hidden="true"
          className="h-1.5 w-full overflow-hidden rounded-full bg-[#e5eddc]"
        >
          <div
            className="h-full rounded-full bg-[#215c3f] transition-all duration-150"
            style={{ width: `${Math.round(fillRatio * 100)}%` }}
          />
        </div>

        <p id="booking-token-help" className="text-[13px] leading-snug text-[#3c4d41]">
          Enter the 12-character code shown on the Seeker&apos;s hold card. Hyphens and
          spaces are added or ignored automatically ({normalized.length}/{TOKEN_LENGTH}).
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <motion.button
          type="submit"
          disabled={!canSubmit}
          whileHover={shouldReduceMotion || !canSubmit ? undefined : { y: -1 }}
          whileTap={shouldReduceMotion || !canSubmit ? undefined : { scale: 0.98 }}
          transition={HOST_INTERACTIVE_SPRING}
          className="wq-hs-btn wq-hs-btn--primary min-h-12 flex-1 disabled:cursor-not-allowed disabled:opacity-50 sm:flex-initial"
        >
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>{isPending ? 'Checking in…' : 'Check In'}</span>
        </motion.button>

        {value.length > 0 ? (
          <button
            type="button"
            onClick={handleClear}
            disabled={isPending}
            className="wq-hs-btn wq-hs-btn--outline min-h-12"
          >
            <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
            <span>Clear</span>
          </button>
        ) : null}
      </div>
    </form>
  )
}
