'use client'

import { useState, type ComponentProps } from 'react'
import { Eye, EyeOff } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

type FormFieldProps = ComponentProps<typeof Input> & {
  /** Also the input's name, which the Zod schema reads. */
  id: string
  label: string
  hint?: string
  errors?: string[]
}

// A labelled input whose hint and first error are announced with it
// (STORY-03 design §3: aria-invalid and aria-describedby).
export function FormField({
  id,
  label,
  hint,
  errors,
  type,
  className,
  ...inputProps
}: FormFieldProps) {
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = type === 'password'
  const effectiveType = isPassword && showPassword ? 'text' : type
  const toggleTarget = id === 'confirmPassword' ? 'confirmation characters' : 'characters'
  const error = errors?.[0]
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="wq-field">
      <Label htmlFor={id} className="wq-field__label">
        {label}
      </Label>
      <div className="wq-field__control">
        <Input
          id={id}
          name={id}
          type={effectiveType}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={cn(
            'wq-field__input border-input',
            isPassword && 'wq-field__input--pw',
            error && 'wq-field__input--error',
            className,
          )}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-controls={id}
            aria-label={showPassword ? `Hide ${toggleTarget}` : `Show ${toggleTarget}`}
            aria-pressed={showPassword}
            className="wq-field__pw-toggle size-12"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" className="wq-field__pw-icon" />
            ) : (
              <Eye aria-hidden="true" className="wq-field__pw-icon" />
            )}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="wq-field__hint">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="wq-field__error">
          {error}
        </p>
      )}
    </div>
  )
}
