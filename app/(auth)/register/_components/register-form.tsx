'use client'

import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { registerSchema } from '@/lib/validation/auth'

import { register } from '../../actions'
import { FormField } from '../../_components/form-field'
import { useAuthForm } from '../../_components/use-auth-form'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

// The only roles anyone can sign up as; an Administrator is never self-registered (D-013).
const roles = [
  { value: 'seeker', label: 'Seeker', text: 'Find a Space and hold a unit.' },
  {
    value: 'host',
    label: 'Host',
    text: 'List your Space and update seats.',
  },
] as const

export function RegisterForm({
  returnUrl = '',
  defaultRole,
}: {
  /** A safe same-site path to land on after sign-up (D-058), or empty. */
  returnUrl?: string
  /** The role to preselect: Seeker from a hold prompt, Host from "Become a Host". */
  defaultRole?: 'seeker' | 'host'
} = {}) {
  const { formProps, state, pending, errors, showServerMessage } = useAuthForm(
    registerSchema,
    register,
  )
  const roleError = errors.role?.[0]
  // Controlled, as in LoginForm, so a failed sign-up keeps what was typed (#146). The
  // role radios are native inputs, which don't warn, so they keep defaultChecked.
  const [fullName, setFullName] = useState(state.values?.fullName ?? '')
  const [email, setEmail] = useState(state.values?.email ?? '')
  const pendingLabel = useProgressiveActionLabel(pending, PROGRESSIVE_STAGES.authSignUp)

  return (
    <form {...formProps} className="wq-auth-form wq-auth-form--compact">
      {showServerMessage && state.formError && (
        <Alert variant="destructive" className="wq-auth-alert wq-auth-alert--error">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      )}
      {showServerMessage && state.notice && (
        <Alert role="status" className="wq-auth-alert">
          <AlertDescription>{state.notice}</AlertDescription>
        </Alert>
      )}

      <input type="hidden" name="returnUrl" value={returnUrl} />

      {/* ARIA puts the invalid state on the group, not on each radio. Names are
          explicit: the legend names the group, and each title names its radio. */}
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
        {/* a reserved line, as under each field, so the error never moves the form */}
        <div className="wq-field__msg">
          {roleError && (
            <p id="role-error" className="wq-field__error">
              {roleError}
            </p>
          )}
        </div>
      </fieldset>

      <div className="wq-auth-row2">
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
        <FormField
          id="email"
          label="Email"
          type="email"
          autoComplete="email"
          placeholder="you@worq.ph"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          errors={errors.email}
        />
      </div>

      <div className="wq-auth-row2">
        <FormField
          id="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="8+ chars, number, symbol"
          required
          hint="8+ chars, a number and a symbol."
          errors={errors.password}
        />
        <FormField
          id="confirmPassword"
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat password"
          required
          errors={errors.confirmPassword}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className="btn btn--primary wq-auth-submit"
      >
        <span>{pendingLabel ?? 'Create account'}</span>
        {!pending && arrow}
      </button>
      <p role="status" aria-live="polite" className="sr-only">
        {pendingLabel
          ? pendingLabel
          : showServerMessage && (state.formError || state.notice)
            ? (state.formError ?? state.notice)
            : ''}
      </p>
    </form>
  )
}
