import { cloneElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/app/(auth)/actions', () => ({
  signOut: vi.fn(),
}))

vi.mock('@/components/ui/alert-dialog', () => ({
  AlertDialog: ({ children, open }: { children: ReactNode; open: boolean }) => (
    <div data-slot="alert-dialog" data-open={String(open)}>
      {children}
    </div>
  ),
  AlertDialogTrigger: ({
    render,
    children,
  }: {
    render: ReactElement<{ children?: ReactNode }>
    children: ReactNode
  }) => cloneElement(render, undefined, children),
  AlertDialogContent: ({ children }: { children: ReactNode }) => (
    <div role="alertdialog" data-slot="alert-dialog-content">
      {children}
    </div>
  ),
  AlertDialogHeader: ({ children }: { children: ReactNode }) => (
    <div data-slot="alert-dialog-header">{children}</div>
  ),
  AlertDialogTitle: ({ children }: { children: ReactNode }) => (
    <h2 data-slot="alert-dialog-title">{children}</h2>
  ),
  AlertDialogDescription: ({ children }: { children: ReactNode }) => (
    <p data-slot="alert-dialog-description">{children}</p>
  ),
  AlertDialogFooter: ({ children }: { children: ReactNode }) => (
    <div data-slot="alert-dialog-footer">{children}</div>
  ),
  AlertDialogCancel: ({
    children,
    disabled,
  }: {
    children: ReactNode
    disabled?: boolean
  }) => (
    <button type="button" data-slot="alert-dialog-cancel" disabled={disabled}>
      {children}
    </button>
  ),
  AlertDialogAction: ({
    children,
    disabled,
    variant,
  }: {
    children: ReactNode
    disabled?: boolean
    variant?: string
  }) => (
    <button
      type="button"
      data-slot="alert-dialog-action"
      data-variant={variant}
      disabled={disabled}
    >
      {children}
    </button>
  ),
}))

import { LogoutButton } from './logout-button'

describe('LogoutButton confirmation dialog', () => {
  it('renders default confirmation title, description, Cancel, and destructive Log out actions', () => {
    const html = renderToStaticMarkup(<LogoutButton defaultOpen />)

    expect(html).toContain('role="alertdialog"')
    expect(html).toContain('Log out of Worq?')
    expect(html).toContain('You will need to log in again to access your account.')
    expect(html).toContain('data-slot="alert-dialog-cancel"')
    expect(html).toContain('>Cancel</button>')
    expect(html).toContain('data-slot="alert-dialog-action"')
    expect(html).toContain('data-variant="destructive"')
    expect(html).toContain('>Log out</button>')
  })

  it('supports custom confirmation copy for /choose-role', () => {
    const html = renderToStaticMarkup(
      <LogoutButton
        defaultOpen
        dialogTitle="Switch account?"
        dialogDescription="You will be signed out of this account so you can log in with a different one."
        confirmLabel="Confirm log out"
        cancelLabel="Stay signed in"
      >
        Log out and use a different account
      </LogoutButton>,
    )

    expect(html).toContain('Switch account?')
    expect(html).toContain(
      'You will be signed out of this account so you can log in with a different one.',
    )
    expect(html).toContain('Confirm log out')
    expect(html).toContain('Stay signed in')
    expect(html).toContain('Log out and use a different account')
  })
})
