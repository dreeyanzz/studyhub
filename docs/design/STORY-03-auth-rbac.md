# STORY-03: Multi-role authentication and route guard

> **What users see now follows the built screens (D-074).** Where Maria or James have
> restyled a screen since this doc merged, what they built wins on its layout, look,
> wording and order of steps. This doc still holds for what the system allows and
> stores.

**Status:** implemented 2026-09-28 · **Owner:** @lukedongque · **Story:** #52 · **FR:** SRS §3.5.1 ·
**Depends on:** STORY-01, STORY-02 · **Decisions:** D-007, D-010, D-013, D-016, D-018, D-019, D-020, D-027, D-028, D-029, D-031, D-032

## 0. Scope

**In:**

- `/login` page with email and password authentication against Supabase Auth.
- `/register` page enabling visitors to register as a **Seeker** or a **Host**.
- Shared Zod validation schemas in `lib/validation/auth.ts` executed in the browser and on the server.
- Password complexity validation: minimum 8 characters, at least one digit, and at least one special character/symbol.
- Next 16 `proxy.ts` (root) and `lib/supabase/proxy.ts` for session cookie refresh on every request.
- Pure route-guard logic in `lib/auth/role-guard.ts` with colocated Vitest tests.
- Role-based redirect rules:
  - Unauthenticated visitors accessing protected dashboards (`/seeker/*`, `/host/*`, `/admin/*`) are redirected to `/login?returnUrl=...`.
  - Authenticated Seekers attempting to access `/host/*` or `/admin/*` are redirected to `/seeker`.
  - Authenticated Hosts attempting to access `/seeker/*` or `/admin/*` are redirected to `/host`.
  - Authenticated Administrators can access `/admin/*`, `/seeker/*`, and `/host/*` (settling the Sprint 1 question: Administrators can audit all portals).
  - Authenticated users visiting `/login` or `/register` are redirected to their respective dashboard.
- Sign-out Server Action that invalidates the session and redirects to the landing page.
- Auth callback route handler (`app/api/auth/callback/route.ts`) for Supabase Auth exchanges.

**Out:**

- Profile editing (`full_name`, `phone_number` mutations on `profiles`) — owned by STORY-04.
- Space management and Host portal dashboard features — owned by STORY-05.
- Administrator verification screen — owned by STORY-14.
- Database triggers, RLS policies, and migrations — already implemented in STORY-01.
- End-to-end browser journeys using Playwright — owned by STORY-06.

## 1. Flow

### Sign-up flow

```mermaid
sequenceDiagram
    autonumber
    actor U as Visitor
    participant B as Browser (/register)
    participant A as Server Action (register)
    participant Auth as Supabase Auth
    participant T as handle_new_user() Trigger
    participant DB as Postgres (RLS)
    U->>B: fills name, email, password, and selects Seeker or Host
    B->>A: submits form data
    A->>A: validates input via registerSchema (Zod)
    alt validation fails
        A-->>B: return field errors
    else validation passes
        A->>Auth: signUp(email, password, { data: { full_name, role } })
        Auth->>T: insert into auth.users
        alt role is seeker or host
            T->>DB: insert into public.profiles (role, full_name)
            T-->>Auth: success
            Auth-->>A: session created
            A-->>B: redirect to role dashboard (/seeker or /host)
        else tampered role (e.g. admin)
            T-->>Auth: exception raised (private.handle_new_user)
            Auth-->>A: sign-up rejected
            A-->>B: return error message
        end
    end
```

### Login flow

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant B as Browser (/login)
    participant A as Server Action (login)
    participant Auth as Supabase Auth
    U->>B: enters email and password
    B->>A: submits credentials and optional returnUrl
    A->>A: validates input via loginSchema (Zod)
    alt validation fails
        A-->>B: return validation errors
    else validation passes
        A->>Auth: signInWithPassword(email, password)
        alt invalid credentials
            Auth-->>A: AuthApiError
            A-->>B: return error ("Invalid email or password")
        else authenticated
            Auth-->>A: session tokens
            A->>A: resolve safe redirect (returnUrl if authorized, else role dashboard)
            A-->>B: redirect to target dashboard
        end
    end
