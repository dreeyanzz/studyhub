'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Camera, CheckCircle2, Mail, Phone, Trash2, User } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { profileUpdateSchema } from '@/lib/validation/profile'

import { ProfileFormState, updateProfile } from '../actions'

interface ProfileFormProps {
  profile: {
    full_name: string | null
    phone_number: string | null
    avatar_url?: string | null
  }
  email?: string | null
}

const initialState: ProfileFormState = {}

/**
 * ProfileForm component (STORY-04).
 * Client Component pre-filled with Seeker's profile details.
 * Validates inputs using profileUpdateSchema in browser and server,
 * executes updateProfile Server Action, and renders accessible status alerts.
 */
export function ProfileForm({ profile, email = null }: ProfileFormProps) {
  const [state, formAction, isPending] = useActionState(updateProfile, initialState)

  const [fullName, setFullName] = useState(profile.full_name || '')
  const [phoneNumber, setPhoneNumber] = useState(profile.phone_number || '')
  const [avatarUrl, setAvatarUrl] = useState<string>(profile.avatar_url || '')
  const [avatarError, setAvatarError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [clientFieldErrors, setClientFieldErrors] = useState<{
    full_name?: string
    phone_number?: string
  } | null>(null)
  const [clientFormError, setClientFormError] = useState<string | null>(null)

  const formRef = useRef<HTMLFormElement>(null)

  // Derive active field errors (client validation overrides server errors)
  const activeFieldErrors = clientFieldErrors ?? {
    full_name: state.fieldErrors?.full_name?.[0],
    phone_number: state.fieldErrors?.phone_number?.[0],
  }

  // Derive active form status alert
  const activeFormStatus: { type: 'success' | 'error'; message: string } | null =
    clientFormError
      ? { type: 'error', message: clientFormError }
      : state.formError
        ? { type: 'error', message: state.formError }
        : state.fieldErrors?.full_name || state.fieldErrors?.phone_number
          ? {
              type: 'error',
              message: 'Please correct the errors in the form before saving.',
            }
          : state.successMessage
            ? { type: 'success', message: state.successMessage }
            : null

  // Moves focus to the first field in error after every failed save, as STORY-03's
  // useAuthForm does. It depends on the error objects, not their text, so a second
  // identical failure still moves focus.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [state, clientFieldErrors])

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    // Validate with Zod schema in the browser before action submission
    const result = profileUpdateSchema.safeParse({
      full_name: fullName,
      phone_number: phoneNumber,
    })

    if (!result.success) {
      e.preventDefault()
      const formattedErrors: { full_name?: string; phone_number?: string } = {}
      result.error.issues.forEach((issue) => {
        if (issue.path[0] === 'full_name' && !formattedErrors.full_name) {
          formattedErrors.full_name = issue.message
        }
        if (issue.path[0] === 'phone_number' && !formattedErrors.phone_number) {
          formattedErrors.phone_number = issue.message
        }
      })
      setClientFieldErrors(formattedErrors)
      setClientFormError('Please correct the errors in the form before saving.')
    } else {
      setClientFieldErrors(null)
      setClientFormError(null)
    }
  }

  const displayName = fullName.trim() || profile.full_name || 'Seeker Account'
  const initial = displayName.charAt(0).toUpperCase()
  const hasPhone = Boolean(phoneNumber.trim())

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setAvatarError('Please choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarError('Please choose an image smaller than 5 MB.')
      return
    }

    setAvatarError(null)
    const reader = new FileReader()
    reader.onload = () => {
      const img = new window.Image()
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        const minSide = Math.min(img.width, img.height)
        const sx = (img.width - minSide) / 2
        const sy = (img.height - minSide) / 2
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
        setAvatarUrl(dataUrl)
      }
      if (typeof reader.result === 'string') {
        img.src = reader.result
      }
    }
    reader.readAsDataURL(file)
  }

  return (
    <Card className="w-full gap-0 overflow-hidden rounded-3xl border-border/80 bg-card py-0 shadow-card">
      {/* Botanical identity header strip */}
      <div className="border-b border-border/70 bg-gradient-to-br from-secondary/75 via-surface-subtle to-brass-soft/50 px-6 py-5">
        <div className="flex items-center gap-3.5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={`${displayName} avatar`}
              className="size-14 shrink-0 rounded-2xl border border-primary/25 object-cover shadow-sm"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-forest-mid font-heading text-lg font-bold text-white shadow-sm"
            >
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="font-heading text-base font-bold wrap-anywhere text-foreground">
              {displayName}
            </p>
            {email ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-xs wrap-anywhere text-muted-foreground">
                <Mail aria-hidden="true" className="size-3.5 shrink-0 text-primary" />
                <span className="min-w-0 wrap-anywhere">{email}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-muted-foreground">Worq Seeker Profile</p>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarChange}
                className="sr-only"
                aria-label="Upload profile picture"
              />
              <Button
                type="button"
                variant="outline"
                size="default"
                onClick={() => fileInputRef.current?.click()}
                className="h-8 gap-1.5 rounded-lg border-primary/25 bg-white/90 px-2.5 text-xs font-semibold text-foreground hover:border-primary/50 hover:bg-white"
              >
                <Camera aria-hidden="true" className="size-3.5 text-primary" />
                <span>{avatarUrl ? 'Change photo' : 'Upload photo'}</span>
              </Button>
              {avatarUrl && (
                <Button
                  type="button"
                  variant="ghost"
                  size="default"
                  onClick={() => {
                    setAvatarUrl('')
                    if (fileInputRef.current) fileInputRef.current.value = ''
                  }}
                  className="h-8 gap-1 rounded-lg px-2 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" className="size-3.5" />
                  <span>Remove</span>
                </Button>
              )}
            </div>
            {avatarError && (
              <p className="mt-1 text-xs font-medium text-destructive">{avatarError}</p>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            <CheckCircle2 aria-hidden="true" className="size-3" />
            <span>Profile active</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-white/80 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
            <Phone aria-hidden="true" className="size-3 text-primary" />
            <span>{hasPhone ? 'Contact phone saved' : 'Phone optional'}</span>
          </span>
        </div>
      </div>

      <CardHeader className="px-6 pt-5 pb-2">
        <CardTitle>
          <h2 className="font-heading text-xl font-bold tracking-[-0.02em]">
            Profile Details
          </h2>
        </CardTitle>
        <CardDescription>
          Hosts see your name on check-in passes. Keep your contact info current.
        </CardDescription>
      </CardHeader>

      <form ref={formRef} action={formAction} onSubmit={handleSubmit}>
        <input type="hidden" name="avatar_url" value={avatarUrl} />
        <CardContent className="space-y-4 px-6 py-4">
          {activeFormStatus && (
            <Alert
              variant={activeFormStatus.type === 'error' ? 'destructive' : 'default'}
              role={activeFormStatus.type === 'error' ? 'alert' : 'status'}
              className={
                activeFormStatus.type === 'success'
                  ? 'border-primary/25 bg-secondary/55'
                  : undefined
              }
            >
              <AlertDescription>{activeFormStatus.message}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label htmlFor="full_name" className="px-1 font-semibold">
              Full Name
            </Label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-primary/80"
              />
              <Input
                id="full_name"
                name="full_name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                aria-invalid={!!activeFieldErrors.full_name}
                aria-describedby={
                  activeFieldErrors.full_name ? 'full_name-error' : undefined
                }
                placeholder="e.g. Alex Seeker"
                className="w-full rounded-xl bg-surface-subtle/75 pr-4 pl-10 focus-visible:bg-card"
              />
            </div>
            {activeFieldErrors.full_name && (
              <p id="full_name-error" className="text-xs font-medium text-destructive">
                {activeFieldErrors.full_name}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone_number" className="px-1 font-semibold">
              Phone Number
            </Label>
            <div className="relative">
              <Phone
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-primary/80"
              />
              <Input
                id="phone_number"
                name="phone_number"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                aria-invalid={!!activeFieldErrors.phone_number}
                aria-describedby={
                  activeFieldErrors.phone_number ? 'phone_number-error' : undefined
                }
                placeholder="e.g. +63 (912) 345-6789"
                className="w-full rounded-xl bg-surface-subtle/75 pr-4 pl-10 focus-visible:bg-card"
              />
            </div>
            {activeFieldErrors.phone_number && (
              <p id="phone_number-error" className="text-xs font-medium text-destructive">
                {activeFieldErrors.phone_number}
              </p>
            )}
          </div>
        </CardContent>

        <CardFooter className="border-t border-border/70 bg-surface-subtle/40 px-6 py-4">
          {/* h-auto, min-w-0 and whitespace-normal let the label wrap in the narrow right
              column at 200% text, so the button stays inside its card (#434). */}
          <Button
            type="submit"
            variant="default"
            size="default"
            disabled={isPending}
            focusableWhenDisabled
            className="h-auto min-h-12 w-full max-w-full min-w-12 rounded-xl bg-gradient-to-r from-primary to-forest-mid py-2.5 font-semibold whitespace-normal text-white shadow-sm hover:from-primary-hover hover:to-forest-deep sm:px-6"
          >
            {isPending ? 'Saving changes…' : 'Save Profile'}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
