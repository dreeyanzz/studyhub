'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Camera, Mail, Phone, Trash2, User } from 'lucide-react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
 * ProfileForm component (STORY-04, STORY-17).
 * Client Component pre-filled with the Seeker's profile details on the Worq Kit
 * palette (#ffffff sheet, #eff4e8 soft sage identity strip, 10px radii, 48px targets).
 * Validates inputs with profileUpdateSchema in browser and server, executes
 * updateProfile Server Action, and renders accessible status alerts.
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
    <div className="w-full overflow-hidden rounded-[20px] border border-[#173c2d]/14 bg-white text-[#173c2d]">
      {/* Soft sage identity strip */}
      <div className="border-b border-[#173c2d]/12 bg-[#eff4e8] px-5 py-5">
        <div className="flex items-start gap-3.5">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={`${displayName} avatar`}
              className="size-14 shrink-0 rounded-[14px] border border-[#173c2d]/20 object-cover"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-[14px] bg-[#215c3f] font-heading text-lg font-semibold text-[#f8f9f3]"
            >
              {initial}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <p className="m-0 font-heading text-base font-semibold wrap-anywhere text-[#173c2d]">
              {displayName}
            </p>
            {email ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-[13px] wrap-anywhere text-[#3c4d41]">
                <Mail aria-hidden="true" className="size-3.5 shrink-0 text-[#215c3f]" />
                <span className="min-w-0 wrap-anywhere">{email}</span>
              </p>
            ) : (
              <p className="mt-0.5 text-[13px] text-[#3c4d41]">Worq Seeker profile</p>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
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
            className="h-auto min-h-12 min-w-12 gap-2 rounded-[10px] border-[#173c2d]/24 bg-white px-3.5 py-2 text-sm font-medium whitespace-normal text-[#173c2d] hover:border-[#215c3f] hover:bg-[#f8f9f3]"
          >
            <Camera aria-hidden="true" className="size-4 text-[#215c3f]" />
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
              className="h-auto min-h-12 min-w-12 gap-1.5 rounded-[10px] px-3 py-2 text-sm font-medium whitespace-normal text-[#3c4d41] hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              <span>Remove photo</span>
            </Button>
          )}
        </div>
        {avatarError && (
          <p className="mt-2 text-[13px] font-medium text-[#7a1a12]">{avatarError}</p>
        )}
      </div>

      <div className="px-5 pt-5 pb-2">
        <h2 className="m-0 font-heading text-lg font-semibold tracking-[-0.02em] text-[#173c2d]">
          Profile details
        </h2>
        <p className="mt-1 mb-0 text-sm text-[#3c4d41]">
          Hosts see your name when you check in at a Space.
        </p>
      </div>

      <form ref={formRef} action={formAction} onSubmit={handleSubmit}>
        <input type="hidden" name="avatar_url" value={avatarUrl} />
        <div className="space-y-4 px-5 py-4">
          {activeFormStatus && (
            <Alert
              variant={activeFormStatus.type === 'error' ? 'destructive' : 'default'}
              role={activeFormStatus.type === 'error' ? 'alert' : 'status'}
              className={
                activeFormStatus.type === 'success'
                  ? 'rounded-[12px] border-[#215c3f]/30 bg-[#e3efd6] text-[#173c2d]'
                  : 'rounded-[12px] border-[#ad2929]/40 bg-[#fdf3f2] text-[#7a1a12]'
              }
            >
              <AlertDescription>{activeFormStatus.message}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="full_name" className="text-sm font-medium text-[#173c2d]">
              Full Name
            </Label>
            <div className="relative">
              <User
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#215c3f]"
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
                placeholder="e.g. Sam Dela Cruz"
                className="min-h-12 w-full rounded-[10px] border-[#173c2d]/24 bg-white pr-4 pl-10 text-base text-[#173c2d] placeholder:text-[#3c4d41]/70 focus-visible:border-[#215c3f]"
              />
            </div>
            {activeFieldErrors.full_name && (
              <p id="full_name-error" className="text-[13px] font-medium text-[#7a1a12]">
                {activeFieldErrors.full_name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone_number" className="text-sm font-medium text-[#173c2d]">
              Phone Number
            </Label>
            <div className="relative">
              <Phone
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#215c3f]"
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
                placeholder="Optional contact number"
                className="min-h-12 w-full rounded-[10px] border-[#173c2d]/24 bg-white pr-4 pl-10 text-base text-[#173c2d] placeholder:text-[#3c4d41]/70 focus-visible:border-[#215c3f]"
              />
            </div>
            {activeFieldErrors.phone_number && (
              <p
                id="phone_number-error"
                className="text-[13px] font-medium text-[#7a1a12]"
              >
                {activeFieldErrors.phone_number}
              </p>
            )}
          </div>
        </div>

        <div className="border-t border-[#173c2d]/12 bg-[#f8f9f3] px-5 py-4">
          <Button
            type="submit"
            variant="default"
            size="default"
            disabled={isPending}
            focusableWhenDisabled
            className="h-auto min-h-12 w-full max-w-full min-w-12 rounded-[10px] bg-[#215c3f] py-2.5 text-sm font-semibold whitespace-normal text-[#f8f9f3] hover:bg-[#184730] sm:px-6"
          >
            {isPending ? 'Saving changes…' : 'Save Profile'}
          </Button>
        </div>
      </form>
    </div>
  )
}
