import { expect, test, type Browser, type Page } from '@playwright/test'
import postgres from 'postgres'

// The shared seed password for all local test accounts (supabase/seed.sql).
// Local and CI only (D-013). Never used against the cloud dev project (D-028).
const SEED_PASSWORD = 'Worq-demo-2026'

const databaseUrl =
  process.env.DB_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres'

// host@example.test (supabase/seed.sql), who creates this test's Spaces.
const HOST_1_ID = 'b0000000-0000-4000-8000-000000000001'
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
)

async function createWizardSpace(
  page: Page,
  name: string,
  address: string,
  opensAt: string,
  closesAt: string,
) {
  const storageHandler = async (route: import('@playwright/test').Route) => {
    const path = decodeURIComponent(
      new URL(route.request().url()).pathname.split(
        '/object/upload/sign/space-photos/',
      )[1] ?? '',
    )
    const sql = postgres(databaseUrl, { max: 1 })
    try {
      await sql`
        insert into storage.objects (bucket_id, name, owner_id, metadata)
        values ('space-photos', ${path}, ${HOST_1_ID}, ${sql.json({ size: PNG.length, mimetype: 'image/png' })})
      `
    } finally {
      await sql.end()
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ Key: `space-photos/${path}` }),
    })
  }

  await page.route('**/storage/v1/object/upload/sign/space-photos/**', storageHandler)
  try {
    if (!page.url().includes('/host/spaces')) {
      await page.goto('/host/spaces')
    }
    await page.getByRole('button', { name: 'Add a Space' }).click()
    const wizard = page.getByRole('dialog', {
      name: 'Add a Space Studio',
    })
    await wizard.getByLabel('Space name').fill(name)
    await wizard.getByLabel('Address').fill(address)
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByLabel('Opening time').fill(opensAt)
    await wizard.getByLabel('Closing time').fill(closesAt)
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByRole('button', { name: 'Load study Space presets' }).click()
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByRole('button', { name: /Place seat at row 1, column 1/ }).click()
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard
      .locator('#wizard-photo-input')
      .setInputFiles({ name: 'cover.png', mimeType: 'image/png', buffer: PNG })
    await wizard.getByRole('button', { name: 'Next step' }).click()

    await wizard.getByLabel('Add custom tag').fill('Verification check')
    await wizard.getByRole('button', { name: 'Add tag' }).click()
    await wizard.getByRole('button', { name: 'Submit for Verification' }).click()

    await expect(
      page
        .getByRole('status')
        .filter({ hasText: /Space created with seat map, photos, and tags/i }),
    ).toBeVisible({ timeout: 20_000 })
  } finally {
    await page.unroute('**/storage/v1/object/upload/sign/space-photos/**', storageHandler)
  }
}

/**
 * Deletes the Spaces this test creates. Left behind, they piled up on the local stack
 * and broke the Space counts in supabase/tests/02-spaces.sql.
 */
async function deleteTestSpaces() {
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    const spaces = await sql<{ id: string }[]>`
      select id from public.spaces
      where host_id = ${HOST_1_ID}
        and name ~ '^(Approval|Rejection|Live notice) Space [0-9]+( renamed)?$'
    `
    for (const { id } of spaces) {
      await sql.begin(async (tx) => {
        await tx.unsafe('set local storage.allow_delete_query = true')
        await tx`delete from storage.objects where bucket_id = 'space-photos' and name like ${id + '/%'}`
      })
    }
    await sql`
      delete from public.spaces
      where host_id = ${HOST_1_ID}
        and name ~ '^(Approval|Rejection|Live notice) Space [0-9]+( renamed)?$'
    `
  } finally {
    await sql.end()
  }
}

async function findSpace(name: string) {
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    const [row] = await sql<{ id: string; name: string; status: string }[]>`
      select id, name, status from public.spaces where name = ${name}
    `
    if (!row) throw new Error(`No Space named ${name}`)
    return row
  } finally {
    await sql.end()
  }
}