```

### Route guard in Next 16 `proxy.ts`

```mermaid
sequenceDiagram
    autonumber
    actor U as User / Visitor
    participant P as proxy.ts (Next 16)
    participant SP as lib/supabase/proxy.ts
    participant G as lib/auth/role-guard.ts
    participant Page as Next.js Route
    U->>P: GET request for path (e.g. /host/spaces)
    P->>SP: createServerClient with request cookies
    SP->>SP: supabase.auth.getUser() (refreshes session tokens)
    SP->>SP: select role from profiles where id = user.id (RLS: own row only)
    SP-->>P: user id + role from profiles (null when signed out)
    P->>G: evaluateRouteAccess(pathname, userRole)
    alt access allowed
        P-->>Page: NextResponse.next() with updated cookies
    else unauthenticated on protected route
        P-->>U: NextResponse.redirect(/login?returnUrl=/host/spaces)
    else role unauthorized (e.g. Seeker on /host)
        P-->>U: NextResponse.redirect(/seeker)
    else authenticated user on auth route (/login or /register)
        P-->>U: NextResponse.redirect(role dashboard)
    end
```

## 2. Data and state

### Enums & Types

- `user_role`: `'seeker' | 'host' | 'admin'` (matching `Database['public']['Enums']['user_role']`).
- `register_role`: `'seeker' | 'host'` (strict subset allowed during registration).

### Validation Schemas (`lib/validation/auth.ts`)

Shared between browser client and Server Actions using Zod:

1. **`registerSchema`**:
   - `fullName`: string, trimmed, min 1 char, max 100 chars (`"Full name is required"` / `"Full name must not exceed 100 characters"`).
   - `email`: string, trimmed, lowercase, valid email format (`"Please enter a valid email address"`).
   - `role`: `z.enum(['seeker', 'host'], { error: 'Please select whether you are a Seeker or a Host' })` (Zod 4 syntax).
   - `password`: string, min 8 chars (`"Password must be at least 8 characters"`), max 72 chars (`"Password must be 72 characters or fewer"`, the bcrypt limit), must contain at least one digit (`"Password must contain at least one number"`), must contain at least one symbol/special character (`"Password must contain at least one symbol"`).
   - `confirmPassword`: string.
   - Refinement: `password === confirmPassword` (`"Passwords do not match"`).

2. **`loginSchema`**:
   - `email`: string, trimmed, lowercase, valid email format.
   - `password`: string, min 1 char (`"Password is required"`).
   - `returnUrl`: optional string, validated by `sanitizeReturnUrl` (must begin with a single `/`, and must not begin with `//` or `/\` or contain a backslash or a control character, and must not normalize to a path beginning with `//`, to rule out open redirects). An unsafe value is dropped, not reported as an error.

### Route Access Matrix (`lib/auth/role-guard.ts`)

| Route Category    | Paths                       | Anonymous                     | `seeker`           | `host`           | `admin`           |
| ----------------- | --------------------------- | ----------------------------- | ------------------ | ---------------- | ----------------- |
| **Landing**       | `/`                         | Allow                         | Redirect `/seeker` | Redirect `/host` | Redirect `/admin` |
| **Public**        | every path not listed below | Allow                         | Allow              | Allow            | Allow             |
| **Auth**          | `/login`, `/register`       | Allow                         | Redirect `/seeker` | Redirect `/host` | Redirect `/admin` |
| **Seeker Portal** | `/seeker`, `/seeker/*`      | Redirect `/login?returnUrl=…` | Allow              | Redirect `/host` | Allow             |
| **Host Portal**   | `/host`, `/host/*`          | Redirect `/login?returnUrl=…` | Redirect `/seeker` | Allow            | Allow             |
| **Admin Portal**  | `/admin`, `/admin/*`        | Redirect `/login?returnUrl=…` | Redirect `/seeker` | Redirect `/host` | Allow             |
| **System**        | `/api/auth/callback`        | Allow                         | Allow              | Allow            | Allow             |

