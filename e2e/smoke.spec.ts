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
    await expect(footer.getByRole('link', { name: 'Find a Space' })).toBeVisible()
    await expect(footer.getByRole('link', { name: 'How it works' })).toHaveCount(0)
  })

  test('Host signs in and lands on Manage Spaces', async ({ page }) => {
    await page.goto('/login')

    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page).toHaveURL(/\/host$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Manage Spaces' }),
    ).toBeVisible()
    // Only Hosts are offered the create form (#145).
    await expect(page.getByRole('button', { name: 'Create a Space' })).toBeVisible()

    await page.goto('/')
    await expect(page).toHaveURL(/\/host$/)
  })

  test('Administrator signs in and audits Host and Seeker portals (D-032)', async ({
    page,
  }) => {
    // Administrator signs in from /login?returnUrl=%2Fhost to audit the Host portal (D-032);
    // the /admin Space verification portal was added in STORY-15.
    await page.goto('/login?returnUrl=%2Fhost')

    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page).toHaveURL(/\/host$/)
    await page.getByRole('button', { name: /Open profile menu/i }).click()
    await expect(
      page
        .getByRole('region', { name: 'Host account menu' })
        .getByText('Administrator', { exact: true }),
    ).toBeVisible()
    // Only Hosts may insert a Space, so an Administrator gets a note instead of the
    // create form (#145).
    await expect(page.getByText('Only Hosts create Spaces')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create a Space' })).toHaveCount(0)

    // As that Administrator, open /seeker to verify portal audit access (D-032)
    await page.goto('/seeker')
    await expect(page).toHaveURL(/\/seeker$/)
    await expect(
      page.getByRole('heading', { level: 1, name: /^Welcome back/ }),
    ).toBeVisible()

    await page.goto('/')
    await expect(page).toHaveURL(/\/admin\/dashboard$/)
  })
})