async function readSpace(id: string) {
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    const [row] = await sql<{ name: string; status: string }[]>`
      select name, status from public.spaces where id = ${id}
    `
    return row
  } finally {
    await sql.end()
  }
}

async function logIn(page: Page, email: string, returnUrl: string) {
  await page.goto(`/login?returnUrl=${encodeURIComponent(returnUrl)}`)
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(returnUrl)
}

/** A page in its own browser context, so two people can be signed in at once. */
async function newPage(browser: Browser) {
  return (await browser.newContext()).newPage()
}

function verificationCard(admin: Page, name: string) {
  return admin.locator('[data-slot="card"]').filter({
    has: admin.getByRole('heading', { level: 2, name }),
  })
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Watches the page's Realtime websocket. `subscribed` resolves once Realtime says the
 * listener on `public.spaces` is live ("Subscribed to PostgreSQL"), so the Host's edit
 * cannot land before /admin is listening and the test cannot pass or fail by timing.
 * `frames` keeps every message, tokens redacted, for the failure report. Call it before
 * the page loads /admin, so the websocket is caught as it opens.
 */
function watchRealtime(page: Page, timeoutMs = 30_000) {
  const frames: string[] = []
  const record = (direction: string, payload: string | Buffer) => {
    const text = typeof payload === 'string' ? payload : '<binary>'
    frames.push(
      `${direction} ${text.replace(/("(?:access_token|user_token)":)"[^"]*"/g, '$1"<redacted>"').slice(0, 600)}`,
    )
  }
  const subscribed = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            `Realtime never confirmed /admin is listening. Is Realtime running in the local stack?\n${frames.join('\n')}`,
          ),
        ),
      timeoutMs,
    )
    page.on('websocket', (socket) => {
      if (!socket.url().includes('/realtime/')) return
      socket.on('framesent', ({ payload }) => record('sent', payload))
      socket.on('framereceived', ({ payload }) => {
        record('received', payload)
        if (typeof payload === 'string' && payload.includes('Subscribed to PostgreSQL')) {
          clearTimeout(timer)
          resolve()
        }
      })
    })
  })
  return { subscribed, frames }
}

/**
 * What Realtime holds for the listeners on `public.spaces`: the role each one runs as
 * decides, through row level security, which changes it is sent (D-086).
 */
async function realtimeListeners() {
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    return await sql<
      { role: string | null; sub: string | null; app_role: string | null }[]
    >`
      select claims_role::text as role, claims ->> 'sub' as sub, claims ->> 'role' as app_role
      from realtime.subscription
      where entity = 'public.spaces'::regclass
    `
  } finally {
    await sql.end()
  }
}

async function inPublication() {
  const sql = postgres(databaseUrl, { max: 1 })
  try {
    const rows = await sql`
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'spaces'
    `
    return rows.length > 0
  } finally {
    await sql.end()
  }
}