**The guard reads the role from `profiles`, never from `user_metadata`.** A signed-in user can rewrite their own `user_metadata` with `auth.updateUser()`, so a role taken from there could be forged. `lib/supabase/proxy.ts` reads the `role` column of the user's own `profiles` row, which RLS lets them read and the column grants stop them from changing (STORY-01). Row-Level Security stays the security boundary either way (D-007).

**Only page loads are routed.** The matrix applies to `GET` and `HEAD` requests. Any other request that reaches a page is a Server Action, a `POST` to the page's own URL, and the guard lets it through: a redirect would make the browser post it again to the new address, which breaks the page (#137). Every action checks the session itself and sends the person to `/login` when it has expired, and RLS still guards the data (D-007).

**Decision on Administrator Access (D-032, Settling Sprint 1 Question):**  
**Superseded by D-099 (2 December 2026):** each role, the Administrator included, now opens only its own portal, and another role's portal redirects to their own root. The original text follows. Administrators have access to `/admin`, `/seeker`, and `/host` (D-032). This allows platform administrators to audit seeker venue search/reservation experiences and inspect host space management portals as required by moderation and administrative oversight (SRS §3.1.5, FR-5.1, FR-5.2), matching STORY-06 test assumptions.

## 3. UI and files

```
app/
  (auth)/
    login/
      page.tsx                 Server Component: page shell, meta, returnUrl extraction
      _components/
        login-form.tsx         Client Component: form state, client Zod validation, error banners
    register/
      page.tsx                 Server Component: page shell, meta
      _components/
        register-form.tsx      Client Component: role selector (Seeker/Host), password strength hints
    actions.ts                 Server Actions: login, register, signOut
  api/
    auth/
      callback/
        route.ts               Route Handler: exchange auth code for session tokens (D-010)
proxy.ts                       Next 16 proxy convention at project root
lib/
  supabase/
    proxy.ts                   Supabase client adapter for Next 16 Proxy (cookie get/set on NextResponse)
  auth/
    role-guard.ts              Pure route authorization decision function: evaluateRouteAccess()
    role-guard.test.ts         Vitest unit tests for the role guard matrix
  validation/
    auth.ts                    Zod schemas: loginSchema, registerSchema, sanitizeReturnUrl
    auth.test.ts               Vitest unit tests for validation rules and returnUrl sanitization
```

### Accessibility (WCAG 2.1 AA)

- Forms use STORY-02's `Button`, `Input`, `Label` and `Alert` from `components/ui/`, which are already at least 48×48 px with opaque focus rings (D-031). No custom size or focus classes.
- Every form field is explicitly associated with a `<Label htmlFor="...">`.
- Inline field errors use `aria-describedby` linked to error message IDs, with `aria-invalid="true"` set upon error.
- A form error that appears after submitting uses `Alert` with `role="alert"`.
- Contrast ratio between text and background exceeds 4.5:1 for normal text and 3:1 for large text / controls.
- Keyboard navigation: Full sequential navigation via Tab, Shift+Tab, and activation via Enter/Space.
- Fully responsive across mobile (360px), tablet (768px), and desktop (1024px) without horizontal scrolling.

## 4. Security and test matrix

