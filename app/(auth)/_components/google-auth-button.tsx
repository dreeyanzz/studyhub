'use client'

import { useActionState } from 'react'

import { Alert, AlertDescription } from '@/components/ui/alert'
import {
  PROGRESSIVE_STAGES,
  useProgressiveActionLabel,
} from '@/hooks/use-progressive-action'
import type { AuthSource, RegistrationRole } from '@/lib/validation/auth'

import { signInWithGoogle } from '../actions'

// Full-width "Continue with Google" Server Action form shared by /login and
// /register (STORY-21, D-010, D-095). Works with or without JavaScript.
// Uses the real full-colour Google mark fetched by taste-skill icons.mjs.
export function GoogleAuthButton({
  source,
  returnUrl = '',
  defaultRole,
}: {
  source: AuthSource
  returnUrl?: string
  defaultRole?: RegistrationRole
}) {
  const [state, formAction, pending] = useActionState(signInWithGoogle, {})
  const pendingLabel = useProgressiveActionLabel(pending, PROGRESSIVE_STAGES.authOAuth)

  return (
    <div className="wq-google">
      {!pending && state.formError && (
        <Alert variant="destructive" className="wq-auth-alert wq-auth-alert--error">
          <AlertDescription>{state.formError}</AlertDescription>
        </Alert>
      )}
      <form action={formAction}>
        <input type="hidden" name="source" value={source} />
        <input type="hidden" name="returnUrl" value={returnUrl} />
        {defaultRole && <input type="hidden" name="role" value={defaultRole} />}
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="btn btn--secondary wq-google__btn"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="ic ic-20 wq-google__icon"
            src="/assets/icons/google-icon.svg"
            alt=""
            aria-hidden="true"
            width={20}
            height={20}
          />
          <span>{pendingLabel ?? 'Continue with Google'}</span>
        </button>
        <p role="status" aria-live="polite" className="sr-only">
          {pendingLabel ?? state.formError ?? ''}
        </p>
      </form>
      <div className="wq-google__sep" aria-hidden="true">
        <span>Or continue with email</span>
        <span className="wq-google__line" />
      </div>
    </div>
  )
}
