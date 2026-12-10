'use client'

import { useState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import { loginSchema } from '@/lib/validation/auth'

import { login } from '../../actions'
import { FormField } from '../../_components/form-field'
import { useAuthForm } from '../../_components/use-auth-form'

const arrow = (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
)

export function LoginForm({ returnUrl }: { returnUrl: string }) {
  const { formProps, state, pending, errors, showServerMessage } = useAuthForm(
    loginSchema,
    login,
  )
  // Controlled, so a failed login keeps what was typed without changing the input's
  // default value, which Base UI warns about (#146). A form posted without JavaScript
  // starts from the email the action sent back.
  const [email, setEmail] = useState(state.values?.email ?? '')
  const pendingLabel = useProgressiveActionLabel(pending, PROGRESSIVE_STAGES.authSignIn)

  return (
    <form {...formProps} className="wq-auth-form">
      {showServerMessage && state.formError && (
        <Alert variant="destructive" className="wq-auth-alert wq-auth-alert--error">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="returnUrl" value={returnUrl} />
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
      <FormField
        id="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        placeholder="Enter your password"
        required
        errors={errors.password}
      />
      <button
        type="submit"
        className="btn btn--primary wq-auth-submit"
        disabled={pending}
        aria-busy={pending}
      >
        <span>{pendingLabel ?? 'Log in'}</span>
        {!pending && arrow}
      </button>
      {/* The error is announced by the Alert above (role="alert"); repeating it here made screen
          readers read it twice. */}
      <p role="status" aria-live="polite" className="sr-only">
        {pendingLabel ?? ''}
      </p>
    </form>
  )
}