test.describe('Space verification portal (STORY-15)', () => {
  test.afterAll(deleteTestSpaces)

  test('Inspect stays on screen at 360 px with 200% text (D-031)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 })
    await page.goto('/login?returnUrl=%2Fadmin%2Fverification')
    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL('/admin/verification')
    // The seed's Pending Space gives the queue at least one card.
    await expect(page.getByRole('button', { name: /^Inspect / }).first()).toBeVisible()

    await page.evaluate(() => {
      document.documentElement.style.fontSize = '200%'
    })
    await page.waitForTimeout(700)

    const outside = await page.evaluate(() => {
      const width = document.documentElement.clientWidth
      return Array.from(document.querySelectorAll('main button'))
        .map((button) => ({
          name: button.textContent?.trim(),
          box: button.getBoundingClientRect(),
        }))
        .filter(
          ({ box }) => box.width > 0 && (box.left < -0.5 || box.right > width + 0.5),
        )
        .map(
          ({ name, box }) =>
            `${name}: ${Math.round(box.left)} to ${Math.round(box.right)}`,
        )
    })
    expect(outside).toEqual([])
  })

  test('the inspection drawer is a modal dialog: focus stays inside and returns to Inspect (#510)', async ({
    page,
  }) => {
    await page.goto('/login?returnUrl=%2Fadmin%2Fverification')
    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL('/admin/verification')

    const moderationLink = page.getByRole('link', { name: /Review Moderation/ })
    await expect(moderationLink).toHaveCount(1)

    const inspect = page.getByRole('button', { name: /^Inspect / }).first()
    await inspect.focus()
    await page.keyboard.press('Enter')
    const drawer = page.getByRole('dialog')
    await expect(drawer).toBeVisible()
    await expect(drawer).toHaveAttribute('data-testid', 'space-inspection-drawer')

    // The drawer has only a few controls, so 12 Tabs wrap around it more than once.
    for (let i = 0; i < 12; i += 1) {
      await page.keyboard.press('Tab')
      await expect
        .poll(() =>
          page.evaluate(
            () =>
              !!document.activeElement?.closest(
                '[data-testid="space-inspection-drawer"]',
              ),
          ),
        )
        .toBe(true)
    }
    // The sidebar behind the drawer is hidden from assistive technology.
    await expect(moderationLink).toHaveCount(0)

    await page.keyboard.press('Escape')
    await expect(drawer).toHaveCount(0)
    await expect(inspect).toBeFocused()
    await expect(moderationLink).toHaveCount(1)
  })

  test('Anonymous visitor is redirected to /login with returnUrl', async ({ page }) => {
    await page.goto('/admin')
    await expect(page).toHaveURL(/\/login\?returnUrl=%2Fadmin$/)
  })

  test('Authenticated Seeker is redirected away from /admin to /seeker (D-099)', async ({
    page,
  }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('seeker@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/seeker$/)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/seeker$/)
  })

  test('Authenticated Host is redirected away from /admin to /host (D-099)', async ({
    page,
  }) => {
    await page.goto('/login')
    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/host$/)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/host$/)
  })

  test('Authenticated Administrator accesses /admin and verifies pending spaces', async ({
    page,
  }) => {
    // 1. Host creates a new Space to guarantee an isolated pending space for approval
    await page.goto('/login')
    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/host$/)

    const uniqueApprovedName = `Approval Space ${Date.now()}`
    await createWizardSpace(
      page,
      uniqueApprovedName,
      '100 Test St, Cebu City',
      '08:00',
      '20:00',
    )

    // Host creates a second Space for rejection testing
    const uniqueRejectedName = `Rejection Space ${Date.now()}`
    await createWizardSpace(
      page,
      uniqueRejectedName,
      '101 Test St, Cebu City',
      '09:00',
      '18:00',
    )

    // Host opens the logout confirmation dialog, cancels once, then confirms logout
    await page.getByRole('button', { name: /Open profile menu/i }).click()
    await page.getByRole('button', { name: 'Log out' }).click()
    const hostLogoutDialog = page.getByRole('alertdialog')
    await expect(hostLogoutDialog).toBeVisible()
    await hostLogoutDialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(hostLogoutDialog).toBeHidden()
    await expect(page).toHaveURL(/\/host(?:\/spaces)?(?:\?|$)/)

    await page.getByRole('button', { name: 'Log out' }).click()
    await expect(hostLogoutDialog).toBeVisible()
    await hostLogoutDialog.getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL('/')

    // 2. Administrator signs in and visits /admin
    await page.goto('/login?returnUrl=%2Fadmin%2Fverification')
    await page.getByLabel('Email').fill('admin@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()

    await expect(page).toHaveURL(/\/admin\/verification$/)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Space Verification' }),
    ).toBeVisible()
    await expect(
      page.getByText('Review Pending Spaces and manage Verified ones.'),
    ).toBeVisible()

    // Verify presence of created spaces in the queue
    await expect(
      page.getByRole('heading', { level: 2, name: uniqueApprovedName }),
    ).toBeVisible()
    await expect(
      page.getByRole('heading', { level: 2, name: uniqueRejectedName }),
    ).toBeVisible()

    // 3. Administrator inspects and approves the first space (Move V2)
    const approveCard = page.locator('article, .rounded-lg, [data-slot="card"]').filter({
      has: page.getByRole('heading', { level: 2, name: uniqueApprovedName }),
    })
    await approveCard
      .getByRole('button', { name: new RegExp(`Inspect ${uniqueApprovedName}`) })
      .click()
    const approveDrawer = page.getByTestId('space-inspection-drawer')
    await approveDrawer
      .getByRole('button', { name: new RegExp(`Approve ${uniqueApprovedName}`) })
      .click()
    await page.getByRole('button', { name: 'Confirm approval' }).click()

    // Celebratory approval popup confirms the Space is live on Worq
    const approvedDialog = page.getByRole('dialog', {
      name: 'Space approved',
    })
    await expect(approvedDialog).toBeVisible()
    await expect(approvedDialog).toContainText(uniqueApprovedName)
    await approvedDialog.getByRole('button', { name: 'Done' }).click()
    await expect(approvedDialog).toBeHidden()

    // Status alert announces success (role="status", aria-live="polite")
    const successAlert = page.getByRole('status')
    await expect(successAlert).toContainText(`${uniqueApprovedName} has been approved.`)
    await expect(
      page.getByRole('heading', { level: 2, name: uniqueApprovedName }),
    ).toHaveCount(0)

    // 4. Administrator inspects and rejects the second space (Move V3)
    const rejectCard = page.locator('article, .rounded-lg, [data-slot="card"]').filter({
      has: page.getByRole('heading', { level: 2, name: uniqueRejectedName }),
    })
    await rejectCard
      .getByRole('button', { name: new RegExp(`Inspect ${uniqueRejectedName}`) })
      .click()
    const rejectDrawer = page.getByTestId('space-inspection-drawer')
    await rejectDrawer
      .getByRole('button', { name: new RegExp(`Reject ${uniqueRejectedName}`) })
      .click()

    // A rejection needs a reason (STORY-20, N10): an empty one is refused in the dialog.
    const reasonDialog = page.getByRole('dialog', {
      name: `Reject Space — ${uniqueRejectedName}`,
    })
    await reasonDialog.getByRole('button', { name: 'Confirm rejection' }).click()
    await expect(reasonDialog.getByRole('alert')).toContainText(
      'Enter a reason before continuing.',
    )
    await reasonDialog.getByLabel('Reason').fill('The address does not match the photos.')
    await reasonDialog.getByRole('button', { name: 'Confirm rejection' }).click()

    await expect(page.getByRole('status')).toContainText(
      `${uniqueRejectedName} has been rejected.`,
    )
    await expect(
      page.getByRole('heading', { level: 2, name: uniqueRejectedName }),
    ).toHaveCount(0)

    // 5. Host signs back in and verifies status in Host portal
    await page.getByRole('button', { name: 'Log out' }).click()
    const adminLogoutDialog = page.getByRole('alertdialog')
    await expect(adminLogoutDialog).toBeVisible()
    await adminLogoutDialog.getByRole('button', { name: 'Log out' }).click()
    await expect(page).toHaveURL('/')

    await page.goto('/login?returnUrl=%2Fhost%2Fspaces')
    await page.getByLabel('Email').fill('host@example.test')
    await page.getByLabel('Password').fill(SEED_PASSWORD)
    await page.getByRole('button', { name: 'Log in' }).click()
    await expect(page).toHaveURL(/\/host\/spaces$/)

    // Switch to All so status badges show on every card, then check Needs action tab.
    await page.getByRole('button', { name: /^All \(/ }).click()
    const hostApprovedCard = page
      .locator('article, .rounded-lg, [data-slot="card"]')
      .filter({
        has: page.getByRole('heading', { level: 2, name: uniqueApprovedName }),
      })
    await expect(hostApprovedCard.getByText('Verified', { exact: true })).toBeVisible()

    // Host portal reflects Rejected status for rejected space
    await page.getByRole('button', { name: /^Needs action \(/ }).click()
    const hostRejectedCard = page
      .locator('article, .rounded-lg, [data-slot="card"]')
      .filter({
        has: page.getByRole('heading', { level: 2, name: uniqueRejectedName }),
      })
    await expect(hostRejectedCard.getByText('Rejected', { exact: true })).toBeVisible()
  })
})