| Layer                             | Case                                                                                    | Expected                                                           |
| --------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| **Vitest** (`auth.test.ts`)       | Valid email and compliant password (e.g. `Password123!`)                                | Passes validation                                                  |
| **Vitest** (`auth.test.ts`)       | Password < 8 characters, or missing number, or missing symbol                           | Fails with specific error message                                  |
| **Vitest** (`auth.test.ts`)       | Registration with role `admin` or invalid string                                        | Fails Zod enum validation                                          |
| **Vitest** (`auth.test.ts`)       | Mismatched password and confirmPassword                                                 | Fails refinement validation                                        |
| **Vitest** (`role-guard.test.ts`) | Anonymous visitor requests `/seeker` or `/host/spaces`                                  | Redirects to `/login?returnUrl=...`                                |
| **Vitest** (`role-guard.test.ts`) | `seeker` requests `/host` or `/admin`                                                   | Redirects to `/seeker`                                             |
| **Vitest** (`role-guard.test.ts`) | `host` requests `/seeker` or `/admin`                                                   | Redirects to `/host`                                               |
| **Vitest** (`role-guard.test.ts`) | `admin` requests `/admin`, `/seeker`, or `/host`                                        | Access allowed for all portals                                     |
| **Vitest** (`role-guard.test.ts`) | Signed-in user requests `/login` or `/register`                                         | Redirects to user's dashboard                                      |
| **Vitest** (`role-guard.test.ts`) | Anyone sends a `POST` (a Server Action) to a portal or auth path                        | Allowed through to the action's own session check (#137)           |
| **Vitest** (`auth.test.ts`)       | Malicious `returnUrl` (`//evil.com`, `/\evil.com`, `/.//evil.com`, `https://evil.com`)  | Sanitized to role dashboard (no open redirect)                     |
| **Manual**                        | Signed-in Seeker sets `role: "admin"` in their own `user_metadata`, then opens `/admin` | Still redirected to `/seeker`: the guard reads `profiles.role`     |
| **Manual**                        | Sign up new Seeker (`test-seeker@example.test`)                                         | Profile created with role `seeker`; redirected to `/seeker`        |
| **Manual**                        | Sign up new Host (`test-host@example.test`)                                             | Profile created with role `host`; redirected to `/host`            |
| **Manual**                        | Tampered sign-up request attempting `role: "admin"` in user metadata                    | Database trigger `private.handle_new_user()` aborts with exception |
| **Manual**                        | Log in with seeded accounts (`seeker@example.test`, `host@example.test`)                | Redirected to `/seeker` and `/host` respectively                   |
| **Manual**                        | Click sign-out button                                                                   | Session cookie cleared; redirected to `/`                          |

## 5. Tasks and estimates

These rows become the story's TSK sub-issues once this doc is merged:

| Task     | What                                                                                            | Owner        | Points (1–10) | Days | Depends on                             |
| -------- | ----------------------------------------------------------------------------------------------- | ------------ | ------------- | ---- | -------------------------------------- |
| TSK-03.1 | Add `zod`, pinned exactly (D-018); shared Zod schemas (`lib/validation/auth.ts`) and unit tests | @lukedongque | 2             | 0.5  | None                                   |
| TSK-03.2 | Pure role-guard logic (`lib/auth/role-guard.ts`) and unit tests                                 | @lukedongque | 2             | 0.5  | None                                   |
| TSK-03.3 | Next 16 `proxy.ts` and `lib/supabase/proxy.ts` session refresh & redirects                      | @lukedongque | 3             | 1.0  | TSK-03.2, STORY-01                     |
| TSK-03.4 | `/login` and `/register` pages, forms, Server Actions, and auth callback                        | @lukedongque | 5             | 1.0  | TSK-03.1, TSK-03.3, STORY-01, STORY-02 |

## 6. Build order

One PR per row, and every PR targets `main`:

| #   | Branch                        | PR title                                                           | Contains                                                                                                |
| --- | ----------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 1   | `feature/STORY-03-validation` | `feat(STORY-03): add auth validation schemas and tests`            | `package.json`, `package-lock.json`, `lib/validation/auth.ts`, `lib/validation/auth.test.ts` (TSK-03.1) |
| 2   | `feature/STORY-03-role-guard` | `feat(STORY-03): add role guard evaluation logic and tests`        | `lib/auth/role-guard.ts`, `lib/auth/role-guard.test.ts` (TSK-03.2)                                      |
| 3   | `feature/STORY-03-next-proxy` | `feat(STORY-03): add next 16 proxy and supabase session refresh`   | `proxy.ts`, `lib/supabase/proxy.ts` (TSK-03.3)                                                          |
| 4   | `feature/STORY-03-auth-pages` | `feat(STORY-03): add login and register pages with server actions` | `app/(auth)/**`, `app/api/auth/callback/**` (TSK-03.4)                                                  |

