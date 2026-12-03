import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { LogoutButton } from '@/components/auth/logout-button'
import { landingPathFor } from '@/lib/auth/role-guard'
import { createClient } from '@/lib/supabase/server'
import { parseRegistrationRole, sanitizeReturnUrl } from '@/lib/validation/auth'

import { AuthShell } from '../_components/auth-shell'
import { ChooseRoleForm } from './_components/choose-role-form'

export const metadata: Metadata = {
  title: { absolute: 'Finish setting up your account · Worq' },
  description:
    'Confirm your full name and choose whether to use Worq as a Seeker or a Host.',
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value

// One-time role and full-name confirmation for brand-new Google OAuth accounts
// (STORY-21, D-095). Checks session and role_confirmed server-side as defense
// in depth even if proxy.ts is bypassed.
export default async function ChooseRolePage({
  searchParams,
}: PageProps<'/choose-role'>) {
  const params = await searchParams
  const returnUrl = sanitizeReturnUrl(first(params.returnUrl), '')
  const defaultRole = parseRegistrationRole(first(params.role))

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, role, role_confirmed')
    .eq('id', user.id)
    .maybeSingle()

  if (!profile) redirect('/login')
  if (profile.role_confirmed) {
    redirect(landingPathFor(profile.role, returnUrl || undefined))
  }

  return (
    <AuthShell
      variant="onboarding"
      title="Finish setting up your account"
      subtitle={
        <>
          Signed in as{' '}
          <span className="wq-auth-email">{user.email ?? 'your Google account'}</span>.
          Confirm your name and choose how you will use Worq.
        </>
      }
    >
      <div className="wq-auth-stack">
        <ChooseRoleForm
          defaultFullName={profile.full_name ?? ''}
          defaultRole={defaultRole}
          returnUrl={returnUrl}
        />
        <LogoutButton
          variant="ghost"
          className="wq-auth-logout"
          dialogDescription="You will be signed out of this account so you can log in with a different one."
        >
          Log out and use a different account
        </LogoutButton>
      </div>
    </AuthShell>
  )
}
