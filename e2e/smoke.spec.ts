import { expect, test } from '@playwright/test'

// The shared seed password for all local test accounts (supabase/seed.sql).
// Local and CI only (D-013). Never used against the cloud dev project (D-028).
const SEED_PASSWORD = 'Worq-demo-2026'

test.describe('Sign-in smoke test (STORY-06)', () => {
  test('Seeker signs in and lands on Seeker Dashboard', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill('seeker@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page).toHaveURL(/\/seeker$/)
    await expect(
      page.getByRole('heading', { level: 1, name: /^Welcome back/ }),
    ).toBeVisible()

    // Signed-in users visiting the landing page redirect straight to their dashboard.
    await page.goto('/')
    await expect(page).toHaveURL(/\/seeker$/)

    // The footer drops its "How it works" link to /#how-it-works, which would now
    // send a signed-in Seeker to the dashboard instead of the section.
    await page.goto('/spaces')
    const footer = page.getByRole('contentinfo')
    await expect(footer.getByRole('link', { name: 'All Spaces' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'How it works' })).toHaveCount(0)
  })

  test('Host signs in and lands on Host Dashboard, with Add a Space on Your Spaces', async ({
    page,
  }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page).toHaveURL(/\/host$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()

    // Only Hosts are offered the create form on Your Spaces (#145).
    await page.goto('/host/spaces')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Your Spaces' }),
    ).toBeVisible()
    await expect(page.getByRole('button', { name: 'Add a Space' })).toBeVisible()

    await page.goto('/')
    await expect(page).toHaveURL(/\/host$/)
  })

  test('Administrator who opens the Host or Seeker portal is sent to /admin (D-099)', async ({
    page,
  }) => {
    // Each role stays in its own portal (D-099, superseding D-032). Even a login that
    // asks to return to /host lands an Administrator on /admin.
    await page.goto('/login?returnUrl=%2Fhost')

    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/admin$/)

    for (const path of ['/host', '/host/spaces', '/seeker', '/seeker/reservations']) {
      await page.goto(path)
      await expect(page).toHaveURL(/\/admin$/)
    }

    await page.goto('/')
    await expect(page).toHaveURL(/\/admin$/)
  })
})