## 7. Rejected alternatives

- **Client-only auth guard with `useEffect`:** Rejected because it causes visible content flashes of protected pages, delays redirection, and impairs UX. Next 16 `proxy.ts` runs ahead of page rendering.
- **Reading the role from `user_metadata` or the JWT:** Rejected because a user can rewrite their own `user_metadata`, so the role would be forgeable. The proxy instead makes one `profiles` query per page request, and its `matcher` skips static assets (`_next/static`, `_next/image`, `favicon.ico`, image files) so they cost nothing. Postgres Row-Level Security remains the security boundary for data (D-007).
- **Single combined auth modal:** Rejected because dedicated routes (`/login`, `/register`) support bookmarking, deep-linking, predictable `returnUrl` handling, and better mobile accessibility.
- **Admin registration option on the public form:** Rejected because administrator accounts must never be publicly self-registered (D-013, STORY-01).

## 8. Open questions

- None blocking. The Sprint 1 question on Administrator portal access is settled by D-032.
- **`/admin` has no page until STORY-14.** An Administrator (local stack and CI only, D-013) who logs in is sent to `/admin` and sees a 404 until then. STORY-03 does not build an admin page. Likewise `/seeker` shows a 404 until STORY-04's portal, and `/host` until STORY-05's.
- **The public header is the same for everyone (settled in TSK-03.4).** In Sprint 1 it shows Log in and Sign up to signed-in visitors too. Following either sends a signed-in user to their dashboard, because the proxy redirects the auth pages (§2). Updated later so `SiteHeaderNav` reads the session on the client (keeping `/spaces` ISR cookie-free) and shows `Dashboard`, `My reservations` (for Seekers), `Find a Space`, the user's role badge, and `Log out` for signed-in users (or `Finish sign-up` for unconfirmed OAuth users).
- **Sign-out is owned here.** `signOut` lives in `app/(auth)/actions.ts`; the Seeker and Host portals' Log out buttons call it rather than writing their own.
- **Zod is added here.** STORY-04 and STORY-05 schemas depend on TSK-03.1 for the package.

## 9. After the build

Built in four PRs, in the §6 order: #106 (validation), the role guard (TSK-03.2), the proxy (TSK-03.3) and the auth pages (TSK-03.4). Adrian's agent built TSK-03.2 to 03.4 to help @lukedongque keep the critical path on time.

