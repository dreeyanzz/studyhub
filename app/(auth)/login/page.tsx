import type { Metadata } from 'next'

import { parseRegistrationRole, sanitizeReturnUrl } from '@/lib/validation/auth'

import { AuthAccess, type AuthNotice } from '../_components/auth-access'

export const metadata: Metadata = {
  title: { absolute: 'Sign in · Worq' },
  description:
    'Sign in to Worq to hold your next study desk across Cebu in seconds, or manage your Space’s live seat map.',
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

function errorNotice(error: string | undefined): AuthNotice | null {
  switch (error) {
    case 'link':
      return {
        variant: 'default',
        role: 'status',
        message:
          'That link is invalid or has expired. Sign in, or create an account again.',
      }
    case 'oauth-cancelled':
      return {
        variant: 'default',
        role: 'status',
        message:
          'Google sign-in was cancelled. Try again, or use your email and password.',
      }
    case 'oauth':
      return {
        variant: 'destructive',
        role: 'alert',
        message:
          'We could not sign you in with Google. Try again, or use your email and password.',
      }
    default:
      return null
  }
}

export default async function LoginPage({ searchParams }: PageProps<'/login'>) {
  const params = await searchParams
  const returnUrl = sanitizeReturnUrl(first(params.returnUrl), '')
  const defaultRole = parseRegistrationRole(first(params.role))
  const notice = errorNotice(first(params.error))

  return (
    <AuthAccess
      initialMode="login"
      returnUrl={returnUrl}
      defaultRole={defaultRole}
      notice={notice}
    />
  )
}