test.describe('The live notice (STORY-20, D-086)', () => {
  test.afterAll(deleteTestSpaces)

  test("an Administrator looking at a Space sees the Host's edit at once, and decides the latest version", async ({
    browser,
  }) => {
    test.setTimeout(90_000)

    // The Host creates a Pending Space.
    const host = await newPage(browser)
    await logIn(host, 'host@example.test', '/host')
    const name = `Live notice Space ${Date.now()}`
    const renamed = `${name} renamed`
    await createWizardSpace(host, name, '102 Test St, Cebu City', '08:00', '20:00')
    const { id } = await findSpace(name)

    // The Administrator opens it, and waits until Realtime is listening.
    const admin = await newPage(browser)
    const realtime = watchRealtime(admin)
    await logIn(admin, 'admin@example.test', '/admin/verification')
    const card = verificationCard(admin, name)
    await expect(card).toBeVisible()
    await realtime.subscribed

    // The Host renames it while the Administrator still has the old version on screen.
    await host.goto(`/host/spaces/${id}/edit`)
    await host.getByLabel('Space name').fill(renamed)
    await host.getByRole('button', { name: 'Save changes' }).click()
    await expect.poll(async () => (await readSpace(id))?.name).toBe(renamed)

    // At once, with no reload: the notice, and no decision on the old version. If it
    // never comes, the report says what Realtime sent and which role it listened as.
    try {
      await expect(card.getByText('Updated by Host')).toBeVisible({ timeout: 15_000 })
    } catch (error) {
      const report = [
        `spaces in supabase_realtime: ${await inPublication()}`,
        `listeners: ${JSON.stringify(await realtimeListeners())}`,
        'frames:',
        ...realtime.frames,
      ].join('\n')
      await test
        .info()
        .attach('realtime-report', { body: report, contentType: 'text/plain' })
      console.log(`Realtime report for the live notice test:\n${report}`)
      throw error
    }
    // Reloading shows the latest version, and its newest change marked "Latest" is in the drawer.
    await card.getByRole('button', { name: `Reload latest version ${name}` }).click()
    const latest = verificationCard(admin, renamed)
    await expect(latest).toBeVisible()
    await expect(latest.getByText('Updated by Host')).toHaveCount(0)
    await latest.getByRole('button', { name: `Inspect ${renamed}` }).click()
    const drawer = admin.getByTestId('space-inspection-drawer')
    const newest = drawer
      .getByRole('region', { name: 'List of changes' })
      .getByRole('listitem')
      .first()
    await expect(newest.getByText('Latest', { exact: true })).toBeVisible()
    await expect(newest).toContainText(
      new RegExp(`Name: ${escapeRegExp(name)} . ${escapeRegExp(renamed)}`),
    )

    // The decision is on the latest version.
    await drawer.getByRole('button', { name: `Approve ${renamed}` }).click()
    await admin.getByRole('button', { name: 'Confirm approval' }).click()
    const approvedDialog = admin.getByRole('dialog', {
      name: 'Space approved',
    })
    await expect(approvedDialog).toBeVisible()
    await approvedDialog.getByRole('button', { name: 'Done' }).click()
    await expect(
      admin.getByRole('status').filter({ hasText: 'has been approved' }),
    ).toContainText(`${renamed} has been approved.`)
    expect(await readSpace(id)).toEqual({ name: renamed, status: 'verified' })
  })
})