- what turned out different from this plan, and why:
  - `returnUrl` must also have no control character and must not normalize to a path beginning with `//`. The first version checked only the raw text, so `/.//evil.com` came back as `//evil.com`, an open redirect (#106).
  - An unsafe `returnUrl` on `loginSchema` is dropped, not reported as an error, so a tampered link cannot block a login (#106).
  - The 72-character password limit has its own message, which §2 did not give (#106).
  - The `returnUrl` tests live in `auth.test.ts`, next to `sanitizeReturnUrl`, not in `role-guard.test.ts` (#106).
  - `evaluateRouteAccess()` takes an optional third argument, the query string, so `/login?returnUrl=…` keeps it. It also exports `dashboardFor(role)`, so `login` and the auth callback send people to the same dashboards as the guard (TSK-03.2).
  - The guard matches on the first path segment only, so `/seekers` or `/hostel` is a public path, not a portal (TSK-03.2).
  - `updateSession()` in `lib/supabase/proxy.ts` returns the role with `next()` and `redirect(path)`, so the page and the redirect both carry a refreshed session cookie and Supabase's `no-store` cache headers. `setAll` can run more than once per request, and only its first call carries the headers, so they are merged, not replaced (TSK-03.3).
  - `lib/supabase/proxy.test.ts` tests the adapter with Supabase mocked, beside `client.test.ts` and `server.test.ts`; §4 listed no proxy tests (TSK-03.3).
  - Every page now needs the two `NEXT_PUBLIC_SUPABASE_` variables, because the proxy runs on every page request. `DEVELOPMENT.md` and `ONBOARDING.md` say so (TSK-03.3).
  - Three files §3 did not list, shared by both pages: `app/(auth)/layout.tsx` (a Worq link home, then `main#main-content`), `_components/form-field.tsx` (a labelled input with its hint and first error) and `_components/use-auth-form.ts` (the browser-side Zod check, and focus on the first field in error) (TSK-03.4).
  - "`returnUrl` if authorized, else the role dashboard" (§1) is `landingPathFor()` in `lib/auth/role-guard.ts`, pure and unit-tested, not code inside the Server Action (TSK-03.4).
  - `signOut` uses `scope: 'local'`. Supabase's default, `'global'`, signs the user out on every device, and the team shares its test accounts. Checked both ways: with `'global'`, logging out in the browser also ended a second session for the same account; with `'local'`, only the browser's session ended (TSK-03.4).
  - The callback sends a missing or failed code to `/login?error=link`, where the page says the link is invalid or has expired; a good code goes to the dashboard of the role in `profiles`. `register` passes the callback as `emailRedirectTo`, and if email confirmation is ever on (no session returned), the form says to check email instead of redirecting (TSK-03.4).
  - The Seeker/Host choice is a `fieldset` with `role="radiogroup"`: ARIA supports `aria-invalid` on the group, not on each radio. Each radio is named by its title and described by its sentence (TSK-03.4).
  - The submit button stays focusable while the request runs (Base UI's `focusableWhenDisabled`), so keyboard focus is not lost to the page (TSK-03.4).
  - A taken email gets its own message on the email field (TSK-03.4).
  - After the build, the guard routes page loads only (`GET` and `HEAD`). A Server Action's `POST` goes through to the action's own session check, because a redirect made the browser post it again to `/login` and show "This page couldn't load" (#137).
  - After Sprint 2, `/register?role=host` preselects the Host role, as `?role=seeker` already preselected Seeker for a hold prompt (D-058). The landing page's "Become a Host" opens it; before, it opened plain `/register` and a new Host had to pick the role again. Any other `role` value preselects nothing, and `register` still validates the submitted role (D-013). The Antigravity E2E pass of 16 Nov found it.
- status line changed to `implemented 2026-09-28`.
- docs this story changed: `DEVELOPMENT.md` and `ONBOARDING.md` (every page needs the Supabase variables), and the layout note in `AGENTS.md`.
- who verified each acceptance criterion: Adrian's agent (Claude Code), 2026-09-28, in the browser pane and with scripts against the local Supabase stack. Nothing was written to the shared cloud database.

| Criterion (#52)                                                      | How it was verified                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/login` and `/register` (Seeker or Host) work against Supabase Auth | A new Seeker and a new Host (`@example.test`) signed up, landed on `/seeker` and `/host`, and got `profiles` rows with those roles; the seeded Seeker and Host logged in; a wrong password gave "Invalid email or password."; a taken email got its own message; the callback exchanged a real magic-link code |
| Zod schemas validate in the browser and again on the server          | An empty submit showed every field's message with no request sent. With the browser check switched off, a form posting `role=admin` came back with the role message and created no account                                                                                                                     |
| `proxy.ts` refreshes the session and redirects each role             | 24 scripted route checks for anonymous, Seeker, Host and admin; an expired session refreshed on pages and redirects, in dev and in a production build; `_rsc`, encoded and upper-case paths could not get past the guard (TSK-03.3)                                                                            |
| Role-guard logic in `lib/auth/role-guard.ts` with unit tests         | `role-guard.test.ts` covers every §4 guard row and `landingPathFor()`; each test file was watched failing by breaking the code on purpose                                                                                                                                                                      |
| A tampered sign-up cannot create an `admin`                          | The `register` action refused `role=admin` (above). A sign-up sent straight to Supabase Auth with `role: admin` was refused by the trigger ("Database error saving new user"), and no account exists. A Seeker who rewrote their own `user_metadata` to `admin` was still sent from `/admin` to `/seeker`      |
