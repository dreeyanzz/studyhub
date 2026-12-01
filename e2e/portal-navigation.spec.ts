import { expect, test, type Browser, type Page } from '@playwright/test'
import postgres from 'postgres'

/**
 * Portal navigation reachability (STORY-17, #481 to #486).
 *
 * Each test walks to a page that used to be reachable only by typing its URL:
 * - #485: an ended, unpaid hold, from the Seeker's notification bell.
 * - #486: the payment status page, from the hold page once checkout has started.
 * - #483: /privacy and /for-hosts, from the footer of every portal.
 * - #482: the public pages, for an Administrator, even with no Verified Space.
 * - #481: the Seeker and Host portals, for an Administrator, and the way back.
 *
 * The holds belong to a Seeker made here, so they never meet another spec's
 * one-active-hold rule, and they are deleted afterwards (D-013).
 */

const SEED_PASSWORD = 'Worq-demo-2026'
const DATABASE_URL =
  process.env.DB_URL ||
  process.env.DATABASE_URL ||
  'postgresql://postgres:postgres@127.0.0.1:54322/postgres'

const SEEKER_ID = '48600000-0000-4000-8000-000000000001'
const SEEKER_EMAIL = 'portal-nav.seeker@example.test'
const SPACE_ID = 'e0000000-0000-4000-8000-000000000001' // Kapihan Study Hall
const UNIT_ID = 'f0000000-0000-4000-8000-000000000012' // D4
const ENDED_HOLD_ID = '48600000-0000-4000-8000-000000000485'
const OPEN_HOLD_ID = '48600000-0000-4000-8000-000000000486'

function db() {
  return postgres(DATABASE_URL, { max: 1 })
}

async function signIn(page: Page, email: string, landing: string) {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(SEED_PASSWORD)
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page).toHaveURL(landing)
}

async function signedInPage(browser: Browser, email: string, landing: string) {
  const context = await browser.newContext()
  const page = await context.newPage()
  await signIn(page, email, landing)
  return { context, page }
}

