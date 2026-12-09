'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  Armchair,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  DoorClosed,
  ImagePlus,
  Loader2,
  MapPin,
  Pencil,
  PersonStanding,
  Plus,
  Send,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { z } from 'zod'

import type { CuratedTagOption } from '@/app/(dashboard)/host/spaces/[spaceId]/tags/_components/tag-form'
import { SpaceRateCard } from '@/components/packages/space-rate-card'
import { SeatMapGrid } from '@/components/seat-map/seat-map-grid'
import { SeatMapTile } from '@/components/seat-map/seat-map-tile'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  GRID_COLS,
  MAX_GRID_COLS,
  hasCollision,
  type SeatMapUnit,
  type SeatMapZone,
  type UnitType,
} from '@/lib/seat-map/grid'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import {
  CEBU_DISTRICTS,
  geocodeCebuAddress,
  reverseGeocodeCebuPin,
} from '@/lib/geo/nominatim'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'
import { formatPackageDuration } from '@/lib/packages/overtime'
import { completeSpaceWizardSchema } from '@/lib/validation/complete-space'
import {
  PACKAGE_CATEGORY_SUGGESTIONS,
  PRESET_RATE_PACKAGES,
  openTimeRateSchema,
  overtimeRateSchema,
  spacePackageInputSchema,
} from '@/lib/validation/packages'
import { WAIT_WINDOW_OPTIONS } from '@/lib/validation/reservation'
import type { PriceTier } from '@/lib/validation/search'
import { addUnitSchema, zoneNameSchema } from '@/lib/validation/seat-map'
import { spaceSchema } from '@/lib/validation/space'
import {
  ALLOWED_PHOTO_MIME_TYPES,
  photoFileMetadataSchema,
} from '@/lib/validation/space-photos'
import { spaceTagsSchema } from '@/lib/validation/tags'

import {
  finalizeCompleteSpaceAction,
  prepareCompleteSpaceAction,
  rollbackIncompleteSpaceAction,
} from '../actions'
import { HOST_SPRING } from './host-motion'
import { MapPinPicker } from './map-pin-picker'

interface CreateSpaceWizardDialogProps {
  curatedTags: CuratedTagOption[]
  triggerLabel?: string
  triggerClassName?: string
  triggerVariant?: 'brass' | 'default'
}

interface WizardStagedZone {
  tempId: string
  name: string
}

interface WizardStagedUnit {
  tempId: string
  zoneTempId: string
  unitType: UnitType
  label: string
  capacity: number | null
  row: number
  col: number
  colSpan: number
}

interface WizardStagedPhoto {
  id: string
  file: File
  previewUrl: string
}

interface WizardStagedPackage {
  localId: string
  category: string
  name: string
  durationMinutes: string
  pricePhp: string
  subtitle: string
}

const STEPS = [
  { id: 1, title: 'Details & Pin', short: 'Details' },
  { id: 2, title: 'Hours & Tier', short: 'Schedule' },
  { id: 3, title: 'Rate Menu & Overtime', short: 'Rate Menu' },
  { id: 4, title: 'Seat Map', short: 'Seat Map' },
  { id: 5, title: 'Photos', short: 'Photos' },
  { id: 6, title: 'Tags & Submit', short: 'Tags & Review' },
] as const

const PRICE_TIER_OPTIONS: { value: PriceTier; label: string; hint: string }[] = [
  { value: 'free', label: 'Free', hint: 'Public or community Space' },
  { value: 'budget', label: 'Budget', hint: 'Under ₱150 / session' },
  { value: 'standard', label: 'Standard', hint: '₱150–₱350 / session' },
  { value: 'premium', label: 'Premium', hint: '₱350+ premium Space' },
]

const TAG_CATEGORY_HEADINGS: { id: string; heading: string }[] = [
  { id: 'wifi', heading: 'Wi-Fi' },
  { id: 'power', heading: 'Power outlets' },
  { id: 'noise', heading: 'Noise level' },
  { id: 'ac', heading: 'Air conditioning' },
]

type SeatingPreset = 'table' | 'long_desk' | 'solo_cubicle' | 'standing_desk' | 'room'

const SEATING_PRESET_OPTIONS: {
  id: SeatingPreset
  unitType: UnitType
  label: string
  prefix: string
  icon: typeof Armchair
}[] = [
  { id: 'table', unitType: 'seat', label: 'Table', prefix: 'T', icon: Armchair },
  {
    id: 'long_desk',
    unitType: 'seat',
    label: 'Long desk',
    prefix: 'LD',
    icon: Armchair,
  },
  {
    id: 'solo_cubicle',
    unitType: 'seat',
    label: 'Solo cubicle',
    prefix: 'SC',
    icon: Armchair,
  },
  {
    id: 'standing_desk',
    unitType: 'standing_desk',
    label: 'Standing desk',
    prefix: 'SD',
    icon: PersonStanding,
  },
  {
    id: 'room',
    unitType: 'room',
    label: 'Private room / pod',
    prefix: 'R',
    icon: DoorClosed,
  },
]

const textareaClassName =
  'min-h-24 w-full min-w-0 rounded-[12px] border border-[#173c2d]/20 bg-white px-3.5 py-2.5 text-base text-[#173c2d] shadow-2xs transition-colors outline-none placeholder:text-[#3c4d41]/70 hover:border-[#215c3f]/55 focus-visible:border-[#215c3f] focus-visible:ring-3 focus-visible:ring-[#215c3f]/25 md:text-sm'

const selectClassName =
  'h-12 w-full min-w-0 rounded-[12px] border border-[#173c2d]/20 bg-white px-3.5 py-2 text-base text-[#173c2d] shadow-2xs transition-colors outline-none hover:border-[#215c3f]/55 focus-visible:border-[#215c3f] focus-visible:ring-3 focus-visible:ring-[#215c3f]/25 md:text-sm'

const WIZARD_DRAFT_KEY = 'worq.host.create-space-draft.v1'

function formatSchedulePreview(opensAt: string, closesAt: string): string {
  if (!opensAt || !closesAt) return 'Set opening and closing times.'
  if (opensAt === closesAt) return 'Open 24 hours daily'
  const [oh = 0, om = 0] = opensAt.split(':').map(Number)
  const [ch = 0, cm = 0] = closesAt.split(':').map(Number)
  const openMin = oh * 60 + om
  const closeMin = ch * 60 + cm
  const overnight = closeMin < openMin
  const diffMin = overnight ? 1440 - openMin + closeMin : closeMin - openMin
  const hrs = Math.round((diffMin / 60) * 10) / 10
  return overnight
    ? `Overnight ${opensAt} – ${closesAt} (${hrs} hrs)`
    : `Open ${opensAt} – ${closesAt} (${hrs} hrs)`
}

/**
 * Floating 5-Step Host Create Space Wizard (`Dialog`) launched directly from
 * `/host` so the Host Dashboard remains dedicated to analytics & segregated Spaces,
 * while ensuring Seat Map, Photos, and Tags are complete before Admin submission.
 */
