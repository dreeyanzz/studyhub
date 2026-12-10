'use client'

import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { chooseRoleSchema, type RegistrationRole } from '@/lib/validation/auth'

import { completeOAuthRole } from '../../actions'
import { FormField } from '../../_components/form-field'
import { useAuthForm } from '../../_components/use-auth-form'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

// Only Seeker and Host can be chosen; Administrator is never self-registered (D-013, D-095).
const roles = [
  { value: 'seeker', label: 'Seeker', text: 'Find a Space and hold a unit.' },
  {
    value: 'host',
    label: 'Host',
    text: 'List your Space and update seats.',
  },
] as const

export function ChooseRoleForm({
  defaultFullName = '',
  defaultRole,
  returnUrl = '',
}: {
  defaultFullName?: string
  defaultRole?: RegistrationRole
  returnUrl?: string
}) {
  const { formProps, state, pending, errors, showServerMessage } = useAuthForm(
    chooseRoleSchema,
    completeOAuthRole,
  )
  const roleError = errors.role?.[0]
  const [fullName, setFullName] = useState(state.values?.fullName ?? defaultFullName)
  const pendingLabel = useProgressiveActionLabel(
    pending,
    PROGRESSIVE_STAGES.authChooseRole,
  )

  return (
    <form {...formProps} className="wq-auth-form">
      {showServerMessage && state.formError && (
        <Alert variant="destructive" className="wq-auth-alert wq-auth-alert--error">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      )}

      <input type="hidden" name="returnUrl" value={returnUrl} />

      <FormField
        id="fullName"
        label="Full name"
        autoComplete="name"
        placeholder="Your full name"
        required
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        errors={errors.fullName}
      />

      <fieldset
        role="radiogroup"
        aria-labelledby="role-legend"
        aria-required
        aria-invalid={roleError ? true : undefined}
        aria-describedby={roleError ? 'role-error' : undefined}
        className="wq-roles"
      >
        <legend id="role-legend" className="wq-field__label">
          I want to join as
        </legend>
        <div className="wq-roles__grid">
          {roles.map((role) => (
            <label
              key={role.value}
              htmlFor={`role-${role.value}`}
              className="wq-role-card"
            >
              <input
                id={`role-${role.value}`}
                type="radio"
                name="role"
                value={role.value}
                defaultChecked={(state.values?.role ?? defaultRole) === role.value}
                aria-labelledby={`role-${role.value}-label`}
                aria-describedby={`role-${role.value}-text`}
                className="wq-role-card__input"
              />
              <span id={`role-${role.value}-label`} className="wq-role-card__title">
                {role.label}
              </span>
              <span id={`role-${role.value}-text`} className="wq-role-card__text">
                {role.text}
              </span>
            </label>
          ))}
        </div>
        {roleError && (
          <p id="role-error" className="wq-field__error">
            {roleError}
          </p>
        )}
      </fieldset>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="btn btn--primary wq-auth-submit"
      >
        <span>{pendingLabel ?? 'Continue to Worq'}</span>
        {!pending && arrow}
      </button>
      <p role="status" aria-live="polite" className="sr-only">
        {pendingLabel ?? ''}
      </p>
    </form>
  )
}
