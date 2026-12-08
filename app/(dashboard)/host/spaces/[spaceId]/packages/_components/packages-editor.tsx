'use client'

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { SpaceRateCard } from '@/components/packages/space-rate-card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { SpacePackage } from '@/lib/data/packages'
import { formatPackageDuration } from '@/lib/packages/overtime'
import {
  PACKAGE_CATEGORY_SUGGESTIONS,
  PRESET_RATE_PACKAGES,
  saveSpacePackagesSchema,
} from '@/lib/validation/packages'

import { saveSpacePackagesAction } from '../actions'

const QUICK_DURATION_OPTIONS = [
  { label: '1 hr', minutes: 60 },
  { label: '2 hrs', minutes: 120 },
  { label: '4 hrs', minutes: 240 },
  { label: '8 hrs', minutes: 480 },
  { label: '12 hrs', minutes: 720 },
] as const

function effectiveHourlyLabel(pricePhp: string, durationMinutes: string): string | null {
  const price = Number(pricePhp)
  const mins = Number(durationMinutes)
  if (!Number.isFinite(price) || !Number.isFinite(mins) || mins < 15 || price <= 0) {
    return null
  }
  const perHour = Math.round((price / mins) * 60)
  return `≈ ₱${perHour.toLocaleString()}/hr`
}

interface EditablePackage {
  localId: string
  category: string
  name: string
  durationMinutes: string
  pricePhp: string
  subtitle: string
}

interface PackagesEditorProps {
  spaceId: string
  initialOvertimeRatePhp: number
  initialAllowsOpenTime?: boolean
  initialOpenTimeRatePhp?: number | null
  initialPackages: SpacePackage[]
}

function toEditable(pkg: SpacePackage): EditablePackage {
  return {
    localId: pkg.id,
    category: pkg.category,
    name: pkg.name,
    durationMinutes: String(pkg.duration_minutes),
    pricePhp: String(pkg.price_php),
    subtitle: pkg.subtitle ?? '',
  }
}