test.describe('Portal navigation reachability (STORY-17)', () => {
  test.describe.configure({ mode: 'serial' })

  test.beforeAll(async () => {
    const sql = db()
    try {
      await sql`delete from auth.users where id = ${SEEKER_ID}::uuid`
      await sql`
        insert into auth.users (
          instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
          confirmation_token, recovery_token, email_change_token_new, email_change
        ) values (
          '00000000-0000-0000-0000-000000000000', ${SEEKER_ID}::uuid,
          'authenticated', 'authenticated', ${SEEKER_EMAIL},
          extensions.crypt(${SEED_PASSWORD}, extensions.gen_salt('bf')), now(),
          '{"provider": "email", "providers": ["email"]}'::jsonb,
          '{"role": "seeker", "full_name": "Nadia Portal"}'::jsonb,
          now(), now(), '', '', '', ''
        )
      `
      await sql`
        insert into auth.identities (
          id, user_id, provider_id, provider, identity_data,
          last_sign_in_at, created_at, updated_at
        ) values (
          gen_random_uuid(), ${SEEKER_ID}::uuid, ${SEEKER_ID}::text, 'email',
          jsonb_build_object('sub', ${SEEKER_ID}::text, 'email', ${SEEKER_EMAIL}::text,
            'email_verified', true),
          now(), now(), now()
        )
      `
      // An unpaid hold the Seeker cancelled: My reservations never lists it.
      await sql`
        insert into public.reservations (
          id, seeker_id, space_id, unit_id, unit_label, status, wait_window,
          payment_window_ends_at, ended_at, created_at, updated_at
        ) values (
          ${ENDED_HOLD_ID}::uuid, ${SEEKER_ID}::uuid, ${SPACE_ID}::uuid, ${UNIT_ID}::uuid,
          'D4', 'cancelled', interval '30 minutes', now() - interval '20 minutes',
          now() - interval '25 minutes', now() - interval '30 minutes',
          now() - interval '25 minutes'
        )
      `
      await sql`
        insert into public.payments (reservation_id, status, fee_amount)
        values (${ENDED_HOLD_ID}::uuid, 'pending', 5000)
      `
    } finally {
      await sql.end()
    }
  })

  test.afterAll(async () => {
    const sql = db()
    try {
      // Cascades to the profile, reservations and payments.
      await sql`delete from auth.users where id = ${SEEKER_ID}::uuid`
    } finally {
      await sql.end()
    }
  })

  test('#485: the bell opens an ended unpaid hold, which My reservations does not list', async ({
    browser,
  }) => {
    const { context, page } = await signedInPage(browser, SEEKER_EMAIL, '/seeker')
    try {
      await page.getByRole('button', { name: /^Notifications/ }).click()
      const bell = page.getByRole('region', { name: 'Portal notifications' })
      const item = bell.getByRole('link', {
        name: /Hold cancelled at Kapihan Study Hall/,
      })
      await expect(item).toContainText(
        'Open your hold to see how it ended and what happened to the fee.',
      )
      await item.click()
      await expect(page).toHaveURL(`/seeker/reservations/${ENDED_HOLD_ID}`)
      await expect(page.getByRole('main')).toContainText('Nothing was charged')
    } finally {
      await context.close()
    }
  })

  test('#486: the hold page links to the payment status page once checkout has started', async ({
    browser,
  }) => {
    const sql = db()
    try {
      await sql`
        insert into public.reservations (
          id, seeker_id, space_id, unit_id, unit_label, status, wait_window,
          payment_window_ends_at
        ) values (
          ${OPEN_HOLD_ID}::uuid, ${SEEKER_ID}::uuid, ${SPACE_ID}::uuid, ${UNIT_ID}::uuid,
          'D4', 'pending_payment', interval '30 minutes', now() + interval '20 minutes'
        )
      `
      await sql`
        insert into public.payments (
          reservation_id, status, fee_amount, checkout_session_id, checkout_url
        ) values (
          ${OPEN_HOLD_ID}::uuid, 'pending', 5000, 'cs_test_portal_nav',
          'https://checkout.stripe.com/c/pay/cs_test_portal_nav'
        )
      `
      const { context, page } = await signedInPage(browser, SEEKER_EMAIL, '/seeker')
      try {
        await page.goto(`/seeker/reservations/${OPEN_HOLD_ID}`)
        await page.getByRole('link', { name: 'Check payment status' }).click()
        await expect(page).toHaveURL(`/seeker/reservations/${OPEN_HOLD_ID}/confirmation`)
        await expect(
          page.getByRole('heading', { name: 'Confirming your payment with Stripe…' }),
        ).toBeVisible()
      } finally {
        await context.close()
      }
    } finally {
      await sql`delete from public.reservations where id = ${OPEN_HOLD_ID}::uuid`
      await sql.end()
    }
  })

  for (const [email, landing, start] of [
    [SEEKER_EMAIL, '/seeker', '/seeker/reservations'],
    ['host@example.test', '/host', '/host'],
    ['admin@example.test', '/admin', '/admin/payments'],
  ] as const) {
    test(`#483: the ${landing} portal's footer links to /for-hosts and /privacy`, async ({
      browser,
    }) => {
      const { context, page } = await signedInPage(browser, email, landing)
      try {
        await page.goto(start)
        const footer = page.getByRole('contentinfo')
        await expect(footer).toHaveCount(1)
        const nav = footer.getByRole('navigation', { name: 'Footer' })
        await nav.getByRole('link', { name: 'For Hosts' }).click()
        await expect(page).toHaveURL('/for-hosts')
        await page.goto(start)
        await page
          .getByRole('contentinfo')
          .getByRole('link', { name: 'Privacy policy' })
          .click()
        await expect(page).toHaveURL('/privacy')
      } finally {
        await context.close()
      }
    })
  }

  test('#482: an Administrator opens the public map from the console map', async ({
    browser,
  }) => {
    const { context, page } = await signedInPage(browser, 'admin@example.test', '/admin')
    try {
      await page.goto('/admin/map')
      await page.getByRole('link', { name: 'Open the public map' }).click()
      await expect(page).toHaveURL('/spaces')
    } finally {
      await context.close()
    }
  })

  for (const [viewport, width] of [
    ['desktop', 1280],
    ['phone', 390],
  ] as const) {
    test(`#481: an Administrator opens the Seeker and Host portals and comes back (${viewport})`, async ({
      browser,
    }) => {
      const context = await browser.newContext({ viewport: { width, height: 900 } })
      const page = await context.newPage()
      try {
        await signIn(page, 'admin@example.test', '/admin')
        const consoleNav =
          viewport === 'desktop'
            ? page.getByRole('complementary')
            : page.getByRole('navigation', { name: 'Mobile administrator navigation' })

        for (const [label, path] of [
          ['Seeker portal', '/seeker'],
          ['Host portal', '/host'],
        ] as const) {
          await consoleNav.getByRole('link', { name: label }).click()
          await expect(page).toHaveURL(path)
          await page
            .getByRole('banner')
            .getByRole('link', { name: 'Admin Console' })
            .click()
          await expect(page).toHaveURL('/admin')
        }
      } finally {
        await context.close()
      }
    })
  }

  test('#481: Seekers and Hosts never see the Admin Console link', async ({
    browser,
  }) => {
    for (const [email, landing] of [
      [SEEKER_EMAIL, '/seeker'],
      ['host@example.test', '/host'],
    ] as const) {
      const { context, page } = await signedInPage(browser, email, landing)
      try {
        await expect(page.getByRole('banner')).toBeVisible()
        await expect(page.getByRole('link', { name: 'Admin Console' })).toHaveCount(0)
      } finally {
        await context.close()
      }
    }
  })
})
