import { expect, test, type Page } from '@playwright/test'
import postgres from 'postgres'

// The shared seed password for all local test accounts (supabase/seed.sql).
// Local and CI only (D-013). Never used against the cloud dev project (D-028).
const SEED_PASSWORD = 'Worq-demo-2026'

const databaseUrl =
  process.env.DB_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres'

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

// What Base UI logs in development when an input's default value changes after it
// mounted, as these forms' inputs did after a failed save (#146).
const BASE_UI_WARNING = 'changing the default value state'

// Collects the page's console errors from now on.
function collectConsoleErrors(page: Page) {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}

// Base UI's check runs in an effect, which React runs just after the browser paints,
// so wait two frames before checking that nothing was logged.
async function afterEffects(page: Page) {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      ),
  )
}

test.describe('A failed save keeps what was typed (#146)', () => {
  test('Log in with a wrong password', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/login')

    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill('Wrong-pass-123')
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page.getByText('Invalid email or password.')).toBeVisible()
    await expect(page.getByLabel('Email')).toHaveValue('host@example.test')
    // A password is never put back.
    await expect(page.getByLabel('Password')).toHaveValue('')
    await afterEffects(page)
    expect(errors.filter((error) => error.includes(BASE_UI_WARNING))).toEqual([])
  })

  test('Sign up with an email that already has an account', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/register')

    await page.getByRole('radio', { name: 'Host', exact: true }).check()
    await page.getByLabel('Full name').fill('Rosa Example')
    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password', { exact: true }).fill(SEED_PASSWORD)
    await page.getByLabel('Confirm password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Create account' }).click()

    await expect(
      page.getByText('An account with this email already exists.'),
    ).toBeVisible()
    await expect(page.getByLabel('Full name')).toHaveValue('Rosa Example')
    await expect(page.getByLabel('Email')).toHaveValue('host@example.test')
    await expect(page.getByRole('radio', { name: 'Host', exact: true })).toBeChecked()
    await afterEffects(page)
    expect(errors.filter((error) => error.includes(BASE_UI_WARNING))).toEqual([])
  })

  test('Save a Space that was deleted in another tab', async ({ page, context }) => {
    const errors = collectConsoleErrors(page)
    // host2, so the Space this test makes never shows in host@'s list.
    await page.goto('/login')
    await page.getByLabel('Email').fill('host2@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/host$/)
    await page.goto('/host/spaces')

    const name = `Form values test ${Date.now()}`
    await page.route(
      '**/storage/v1/object/upload/sign/space-photos/**',
      async (route) => {
        const path = decodeURIComponent(
          new URL(route.request().url()).pathname.split(
            '/object/upload/sign/space-photos/',
          )[1] ?? '',
        )
        const sql = postgres(databaseUrl, { max: 1 })
        try {
          const [host2] = await sql<{ id: string }[]>`
            select id from auth.users where email = 'host2@example.test'
          `
          if (!host2) throw new Error('Missing host2@example.test seed account')
          await sql`
            insert into storage.objects (bucket_id, name, owner_id, metadata)
            values ('space-photos', ${path}, ${host2.id}, ${sql.json({ size: PNG.length, mimetype: 'image/png' })})
          `
        } finally {
          await sql.end()
        }
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ Key: `space-photos/${path}` }),
        })
      },
    )

    await page.getByRole('button', { name: 'Add a Space' }).click()
    const wizard = page.getByRole('dialog', {
      name: 'Create and verify a new Study Space',
    })
    await wizard.getByLabel('Space name').fill(name)
    await wizard.getByLabel('Address').fill('12 Example Street')
    await wizard.getByText('Enter coordinates manually').click()
    await wizard.getByLabel('Latitude').fill('10.3540')
    await wizard.getByLabel('Longitude').fill('123.9114')
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByLabel('Opening time').fill('08:00')
    await wizard.getByLabel('Closing time').fill('20:00')
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByRole('button', { name: 'Load study-hub presets' }).click()
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByRole('button', { name: /Place seat at row 1, column 1/ }).click()
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard
      .locator('#wizard-photo-input')
      .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG })
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByLabel('Add custom tag').fill('Quiet setup spot')
    await wizard.getByRole('button', { name: 'Add tag' }).click()
    await wizard.getByRole('button', { name: 'Submit Space for Verification' }).click()

    await expect(
      page
        .getByRole('status')
        .filter({ hasText: /Space created with seat map, photos, and tags/i }),
    ).toBeVisible({ timeout: 20_000 })

    // Switch to the Pending tab and open the new Pending Space's edit form directly.
    await page.getByRole('button', { name: /^Pending \(/ }).click()
    const spaceCard = page.locator('[data-slot="card"]').filter({
      has: page.getByRole('heading', { level: 2, name }),
    })
    await expect(spaceCard).toBeVisible({ timeout: 20_000 })

    // A Pending Space's card opens the edit form from its main link, named by its heading;
    // the settings links under it name the Space too, so take the first.
    await spaceCard.getByRole('link', { name }).first().click()
    await expect(page).toHaveURL(/\/edit$/)
    const otherTab = await context.newPage()
    await otherTab.goto(page.url().replace(/\/edit$/, '/delete'))
    await otherTab.getByRole('button', { name: 'Delete Space' }).click()
    await expect(otherTab).toHaveURL(/notice=deleted/)

    await page.getByLabel('Space name').fill(`${name} renamed`)
    await page.getByRole('button', { name: 'Save changes' }).click()

    await expect(page.getByText('We could not save this Space.')).toBeVisible()
    await expect(page.getByLabel('Space name')).toHaveValue(`${name} renamed`)
    await expect(page.getByLabel('Address')).toHaveValue('12 Example Street')
    await afterEffects(page)
    expect(errors.filter((error) => error.includes(BASE_UI_WARNING))).toEqual([])
  })
})
