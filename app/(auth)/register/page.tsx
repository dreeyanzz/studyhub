import type { Metadata } from 'next'

import { parseRegistrationRole, sanitizeReturnUrl } from '@/lib/validation/auth'

import { AuthAccess, type AuthNotice } from '../_components/auth-access'

export const metadata: Metadata = {
  title: { absolute: 'Create account · Worq' },
  description:
    'Create a Worq account as a Seeker to reserve your exact study spot across Cebu, or as a Host to keep your Space’s live seat map current.',
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

function oauthErrorNotice(error: string | undefined): AuthNotice | null {
  if (error === 'oauth-cancelled') {
    return {
      variant: 'default',
      role: 'status',
      message: 'Google sign-in was cancelled. Try again, or use your email and password.',
    }
  }
  if (error === 'oauth') {
    return {
      variant: 'destructive',
      role: 'alert',
      message:
        'We could not sign you in with Google. Try again, or use your email and password.',
    }
  }
  return null
}

export default async function RegisterPage({ searchParams }: PageProps<'/register'>) {
  const params = await searchParams
  const returnUrl = sanitizeReturnUrl(first(params.returnUrl), '')
  const defaultRole = parseRegistrationRole(first(params.role))
  const notice = oauthErrorNotice(first(params.error))

  return (
    <AuthAccess
      initialMode="register"
      returnUrl={returnUrl}
      defaultRole={defaultRole}
      notice={notice}
    />
  )
}