export function CreateSpaceWizardDialog({
  curatedTags,
  triggerLabel = 'Add a Space',
  triggerClassName,
  triggerVariant = 'default',
}: CreateSpaceWizardDialogProps) {
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<number>(1)
  const [stepDirection, setStepDirection] = useState<1 | -1>(1)
  const stepBodyRef = useRef<HTMLDivElement>(null)
  const keepEditingRef = useRef<HTMLButtonElement>(null)

  function navigateToStep(nextStep: number) {
    setStepDirection(nextStep >= step ? 1 : -1)
    setStep(nextStep)
    requestAnimationFrame(() => {
      stepBodyRef.current?.scrollTo({ top: 0, behavior: 'auto' })
    })
  }

  // Step 1: Space Basics & Metro Cebu Pin
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [description, setDescription] = useState('')
  const [latitude, setLatitude] = useState('')
  const [longitude, setLongitude] = useState('')
  const [stepErrors, setStepErrors] = useState<Record<string, string>>({})

  // Step 2: Schedule, Wait Window & Price Tier
  const [opensAt, setOpensAt] = useState('08:00')
  const [closesAt, setClosesAt] = useState('20:00')
  const [maxWaitWindowMinutes, setMaxWaitWindowMinutes] = useState('60')
  const [priceTier, setPriceTier] = useState<PriceTier>('budget')

  // Step 3: Mandatory Rate Menu & Overtime Policy
  const [overtimeRatePhp, setOvertimeRatePhp] = useState('50')
  const [allowsOpenTime, setAllowsOpenTime] = useState(false)
  const [openTimeRatePhp, setOpenTimeRatePhp] = useState('50')
  const [ratePackages, setRatePackages] = useState<WizardStagedPackage[]>([])
  const [expandedPackageId, setExpandedPackageId] = useState<string | null>(null)
  const [rateError, setRateError] = useState<string | null>(null)
  const [rateFieldErrors, setRateFieldErrors] = useState<Record<string, string>>({})

  // [H1] Explicit Address <-> Map Pin sync state
  const [geoSyncNote, setGeoSyncNote] = useState<string | null>(null)
  const [geocodingAddress, setGeocodingAddress] = useState(false)
  const [suggestedPin, setSuggestedPin] = useState<{
    label: string
    latitude: number
    longitude: number
  } | null>(null)
  const [suggestedAddress, setSuggestedAddress] = useState<string | null>(null)

  // [H2] Vertical & horizontal seat map extension state
  const [wizardExtraRows, setWizardExtraRows] = useState(1)
  const [wizardExtraCols, setWizardExtraCols] = useState(0)

  // [H4] Smart Auto-Jump Submit missing-field highlight
  const [missingJumpTarget, setMissingJumpTarget] = useState<{
    fieldId: string
    message: string
  } | null>(null)

  // Step 3: Interactive 6-Col Seat Map Builder
  const [zones, setZones] = useState<WizardStagedZone[]>([
    { tempId: 'zone-default', name: 'Main Study Hall' },
  ])
  const [activeZoneId, setActiveZoneId] = useState('zone-default')
  const [newZoneName, setNewZoneName] = useState('')
  const [zoneError, setZoneError] = useState<string | null>(null)
  const [units, setUnits] = useState<WizardStagedUnit[]>([])
  const [seatingPreset, setSeatingPreset] = useState<SeatingPreset>('table')
  const [placingType, setPlacingType] = useState<UnitType>('seat')
  const [roomWidth, setRoomWidth] = useState('2')
  const [roomCapacity, setRoomCapacity] = useState('4')
  const [customUnitLabel, setCustomUnitLabel] = useState('')
  const [unitError, setUnitError] = useState<string | null>(null)

  // Step 4: Mandatory Space Photos (1-5)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<WizardStagedPhoto[]>([])
  const [photoError, setPhotoError] = useState<string | null>(null)

  // Step 5: Mandatory Amenity & Custom Tags
  const [selectedCuratedIds, setSelectedCuratedIds] = useState<Set<string>>(
    () => new Set(),
  )
  const [customTagNames, setCustomTagNames] = useState<string[]>([])
  const [customTagDraft, setCustomTagDraft] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)

  // Final Submit Lifecycle
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitProgress, setSubmitProgress] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const progressiveSubmitLabel = useProgressiveActionLabel(
    isSubmitting,
    PROGRESSIVE_STAGES.hostCreateSpace,
  )

  // [H1] Explicit forward geocode: runs only when the Host clicks "Find on map"
  // (respects Nominatim usage policy; district fallback is offered as a suggestion).
  async function handleWizardFindOnMap() {
    const raw = address.trim()
    if (raw.length < 3 || geocodingAddress) return
    setGeocodingAddress(true)
    setSuggestedPin(null)
    setGeoSyncNote(null)
    try {
      const match = await geocodeCebuAddress(raw)
      if (!match) {
        setGeoSyncNote(
          'No exact match found in Metro Cebu — click the map to place your pin.',
        )
        return
      }
      if (match.source === 'nominatim') {
        setLatitude(match.latitude.toFixed(6))
        setLongitude(match.longitude.toFixed(6))
        setGeoSyncNote(`Pin matched to ${match.matchedLabel}`)
      } else {
        setSuggestedPin({
          label: match.matchedLabel,
          latitude: match.latitude,
          longitude: match.longitude,
        })
      }
    } finally {
      setGeocodingAddress(false)
    }
  }

  // [H1] Reverse geocode: dropping/dragging the pin offers a suggested address
  // without overwriting floor/unit details the Host already typed.
  async function handleWizardPinPicked(coords: { latitude: number; longitude: number }) {
    try {
      const result = await reverseGeocodeCebuPin(coords.latitude, coords.longitude)
      setSuggestedAddress(result.address)
    } catch {
      // Ignore aborts
    }
  }

  // Revoke object URLs when dialog unmounts or resets
  const photosRef = useRef(photos)
  useEffect(() => {
    photosRef.current = photos
  }, [photos])

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    }
  }, [])

  function resetWizard() {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl))
    setStep(1)
    setName('')
    setAddress('')
    setDescription('')
    setLatitude('')
    setLongitude('')
    setStepErrors({})
    setOpensAt('08:00')
    setClosesAt('20:00')
    setMaxWaitWindowMinutes('60')
    setPriceTier('budget')
    setOvertimeRatePhp('50')
    setAllowsOpenTime(false)
    setOpenTimeRatePhp('50')
    setRatePackages([])
    setRateError(null)
    setRateFieldErrors({})
    setZones([{ tempId: 'zone-default', name: 'Main Study Hall' }])
    setActiveZoneId('zone-default')
    setNewZoneName('')
    setZoneError(null)
    setUnits([])
    setSeatingPreset('table')
    setPlacingType('seat')
    setRoomWidth('2')
    setRoomCapacity('4')
    setCustomUnitLabel('')
    setUnitError(null)
    setPhotos([])
    setPhotoError(null)
    setSelectedCuratedIds(new Set())
    setCustomTagNames([])
    setCustomTagDraft('')
    setTagError(null)
    setSubmitError(null)
    setSubmitProgress(null)
    setIsSubmitting(false)
    setConfirmDiscard(false)
    try {
      sessionStorage.removeItem(WIZARD_DRAFT_KEY)
    } catch {
      // Ignore storage errors in private browsing
    }
  }

  const isDirty = Boolean(
    name.trim() ||
    address.trim() ||
    description.trim() ||
    latitude.trim() ||
    longitude.trim() ||
    units.length > 0 ||
    photos.length > 0 ||
    selectedCuratedIds.size > 0 ||
    customTagNames.length > 0 ||
    zones.length > 1 ||
    zones[0]?.name !== 'Main Study Hall',
  )

  useEffect(() => {
    if (!isDirty) return
    try {
      sessionStorage.setItem(
        WIZARD_DRAFT_KEY,
        JSON.stringify({
          step,
          name,
          address,
          description,
          latitude,
          longitude,
          opensAt,
          closesAt,
          maxWaitWindowMinutes,
          priceTier,
          zones,
          activeZoneId,
          units,
          selectedCuratedIds: Array.from(selectedCuratedIds),
          customTagNames,
        }),
      )
    } catch {
      // Ignore storage quota or private browsing errors
    }
  }, [
    isDirty,
    step,
    name,
    address,
    description,
    latitude,
    longitude,
    opensAt,
    closesAt,
    maxWaitWindowMinutes,
    priceTier,
    zones,
    activeZoneId,
    units,
    selectedCuratedIds,
    customTagNames,
  ])

  function restoreDraftIfPresent() {
    if (isDirty) return
    try {
      const raw = sessionStorage.getItem(WIZARD_DRAFT_KEY)
      if (!raw) return
      const draft = JSON.parse(raw) as Record<string, unknown>
      if (typeof draft.name === 'string') setName(draft.name)
      if (typeof draft.address === 'string') setAddress(draft.address)
      if (typeof draft.description === 'string') setDescription(draft.description)
      if (typeof draft.latitude === 'string') setLatitude(draft.latitude)
      if (typeof draft.longitude === 'string') setLongitude(draft.longitude)
      if (typeof draft.opensAt === 'string') setOpensAt(draft.opensAt)
      if (typeof draft.closesAt === 'string') setClosesAt(draft.closesAt)
      if (typeof draft.maxWaitWindowMinutes === 'string') {
        setMaxWaitWindowMinutes(draft.maxWaitWindowMinutes)
      }
      if (
        draft.priceTier === 'free' ||
        draft.priceTier === 'budget' ||
        draft.priceTier === 'standard' ||
        draft.priceTier === 'premium'
      ) {
        setPriceTier(draft.priceTier)
      }
      if (Array.isArray(draft.zones) && draft.zones.length > 0) {
        setZones(draft.zones as WizardStagedZone[])
      }
      if (typeof draft.activeZoneId === 'string') setActiveZoneId(draft.activeZoneId)
      if (Array.isArray(draft.units)) setUnits(draft.units as WizardStagedUnit[])
      if (Array.isArray(draft.selectedCuratedIds)) {
        setSelectedCuratedIds(
          new Set(
            draft.selectedCuratedIds.filter((v): v is string => typeof v === 'string'),
          ),
        )
      }
      if (Array.isArray(draft.customTagNames)) {
        setCustomTagNames(
          draft.customTagNames.filter((v): v is string => typeof v === 'string'),
        )
      }
      if (typeof draft.step === 'number' && draft.step >= 1 && draft.step <= 5) {
        if (draft.step >= 4) {
          setStep(4)
          setPhotoError('Draft restored. Please re-select your Space photos to finish.')
        } else {
          setStep(draft.step)
        }
      }
    } catch {
      // Ignore malformed draft
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isSubmitting) return
    if (!nextOpen) {
      if (isDirty && !confirmDiscard) {
        setConfirmDiscard(true)
        requestAnimationFrame(() => keepEditingRef.current?.focus())
        return
      }
      setConfirmDiscard(false)
      setOpen(false)
      resetWizard()
      return
    }
    setConfirmDiscard(false)
    restoreDraftIfPresent()
    setOpen(true)
  }

  // Build SeatMapZone[] representation for shared <SeatMapGrid /> preview
  const gridZones: SeatMapZone[] = useMemo(() => {
    const nowIso = new Date().toISOString()
    return zones.map((zone, index) => ({
      id: zone.tempId,
      name: zone.name,
      position: index,
      units: units
        .filter((u) => u.zoneTempId === zone.tempId)
        .map<SeatMapUnit>((u) => ({
          id: u.tempId,
          unitType: u.unitType,
          label: u.label,
          capacity: u.capacity,
          row: u.row,
          col: u.col,
          colSpan: u.colSpan,
          seatState: 'available',
          hostUpdatedAt: nowIso,
          waitWindowEndsAt: null,
          reservationId: null,
        })),
    }))
  }, [zones, units])

  const suggestedLabel = useMemo(() => {
    const activePreset = SEATING_PRESET_OPTIONS.find((p) => p.id === seatingPreset)
    const prefix = activePreset?.prefix ?? 'S'
    const existing = new Set(units.map((u) => u.label.trim().toLowerCase()))
    let nextNum = 1
    while (existing.has(`${prefix}${nextNum}`.toLowerCase())) {
      nextNum += 1
    }
    return `${prefix}${nextNum}`
  }, [units, seatingPreset])

  // Step Validators
  function validateStep1(): boolean {
    const partial = spaceSchema.safeParse({
      name,
      description,
      address,
      opensAt: opensAt || '08:00',
      closesAt: closesAt || '20:00',
      latitude,
      longitude,
      priceTier,
      maxWaitWindowMinutes,
    })
    const relevantFields = [
      'name',
      'address',
      'description',
      'latitude',
      'longitude',
    ] as const
    const nextErrors: Record<string, string> = {}
    if (!partial.success) {
      const flattened = z.flattenError(partial.error).fieldErrors
      for (const f of relevantFields) {
        if (flattened[f]?.[0]) nextErrors[f] = flattened[f][0]
      }
    }
    setStepErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function validateStep2(): boolean {
    const parsed = spaceSchema.safeParse({
      name: name.trim() || 'Draft Space',
      description,
      address: address.trim() || 'Draft Address',
      opensAt,
      closesAt,
      latitude,
      longitude,
      priceTier,
      maxWaitWindowMinutes,
    })
    const relevantFields = [
      'opensAt',
      'closesAt',
      'maxWaitWindowMinutes',
      'priceTier',
    ] as const
    const nextErrors: Record<string, string> = {}
    if (!parsed.success) {
      const flattened = z.flattenError(parsed.error).fieldErrors
      for (const f of relevantFields) {
        if (flattened[f]?.[0]) nextErrors[f] = flattened[f][0]
      }
    }
    setStepErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  function validateStep3Rates(): boolean {
    const nextFieldErrors: Record<string, string> = {}

    if (overtimeRatePhp.trim() === '') {
      nextFieldErrors.overtimeRatePhp =
        'Enter an overtime rate per hour (enter 0 if no overtime fee).'
    } else {
      const otCheck = overtimeRateSchema.safeParse(overtimeRatePhp)
      if (!otCheck.success) {
        nextFieldErrors.overtimeRatePhp =
          otCheck.error.issues[0]?.message ??
          'Enter a valid overtime rate (₱0–₱10,000/hr).'
      }
    }

    if (allowsOpenTime) {
      if (openTimeRatePhp.trim() === '') {
        nextFieldErrors.openTimeRatePhp =
          'Enter an hourly rate (₱ / hr) for Open-time seating.'
      } else {
        const openCheck = openTimeRateSchema.safeParse(openTimeRatePhp)
        if (!openCheck.success) {
          nextFieldErrors.openTimeRatePhp =
            openCheck.error.issues[0]?.message ??
            'Enter a valid hourly rate (₱0–₱10,000/hr).'
        }
      }
    }

    if (ratePackages.length === 0 && !allowsOpenTime) {
      setRateFieldErrors(nextFieldErrors)
      setRateError(
        'Add at least 1 rate package (click "Load study Space presets" or "Add pass") — or turn on Open-time seating with an hourly rate — before continuing.',
      )
      return false
    }

    let firstIssue: string | null =
      nextFieldErrors.overtimeRatePhp ?? nextFieldErrors.openTimeRatePhp ?? null

    ratePackages.forEach((pkg, idx) => {
      if (!pkg.category.trim()) {
        nextFieldErrors[`${pkg.localId}.category`] = 'Pick or type a seat category.'
        firstIssue ??= `Pass #${idx + 1}: enter a Seat category (e.g. Standard Desk).`
      }
      if (!pkg.name.trim()) {
        nextFieldErrors[`${pkg.localId}.name`] = 'Enter a package name (e.g. Half Day).'
        firstIssue ??= `Pass #${idx + 1}: enter a Package name (e.g. Half Day).`
      }
      if (pkg.durationMinutes.trim() === '') {
        nextFieldErrors[`${pkg.localId}.duration`] = 'Pick a duration or enter minutes.'
        firstIssue ??= `Pass #${idx + 1}: enter a Stay duration (15–1,440 mins).`
      }
      if (pkg.pricePhp.trim() === '') {
        nextFieldErrors[`${pkg.localId}.price`] = 'Enter a peso price (or 0 for free).'
        firstIssue ??= `Pass #${idx + 1}: enter a Price in pesos (₱).`
      }

      const parsed = spacePackageInputSchema.safeParse({
        category: pkg.category,
        name: pkg.name,
        duration_minutes:
          pkg.durationMinutes.trim() === '' ? Number.NaN : Number(pkg.durationMinutes),
        price_php: pkg.pricePhp.trim() === '' ? Number.NaN : Number(pkg.pricePhp),
        subtitle: pkg.subtitle,
        position: idx,
      })

      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          const field = String(issue.path[0] ?? '')
          if (
            field === 'duration_minutes' &&
            !nextFieldErrors[`${pkg.localId}.duration`]
          ) {
            nextFieldErrors[`${pkg.localId}.duration`] = issue.message
          }
          if (field === 'price_php' && !nextFieldErrors[`${pkg.localId}.price`]) {
            nextFieldErrors[`${pkg.localId}.price`] = issue.message
          }
          if (field === 'category' && !nextFieldErrors[`${pkg.localId}.category`]) {
            nextFieldErrors[`${pkg.localId}.category`] = issue.message
          }
          if (field === 'name' && !nextFieldErrors[`${pkg.localId}.name`]) {
            nextFieldErrors[`${pkg.localId}.name`] = issue.message
          }
          firstIssue ??= `Pass #${idx + 1}: ${issue.message}`
        }
      }
    })

    setRateFieldErrors(nextFieldErrors)
    if (Object.keys(nextFieldErrors).length > 0) {
      setRateError(
        firstIssue ?? 'Complete all required fields on every pass before continuing.',
      )
      return false
    }

    setRateError(null)
    return true
  }

  function validateStep4SeatMap(): boolean {
    if (zones.length === 0) {
      setUnitError('Add at least one Zone for your seat map before continuing.')
      return false
    }
    if (units.length === 0) {
      setUnitError(
        'Place at least one Seat, Standing desk, or Room on the seat map grid.',
      )
      return false
    }
    setUnitError(null)
    return true
  }

  function validateStep5Photos(): boolean {
    if (photos.length === 0) {
      setPhotoError('Upload at least one photo of your Space before continuing.')
      return false
    }
    setPhotoError(null)
    return true
  }

  function focusFirstInvalid() {
    requestAnimationFrame(() => {
      stepBodyRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    })
  }

  function goToNextStep() {
    setSubmitError(null)
    if (step === 1 && !validateStep1()) {
      focusFirstInvalid()
      return
    }
    if (step === 2 && !validateStep2()) {
      focusFirstInvalid()
      return
    }
    if (step === 3 && !validateStep3Rates()) {
      focusFirstInvalid()
      return
    }
    if (step === 4 && !validateStep4SeatMap()) return
    if (step === 5 && !validateStep5Photos()) return
    navigateToStep(Math.min(STEPS.length, step + 1))
  }

  // Step 3 Handlers
  function handleAddZone() {
    setZoneError(null)
    const parsed = zoneNameSchema.safeParse(newZoneName)
    if (!parsed.success) {
      setZoneError(parsed.error.issues[0]?.message ?? 'Enter a valid zone name.')
      return
    }
    const nextZoneId = `zone-${crypto.randomUUID().slice(0, 8)}`
    setZones((prev) => [...prev, { tempId: nextZoneId, name: parsed.data }])
    setActiveZoneId(nextZoneId)
    setNewZoneName('')
  }

  function handleRemoveZone(tempId: string) {
    if (zones.length <= 1) {
      setZoneError('At least one Zone is required.')
      return
    }
    const nextZones = zones.filter((z) => z.tempId !== tempId)
    setZones(nextZones)
    setUnits((prev) => prev.filter((u) => u.zoneTempId !== tempId))
    if (activeZoneId === tempId && nextZones[0]) {
      setActiveZoneId(nextZones[0].tempId)
    }
  }

  function handlePlaceUnit(zoneId: string, row: number, col: number) {
    setUnitError(null)
    const colSpan = placingType === 'room' ? Number(roomWidth) || 2 : 1
    const capacity = placingType === 'room' ? Number(roomCapacity) || 4 : null
    const desiredLabel = (customUnitLabel.trim() || suggestedLabel).slice(0, 12)

    const parsedUnit = addUnitSchema.safeParse({
      spaceId: '00000000-0000-4000-8000-000000000001',
      zoneId: '00000000-0000-4000-8000-000000000002',
      unitType: placingType,
      label: desiredLabel,
      capacity: placingType === 'room' ? capacity : undefined,
      row,
      col,
      colSpan,
    })

    if (!parsedUnit.success) {
      setUnitError(parsedUnit.error.issues[0]?.message ?? 'Invalid unit settings.')
      return
    }

    if (col + colSpan > MAX_GRID_COLS) {
      setUnitError(
        `This room width extends past column ${MAX_GRID_COLS}. Pick a column further left.`,
      )
      return
    }

    if (
      units.some(
        (existing) => existing.label.trim().toLowerCase() === desiredLabel.toLowerCase(),
      )
    ) {
      setUnitError(
        `Label "${desiredLabel}" is already in use. Choose a unique unit label.`,
      )
      return
    }

    const zoneUnits = units
      .filter((u) => u.zoneTempId === zoneId)
      .map<SeatMapUnit>((u) => ({
        id: u.tempId,
        unitType: u.unitType,
        label: u.label,
        capacity: u.capacity,
        row: u.row,
        col: u.col,
        colSpan: u.colSpan,
        seatState: 'available',
        hostUpdatedAt: '',
        waitWindowEndsAt: null,
        reservationId: null,
      }))

    if (hasCollision({ zoneId, row, col, colSpan }, zoneUnits)) {
      setUnitError('That placement overlaps an existing unit.')
      return
    }

    setUnits((prev) => [
      ...prev,
      {
        tempId: `unit-${crypto.randomUUID().slice(0, 8)}`,
        zoneTempId: zoneId,
        unitType: placingType,
        label: desiredLabel,
        capacity,
        row,
        col,
        colSpan,
      },
    ])
    setCustomUnitLabel('')
    setActiveZoneId(zoneId)
  }

  function handleRemoveUnit(tempId: string) {
    setUnits((prev) => prev.filter((u) => u.tempId !== tempId))
    setUnitError(null)
  }

  // Step 4 Photo Handlers
  function handleSelectedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    setPhotoError(null)

    const incoming = Array.from(fileList)
    if (photos.length + incoming.length > 5) {
      setPhotoError('You can stage up to 5 photos while creating your Space.')
      return
    }

    const validated: WizardStagedPhoto[] = []
    for (const file of incoming) {
      const check = photoFileMetadataSchema.safeParse({
        name: file.name,
        size: file.size,
        type: file.type,
      })
      if (!check.success) {
        setPhotoError(check.error.issues[0]?.message ?? `Could not add "${file.name}".`)
        validated.forEach((p) => URL.revokeObjectURL(p.previewUrl))
        return
      }
      validated.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
      })
    }

    setPhotos((prev) => [...prev, ...validated])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  function handleRemovePhoto(id: string) {
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  // Step 5 Tag Handlers
  function toggleCuratedTag(tagId: string) {
    setTagError(null)
    setSelectedCuratedIds((prev) => {
      const next = new Set(prev)
      if (next.has(tagId)) next.delete(tagId)
      else next.add(tagId)
      return next
    })
  }

  function handleAddCustomTag() {
    setTagError(null)
    const trimmed = customTagDraft.trim()
    if (!trimmed) {
      setTagError('Type a tag name first.')
      return
    }
    const check = spaceTagsSchema.shape.customTagNames.safeParse([
      ...customTagNames,
      trimmed,
    ])
    if (!check.success) {
      setTagError(check.error.issues[0]?.message ?? 'Invalid tag name.')
      return
    }
    setCustomTagNames(check.data)
    setCustomTagDraft('')
  }

  function handleRemoveCustomTag(tag: string) {
    setCustomTagNames((prev) => prev.filter((item) => item !== tag))
  }

  // Verification Readiness Checklists
  const detailsReady = useMemo(
    () =>
      spaceSchema.safeParse({
        name,
        description,
        address,
        opensAt,
        closesAt,
        latitude,
        longitude,
        priceTier,
        maxWaitWindowMinutes,
      }).success,
    [
      name,
      description,
      address,
      opensAt,
      closesAt,
      latitude,
      longitude,
      priceTier,
      maxWaitWindowMinutes,
    ],
  )
  const ratesReady = useMemo(() => {
    if (
      overtimeRatePhp.trim() === '' ||
      !overtimeRateSchema.safeParse(overtimeRatePhp).success
    ) {
      return false
    }
    if (
      allowsOpenTime &&
      (openTimeRatePhp.trim() === '' ||
        !openTimeRateSchema.safeParse(openTimeRatePhp).success)
    ) {
      return false
    }
    if (ratePackages.length < 1 && !allowsOpenTime) return false
    return ratePackages.every(
      (pkg, idx) =>
        pkg.category.trim().length > 0 &&
        pkg.name.trim().length > 0 &&
        pkg.durationMinutes.trim() !== '' &&
        pkg.pricePhp.trim() !== '' &&
        spacePackageInputSchema.safeParse({
          category: pkg.category,
          name: pkg.name,
          duration_minutes: Number(pkg.durationMinutes),
          price_php: Number(pkg.pricePhp),
          subtitle: pkg.subtitle,
          position: idx,
        }).success,
    )
  }, [overtimeRatePhp, allowsOpenTime, openTimeRatePhp, ratePackages])
  const step1Ready =
    name.trim().length > 0 &&
    address.trim().length > 0 &&
    spaceSchema.safeParse({
      name,
      description,
      address,
      opensAt: opensAt || '08:00',
      closesAt: closesAt || '20:00',
      latitude,
      longitude,
      priceTier,
      maxWaitWindowMinutes,
    }).success
  const step2Ready = Boolean(opensAt && closesAt && priceTier && maxWaitWindowMinutes)
  const seatMapReady = zones.length >= 1 && units.length >= 1
  const photosReady = photos.length >= 1
  const tagsReady = selectedCuratedIds.size + customTagNames.length >= 1
  const readyToSubmit =
    detailsReady && ratesReady && seatMapReady && photosReady && tagsReady

  /**
   * [H4] Smart Auto-Jump Submit: if any step is missing or invalid when clicking
   * Submit for Verification, jump straight to that step, scroll to the missing
   * field, highlight it in red, and focus it with "Fill this part...".
   */
  function jumpToMissingField(targetStep: number, fieldId: string, message: string) {
    setStepDirection(targetStep < step ? -1 : 1)
    setStep(targetStep)
    setMissingJumpTarget({ fieldId, message })
    setSubmitError(null)
    window.setTimeout(() => {
      const el = document.getElementById(fieldId)
      if (el) {
        el.scrollIntoView({
          behavior: shouldReduceMotion ? 'auto' : 'smooth',
          block: 'center',
        })
        el.focus({ preventScroll: true })
      }
    }, 120)
  }

  async function handleFinalSubmit() {
    if (isSubmitting) return
    setSubmitError(null)
    setMissingJumpTarget(null)

    if (!name.trim()) {
      validateStep1()
      jumpToMissingField(1, 'wizard-name', 'Fill this part: enter your Space name.')
      return
    }
    if (!address.trim()) {
      validateStep1()
      jumpToMissingField(1, 'wizard-address', 'Fill this part: enter your Space address.')
      return
    }
    if (!validateStep1()) {
      jumpToMissingField(
        1,
        'wizard-name',
        'Fill this part: check your Space details and pin.',
      )
      return
    }
    if (!validateStep2()) {
      jumpToMissingField(
        2,
        'wizard-opensAt',
        'Fill this part: set your opening and closing hours.',
      )
      return
    }
    if (!validateStep3Rates()) {
      const firstPkg = ratePackages[0]
      if (firstPkg) setExpandedPackageId(firstPkg.localId)
      jumpToMissingField(
        3,
        firstPkg ? `wiz-pkg-name-${firstPkg.localId}` : 'wizard-overtime-rate',
        'Fill this part: add at least one rate pass or enable Open-time seating.',
      )
      return
    }
    if (!validateStep4SeatMap()) {
      jumpToMissingField(
        4,
        'wizard-unit-label',
        'Fill this part: place at least one seat, desk, or room on the seat map.',
      )
      return
    }
    if (!validateStep5Photos()) {
      jumpToMissingField(
        5,
        'wizard-photo-input',
        'Fill this part: upload at least one photo of your Space.',
      )
      return
    }
    if (!tagsReady) {
      setTagError(
        'Select at least one amenity tag or add a custom tag before submitting.',
      )
      jumpToMissingField(
        6,
        'wizard-custom-tag',
        'Fill this part: select at least one amenity tag.',
      )
      return
    }

    const payload = {
      space: {
        name,
        description,
        address,
        opensAt,
        closesAt,
        latitude: latitude.trim() === '' ? null : Number(latitude),
        longitude: longitude.trim() === '' ? null : Number(longitude),
        priceTier,
        maxWaitWindowMinutes: Number(maxWaitWindowMinutes),
      },
      zones,
      units,
      curatedTagIds: [...selectedCuratedIds],
      customTagNames,
      files: photos.map((p) => ({
        name: p.file.name,
        size: p.file.size,
        type: p.file.type,
      })),
      overtimeRatePhp: Number(overtimeRatePhp || 50),
      allowsOpenTime,
      openTimeRatePhp: allowsOpenTime ? Number(openTimeRatePhp) : null,
      packages: ratePackages
        .filter((pkg) => pkg.name.trim().length > 0)
        .map((pkg, idx) => ({
          category: pkg.category.trim() || 'Standard Desk',
          name: pkg.name.trim(),
          duration_minutes: Number(pkg.durationMinutes),
          price_php: Number(pkg.pricePhp),
          subtitle: pkg.subtitle.trim() || undefined,
          position: idx,
        })),
    }

    const clientCheck = completeSpaceWizardSchema.safeParse(payload)
    if (!clientCheck.success) {
      setSubmitError(
        clientCheck.error.issues[0]?.message ??
          'Please verify every required step before submitting.',
      )
      return
    }

    setIsSubmitting(true)
    setSubmitProgress('Creating Space record, seat map, and tags…')

    try {
      const prepared = await prepareCompleteSpaceAction(clientCheck.data)
      if (!prepared.success || !prepared.data) {
        setSubmitError(
          prepared.formError ?? 'Could not create Space. Check your inputs and retry.',
        )
        setIsSubmitting(false)
        setSubmitProgress(null)
        return
      }

      const { spaceId, uploads } = prepared.data
      const bucket = createClient().storage.from('space-photos')

      for (let i = 0; i < photos.length; i++) {
        setSubmitProgress(`Uploading photo ${i + 1} of ${photos.length}…`)
        const info = uploads[i]
        const stagedPhoto = photos[i]
        if (!info || !stagedPhoto) {
          await rollbackIncompleteSpaceAction(spaceId)
          setSubmitError('Missing signed photo upload token. Draft rolled back cleanly.')
          setIsSubmitting(false)
          setSubmitProgress(null)
          return
        }

        const { error: uploadError } = await bucket.uploadToSignedUrl(
          info.path,
          info.token,
          stagedPhoto.file,
        )
        if (uploadError) {
          await rollbackIncompleteSpaceAction(spaceId)
          setSubmitError(
            `Photo upload failed (${uploadError.message}). Nothing incomplete was submitted — retry when ready.`,
          )
          setIsSubmitting(false)
          setSubmitProgress(null)
          return
        }
      }

      setSubmitProgress('Finalizing verification submission…')
      const finalized = await finalizeCompleteSpaceAction(spaceId)
      if (!finalized.success) {
        setSubmitError(finalized.formError ?? 'Verification check failed. Please retry.')
        setIsSubmitting(false)
        setSubmitProgress(null)
        return
      }

      resetWizard()
      setOpen(false)
      router.push('/host/spaces?notice=created')
      router.refresh()
    } catch {
      setSubmitError(
        'Network interruption while submitting. Nothing incomplete was saved.',
      )
      setIsSubmitting(false)
      setSubmitProgress(null)
    }
  }

  const stepReadyMap: Record<number, boolean> = {
    1: step1Ready,
    2: step2Ready,
    3: ratesReady,
    4: seatMapReady,
    5: photosReady,
    6: tagsReady,
  }

  return (
    <MotionConfig reducedMotion="user">
      <button
        type="button"
        onClick={() => handleOpenChange(true)}
        data-testid="open-add-space-studio"
        className={cn(
          'wq-hs-btn',
          triggerVariant === 'brass' ? 'wq-hs-btn--outline' : 'wq-hs-btn--primary',
          triggerClassName,
        )}
      >
        <Plus className="size-4 shrink-0" aria-hidden="true" />
        <span>{triggerLabel}</span>
      </button>

      {/*
        [H4] The studio drawer is a Base UI modal Dialog (STORY-02 primitive), so it
        traps focus, makes the page behind it inert, closes on Escape or an outside
        press through handleOpenChange (which keeps the unsaved-draft guard and
        refuses while submitting), locks page scroll and returns focus to the
        trigger. Motion renders the backdrop and panel (Base UI's Motion pattern:
        a controlled Root, AnimatePresence, and a keepMounted Portal).
      */}
      <DialogPrimitive.Root open={open} onOpenChange={(next) => handleOpenChange(next)}>
        <AnimatePresence>
          {open ? (
            <DialogPrimitive.Portal keepMounted>
              <DialogPrimitive.Backdrop
                render={
                  <motion.div
                    key="studio-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: 'easeOut' }}
                  />
                }
                className="fixed inset-0 z-50 bg-[#102b20]/45 backdrop-blur-[2px]"
              />

              {/* [H4] Full-Height Right Slide-Over Studio Drawer (h-dvh, max-w-5xl) */}
              <DialogPrimitive.Popup
                aria-label="Add a Space Studio"
                data-testid="add-space-studio-drawer"
                render={
                  <motion.aside
                    key="studio-drawer"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '100%' }}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 380, damping: 36, mass: 0.9 }
                    }
                  />
                }
                className="fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-5xl flex-col border-l border-[#173c2d]/16 bg-[#f8f9f3] text-[#173c2d] shadow-2xl outline-none"
              >
                {/* Studio Top Header */}
                <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-[#173c2d]/12 bg-[#ffffff] px-4 py-3 sm:px-6 sm:py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#215c3f] uppercase">
                        Space Studio · Step {step} of {STEPS.length}
                      </p>
                      <h1 className="font-heading text-lg leading-snug font-semibold text-[#102b20] sm:text-xl">
                        Add a Space
                      </h1>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="hidden items-center rounded-full border border-[#215c3f]/22 bg-[#eff4e8] px-3 py-1 font-mono text-[12px] font-medium text-[#173c2d] tabular-nums sm:inline-flex">
                      {ratePackages.length}{' '}
                      {ratePackages.length === 1 ? 'pass' : 'passes'}
                      {allowsOpenTime ? ' + Open-time' : ''} · {units.length}{' '}
                      {units.length === 1 ? 'unit' : 'units'} · {photos.length}{' '}
                      {photos.length === 1 ? 'photo' : 'photos'} ·{' '}
                      {selectedCuratedIds.size + customTagNames.length}{' '}
                      {selectedCuratedIds.size + customTagNames.length === 1
                        ? 'tag'
                        : 'tags'}
                    </span>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={isSubmitting}
                      onClick={() => handleOpenChange(false)}
                      aria-label="Close Add a Space studio"
                      className="min-h-12 min-w-12 rounded-full text-[#3c4d41] hover:bg-[#eff4e8] hover:text-[#102b20]"
                    >
                      <X className="size-5" aria-hidden="true" />
                    </Button>
                  </div>
                </header>

                {/* Mobile Compact Stepper Strip (< lg) */}
                <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[#173c2d]/12 bg-[#ffffff] px-4 py-2 lg:hidden">
                  {STEPS.map((item) => {
                    const active = step === item.id
                    const ready = stepReadyMap[item.id]
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={isSubmitting}
                        aria-current={active ? 'step' : undefined}
                        onClick={() => navigateToStep(item.id)}
                        className={cn(
                          'inline-flex min-h-12 shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors',
                          active
                            ? 'border-[#215c3f] bg-[#215c3f] text-[#f8f9f3]'
                            : ready
                              ? 'border-[#215c3f]/25 bg-[#eff4e8] text-[#173c2d]'
                              : 'border-[#173c2d]/14 bg-[#f8f9f3] text-[#3c4d41]',
                        )}
                      >
                        <span className="font-mono">{item.id}</span>
                        <span>{item.short}</span>
                      </button>
                    )
                  })}
                </div>

                {/* 2-Pane Studio Body: Left Vertical Stepper Rail + Airy Right Canvas */}
                <div className="flex min-h-0 flex-1 overflow-hidden">
                  {/* Fixed Left Vertical Stepper Rail (Desktop >= lg) */}
                  <aside
                    aria-label="Space creation steps"
                    className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#173c2d]/12 bg-[#ffffff] p-4 lg:flex"
                  >
                    <ol className="space-y-1.5">
                      {STEPS.map((item) => {
                        const active = step === item.id
                        const ready = stepReadyMap[item.id]
                        return (
                          <li key={item.id}>
                            <button
                              type="button"
                              disabled={isSubmitting}
                              aria-current={active ? 'step' : undefined}
                              onClick={() => {
                                setMissingJumpTarget(null)
                                navigateToStep(item.id)
                              }}
                              className={cn(
                                'flex min-h-12 w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]',
                                active
                                  ? 'border-[#215c3f] bg-[#eff4e8] text-[#102b20] shadow-2xs'
                                  : 'border-transparent bg-transparent text-[#3c4d41] hover:bg-[#f8f9f3] hover:text-[#102b20]',
                              )}
                            >
                              <span className="flex min-w-0 items-center gap-2.5">
                                <span
                                  aria-hidden="true"
                                  className={cn(
                                    'flex size-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold',
                                    active
                                      ? 'bg-[#215c3f] text-[#f8f9f3]'
                                      : ready
                                        ? 'bg-[#e3efd6] text-[#173c2d]'
                                        : 'bg-[#eff2eb] text-[#3c4d41]',
                                  )}
                                >
                                  {ready ? <Check className="size-3.5" /> : item.id}
                                </span>
                                <span className="truncate text-[13px] font-semibold">
                                  {item.title}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold',
                                  ready
                                    ? 'bg-[#e3efd6] text-[#173c2d]'
                                    : 'bg-[#faf3de] text-[#7a5a1a]',
                                )}
                              >
                                {ready ? '✔ Ready' : '! Missing'}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ol>

                    <div className="rounded-xl border border-[#173c2d]/12 bg-[#f8f9f3] p-3 text-xs text-[#3c4d41]">
                      <p className="font-semibold text-[#102b20]">
                        {Object.values(stepReadyMap).filter(Boolean).length} of{' '}
                        {STEPS.length} steps ready
                      </p>
                      <p className="mt-0.5 leading-relaxed">
                        Spaces enter Pending verification once submitted so an
                        Administrator can approve them.
                      </p>
                    </div>
                  </aside>

                  {/* Right Canvas Scroll Area */}
                  <div
                    ref={stepBodyRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#f8f9f3] p-4 sm:p-6"
                  >
                    {missingJumpTarget && (
                      <Alert
                        variant="destructive"
                        role="alert"
                        data-testid="smart-jump-alert"
                        className="mb-4 rounded-2xl border border-[#ad2929]/45 bg-[#fdf3f2] text-[#7a1a12]"
                      >
                        <AlertCircle className="size-4 shrink-0" />
                        <AlertTitle className="font-semibold">Almost ready</AlertTitle>
                        <AlertDescription>{missingJumpTarget.message}</AlertDescription>
                      </Alert>
                    )}

                    {submitError && (
                      <Alert
                        variant="destructive"
                        role="alert"
                        className="mb-4 rounded-[14px] border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
                      >
                        <AlertCircle className="size-4" />
                        <AlertTitle>Could not submit Space</AlertTitle>
                        <AlertDescription>{submitError}</AlertDescription>
                      </Alert>
                    )}

                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`wizard-step-${step}`}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, x: stepDirection * 18 }
                        }
                        animate={{ opacity: 1, x: 0 }}
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, x: stepDirection * -14 }
                        }
                        transition={shouldReduceMotion ? { duration: 0 } : HOST_SPRING}
                      >
                        {/* STEP 1: DETAILS & PIN (2-Column Studio Layout, Zero Vertical Scroll on Desktop) */}
                        {step === 1 && (
                          <div className="wq-hs-panel space-y-4 p-4 sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/70 pb-3">
                              <div>
                                <h2 className="font-heading text-xl font-bold text-[#102b20]">
                                  1. Space Details &amp; Map Pin
                                </h2>
                                <p className="text-xs text-[#3c4d41]">
                                  Type your address to auto-drop the pin, or click the map
                                  to detect the address.
                                </p>
                              </div>
                            </div>

                            <div className="grid gap-5 lg:grid-cols-12 lg:items-start">
                              {/* Left Column: Form Fields */}
                              <div className="space-y-3.5 lg:col-span-5">
                                <div className="space-y-1.5">
                                  <Label
                                    htmlFor="wizard-name"
                                    className="text-xs font-semibold"
                                  >
                                    Space name <span className="text-[#7a1a12]">*</span>
                                  </Label>
                                  <Input
                                    id="wizard-name"
                                    required
                                    value={name}
                                    onChange={(e) => {
                                      setName(e.target.value)
                                      if (missingJumpTarget?.fieldId === 'wizard-name') {
                                        setMissingJumpTarget(null)
                                      }
                                    }}
                                    maxLength={100}
                                    placeholder="e.g. Kapihan Commons — IT Park"
                                    className={cn(
                                      'min-h-12 rounded-[12px] border-[#173c2d]/20 bg-white',
                                      missingJumpTarget?.fieldId === 'wizard-name' &&
                                        'border-[#ad2929] ring-2 ring-[#ad2929]/30',
                                    )}
                                    aria-invalid={Boolean(
                                      stepErrors.name ||
                                      missingJumpTarget?.fieldId === 'wizard-name',
                                    )}
                                    aria-describedby={
                                      stepErrors.name ? 'wizard-name-error' : undefined
                                    }
                                  />
                                  {stepErrors.name && (
                                    <p
                                      id="wizard-name-error"
                                      role="alert"
                                      className="text-xs font-medium text-destructive"
                                    >
                                      {stepErrors.name}
                                    </p>
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  <Label
                                    htmlFor="wizard-address"
                                    className="text-xs font-semibold"
                                  >
                                    Address <span className="text-[#7a1a12]">*</span>
                                  </Label>
                                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                    <Input
                                      id="wizard-address"
                                      required
                                      value={address}
                                      onChange={(e) => {
                                        setSuggestedPin(null)
                                        setAddress(e.target.value)
                                        if (
                                          missingJumpTarget?.fieldId === 'wizard-address'
                                        ) {
                                          setMissingJumpTarget(null)
                                        }
                                      }}
                                      maxLength={200}
                                      placeholder="e.g. 2F Skyrise 2, Cebu IT Park, Lahug"
                                      className={cn(
                                        'min-h-12 w-full rounded-[12px] border-[#173c2d]/20 bg-white sm:flex-1',
                                        missingJumpTarget?.fieldId === 'wizard-address' &&
                                          'border-[#ad2929] ring-2 ring-[#ad2929]/30',
                                      )}
                                      aria-invalid={Boolean(
                                        stepErrors.address ||
                                        missingJumpTarget?.fieldId === 'wizard-address',
                                      )}
                                      aria-describedby={
                                        stepErrors.address
                                          ? 'wizard-address-error'
                                          : undefined
                                      }
                                    />
                                    <button
                                      type="button"
                                      disabled={
                                        isSubmitting ||
                                        geocodingAddress ||
                                        address.trim().length < 3
                                      }
                                      onClick={() => void handleWizardFindOnMap()}
                                      className="inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-[12px] border border-[#173c2d]/22 bg-[#f8f9f3] px-3.5 text-xs font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                      {geocodingAddress ? (
                                        <Loader2
                                          className="size-3.5 motion-safe:animate-spin"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <MapPin
                                          className="size-3.5 text-[#215c3f]"
                                          aria-hidden="true"
                                        />
                                      )}
                                      Find on map
                                    </button>
                                  </div>
                                  {geoSyncNote && (
                                    <p
                                      aria-live="polite"
                                      className="text-[11px] text-[#215c3f]"
                                    >
                                      {geoSyncNote}
                                    </p>
                                  )}
                                  {suggestedPin && (
                                    <div
                                      aria-live="polite"
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#215c3f]/25 bg-[#eff4e8] px-3 py-2 text-[11px] text-[#173c2d]"
                                    >
                                      <span>
                                        Closest district:{' '}
                                        <strong>{suggestedPin.label}</strong>
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setLatitude(suggestedPin.latitude.toFixed(6))
                                            setLongitude(
                                              suggestedPin.longitude.toFixed(6),
                                            )
                                            setGeoSyncNote(
                                              `Pin placed near ${suggestedPin.label} — drag pin to fine-tune.`,
                                            )
                                            setSuggestedPin(null)
                                          }}
                                          className="inline-flex min-h-12 items-center rounded-md bg-[#215c3f] px-3.5 text-[11px] font-semibold text-white hover:bg-[#173c2d]"
                                        >
                                          Move pin here
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSuggestedPin(null)}
                                          className="inline-flex min-h-12 items-center px-2 text-[11px] font-medium text-[#3c4d41] underline hover:text-[#173c2d]"
                                        >
                                          Dismiss
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {suggestedAddress && (
                                    <div
                                      data-testid="wizard-detected-from-pin"
                                      aria-live="polite"
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#215c3f]/25 bg-[#eff4e8] px-3 py-2 text-[11px] text-[#173c2d]"
                                    >
                                      <span>
                                        Detected from pin:{' '}
                                        <strong>{suggestedAddress}</strong>
                                      </span>
                                      <div className="flex items-center gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setAddress(suggestedAddress)
                                            setSuggestedAddress(null)
                                            setGeoSyncNote(
                                              'Address updated from pin — add floor/unit if needed.',
                                            )
                                          }}
                                          className="inline-flex min-h-12 items-center rounded-md bg-[#215c3f] px-3.5 text-[11px] font-semibold text-white hover:bg-[#173c2d]"
                                        >
                                          Use this address
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setSuggestedAddress(null)}
                                          className="inline-flex min-h-12 items-center px-2 text-[11px] font-medium text-[#3c4d41] underline hover:text-[#173c2d]"
                                        >
                                          Dismiss
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  {stepErrors.address && (
                                    <p
                                      id="wizard-address-error"
                                      role="alert"
                                      className="text-xs font-medium text-destructive"
                                    >
                                      {stepErrors.address}
                                    </p>
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  <Label
                                    htmlFor="wizard-description"
                                    className="text-xs font-semibold"
                                  >
                                    Description (optional)
                                  </Label>
                                  <textarea
                                    id="wizard-description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={3}
                                    maxLength={2000}
                                    placeholder="Quiet acoustic zones, dedicated sockets at every desk, and house brew."
                                    aria-invalid={Boolean(stepErrors.description)}
                                    aria-describedby={
                                      stepErrors.description
                                        ? 'wizard-description-error'
                                        : undefined
                                    }
                                    className={textareaClassName}
                                  />
                                  {stepErrors.description && (
                                    <p
                                      id="wizard-description-error"
                                      role="alert"
                                      className="text-xs font-medium text-destructive"
                                    >
                                      {stepErrors.description}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {/* Right Column: District Quick-Jump + Leaflet Map */}
                              <div className="space-y-2.5 lg:col-span-7">
                                <div className="space-y-1.5">
                                  <p className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                                    Quick-jump to Metro Cebu district
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {CEBU_DISTRICTS.slice(0, 7).map((district) => (
                                      <button
                                        key={district.id}
                                        type="button"
                                        onClick={() => {
                                          setLatitude(district.latitude.toFixed(6))
                                          setLongitude(district.longitude.toFixed(6))
                                          if (!address.trim()) {
                                            setSuggestedAddress(
                                              `${district.label}, ${district.city}`,
                                            )
                                          }
                                          setGeoSyncNote(
                                            `Jumped to ${district.label} — click or drag pin to fine-tune.`,
                                          )
                                        }}
                                        className="min-h-12 rounded-full border border-[#173c2d]/16 bg-[#f8f9f3] px-3.5 py-1 text-[11px] font-semibold text-[#173c2d] transition-colors hover:border-[#215c3f] hover:bg-[#eff4e8]"
                                      >
                                        {district.label.split(',')[0]}
                                      </button>
                                    ))}
                                  </div>
                                </div>

                                <MapPinPicker
                                  latitude={latitude}
                                  longitude={longitude}
                                  mapHeightClassName="h-[220px] w-full lg:h-[260px]"
                                  onChange={({
                                    latitude: nextLat,
                                    longitude: nextLng,
                                  }) => {
                                    setLatitude(nextLat)
                                    setLongitude(nextLng)
                                  }}
                                  onPinPicked={(coords) =>
                                    void handleWizardPinPicked(coords)
                                  }
                                  latitudeErrors={
                                    stepErrors.latitude
                                      ? [stepErrors.latitude]
                                      : undefined
                                  }
                                  longitudeErrors={
                                    stepErrors.longitude
                                      ? [stepErrors.longitude]
                                      : undefined
                                  }
                                  disabled={isSubmitting}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* STEP 2: SCHEDULE, WAIT WINDOW & PRICE TIER */}
                        {step === 2 && (
                          <div className="wq-hs-panel mx-auto max-w-2xl space-y-5 p-6">
                            <div className="space-y-1 border-b border-border/70 pb-4">
                              <h2 className="font-heading text-2xl font-bold text-[#173c2d]">
                                Operating Hours, Wait Limit &amp; Price Tier
                              </h2>
                              <p className="text-sm text-[#3c4d41]">
                                Your hours and how long you hold a seat.
                              </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                              <div className="space-y-2">
                                <Label htmlFor="wizard-opensAt" className="font-semibold">
                                  Opening time
                                </Label>
                                <Input
                                  id="wizard-opensAt"
                                  type="time"
                                  required
                                  value={opensAt}
                                  onChange={(e) => setOpensAt(e.target.value)}
                                  className="rounded-[12px] border-[#173c2d]/20 bg-white"
                                  aria-invalid={Boolean(stepErrors.opensAt)}
                                  aria-describedby={
                                    stepErrors.opensAt
                                      ? 'wizard-opensAt-error'
                                      : undefined
                                  }
                                />
                                {stepErrors.opensAt && (
                                  <p
                                    id="wizard-opensAt-error"
                                    role="alert"
                                    className="text-xs font-medium text-destructive"
                                  >
                                    {stepErrors.opensAt}
                                  </p>
                                )}
                              </div>

                              <div className="space-y-2">
                                <Label
                                  htmlFor="wizard-closesAt"
                                  className="font-semibold"
                                >
                                  Closing time
                                </Label>
                                <Input
                                  id="wizard-closesAt"
                                  type="time"
                                  required
                                  value={closesAt}
                                  onChange={(e) => setClosesAt(e.target.value)}
                                  className="rounded-[12px] border-[#173c2d]/20 bg-white"
                                  aria-invalid={Boolean(stepErrors.closesAt)}
                                  aria-describedby={
                                    stepErrors.closesAt
                                      ? 'wizard-closesAt-hint wizard-closesAt-error'
                                      : 'wizard-closesAt-hint'
                                  }
                                />
                                <p
                                  id="wizard-closesAt-hint"
                                  className="text-xs text-[#3c4d41]"
                                >
                                  {formatSchedulePreview(opensAt, closesAt)} · Match both
                                  for 24-hour operations.
                                </p>
                                {stepErrors.closesAt && (
                                  <p
                                    id="wizard-closesAt-error"
                                    role="alert"
                                    className="text-xs font-medium text-destructive"
                                  >
                                    {stepErrors.closesAt}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="wizard-wait" className="font-semibold">
                                Longest wait window
                              </Label>
                              <select
                                id="wizard-wait"
                                value={maxWaitWindowMinutes}
                                onChange={(e) => setMaxWaitWindowMinutes(e.target.value)}
                                className={selectClassName}
                              >
                                {WAIT_WINDOW_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <p className="text-xs text-muted-foreground">
                                The longest a Seeker can hold a seat.
                              </p>
                            </div>

                            <fieldset className="space-y-2.5">
                              <legend className="text-sm font-semibold text-foreground">
                                Price tier
                              </legend>
                              <div className="grid gap-2.5 sm:grid-cols-2">
                                {PRICE_TIER_OPTIONS.map((opt) => (
                                  <label
                                    key={opt.value}
                                    htmlFor={`wizard-priceTier-${opt.value}`}
                                    className="flex min-h-12 cursor-pointer flex-col justify-center gap-0.5 rounded-2xl border border-input/85 bg-surface-subtle/60 p-3.5 shadow-2xs transition-colors hover:border-primary/45 has-checked:border-primary has-checked:bg-accent/70"
                                  >
                                    <span className="flex items-center gap-2.5 text-sm font-bold text-foreground">
                                      <input
                                        id={`wizard-priceTier-${opt.value}`}
                                        type="radio"
                                        name="wizard-priceTier"
                                        value={opt.value}
                                        checked={priceTier === opt.value}
                                        onChange={() => setPriceTier(opt.value)}
                                        className="size-4 accent-primary"
                                      />
                                      {opt.label}
                                    </span>
                                    <span className="pl-6.5 text-xs text-muted-foreground">
                                      {opt.hint}
                                    </span>
                                  </label>
                                ))}
                              </div>
                            </fieldset>
                          </div>
                        )}

                        {/* STEP 3: DEDICATED RATE MENU & OVERTIME STUDIO (REQUIRED >= 1 PASS) */}
                        {step === 3 && (
                          <div className="space-y-5">
                            <div className="flex flex-wrap items-start justify-between gap-3 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
                              <div className="space-y-1">
                                <h2 className="font-heading text-2xl font-bold text-[#173c2d]">
                                  3. Rate Menu &amp; Overtime Policy
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                  Set your study passes and overtime surcharge so Seekers
                                  see exact prices before booking and track their stay
                                  time after check-in.
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  onClick={() => {
                                    setRateError(null)
                                    setRateFieldErrors({})
                                    setRatePackages(
                                      PRESET_RATE_PACKAGES.map((p, idx) => ({
                                        localId: `wiz-preset-${idx}-${crypto.randomUUID().slice(0, 6)}`,
                                        category: p.category,
                                        name: p.name,
                                        durationMinutes: String(p.duration_minutes),
                                        pricePhp: String(p.price_php),
                                        subtitle: p.subtitle ?? '',
                                      })),
                                    )
                                  }}
                                  className="min-h-12 gap-1.5 border-[#102b20]/20 bg-[#ffffff] text-xs font-semibold text-[#102b20] hover:bg-[#f8f9f3]"
                                >
                                  <Sparkles
                                    className="size-4 text-[#215c3f]"
                                    aria-hidden="true"
                                  />
                                  Load study Space presets
                                </Button>
                                <Button
                                  type="button"
                                  onClick={() => {
                                    setRateError(null)
                                    setRatePackages((prev) =>
                                      prev.length >= 20
                                        ? prev
                                        : [
                                            ...prev,
                                            {
                                              localId: `wiz-pkg-${crypto.randomUUID().slice(0, 8)}`,
                                              category:
                                                prev[prev.length - 1]?.category ||
                                                'Standard Desk',
                                              name: '',
                                              durationMinutes: '60',
                                              pricePhp: '50',
                                              subtitle: '',
                                            },
                                          ],
                                    )
                                  }}
                                  className="min-h-12 gap-1.5 bg-[#215c3f] text-xs font-semibold text-[#ffffff] hover:bg-[#173c2d]"
                                >
                                  <Plus className="size-4" aria-hidden="true" />
                                  Add pass
                                </Button>
                              </div>
                            </div>

                            {rateError && (
                              <Alert
                                variant="destructive"
                                role="alert"
                                className="rounded-2xl border border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]"
                              >
                                <AlertCircle className="size-4" />
                                <AlertDescription className="font-medium">
                                  {rateError}
                                </AlertDescription>
                              </Alert>
                            )}

                            <div className="grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
                              {/* Left Column: Overtime Policy + Labeled Pass Cards */}
                              <div className="space-y-4">
                                {/* Overtime Policy Card */}
                                <div className="rounded-2xl border border-[#102b20]/15 bg-[#ffffff] p-4 shadow-2xs">
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <Label
                                        htmlFor="wizard-overtime-rate"
                                        className="text-sm font-bold text-[#102b20]"
                                      >
                                        Overtime surcharge per hour{' '}
                                        <span className="text-[#7a1a12]">*</span>
                                      </Label>
                                      <p className="text-xs leading-relaxed text-[#3c4d41]">
                                        Charged per started hour if a Seeker or walk-in
                                        stays past their pass duration (after a 5-min
                                        grace period). Enter <strong>0</strong> for no
                                        overtime fee.
                                      </p>
                                    </div>
                                    <div className="w-full max-w-[180px] space-y-1">
                                      <div className="relative flex items-center">
                                        <span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                                        >
                                          ₱
                                        </span>
                                        <Input
                                          id="wizard-overtime-rate"
                                          type="number"
                                          min={0}
                                          max={10000}
                                          step={1}
                                          value={overtimeRatePhp}
                                          onChange={(e) => {
                                            setRateError(null)
                                            setRateFieldErrors((prev) => {
                                              const next = { ...prev }
                                              delete next.overtimeRatePhp
                                              return next
                                            })
                                            setOvertimeRatePhp(e.target.value)
                                          }}
                                          aria-invalid={Boolean(
                                            rateFieldErrors.overtimeRatePhp,
                                          )}
                                          className="min-h-12 bg-[#ffffff] pr-12 pl-8 font-mono tabular-nums"
                                        />
                                        <span
                                          aria-hidden="true"
                                          className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                                        >
                                          / hr
                                        </span>
                                      </div>
                                      {rateFieldErrors.overtimeRatePhp ? (
                                        <p className="text-xs font-medium text-[#7a1a12]">
                                          {rateFieldErrors.overtimeRatePhp}
                                        </p>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>

                                {/* Optional Opt-in Open-Time Seating Toggle Card */}
                                <div className="rounded-2xl border border-[#102b20]/15 bg-[#ffffff] p-4 shadow-2xs">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1 space-y-1">
                                      <label
                                        htmlFor="wizard-allows-open-time"
                                        className="block cursor-pointer text-sm font-bold text-[#102b20]"
                                      >
                                        Allow Open-time seating (pay-as-you-stay)
                                      </label>
                                      <p className="text-xs leading-relaxed text-[#3c4d41]">
                                        Off by default. Enable this only if you allow
                                        guests to sit without picking a fixed pass and pay
                                        an hourly rate at checkout.
                                      </p>
                                    </div>
                                    <input
                                      id="wizard-allows-open-time"
                                      type="checkbox"
                                      checked={allowsOpenTime}
                                      onChange={(e) => {
                                        setRateError(null)
                                        setRateFieldErrors((prev) => {
                                          const next = { ...prev }
                                          delete next.openTimeRatePhp
                                          return next
                                        })
                                        setAllowsOpenTime(e.target.checked)
                                      }}
                                      className="mt-1 size-5 shrink-0 cursor-pointer rounded border-[#102b20]/30 accent-[#215c3f]"
                                    />
                                  </div>

                                  {allowsOpenTime ? (
                                    <div className="mt-3.5 flex flex-wrap items-start justify-between gap-3 border-t border-[#102b20]/10 pt-3.5">
                                      <div className="min-w-0 flex-1 space-y-0.5">
                                        <Label
                                          htmlFor="wizard-open-time-rate"
                                          className="text-xs font-bold text-[#102b20]"
                                        >
                                          Open-time hourly rate{' '}
                                          <span className="text-[#7a1a12]">*</span>
                                        </Label>
                                        <p className="text-xs text-[#3c4d41]">
                                          Billed per started hour from QR check-in (1-hour
                                          minimum), settled at the front desk.
                                        </p>
                                      </div>
                                      <div className="w-full max-w-[180px] space-y-1">
                                        <div className="relative flex items-center">
                                          <span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                                          >
                                            ₱
                                          </span>
                                          <Input
                                            id="wizard-open-time-rate"
                                            type="number"
                                            min={0}
                                            max={10000}
                                            step={1}
                                            value={openTimeRatePhp}
                                            onChange={(e) => {
                                              setRateError(null)
                                              setRateFieldErrors((prev) => {
                                                const next = { ...prev }
                                                delete next.openTimeRatePhp
                                                return next
                                              })
                                              setOpenTimeRatePhp(e.target.value)
                                            }}
                                            placeholder="e.g. 50"
                                            aria-invalid={Boolean(
                                              rateFieldErrors.openTimeRatePhp,
                                            )}
                                            className="min-h-12 bg-[#ffffff] pr-12 pl-8 font-mono tabular-nums"
                                          />
                                          <span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                                          >
                                            / hr
                                          </span>
                                        </div>
                                        {rateFieldErrors.openTimeRatePhp ? (
                                          <p className="text-xs font-medium text-[#7a1a12]">
                                            {rateFieldErrors.openTimeRatePhp}
                                          </p>
                                        ) : null}
                                      </div>
                                    </div>
                                  ) : null}
                                </div>

                                <datalist id="wizard-package-categories">
                                  {PACKAGE_CATEGORY_SUGGESTIONS.map((cat) => (
                                    <option key={cat} value={cat} />
                                  ))}
                                </datalist>

                                {ratePackages.length === 0 ? (
                                  <div className="rounded-2xl border border-dashed border-[#102b20]/25 bg-[#ffffff] px-5 py-8 text-center">
                                    <p className="text-sm font-semibold text-[#102b20]">
                                      {allowsOpenTime
                                        ? 'Open-time seating enabled (optional: also add fixed passes)'
                                        : 'No study passes added yet (add at least 1 pass or enable Open-time)'}
                                    </p>
                                    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#3c4d41]">
                                      Start in one click with{' '}
                                      <strong>Load study Space presets</strong> (Hourly,
                                      Half Day, Day Pass, Night Owl) or click{' '}
                                      <strong>Add pass</strong> to create your own custom
                                      rate.
                                    </p>
                                  </div>
                                ) : (
                                  <div className="space-y-2.5">
                                    {ratePackages.map((pkg, idx) => {
                                      const mins = Number(pkg.durationMinutes)
                                      const price = Number(pkg.pricePhp)
                                      const perHr =
                                        Number.isFinite(mins) &&
                                        mins >= 15 &&
                                        Number.isFinite(price) &&
                                        price > 0
                                          ? Math.round((price / mins) * 60)
                                          : null
                                      const catErr =
                                        rateFieldErrors[`${pkg.localId}.category`]
                                      const nameErr =
                                        rateFieldErrors[`${pkg.localId}.name`]
                                      const durErr =
                                        rateFieldErrors[`${pkg.localId}.duration`]
                                      const priceErr =
                                        rateFieldErrors[`${pkg.localId}.price`]
                                      const hasRowErr = Boolean(
                                        catErr || nameErr || durErr || priceErr,
                                      )
                                      const isExpanded =
                                        expandedPackageId === pkg.localId ||
                                        hasRowErr ||
                                        !pkg.name.trim()
                                      const customerTitle = [
                                        pkg.name.trim() || `Untitled pass`,
                                        pkg.category.trim() || 'Standard Desk',
                                        Number.isFinite(mins) && mins >= 15
                                          ? formatPackageDuration(mins)
                                          : null,
                                        Number.isFinite(price) &&
                                        pkg.pricePhp.trim() !== ''
                                          ? `₱${price.toLocaleString()}`
                                          : null,
                                      ]
                                        .filter(Boolean)
                                        .join(' · ')

                                      return (
                                        <div
                                          key={pkg.localId}
                                          className={cn(
                                            'rounded-2xl border bg-[#ffffff] shadow-2xs transition-colors',
                                            hasRowErr
                                              ? 'border-[#ad2929]/55'
                                              : 'border-[#102b20]/15',
                                          )}
                                        >
                                          {/* [H4] Compact 1-Line Collapsible Row with Customer-Facing Title */}
                                          <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                                            <button
                                              type="button"
                                              aria-expanded={isExpanded}
                                              onClick={() =>
                                                setExpandedPackageId(
                                                  isExpanded ? null : pkg.localId,
                                                )
                                              }
                                              className="flex min-h-10 min-w-0 flex-1 items-center gap-2 text-left"
                                            >
                                              <ChevronDown
                                                className={cn(
                                                  'size-4 shrink-0 text-[#215c3f] transition-transform',
                                                  isExpanded && 'rotate-180',
                                                )}
                                                aria-hidden="true"
                                              />
                                              <span className="truncate text-sm font-semibold text-[#102b20]">
                                                {customerTitle}
                                              </span>
                                              {perHr ? (
                                                <span className="hidden shrink-0 items-center rounded-full bg-[#215c3f]/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#215c3f] tabular-nums sm:inline-flex">
                                                  ≈ ₱{perHr.toLocaleString()}/hr
                                                </span>
                                              ) : null}
                                            </button>
                                            <div className="flex shrink-0 items-center gap-1">
                                              <Button
                                                type="button"
                                                variant="outline"
                                                onClick={() =>
                                                  setExpandedPackageId(
                                                    isExpanded ? null : pkg.localId,
                                                  )
                                                }
                                                className="min-h-10 rounded-lg px-3 text-xs font-semibold text-[#173c2d]"
                                              >
                                                <Pencil
                                                  className="mr-1 size-3.5"
                                                  aria-hidden="true"
                                                />
                                                {isExpanded ? 'Done' : 'Edit'}
                                              </Button>
                                              <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => {
                                                  setRateError(null)
                                                  if (expandedPackageId === pkg.localId) {
                                                    setExpandedPackageId(null)
                                                  }
                                                  setRatePackages((prev) =>
                                                    prev.filter(
                                                      (item) =>
                                                        item.localId !== pkg.localId,
                                                    ),
                                                  )
                                                }}
                                                aria-label={`Remove ${pkg.name.trim() || `pass ${idx + 1}`}`}
                                                className="min-h-10 min-w-10 text-[#7a1a12] hover:bg-[#fdf3f2]"
                                              >
                                                <X className="size-4" />
                                              </Button>
                                            </div>
                                          </div>

                                          {isExpanded && (
                                            <div className="space-y-3.5 border-t border-[#102b20]/10 px-4 pt-3.5 pb-4">
                                              {/* Seat Category with 1-tap picker chips */}
                                              <div className="space-y-1.5">
                                                <Label
                                                  htmlFor={`wiz-pkg-cat-${pkg.localId}`}
                                                  className="text-xs font-semibold text-[#102b20]"
                                                >
                                                  Seat category{' '}
                                                  <span className="text-[#7a1a12]">
                                                    *
                                                  </span>
                                                </Label>
                                                <div className="flex flex-wrap gap-1.5">
                                                  {PACKAGE_CATEGORY_SUGGESTIONS.map(
                                                    (cat) => {
                                                      const active =
                                                        pkg.category.trim() === cat
                                                      return (
                                                        <button
                                                          key={cat}
                                                          type="button"
                                                          onClick={() => {
                                                            setRateError(null)
                                                            setRateFieldErrors((prev) => {
                                                              const next = { ...prev }
                                                              delete next[
                                                                `${pkg.localId}.category`
                                                              ]
                                                              return next
                                                            })
                                                            setRatePackages((prev) =>
                                                              prev.map((item) =>
                                                                item.localId ===
                                                                pkg.localId
                                                                  ? {
                                                                      ...item,
                                                                      category: cat,
                                                                    }
                                                                  : item,
                                                              ),
                                                            )
                                                          }}
                                                          className={`min-h-8 rounded-lg border px-2.5 text-[11px] font-semibold transition-colors ${
                                                            active
                                                              ? 'border-[#215c3f] bg-[#215c3f] text-[#ffffff]'
                                                              : 'border-[#102b20]/15 bg-[#f8f9f3] text-[#102b20] hover:border-[#215c3f]'
                                                          }`}
                                                        >
                                                          {cat}
                                                        </button>
                                                      )
                                                    },
                                                  )}
                                                </div>
                                                <Input
                                                  id={`wiz-pkg-cat-${pkg.localId}`}
                                                  list="wizard-package-categories"
                                                  value={pkg.category}
                                                  onChange={(e) => {
                                                    setRateError(null)
                                                    setRateFieldErrors((prev) => {
                                                      const next = { ...prev }
                                                      delete next[
                                                        `${pkg.localId}.category`
                                                      ]
                                                      return next
                                                    })
                                                    setRatePackages((prev) =>
                                                      prev.map((item) =>
                                                        item.localId === pkg.localId
                                                          ? {
                                                              ...item,
                                                              category: e.target.value,
                                                            }
                                                          : item,
                                                      ),
                                                    )
                                                  }}
                                                  placeholder="Or type a custom category (e.g. Quiet Cubicle)"
                                                  maxLength={40}
                                                  aria-invalid={Boolean(catErr)}
                                                  className="min-h-11"
                                                />
                                                {catErr ? (
                                                  <p className="text-xs font-medium text-[#7a1a12]">
                                                    {catErr}
                                                  </p>
                                                ) : null}
                                              </div>

                                              {/* Pass Name */}
                                              <div className="space-y-1.5">
                                                <Label
                                                  htmlFor={`wiz-pkg-name-${pkg.localId}`}
                                                  className="text-xs font-semibold text-[#102b20]"
                                                >
                                                  Pass name{' '}
                                                  <span className="text-[#7a1a12]">
                                                    *
                                                  </span>
                                                </Label>
                                                <Input
                                                  id={`wiz-pkg-name-${pkg.localId}`}
                                                  value={pkg.name}
                                                  onChange={(e) => {
                                                    setRateError(null)
                                                    setRateFieldErrors((prev) => {
                                                      const next = { ...prev }
                                                      delete next[`${pkg.localId}.name`]
                                                      return next
                                                    })
                                                    setRatePackages((prev) =>
                                                      prev.map((item) =>
                                                        item.localId === pkg.localId
                                                          ? {
                                                              ...item,
                                                              name: e.target.value,
                                                            }
                                                          : item,
                                                      ),
                                                    )
                                                  }}
                                                  placeholder="e.g. Hourly, Half Day, Day Pass, Night Owl"
                                                  maxLength={60}
                                                  aria-invalid={Boolean(nameErr)}
                                                  className="min-h-11"
                                                />
                                                {nameErr ? (
                                                  <p className="text-xs font-medium text-[#7a1a12]">
                                                    {nameErr}
                                                  </p>
                                                ) : null}
                                              </div>

                                              {/* Stay Duration (quick pills + labeled minutes) & Price (with ₱ prefix) */}
                                              <div className="grid gap-3 sm:grid-cols-2">
                                                <div className="space-y-1.5">
                                                  <Label
                                                    htmlFor={`wiz-pkg-dur-${pkg.localId}`}
                                                    className="text-xs font-semibold text-[#102b20]"
                                                  >
                                                    Stay duration{' '}
                                                    <span className="text-[#7a1a12]">
                                                      *
                                                    </span>
                                                  </Label>
                                                  <div className="flex flex-wrap gap-1">
                                                    {[
                                                      { label: '1 hr', minutes: 60 },
                                                      { label: '2 hrs', minutes: 120 },
                                                      { label: '4 hrs', minutes: 240 },
                                                      { label: '8 hrs', minutes: 480 },
                                                      { label: '12 hrs', minutes: 720 },
                                                    ].map((opt) => (
                                                      <button
                                                        key={opt.minutes}
                                                        type="button"
                                                        onClick={() => {
                                                          setRateError(null)
                                                          setRateFieldErrors((prev) => {
                                                            const next = { ...prev }
                                                            delete next[
                                                              `${pkg.localId}.duration`
                                                            ]
                                                            return next
                                                          })
                                                          setRatePackages((prev) =>
                                                            prev.map((item) => {
                                                              if (
                                                                item.localId !==
                                                                pkg.localId
                                                              )
                                                                return item
                                                              const hrs = opt.minutes / 60
                                                              const autoSubtitlePattern =
                                                                /^\d+-hour access, anytime$/i
                                                              const nextSubtitle =
                                                                autoSubtitlePattern.test(
                                                                  item.subtitle.trim(),
                                                                )
                                                                  ? `${hrs}-hour access, anytime`
                                                                  : item.subtitle
                                                              return {
                                                                ...item,
                                                                durationMinutes: String(
                                                                  opt.minutes,
                                                                ),
                                                                subtitle: nextSubtitle,
                                                              }
                                                            }),
                                                          )
                                                        }}
                                                        className={`min-h-8 rounded-lg border px-2 text-[11px] font-semibold transition-colors ${
                                                          mins === opt.minutes
                                                            ? 'border-[#102b20] bg-[#102b20] text-[#e7cb83]'
                                                            : 'border-[#102b20]/15 bg-[#f8f9f3] text-[#102b20] hover:border-[#215c3f]'
                                                        }`}
                                                      >
                                                        {opt.label}
                                                      </button>
                                                    ))}
                                                  </div>
                                                  <div className="relative flex items-center">
                                                    <Input
                                                      id={`wiz-pkg-dur-${pkg.localId}`}
                                                      type="number"
                                                      min={15}
                                                      max={1440}
                                                      step={15}
                                                      value={pkg.durationMinutes}
                                                      onChange={(e) => {
                                                        setRateError(null)
                                                        setRateFieldErrors((prev) => {
                                                          const next = { ...prev }
                                                          delete next[
                                                            `${pkg.localId}.duration`
                                                          ]
                                                          return next
                                                        })
                                                        setRatePackages((prev) =>
                                                          prev.map((item) =>
                                                            item.localId === pkg.localId
                                                              ? {
                                                                  ...item,
                                                                  durationMinutes:
                                                                    e.target.value,
                                                                }
                                                              : item,
                                                          ),
                                                        )
                                                      }}
                                                      placeholder="e.g. 240"
                                                      aria-invalid={Boolean(durErr)}
                                                      className="min-h-11 pr-14 font-mono tabular-nums"
                                                    />
                                                    <span
                                                      aria-hidden="true"
                                                      className="pointer-events-none absolute right-3 text-xs font-medium text-[#3c4d41]"
                                                    >
                                                      mins
                                                    </span>
                                                  </div>
                                                  {durErr ? (
                                                    <p className="text-xs font-medium text-[#7a1a12]">
                                                      {durErr}
                                                    </p>
                                                  ) : null}
                                                </div>

                                                <div className="space-y-1.5">
                                                  <Label
                                                    htmlFor={`wiz-pkg-price-${pkg.localId}`}
                                                    className="text-xs font-semibold text-[#102b20]"
                                                  >
                                                    Package price (₱ PHP){' '}
                                                    <span className="text-[#7a1a12]">
                                                      *
                                                    </span>
                                                  </Label>
                                                  <p className="text-[11px] text-[#3c4d41]">
                                                    Charged via Stripe when a Seeker books
                                                    this pass.
                                                  </p>
                                                  <div className="relative flex items-center">
                                                    <span
                                                      aria-hidden="true"
                                                      className="pointer-events-none absolute left-3.5 font-mono text-sm font-bold text-[#215c3f]"
                                                    >
                                                      ₱
                                                    </span>
                                                    <Input
                                                      id={`wiz-pkg-price-${pkg.localId}`}
                                                      type="number"
                                                      min={0}
                                                      max={100000}
                                                      step={1}
                                                      value={pkg.pricePhp}
                                                      onChange={(e) => {
                                                        setRateError(null)
                                                        setRateFieldErrors((prev) => {
                                                          const next = { ...prev }
                                                          delete next[
                                                            `${pkg.localId}.price`
                                                          ]
                                                          return next
                                                        })
                                                        setRatePackages((prev) =>
                                                          prev.map((item) =>
                                                            item.localId === pkg.localId
                                                              ? {
                                                                  ...item,
                                                                  pricePhp:
                                                                    e.target.value,
                                                                }
                                                              : item,
                                                          ),
                                                        )
                                                      }}
                                                      placeholder="e.g. 180"
                                                      aria-invalid={Boolean(priceErr)}
                                                      className="min-h-11 pl-8 font-mono tabular-nums"
                                                    />
                                                  </div>
                                                  {priceErr ? (
                                                    <p className="text-xs font-medium text-[#7a1a12]">
                                                      {priceErr}
                                                    </p>
                                                  ) : null}
                                                </div>
                                              </div>

                                              {/* Optional Short Note */}
                                              <div className="space-y-1.5">
                                                <Label
                                                  htmlFor={`wiz-pkg-note-${pkg.localId}`}
                                                  className="text-xs font-semibold text-[#102b20]"
                                                >
                                                  Short note / perks (optional)
                                                </Label>
                                                <Input
                                                  id={`wiz-pkg-note-${pkg.localId}`}
                                                  value={pkg.subtitle}
                                                  onChange={(e) =>
                                                    setRatePackages((prev) =>
                                                      prev.map((item) =>
                                                        item.localId === pkg.localId
                                                          ? {
                                                              ...item,
                                                              subtitle: e.target.value,
                                                            }
                                                          : item,
                                                      ),
                                                    )
                                                  }
                                                  placeholder="e.g. 4-hour access, anytime · includes brewed coffee"
                                                  maxLength={100}
                                                  className="min-h-11"
                                                />
                                              </div>
                                            </div>
                                          )}
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Right Column (Sticky): Live Seeker & Admin Rate Menu Preview */}
                              <div className="space-y-2 lg:sticky lg:top-0">
                                <p className="text-[11px] font-semibold tracking-[0.12em] text-[#215c3f] uppercase">
                                  Live Preview — What Seekers &amp; Admins See
                                </p>
                                <SpaceRateCard
                                  compact
                                  allowsOpenTime={allowsOpenTime}
                                  openTimeRatePhp={
                                    allowsOpenTime &&
                                    openTimeRatePhp.trim() !== '' &&
                                    Number.isFinite(Number(openTimeRatePhp))
                                      ? Math.max(0, Math.floor(Number(openTimeRatePhp)))
                                      : null
                                  }
                                  overtimeRatePhp={
                                    overtimeRatePhp.trim() !== '' &&
                                    Number.isFinite(Number(overtimeRatePhp))
                                      ? Math.max(0, Math.floor(Number(overtimeRatePhp)))
                                      : 50
                                  }
                                  packages={ratePackages
                                    .filter(
                                      (p) =>
                                        p.name.trim().length > 0 &&
                                        Number(p.durationMinutes) >= 15,
                                    )
                                    .map((p) => ({
                                      category: p.category.trim() || 'Standard Desk',
                                      name: p.name.trim(),
                                      duration_minutes: Math.max(
                                        15,
                                        Math.min(
                                          1440,
                                          Math.floor(Number(p.durationMinutes) || 60),
                                        ),
                                      ),
                                      price_php: Math.max(
                                        0,
                                        Math.floor(Number(p.pricePhp) || 0),
                                      ),
                                      subtitle: p.subtitle.trim() || null,
                                    }))}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* STEP 4: INTERACTIVE 6-COL SEAT MAP BUILDER (REQUIRED >= 1 UNIT) */}
                        {step === 4 && (
                          <div className="space-y-5">
                            <div className="flex flex-wrap items-start justify-between gap-3 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
                              <div className="space-y-1">
                                <h2 className="font-heading text-2xl font-bold text-[#173c2d]">
                                  4. Build Your Seat Map
                                </h2>
                                <p className="text-sm text-muted-foreground">
                                  Pick a unit type, then tap a cell to place it. Tap it
                                  again to remove it. Add at least one.
                                </p>
                              </div>
                              <Badge
                                variant={seatMapReady ? 'default' : 'secondary'}
                                className="rounded-full px-3.5 py-1 font-mono text-xs font-bold"
                              >
                                {units.length} {units.length === 1 ? 'unit' : 'units'}{' '}
                                across {zones.length}{' '}
                                {zones.length === 1 ? 'zone' : 'zones'}
                              </Badge>
                            </div>

                            {(zoneError || unitError) && (
                              <Alert variant="destructive" role="alert">
                                <AlertCircle className="size-4" />
                                <AlertDescription>
                                  {zoneError || unitError}
                                </AlertDescription>
                              </Alert>
                            )}

                            <div className="grid gap-5 lg:grid-cols-[minmax(0,4.5fr)_minmax(0,7.5fr)]">
                              {/* Left Builder Controls */}
                              <div className="space-y-4">
                                {/* Zone Manager */}
                                <div className="space-y-3 rounded-3xl border border-border/80 bg-card p-4 shadow-card">
                                  <p className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
                                    Zones
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {zones.map((zone) => (
                                      <div
                                        key={zone.tempId}
                                        className={cn(
                                          'inline-flex items-center gap-1 rounded-xl border px-2 py-0.5 text-xs font-semibold',
                                          activeZoneId === zone.tempId
                                            ? 'border-primary bg-primary text-primary-foreground'
                                            : 'border-border bg-surface-subtle text-foreground',
                                        )}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => setActiveZoneId(zone.tempId)}
                                          className="min-h-12 px-1.5 outline-none focus-visible:underline"
                                        >
                                          {zone.name}
                                        </button>
                                        {zones.length > 1 && (
                                          <button
                                            type="button"
                                            aria-label={`Remove zone ${zone.name}`}
                                            onClick={() => handleRemoveZone(zone.tempId)}
                                            className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-md hover:bg-black/15"
                                          >
                                            <X aria-hidden="true" className="size-3.5" />
                                          </button>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  {/* Stacked, as in Luke's #496: side by side, the narrow column cut the
                              placeholder off. */}
                                  <div className="flex flex-col gap-2">
                                    <Input
                                      value={newZoneName}
                                      onChange={(e) => setNewZoneName(e.target.value)}
                                      placeholder="New zone name (e.g. Quiet Loft)"
                                      aria-label="New zone name"
                                      maxLength={60}
                                      className="w-full min-w-0"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      onClick={handleAddZone}
                                      className="min-h-12 w-full"
                                    >
                                      Add zone
                                    </Button>
                                  </div>
                                </div>

                                {/* Unit Placement Toolbar */}
                                <div className="space-y-3 rounded-3xl border border-border/80 bg-card p-4 shadow-card">
                                  <p className="font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
                                    Seating &amp; Room Type
                                  </p>
                                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                    {SEATING_PRESET_OPTIONS.map((opt) => {
                                      const Icon = opt.icon
                                      const active = seatingPreset === opt.id
                                      return (
                                        <button
                                          key={opt.id}
                                          type="button"
                                          aria-pressed={active}
                                          onClick={() => {
                                            setSeatingPreset(opt.id)
                                            setPlacingType(opt.unitType)
                                          }}
                                          className={cn(
                                            'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-center text-xs font-semibold transition-colors',
                                            active
                                              ? 'border-primary bg-accent text-foreground shadow-2xs'
                                              : 'border-border bg-surface-subtle/60 text-muted-foreground hover:bg-surface-subtle',
                                          )}
                                        >
                                          <Icon
                                            aria-hidden="true"
                                            className="size-4 text-primary"
                                          />
                                          <span>{opt.label}</span>
                                        </button>
                                      )
                                    })}
                                  </div>

                                  <div className="space-y-1.5">
                                    <Label
                                      htmlFor="wizard-unit-label"
                                      className="text-xs font-semibold"
                                    >
                                      Next unit label (auto-prefixes by style)
                                    </Label>
                                    <Input
                                      id="wizard-unit-label"
                                      value={customUnitLabel}
                                      onChange={(e) => setCustomUnitLabel(e.target.value)}
                                      placeholder={suggestedLabel}
                                      maxLength={12}
                                    />
                                  </div>

                                  {placingType === 'room' && (
                                    <div className="space-y-2 rounded-2xl border border-border/70 bg-surface-subtle/60 p-3">
                                      <div className="grid grid-cols-2 gap-3">
                                        <div className="space-y-1">
                                          <Label
                                            htmlFor="wizard-room-width"
                                            className="text-xs font-semibold"
                                          >
                                            Room width (grid columns)
                                          </Label>
                                          <select
                                            id="wizard-room-width"
                                            value={roomWidth}
                                            onChange={(e) => setRoomWidth(e.target.value)}
                                            className={selectClassName}
                                          >
                                            <option value="2">
                                              2 columns wide (1/3 row)
                                            </option>
                                            <option value="3">
                                              3 columns wide (half row)
                                            </option>
                                          </select>
                                        </div>
                                        <div className="space-y-1">
                                          <Label
                                            htmlFor="wizard-room-capacity"
                                            className="text-xs font-semibold"
                                          >
                                            Room capacity (seats)
                                          </Label>
                                          <Input
                                            id="wizard-room-capacity"
                                            type="number"
                                            min={1}
                                            max={50}
                                            value={roomCapacity}
                                            onChange={(e) =>
                                              setRoomCapacity(e.target.value)
                                            }
                                          />
                                        </div>
                                      </div>
                                      <p className="text-xs text-muted-foreground">
                                        How many columns this room spans.
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* [H2] Live Extensible Grid Preview & Interactive Placement */}
                              <div className="space-y-3 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <p className="text-xs font-semibold text-[#173c2d]">
                                    Click any + cell to place · Extend vertically or
                                    horizontally
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      data-testid="wizard-add-row"
                                      onClick={() =>
                                        setWizardExtraRows((r) => Math.min(r + 1, 20))
                                      }
                                      className="min-h-10 rounded-xl px-3 text-xs font-semibold"
                                    >
                                      <Plus
                                        className="mr-1 size-3.5"
                                        aria-hidden="true"
                                      />
                                      Add row
                                    </Button>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      data-testid="wizard-add-col"
                                      disabled={
                                        wizardExtraCols >= MAX_GRID_COLS - GRID_COLS
                                      }
                                      onClick={() =>
                                        setWizardExtraCols((c) =>
                                          Math.min(c + 1, MAX_GRID_COLS - GRID_COLS),
                                        )
                                      }
                                      className="min-h-10 rounded-xl px-3 text-xs font-semibold"
                                    >
                                      <Plus
                                        className="mr-1 size-3.5"
                                        aria-hidden="true"
                                      />
                                      Add column
                                    </Button>
                                  </div>
                                </div>
                                <SeatMapGrid
                                  zones={gridZones}
                                  extraRows={wizardExtraRows}
                                  extraCols={wizardExtraCols}
                                  renderEmptyCell={({ zoneId, row, col }) => (
                                    <button
                                      type="button"
                                      onClick={() => handlePlaceUnit(zoneId, row, col)}
                                      aria-label={`Place ${placingType} at row ${row + 1}, column ${col + 1}`}
                                      className="flex min-h-12 w-full items-center justify-center rounded-xl border border-dashed border-primary/50 bg-primary/[0.04] text-primary transition-colors hover:border-primary hover:bg-primary/15 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                      <Plus aria-hidden="true" className="size-4" />
                                    </button>
                                  )}
                                  renderUnit={(unit) => (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveUnit(unit.id)}
                                      title={`Remove ${unit.label}`}
                                      aria-label={`Remove ${unit.label}`}
                                      className="group relative w-full text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                                    >
                                      <SeatMapTile
                                        unit={unit}
                                        className="transition-opacity group-hover:opacity-80"
                                      />
                                      <span className="sr-only">Click to remove</span>
                                    </button>
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {/* STEP 5: MANDATORY SPACE PHOTOS (1-5) */}
                        {step === 5 && (
                          <div className="wq-hs-panel mx-auto max-w-3xl space-y-5 p-6">
                            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-4">
                              <div className="space-y-1">
                                <h2 className="font-heading text-2xl font-bold text-[#173c2d]">
                                  5. Upload Space Photos
                                </h2>
                                <p className="text-sm text-[#3c4d41]">
                                  Add 1 to 5 photos (JPEG, PNG or WebP, up to 5 MB each).
                                </p>
                              </div>
                              <Badge
                                variant={photosReady ? 'default' : 'secondary'}
                                className="rounded-full px-3.5 py-1 font-mono text-xs font-bold"
                              >
                                {photos.length} / 5 staged
                              </Badge>
                            </div>

                            {photoError && (
                              <Alert variant="destructive" role="alert">
                                <AlertCircle className="size-4" />
                                <AlertDescription>{photoError}</AlertDescription>
                              </Alert>
                            )}

                            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-primary/40 bg-surface-subtle/75 p-6 text-center">
                              <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
                                <ImagePlus aria-hidden="true" className="size-6" />
                              </div>
                              <div className="space-y-1">
                                <p className="font-heading text-base font-bold text-foreground">
                                  Choose photos of your desks, lighting, and entrance
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  Supported formats: JPEG, PNG, WebP · up to 5 MB per
                                  image
                                </p>
                              </div>
                              <input
                                ref={fileInputRef}
                                id="wizard-photo-input"
                                type="file"
                                accept={ALLOWED_PHOTO_MIME_TYPES.join(',')}
                                multiple
                                className="sr-only"
                                aria-label="Upload Space photos"
                                onChange={(e) => handleSelectedFiles(e.target.files)}
                              />
                              <Button
                                type="button"
                                variant="default"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={photos.length >= 5}
                                className="gap-2 rounded-xl"
                              >
                                <Camera aria-hidden="true" className="size-4" />
                                <span>
                                  {photos.length === 0
                                    ? 'Select photos'
                                    : 'Add more photos'}
                                </span>
                              </Button>
                            </div>

                            {photos.length > 0 && (
                              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {photos.map((photo, index) => (
                                  <li
                                    key={photo.id}
                                    className="overflow-hidden rounded-2xl border border-border/80 bg-surface-subtle/40 shadow-2xs"
                                  >
                                    <div className="relative aspect-[16/10] w-full bg-forest-deep">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={photo.previewUrl}
                                        alt={`Preview of ${photo.file.name}`}
                                        className="h-full w-full object-cover"
                                      />
                                      {index === 0 && (
                                        <span className="absolute top-2 left-2 rounded-full bg-brass px-2.5 py-0.5 text-xs font-bold text-brass-foreground uppercase shadow-xs">
                                          Cover photo
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                                      <div className="min-w-0">
                                        <p className="truncate text-xs font-semibold text-foreground">
                                          {photo.file.name}
                                        </p>
                                        <p className="font-mono text-xs text-muted-foreground">
                                          {(photo.file.size / 1024).toFixed(0)} KB
                                        </p>
                                      </div>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => handleRemovePhoto(photo.id)}
                                        aria-label={`Remove ${photo.file.name}`}
                                        className="h-auto min-h-12 min-w-12 shrink-0 rounded-lg px-2.5 text-destructive hover:border-destructive/50"
                                      >
                                        <Trash2 aria-hidden="true" className="size-4" />
                                      </Button>
                                    </div>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )}

                        {/* STEP 6: MANDATORY TAGS & VERIFICATION READINESS GATE */}
                        {step === 6 && (
                          <div className="space-y-5">
                            {/* Verification Gate Summary Card */}
                            <div className="rounded-3xl border border-primary/25 bg-card p-5 shadow-card">
                              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5">
                                <div>
                                  <h2 className="font-heading text-2xl font-bold text-[#173c2d]">
                                    6. Amenity Tags &amp; Verification Submission
                                  </h2>
                                </div>
                                <Badge
                                  variant={readyToSubmit ? 'default' : 'secondary'}
                                  className={cn(
                                    'rounded-full px-3.5 py-1 font-mono text-xs font-bold',
                                    !readyToSubmit &&
                                      'border border-brass-border bg-brass text-brass-foreground',
                                  )}
                                >
                                  {readyToSubmit
                                    ? 'Ready for Admin Verification'
                                    : 'Complete Missing Items'}
                                </Badge>
                              </div>

                              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                                {[
                                  {
                                    label: 'Details & Hours',
                                    done: detailsReady,
                                    hint: name.trim() || 'Step 1 & 2',
                                    jumpStep: 1,
                                  },
                                  {
                                    label: 'Rate Menu',
                                    done: ratesReady,
                                    hint: `${ratePackages.length} pass${ratePackages.length === 1 ? '' : 'es'} · ₱${overtimeRatePhp || '0'}/hr OT`,
                                    jumpStep: 3,
                                  },
                                  {
                                    label: 'Seat Map',
                                    done: seatMapReady,
                                    hint: `${units.length} unit(s) placed`,
                                    jumpStep: 4,
                                  },
                                  {
                                    label: 'Photos',
                                    done: photosReady,
                                    hint: `${photos.length} uploaded`,
                                    jumpStep: 5,
                                  },
                                  {
                                    label: 'Amenity Tags',
                                    done: tagsReady,
                                    hint: `${selectedCuratedIds.size + customTagNames.length} selected`,
                                    jumpStep: 6,
                                  },
                                ].map((check) => (
                                  <button
                                    key={check.label}
                                    type="button"
                                    onClick={() => navigateToStep(check.jumpStep)}
                                    className={cn(
                                      'flex min-h-12 min-w-0 items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors',
                                      check.done
                                        ? 'border-primary/30 bg-secondary/55'
                                        : 'border-brass-border bg-brass-soft/80 hover:bg-brass-soft',
                                    )}
                                  >
                                    {check.done ? (
                                      <CheckCircle2
                                        aria-hidden="true"
                                        className="mt-0.5 size-4 shrink-0 text-primary"
                                      />
                                    ) : (
                                      <Circle
                                        aria-hidden="true"
                                        className="mt-0.5 size-4 shrink-0 text-brass-foreground"
                                      />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold wrap-anywhere text-foreground">
                                        {check.label}
                                      </p>
                                      <p className="truncate text-xs text-muted-foreground">
                                        {check.hint}
                                      </p>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>

                            {tagError && (
                              <Alert variant="destructive" role="alert">
                                <AlertCircle className="size-4" />
                                <AlertDescription>{tagError}</AlertDescription>
                              </Alert>
                            )}

                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                              {/* Curated Tags by Category */}
                              <div className="min-w-0 space-y-4 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
                                <div className="flex items-center gap-2">
                                  <Tag
                                    aria-hidden="true"
                                    className="size-4 text-primary"
                                  />
                                  <h3 className="font-heading text-lg font-bold text-foreground">
                                    Curated Amenities
                                  </h3>
                                </div>

                                {curatedTags.length === 0 ? (
                                  <p className="text-sm text-muted-foreground">
                                    Add your own tags on the right.
                                  </p>
                                ) : (
                                  <div className="space-y-4">
                                    {TAG_CATEGORY_HEADINGS.map((cat) => {
                                      const group = curatedTags.filter(
                                        (t) => t.category === cat.id,
                                      )
                                      if (group.length === 0) return null
                                      return (
                                        <div key={cat.id} className="space-y-2">
                                          <p className="font-mono text-xs font-semibold tracking-[0.12em] text-muted-foreground uppercase">
                                            {cat.heading}
                                          </p>
                                          <div className="flex flex-wrap gap-2">
                                            {group.map((tag) => {
                                              const checked = selectedCuratedIds.has(
                                                tag.id,
                                              )
                                              return (
                                                <label
                                                  key={tag.id}
                                                  className={cn(
                                                    'relative inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-[10px] border px-3 py-1.5 text-xs font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#215c3f]',
                                                    checked
                                                      ? 'border-[#215c3f] bg-[#215c3f] text-white shadow-2xs'
                                                      : 'border-[#173c2d]/16 bg-[#f8f9f3] text-[#173c2d] hover:border-[#215c3f]/60',
                                                  )}
                                                >
                                                  <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                      toggleCuratedTag(tag.id)
                                                    }
                                                    className="sr-only top-0 left-0"
                                                  />
                                                  <span>{tag.label}</span>
                                                </label>
                                              )
                                            })}
                                          </div>
                                        </div>
                                      )
                                    })}
                                  </div>
                                )}
                              </div>

                              {/* Custom Tags Panel */}
                              <div className="min-w-0 space-y-4 rounded-3xl border border-border/80 bg-card p-5 shadow-card">
                                <h3 className="font-heading text-lg font-bold text-foreground">
                                  Custom Highlights
                                </h3>
                                <p className="text-xs text-muted-foreground">
                                  Optional extras such as &ldquo;Free brewed coffee&rdquo;
                                  or &ldquo;Ergonomic chairs&rdquo; (up to 10 tags).
                                </p>
                                <div className="flex flex-wrap gap-2">
                                  <Input
                                    id="wizard-custom-tag"
                                    value={customTagDraft}
                                    onChange={(e) => setCustomTagDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault()
                                        handleAddCustomTag()
                                      }
                                    }}
                                    placeholder="Type a custom tag"
                                    aria-label="Add custom tag"
                                    maxLength={30}
                                    className="min-w-0 flex-1"
                                  />
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleAddCustomTag}
                                    className="min-h-12 shrink-0"
                                  >
                                    Add tag
                                  </Button>
                                </div>

                                {customTagNames.length > 0 && (
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    {customTagNames.map((tag) => (
                                      <span
                                        key={tag}
                                        className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-accent px-3 py-1 text-xs font-semibold text-foreground"
                                      >
                                        <span>{tag}</span>
                                        <button
                                          type="button"
                                          aria-label={`Remove tag ${tag}`}
                                          onClick={() => handleRemoveCustomTag(tag)}
                                          className="inline-flex min-h-12 min-w-12 items-center justify-center rounded-full hover:bg-black/10"
                                        >
                                          <X aria-hidden="true" className="size-3.5" />
                                        </button>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                {/* Sticky Studio Footer */}
                {confirmDiscard ? (
                  <div
                    role="alert"
                    className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#ad2929]/30 bg-[#fdf3f2] px-5 py-3 text-[14px] text-[#7a1a12]"
                  >
                    <span className="font-medium">
                      You have unsaved Space setup. Discard this draft?
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        ref={keepEditingRef}
                        type="button"
                        onClick={() => setConfirmDiscard(false)}
                        className="wq-hs-btn wq-hs-btn--outline min-h-12 px-4 text-[13px]"
                      >
                        Keep editing
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDiscard(false)
                          setOpen(false)
                          resetWizard()
                        }}
                        className="inline-flex min-h-12 items-center justify-center rounded-[10px] bg-[#ad2929] px-4 text-[13px] font-semibold text-white hover:bg-[#8f1f1f]"
                      >
                        Discard draft
                      </button>
                    </div>
                  </div>
                ) : null}

                <footer className="sticky bottom-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#173c2d]/14 bg-[#ffffff] px-4 py-3 shadow-[0_-8px_24px_-12px_rgba(23,60,45,0.16)] sm:px-6 sm:py-3.5">
                  <div>
                    {step > 1 ? (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => {
                          setSubmitError(null)
                          setMissingJumpTarget(null)
                          navigateToStep(Math.max(1, step - 1))
                        }}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#102b20]/20 bg-[#ffffff] px-4 text-sm font-semibold text-[#102b20] transition-colors hover:bg-[#f8f9f3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <ArrowLeft aria-hidden="true" className="size-4" />
                        <span>Back</span>
                      </button>
                    ) : (
                      <span className="text-[13px] text-[#3c4d41]">
                        Saved to Pending verification once submitted.
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isSubmitting && (
                      <span
                        aria-live="polite"
                        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#215c3f]"
                      >
                        <Loader2
                          aria-hidden="true"
                          className="size-4 motion-safe:animate-spin"
                        />
                        <span>{submitProgress || progressiveSubmitLabel}</span>
                      </span>
                    )}

                    {step < STEPS.length ? (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={goToNextStep}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#215c3f] px-5 text-sm font-semibold text-[#ffffff] shadow-xs transition-colors hover:bg-[#173c2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f]"
                      >
                        <span>Next step</span>
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSubmitting}
                        aria-busy={isSubmitting}
                        data-testid="wizard-submit-for-verification"
                        onClick={handleFinalSubmit}
                        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#215c3f] px-5 text-sm font-semibold text-[#ffffff] shadow-xs transition-colors hover:bg-[#173c2d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#215c3f] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSubmitting ? (
                          <Loader2
                            aria-hidden="true"
                            className="size-4 motion-safe:animate-spin"
                          />
                        ) : (
                          <Send aria-hidden="true" className="size-4" />
                        )}
                        <span aria-live="polite">
                          {isSubmitting
                            ? submitProgress || progressiveSubmitLabel
                            : 'Submit for Verification'}
                        </span>
                      </button>
                    )}
                  </div>
                </footer>
              </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
          ) : null}
        </AnimatePresence>
      </DialogPrimitive.Root>
    </MotionConfig>
  )
}