export function PackagesEditor({
  spaceId,
  initialOvertimeRatePhp,
  initialAllowsOpenTime = false,
  initialOpenTimeRatePhp = null,
  initialPackages,
}: PackagesEditorProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [overtimeRate, setOvertimeRate] = useState(String(initialOvertimeRatePhp))
  const [allowsOpenTime, setAllowsOpenTime] = useState(Boolean(initialAllowsOpenTime))
  const [openTimeRate, setOpenTimeRate] = useState(
    String(initialOpenTimeRatePhp ?? initialOvertimeRatePhp ?? 50),
  )
  const [rows, setRows] = useState<EditablePackage[]>(() =>
    initialPackages.map(toEditable),
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)

  function handleAddRow() {
    setSavedNotice(false)
    setErrorMessage(null)
    if (rows.length >= 20) {
      setErrorMessage('You can configure up to 20 rate packages per Space.')
      return
    }
    setRows((prev) => [
      ...prev,
      {
        localId: `pkg-${crypto.randomUUID().slice(0, 8)}`,
        category: prev[prev.length - 1]?.category || 'Standard Desk',
        name: '',
        durationMinutes: '60',
        pricePhp: '50',
        subtitle: '',
      },
    ])
  }

  function handleLoadPresets() {
    setSavedNotice(false)
    setErrorMessage(null)
    setRows(
      PRESET_RATE_PACKAGES.map((preset, idx) => ({
        localId: `preset-${idx}-${crypto.randomUUID().slice(0, 6)}`,
        category: preset.category,
        name: preset.name,
        durationMinutes: String(preset.duration_minutes),
        pricePhp: String(preset.price_php),
        subtitle: preset.subtitle ?? '',
      })),
    )
  }

  function updateRow(localId: string, patch: Partial<EditablePackage>) {
    setSavedNotice(false)
    setRows((prev) => prev.map((r) => (r.localId === localId ? { ...r, ...patch } : r)))
  }

  function removeRow(localId: string) {
    setSavedNotice(false)
    setRows((prev) => prev.filter((r) => r.localId !== localId))
  }

  function moveRow(index: number, delta: -1 | 1) {
    const target = index + delta
    if (target < 0 || target >= rows.length) return
    setSavedNotice(false)
    setRows((prev) => {
      const next = [...prev]
      const current = next[index]
      const swapped = next[target]
      if (!current || !swapped) return prev
      next[index] = swapped
      next[target] = current
      return next
    })
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setErrorMessage(null)
    setSavedNotice(false)

    const payload = {
      spaceId,
      overtimeRatePhp: Number(overtimeRate),
      allowsOpenTime,
      openTimeRatePhp:
        allowsOpenTime && openTimeRate.trim() !== '' ? Number(openTimeRate) : null,
      packages: rows.map((r, index) => ({
        category: r.category,
        name: r.name,
        duration_minutes: Number(r.durationMinutes),
        price_php: Number(r.pricePhp),
        subtitle: r.subtitle,
        position: index,
      })),
    }

    const parsed = saveSpacePackagesSchema.safeParse(payload)
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? 'Please check your package entries.',
      )
      return
    }

    startTransition(async () => {
      const result = await saveSpacePackagesAction(parsed.data)
      if (!result.success) {
        setErrorMessage(result.formError ?? 'Could not save rate packages.')
        return
      }
      setSavedNotice(true)
      router.refresh()
    })
  }

  const previewPackages = rows
    .filter((r) => r.name.trim().length > 0 && Number(r.durationMinutes) >= 15)
    .map((r) => ({
      category: r.category.trim() || 'Standard Desk',
      name: r.name.trim(),
      duration_minutes: Math.max(
        15,
        Math.min(1440, Math.floor(Number(r.durationMinutes) || 60)),
      ),
      price_php: Math.max(0, Math.floor(Number(r.pricePhp) || 0)),
      subtitle: r.subtitle.trim() || null,
    }))

  const previewOvertimeRate = Number.isFinite(Number(overtimeRate))
    ? Math.max(0, Math.floor(Number(overtimeRate)))
    : 50
  const previewOpenTimeRate =
    allowsOpenTime && openTimeRate.trim() !== '' && Number.isFinite(Number(openTimeRate))
      ? Math.max(0, Math.floor(Number(openTimeRate)))
      : null

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
      <form onSubmit={handleSave} className="space-y-5">
        {errorMessage ? (
          <Alert
            variant="destructive"
            role="alert"
            className="rounded-xl border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
          >
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        ) : null}

        {savedNotice ? (
          <Alert
            role="status"
            className="rounded-xl border border-[#215c3f]/30 bg-[#215c3f]/10 text-[#102b20]"
          >
            <CheckCircle2 className="size-4 text-[#215c3f]" />
            <AlertDescription className="font-medium text-[#102b20]">
              Rates &amp; packages saved. Seekers now see your updated rate menu and
              overtime policy.
            </AlertDescription>
          </Alert>
        ) : null}

        {/* Overtime Rate Card */}
        <div className="rounded-2xl border border-[#102b20]/12 bg-[#ffffff] p-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-semibold text-[#102b20]">
                Overtime Surcharge Policy
              </h2>
              <p className="text-xs text-[#102b20]/65">
                Applied per started hour after a 5-minute grace period when a Seeker stays
                past their package limit. Settled at your front desk upon check-out.
              </p>
            </div>
            <div className="w-full max-w-[190px] space-y-1.5">
              <Label
                htmlFor="host-overtime-rate"
                className="text-xs font-semibold text-[#102b20]"
              >
                Overtime rate (₱ / hr)
              </Label>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                >
                  ₱
                </span>
                <Input
                  id="host-overtime-rate"
                  type="number"
                  min={0}
                  max={10000}
                  step={1}
                  value={overtimeRate}
                  onChange={(e) => {
                    setSavedNotice(false)
                    setOvertimeRate(e.target.value)
                  }}
                  className="min-h-12 pr-12 pl-8 font-mono tabular-nums"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                >
                  / hr
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Opt-in Open-Time Seating Card */}
        <div className="rounded-2xl border border-[#102b20]/12 bg-[#ffffff] p-5 shadow-xs">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <label
                htmlFor="host-allows-open-time"
                className="block cursor-pointer text-base font-semibold text-[#102b20]"
              >
                Allow Open-time seating (pay-as-you-stay)
              </label>
              <p className="text-xs text-[#102b20]/65">
                Off by default. Turn this on only if Seekers and walk-in guests may sit
                without picking a fixed pass and pay an hourly rate upon checkout.
              </p>
            </div>
            <input
              id="host-allows-open-time"
              type="checkbox"
              checked={allowsOpenTime}
              onChange={(e) => {
                setSavedNotice(false)
                setErrorMessage(null)
                setAllowsOpenTime(e.target.checked)
              }}
              className="mt-1 size-5 shrink-0 cursor-pointer rounded border-[#102b20]/30 accent-[#215c3f]"
            />
          </div>

          {allowsOpenTime ? (
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3 border-t border-[#102b20]/10 pt-4">
              <div className="min-w-0 flex-1 space-y-1">
                <Label
                  htmlFor="host-open-time-rate"
                  className="text-xs font-semibold text-[#102b20]"
                >
                  Open-time hourly rate (₱ / hr) <span className="text-[#7a1a12]">*</span>
                </Label>
                <p className="text-xs text-[#102b20]/65">
                  Billed per started hour from QR check-in (1-hour minimum), settled at
                  your front desk upon check-out.
                </p>
              </div>
              <div className="w-full max-w-[190px] space-y-1.5">
                <div className="relative flex items-center">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                  >
                    ₱
                  </span>
                  <Input
                    id="host-open-time-rate"
                    type="number"
                    min={0}
                    max={10000}
                    step={1}
                    value={openTimeRate}
                    onChange={(e) => {
                      setSavedNotice(false)
                      setOpenTimeRate(e.target.value)
                    }}
                    required
                    className="min-h-12 pr-12 pl-8 font-mono tabular-nums"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                  >
                    / hr
                  </span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Rate Packages List */}
        <div className="rounded-2xl border border-[#102b20]/12 bg-[#ffffff] p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#102b20]/10 pb-4">
            <div>
              <h2 className="text-base font-semibold text-[#102b20]">
                Custom Rate Packages ({rows.length}/20)
              </h2>
              <p className="text-xs text-[#102b20]/65">
                Group passes by seat type (e.g. Standard Desk, Private Pod) with clear
                duration limits.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleLoadPresets}
                className="min-h-12 gap-1.5 border-[#102b20]/20 text-[#102b20] hover:bg-[#f8f9f3]"
              >
                <Sparkles className="size-4 text-[#215c3f]" aria-hidden="true" />
                Load study-hub presets
              </Button>
              <Button
                type="button"
                onClick={handleAddRow}
                className="min-h-12 gap-1.5 bg-[#215c3f] text-[#ffffff] hover:bg-[#173c2d]"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add package
              </Button>
            </div>
          </div>

          <datalist id="package-category-suggestions">
            {PACKAGE_CATEGORY_SUGGESTIONS.map((cat) => (
              <option key={cat} value={cat} />
            ))}
          </datalist>

          {rows.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-[#102b20]/20 bg-[#f8f9f3] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[#102b20]">No rate packages yet</p>
              <p className="mt-1 text-xs text-[#102b20]/65">
                Add your own packages or load popular study-hub presets (Hourly, Half Day,
                Day Pass, Night Owl) in one click.
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {rows.map((row, idx) => (
                <div
                  key={row.localId}
                  className="rounded-xl border border-[#102b20]/12 bg-[#f8f9f3]/70 p-4"
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#215c3f]">
                        Package #{idx + 1}
                      </span>
                      {Number(row.durationMinutes) >= 15 ? (
                        <span className="inline-flex items-center rounded-full bg-[#102b20] px-2.5 py-0.5 text-[11px] font-semibold text-[#e7cb83]">
                          {formatPackageDuration(Number(row.durationMinutes))}
                        </span>
                      ) : null}
                      {effectiveHourlyLabel(row.pricePhp, row.durationMinutes) ? (
                        <span className="inline-flex items-center rounded-full bg-[#215c3f]/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#215c3f] tabular-nums">
                          {effectiveHourlyLabel(row.pricePhp, row.durationMinutes)}
                        </span>
                      ) : null}
                      {Number(row.pricePhp) > 0 ? (
                        <span className="inline-flex items-center rounded-full border border-[#102b20]/15 bg-[#ffffff] px-2.5 py-0.5 text-[11px] font-medium text-[#102b20]/75 tabular-nums">
                          Stripe: ₱{Number(row.pricePhp).toLocaleString()}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => moveRow(idx, -1)}
                        aria-label={`Move package ${idx + 1} up`}
                        className="min-h-12 min-w-12"
                      >
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={idx === rows.length - 1}
                        onClick={() => moveRow(idx, 1)}
                        aria-label={`Move package ${idx + 1} down`}
                        className="min-h-12 min-w-12"
                      >
                        <ArrowDown className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeRow(row.localId)}
                        aria-label={`Remove package ${idx + 1}`}
                        className="min-h-12 min-w-12 text-[#7a1a12] hover:bg-[#fdf3f2] hover:text-[#7a1a12]"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label
                        htmlFor={`pkg-cat-${row.localId}`}
                        className="text-xs font-semibold text-[#102b20]"
                      >
                        Seat category <span className="text-[#7a1a12]">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {PACKAGE_CATEGORY_SUGGESTIONS.map((cat) => {
                          const active = row.category.trim() === cat
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => updateRow(row.localId, { category: cat })}
                              className={`min-h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                                active
                                  ? 'border-[#215c3f] bg-[#215c3f] text-[#ffffff]'
                                  : 'border-[#102b20]/15 bg-[#ffffff] text-[#102b20] hover:border-[#215c3f]'
                              }`}
                            >
                              {cat}
                            </button>
                          )
                        })}
                      </div>
                      <Input
                        id={`pkg-cat-${row.localId}`}
                        list="package-category-suggestions"
                        value={row.category}
                        onChange={(e) =>
                          updateRow(row.localId, { category: e.target.value })
                        }
                        placeholder="Or type a custom category (e.g. Quiet Cubicle)"
                        maxLength={40}
                        required
                        className="min-h-12 bg-[#ffffff]"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label
                        htmlFor={`pkg-name-${row.localId}`}
                        className="text-xs font-semibold text-[#102b20]"
                      >
                        Pass name <span className="text-[#7a1a12]">*</span>
                      </Label>
                      <Input
                        id={`pkg-name-${row.localId}`}
                        value={row.name}
                        onChange={(e) => updateRow(row.localId, { name: e.target.value })}
                        placeholder="e.g. Hourly, Half Day, Day Pass, Night Owl"
                        maxLength={60}
                        required
                        className="min-h-12 bg-[#ffffff]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`pkg-dur-${row.localId}`}
                        className="text-xs font-semibold text-[#102b20]"
                      >
                        Stay duration <span className="text-[#7a1a12]">*</span>
                      </Label>
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_DURATION_OPTIONS.map((opt) => {
                          const active = Number(row.durationMinutes) === opt.minutes
                          return (
                            <button
                              key={opt.minutes}
                              type="button"
                              onClick={() => {
                                const hrs = opt.minutes / 60
                                const autoPattern = /^\d+-hour access, anytime$/i
                                const nextSub = autoPattern.test(row.subtitle.trim())
                                  ? `${hrs}-hour access, anytime`
                                  : row.subtitle
                                updateRow(row.localId, {
                                  durationMinutes: String(opt.minutes),
                                  subtitle: nextSub,
                                })
                              }}
                              className={`min-h-9 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                                active
                                  ? 'border-[#102b20] bg-[#102b20] text-[#e7cb83]'
                                  : 'border-[#102b20]/15 bg-[#ffffff] text-[#102b20] hover:border-[#215c3f]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          )
                        })}
                      </div>
                      <div className="relative flex items-center">
                        <Input
                          id={`pkg-dur-${row.localId}`}
                          type="number"
                          min={15}
                          max={1440}
                          step={15}
                          value={row.durationMinutes}
                          onChange={(e) =>
                            updateRow(row.localId, { durationMinutes: e.target.value })
                          }
                          placeholder="e.g. 240"
                          required
                          className="min-h-12 bg-[#ffffff] pr-14 font-mono tabular-nums"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                        >
                          mins
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`pkg-price-${row.localId}`}
                        className="text-xs font-semibold text-[#102b20]"
                      >
                        Package price (₱ PHP) <span className="text-[#7a1a12]">*</span>
                      </Label>
                      <p className="text-[11px] text-[#3c4d41]">
                        Charged via Stripe when a Seeker books this pass.
                      </p>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                        >
                          ₱
                        </span>
                        <Input
                          id={`pkg-price-${row.localId}`}
                          type="number"
                          min={0}
                          max={100000}
                          step={1}
                          value={row.pricePhp}
                          onChange={(e) =>
                            updateRow(row.localId, { pricePhp: e.target.value })
                          }
                          placeholder="e.g. 180"
                          required
                          className="min-h-12 bg-[#ffffff] pl-8 font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1">
                    <Label
                      htmlFor={`pkg-sub-${row.localId}`}
                      className="text-xs font-medium text-[#102b20]"
                    >
                      Short note (optional)
                    </Label>
                    <Input
                      id={`pkg-sub-${row.localId}`}
                      value={row.subtitle}
                      onChange={(e) =>
                        updateRow(row.localId, { subtitle: e.target.value })
                      }
                      placeholder="e.g. 4-hour access, anytime · includes brewed coffee"
                      maxLength={100}
                      className="min-h-12 bg-[#ffffff]"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex justify-end border-t border-[#102b20]/10 pt-4">
            <Button
              type="submit"
              disabled={isPending}
              className="min-h-12 gap-2 bg-[#102b20] px-6 text-[#ffffff] hover:bg-[#173c2d]"
            >
              {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
              Save Rates &amp; Packages
            </Button>
          </div>
        </div>
      </form>

      {/* Live Seeker Preview */}
      <div className="space-y-2 lg:sticky lg:top-24">
        <p className="text-xs font-semibold tracking-[0.14em] text-[#215c3f] uppercase">
          Live Seeker Preview
        </p>
        <SpaceRateCard
          packages={previewPackages}
          overtimeRatePhp={previewOvertimeRate}
          allowsOpenTime={allowsOpenTime}
          openTimeRatePhp={previewOpenTimeRate}
          compact
        />
      </div>
    </div>
  )
}
