# STORY-17: UI/UX refresh

**Status:** approved 2026-11-23 · **Owner:** @fayeye-09, @JamesNino-Mandawe · **Story:** #336 · **FR:** SRS §3.2.1, §3.2.2, §3.4, §3.7.1 ·
**Depends on:** none to start (post-build review waits for STORY-13, STORY-14, STORY-16, STORY-20) · **Flows:** none (UI/UX only; D-074) · **Decisions:** D-031, D-033, D-042, D-073, D-074, D-075

## 0. Scope

**In:**

- Route-by-route UI/UX audit across the existing app at 360, 768 and 1024 px, with text at 200% and with the keyboard only.
- Sorting each audit finding per D-075: a **fix** (making a screen match its merged design) is filed as a bug under the story that built the screen; a **design change** belongs here.
- Visual direction and pilot restyle on the public landing page and shell (`/`), including the startup desk lamp overlay, hero composition, header, and footer.
- Group-by-group restyle of existing screens: public/discovery/auth, Seeker portal and hold and payment pages, Host portal, and Administrator portal.
- Post-build UI review and restyle of Sprint 3 feature screens (STORY-13, STORY-14, STORY-16, STORY-20) once built (D-073).
- Updating any unit or Playwright tests broken by restyled markup or copy in the same pull request.

**Out:**

- What the system allows and stores, database schemas, RLS policies, Server Action contracts, and new product features (D-042).
- Bug fixes that only bring a screen into compliance with its already-merged design (handled as `fix(STORY-xx)` under the owning story, D-075).
- Adding a dark theme or replacing the Worq design tokens (D-031).

## 1. Flow

**Shared flows** (D-044): STORY-17 does not alter any shared flow in [`docs/flows/`](../flows/README.md). Every user journey, route, and Server Action contract remains intact; where Maria or James restyle a screen, what they built becomes the reference for what users see (D-074).

**This story's own part:** how audit findings, visual direction, and screen restyles flow through Sprint 3. The landing page pilot and the audit don't depend on each other, so they run side by side; the group restyles wait for both (§6).

```mermaid
flowchart TD
    pilot["Pilot the direction on / (lamp, hero, header, footer)"] --> groups
    audit["Audit every route at 360 / 768 / 1024 px, 200% text, keyboard-only"] --> sort{"Fix or design change? (D-075)"}
    sort -- "Screen differs from its merged design" --> fix["Bug issue and fix(STORY-xx) PR under the story that built it"]
    sort -- "Changes the design" --> groups["Restyle one group at a time: public and discovery, Seeker, Host, Administrator"]
    s3["STORY-13, 14, 16, 20 screens built"] --> review["Post-build UI review (D-073)"]
    review --> groups
    groups --> verify["Verify WCAG 2.1 AA, 48x48 px targets, npm run check and e2e"]
```

## 2. Data and state

Not applicable: STORY-17 adds or modifies no Postgres tables, columns, enums, Zod schemas, or RLS policies (D-042). Any interactive UI state introduced for visual polish (such as the landing page startup lamp overlay) is strictly client-local presentation state, respects `prefers-reduced-motion`, and never blocks keyboard navigation or core flows. The lamp's one piece of state is a `sessionStorage` flag that it has played this session (§3).

## 3. UI and files

- **User experience & visual direction** (Maria and James decide, D-042):
  - **Tokens & palette (D-031):** Keep the Worq light-mode-only semantic tokens in `app/globals.css` (forest green `#173c2d` / `#215c3f`, warm cream `#f8f9f3`, sage `#e5eddc` / `#ddebcc`, Georgia headings + Geist body). Do not re-introduce `.dark` overrides.
  - **Public landing & shell pilot (`/`):**
    - _Superseded for `/` by D-100 (3 December 2026): the landing page moved to `app/(landing)/` on the taste-skill kit, and the startup lamp and hero search box below were removed. `/for-hosts` and the shared public shell are unchanged._
    - Startup desk lamp overlay (`app/(public)/_components/startup-lamp.tsx`) that introduces the Worq study-space atmosphere when `/` loads. Its look is Maria and James's call; it keeps these limits, because `/` is where SRS §3.2.1 starts counting clicks and STORY-19 measures page speed (SRS §3.4):
      - **It never costs a click or a keypress.** It is decorative: `aria-hidden="true"`, no focusable content, and `pointer-events: none`, so clicks and Tab reach the page underneath from the first moment. It waits for page load (plus a brief minimum beat) and fades out on its own.
      - **It covers the viewport from first paint.** It renders in the initial SSR HTML so `/` is covered while subresources load underneath; the lamp is drawn in CSS and inline SVG so it adds no image download.
      - **It plays on every load/reload of `/`.** No `sessionStorage` flag blocks repeat views.
      - **It is skipped entirely** via CSS under `prefers-reduced-motion: reduce` and `@media (scripting: none)` for visitors without JavaScript.
    - Full-bleed workspace hero with an overlapping blurred card for hero copy and primary CTAs, plus refined header (lamp mark + navigation) and footer in `app/(public)/_components/site-header.tsx` and `site-footer.tsx`.
      - **The card's contrast is checked against the photo.** Because the photo shows through the blur, D-031's token-pair check doesn't cover the card's text. The pilot PR measures the text against the card where the photo behind it is darkest and lightest, at 360, 768 and 1024 px, and records the lowest ratio in its PR body (4.5:1 for normal text, 3:1 for large text).
      - **The photo:** the hero keeps the D-033 workspace photo (`/images/public-landing/workspace.webp`). A new photo needs its source page, photographer and licence recorded here, with no identifiable people (D-033).
      - **A hero search** (SRS §3.7.1): the card leads with a search box that submits to `/spaces?q=` as a plain form, so it works before JavaScript loads. It follows STORY-08's search field, as D-033's revisit note asks of real search controls.
    - **Botanical Emerald & Lamp Brass V4 redesign (`/` and `/for-hosts`, STORY-17 UI/UX refresh):**
      - **Tokens & typography (`app/layout.tsx`, `app/globals.css`):** Unifies the Worq light-mode palette (`D-031`) with luminous warm cream (`#f8f9f3`), deep forest pine (`#102b20`), botanical emerald primary (`#215c3f`), lamp brass (`--brass: #e7cb83`, `--brass-foreground: #102b20`), and soft sage/linen surfaces (`#f5f2e9` / `#e8eedf`), paired with `Outfit` (`--font-outfit`), `Inter` (`--font-inter`), and `Fira Code` (`--font-fira-code`).
      - **Luminous Daylight landing (`/`):** Seeker-centered from top to bottom — floating frosted-glass `SiteHeader` (`Find a Space`, `How it Works`, `Log in`, `Sign up`), plain GET hero search form -> `/spaces?q=`, elevated frosted-glass snap-grid floor-plan stage (illustrative only per `D-002`/`D-033`), 3-card non-interactive study environments gallery (`library.webp`, `cafe.webp`, `workspace.webp`), and deep-emerald workflow section closing with Seeker CTAs (`Explore Spaces`, `Create a free account`), alongside the preserved `StartupLamp` and honest sandbox copy (`D-005`). No Host showcase banner appears on `/`.
      - **Dedicated `/for-hosts` page:** Kept from `#454` and restyled to the Botanical Emerald & Lamp Brass V4 tokens (`rounded-3xl` luminous cards, `Outfit` headings, `bg-brass` CTAs, and `bg-forest-deep` Host check-in header & closing banner), paired with the interactive `HostDeskPreview` (`data-testid="host-desk-preview"`, `e2e/support/routes.ts`: `public-for-hosts`).
      - **Shared public shell:** `SiteHeader` keeps guest navigation Seeker-first (`Find a Space`, `How it Works`), while `SiteFooter` quietly routes Hosts to `/for-hosts` and `/register?role=host` with `min-h-12` wrapping targets across 360 px and 200% text zoom.
    - **Seeker dashboard & Host/Admin console upgrades (`V4`):**
      - **Auth (`AuthShell`):** Centered floating frosted-glass studio card over the luminous aurora canvas for `/login`, `/register`, and `/choose-role` (`app/(auth)/_components/auth-shell.tsx`).
      - **Seeker portal (`/seeker`):** Upgrades the dashboard alongside `CurrentHoldCard` and `ReservationHistoryCard` (inline recent visits list + onboarding strip) with `FeaturedSpacesCard` (`app/(dashboard)/seeker/_components/featured-spaces-card.tsx`, surfacing up to 3 verified Metro Cebu Spaces) and `SeekerGuideCard` (`app/(dashboard)/seeker/_components/seeker-guide-card.tsx`, wait-window & QR check-in guide). The streamlined dashboard below took `ReservationHistoryCard` and `SeekerGuideCard` off `/seeker`, and #484 deleted both.
      - **Host portal (`/host`):** Introduces `HostNav` (`app/(dashboard)/host/_components/host-nav.tsx`) alongside `#447` `Your Spaces / ...` breadcrumbs and `Back to Spaces` pill links across Space sub-pages.
      - **Administrator portal (`/admin`):** Deep-pine & lamp-brass collapsible `AdminSidebar` and sticky `AdminMobileHeader` (preserving `/admin` home links and `/spaces` Map shortcut), plus `#448` count badges (`moderation-count`, `payments-count`) and guidance banners on Moderation and Payments.
  - **The other screen groups' direction grows here.** The pilot on `/` sets the direction. Each group's restyle PR (rows 4 to 7 of §6) adds that group's notes to this section, under a heading of its own: layout, type, spacing, components and wording. Those notes are reviewed with the code in the same PR, so no group waits on a separate design PR. Where a restyled screen and its notes disagree, the screen wins (D-074).
  - **Administrator portal (`/admin`, `/admin/verification`, `/admin/map`):**
    - **Layout:** Collapsible left navigation sidebar on desktop (`w-72` expanded, `w-20` collapsed via `Ctrl+B` or accessible toggle button), with persistent navigation links for Dashboard (`/admin`, the post-login Administrator landing route via `dashboardFor('admin')`), Space Verification (`/admin/verification`), Review Moderation (`/admin/moderation`), Payments & Refunds (`/admin/payments`), and `View Discovery Map` (`/admin/map`). Sticky mobile top nav (`<1024px`) with accessible 48×48 px touch targets. `/admin` houses `AdminAnalyticsOverview` (matching `/host` and `/seeker`, where each role's root is its dashboard), while `/admin/verification` houses `VerificationQueue`.
    - **Type & Spacing:** Georgia headings (`font-heading`) paired with Geist body text for operational data. Single `<h1>` per view (`<h1>Administrator Dashboard</h1>`, `<h1>Space Verification</h1>`, etc.), while sidebar brand identity uses styled non-heading text to preserve heading hierarchy.
    - **Components:**
      - `AdminSidebar`: Collapsible sidebar with active route detection via `usePathname()`, portaled `NotificationBell` (`Alerts & Updates`), live pending Space counter badge, Discovery Map shortcut, and accessible sign-out (without redundant Administrator profile/avatar clutter). All collapsed controls include explicit `aria-label`s.
      - `AdminMobileHeader`: Mobile top bar with `NotificationBell`, `Map` shortcut (`/admin/map`), sign-out button, and mobile tab navigation (`Dashboard`, `Verification`, `Moderation`, `Payments`), without redundant name/avatar clutter. The Worq brand in it and in `AdminSidebar` is a 48×48 px link to `/admin`.
      - **Moderation and Payments pages (#448):** the same title, tabs, status-tinted cards, and unified `AdminSearchBar` (connected recent-search history in `localStorage` and 48×48 px status pills) as `/admin/verification`. A count badge beside each title reads like `/admin/verification`'s "3 pending" ("3 reported", "1 hidden", "3 payments", "1 refundable"), counts the rows on screen, and adds "+" when Show more has more. A guide banner on each says what the actions do: on Moderation, Hide takes a review off the profile and out of the averages and Restore brings it back, Remove does the same for good, and Dismiss reports closes the open reports and leaves the review up (the review lifecycle flow; the glossary's "remove", never "delete"); on Payments, which fees can be refunded.
      - `VerificationCard`: Streamlined status-tinted Space summary card with host, address, and a single accessible 48×48 px `[Inspect]` trigger (`wrap-anywhere` without `truncate` prevents text clipping at 200% zoom). All decision actions live inside `SpaceInspectionDialog`.
      - `SpaceInspectionDialog`: Widened (`max-w-3xl`) scroll-locked right slide-over inspection drawer built on `components/ui/dialog.tsx` (Base UI primitive). Features physical address with **Verify address on Discovery Map** (`/admin/map?spaceId=...`, pinning unverified Spaces distinctly without misrepresenting them as Verified), operating schedule, host details, description, photo gallery loaded from the `space-photos` bucket (`D-063`) with loop navigation (when host photos exist) or neutral empty/unavailable state, change log / previous reason, and Approve/Reject/Take down/Put back action buttons. Never fabricates capacity counts or amenities.
    - **Wording:** Follows Glossary strictly (`Space`, `Unit`, `Administrator`, `Visit`).
  - **Audit findings** (`TSK-17.1`) go in an "Audit findings" subsection at the end of this section: one row per route, with the widths, 200% text and keyboard results. Each finding is either a **fix**, linked to the bug issue filed under the story that built the screen, or a **design change**, assigned to one of `TSK-17.4` to `TSK-17.7`. The subsection ends with the re-estimate that decides whether `STORY-18` splits off (§5).
- **Routes and components:**
  - `app/(public)/_components/startup-lamp.tsx` — **Client Component** (decorative startup overlay: renders on SSR to cover first paint, then fades out once loaded or unmounts immediately under reduced motion, §3).
  - `app/(public)/page.tsx`, `app/(public)/_components/site-header.tsx`, `app/(public)/_components/site-footer.tsx` — **Server Components** (keep public shell server-rendered).
  - Restyled portal pages under `app/(dashboard)/{seeker,host,admin}/` keep their existing Server/Client Component boundaries.
- **Where the files go:**

  ```text
  app/(public)/
    _components/
      startup-lamp.tsx
      site-header.tsx
      site-footer.tsx
    discovery.css
    page.tsx
    page.test.tsx
  app/(public)/spaces/
  app/(auth)/
  app/(dashboard)/{seeker,host,admin}/
  ```

- **Accessibility (SRS §3.2.2, D-031):**
  - Minimum 48×48 px (`min-h-12 min-w-12`) interactive targets for buttons, links, and form controls.
  - Keyboard-only path through every screen with visible opaque focus rings (`outline-ring` / `ring-ring`).
  - WCAG 2.1 AA contrast (≥ 4.5:1 for normal text, ≥ 3:1 for large text, borders, and focus indicators).
  - Zero horizontal scrolling at 360, 768, and 1024 px and at 200% text zoom.
  - List view preserved alongside any map view.

### Auth screens (`/login`, `/register`, and `/choose-role`, part of `TSK-17.4`)

- **Layout:** Shared split white-and-photo `AuthShell` (`max-w-4xl`, `rounded-3xl`) inside `app/(auth)/layout.tsx` on a soft `bg-muted/40` canvas, with the desk-lamp brand mark and an outline pill `Find a Space` link (`/spaces`) in the header. Two columns (`5fr / 6fr`) from `md` up — form panel on the left and a framed study-space photo (`/images/public-landing/library.webp`, D-033) with decorative `aria-hidden` frosted-glass callout pins on the right (all entrance and pin animations disabled under `prefers-reduced-motion: reduce` in `app/(auth)/auth.css`). Stacks to a single column (`grid-cols-[minmax(0,1fr)]`) below `md`.
- **Type:** Georgia (`font-heading`) `Worq` link and `h1` (`text-3xl`) for the form title; Geist body and helper text.
- **Spacing:** Responsive mobile padding (`px-[min(1rem,3vw)]` on `<main>`, `px-4 py-6 sm:px-8 sm:py-8` inside the form panel) so 360 px at 200% text never clips.
- **Components:** Pill inputs (`rounded-full border-input bg-muted/85` for ≥ 3:1 WCAG 2.1 AA boundary contrast) with a 48 × 48 px (`size-12`) password visibility toggle in `FormField`, pill primary submit buttons (`h-auto min-h-12 py-3 whitespace-normal`), `Alert`, `GoogleAuthButton`, `LoginForm`, `RegisterForm`, and `ChooseRoleForm` with all Server Action contracts, `returnUrl`, `defaultRole`, and Google OAuth onboarding unchanged (D-042, D-095).
- **Wording:** Form headings (`"Welcome back"` on `/login`, `"Start your focus"` on `/register`, `"Finish setting up your account"` on `/choose-role`) and decorative callouts highlighting quiet study desks, the snap-grid seat map, and verified Spaces.

### Discovery, Space profile, reviews, and Seeker portal screens (`TSK-17.4`, `TSK-17.5`)

- **Layout:** Full-width edge-aligned public shell (`SiteHeader`, `SiteFooter`, `/spaces`, `/spaces/[spaceId]`) and Seeker portal (`SeekerLayout`, `SeekerHeader`) using consistent horizontal padding (`px-4 sm:px-6 lg:px-10`). On `/spaces`, a centered editorial header leads into a floating pill search bar, centered campus pills, translucent multi-criteria filter dropdowns, and the synchronized list-and-map split with atmospheric frosted-glass `SpaceCard` items. On `/spaces/[spaceId]`, a full-bleed progressive-blur frosted-glass Space Info Card sits beside stacked `Current Availability` (live occupancy meter) and `Curated Amenities` / `Host custom tags` cards, followed by an elevated `Reserve a Seat` booking workspace (interactive seat grid beside a sticky forest-green-header `Selected Unit` ticket card), an editorial `Explore More · Photos & Reviews` divider, a dedicated `Space Photos` gallery card, and the sage `Community Feedback` reviews band with `SolidStars` paired with numeric scores. On `/seeker`, `/seeker/reservations/[id]`, and `/seeker/reservations/[id]/confirmation`, active holds and check-in passes render in balanced side-by-side white and sage ticket cards.
- **From Luke's #495 (#497):** `/spaces` lists 12 Spaces a page with a pager under the list as well as above it, adds a **Fit results** map control and a map legend, keeps the D-101 gate (signed-out visitors search by text; **Filters**, device location and Inspect seats need sign-in), has its own `loading.tsx` and `error.tsx`, and hides the sort menu on phones. **Relevance** no longer sorts by distance by default. The Space profile's hold panel tucks the other start times under **More times** and adds a reassurance line; a refused hold returns to `#seats`.
- **Type:** Preserves Worq's existing typography scales (`font-heading` Georgia headings and Geist body sizes) with no scale changes across existing elements.
- **Spacing:** Responsive full-width gutters (`px-4 sm:px-6 lg:px-10`), `grid-cols-1 sm:grid-cols-2` for 4-item spec and rating grids so cards stay balanced without clipping at 360 px or 200% zoom, and `px-0` below `sm:` around `SeatMapGrid` to preserve the 328 px fit on 360 px viewports (D-062).
- **Components:** Shared `SolidStars` visual rating strip in `components/review/review-rating.tsx` (using CSS `clip-path` rather than `overflow-hidden` to avoid 200% zoom clipping), warm Worq lamp-gold primary action CTAs (`#f0c95c` with `#173c2d` text, >8:1 contrast) for `Search`, `View Space`, right-aligned `Hold this unit`, and `Continue to payment`, plus frosted glass controls meeting 48×48 px touch minimums (`min-h-12 min-w-12`) and WCAG 2.1 AA contrast. `SpaceCard` surfaces an `Open now` / `Closed` status pill beside operating hours, `DiscoveryShell` adds a `Sort by` control (`Recommended`, `Open now first`, `Highest rated`, `Nearest`), `ReservationHistoryCard` matched `CurrentHoldCard`'s `rounded-3xl` + `font-heading` card style (removed in #484), and `CurrentHoldCard` links back to `/spaces/[spaceId]` (`View Space details`) during a `reserved` hold. All existing Server Actions, routes, and accessibility labels remain unchanged (D-042).
- **Wording:** Retains all glossary terms (`Space`, `Unit`, `Seeker`, `Host`, `Administrator`), adds lightweight section eyebrows (`Discover Spaces`, `Reserve a Seat`, `Explore More · Photos & Reviews`, `Gallery`, `Community Feedback`), and preserves existing button/status copy.

### Host portal (`TSK-17.6`)

- **Layout (#497):** the Host portal is on the Worq kit, styled by `app/(dashboard)/host/host.css` (every rule under `.wq-hs-*` or `.wq-op-*`, so nothing reaches `/admin`). `HostHeader` is a 72 px light top bar matching `SeekerTopBar`: the `WorqMark` brand link to `/host`, `HostNav` (`Dashboard`, `Your Spaces`, `Discovery map`), `NotificationBell`, `HostProfileMenu` (with Log out), and below 1024 px the `HostMobileMenu` drawer. Header controls are fixed at 48 × 48 px, so they stay inside the bar at 360 px with 200% text.
- **Two pages (#497):** `/host` is the **Dashboard**: a 4-tile KPI strip (Occupancy rate, Reserved and held, Mapped units, Average rating), the Occupancy by Space chart and the Unit state mix ring, refreshed every 30 seconds. A Host with no Space sees **Add a Space** there instead. `/host/spaces` is **Your Spaces**: the Space list with **Add a Space**, the save notices (`?notice=created|updated|reverify|resubmitted|deleted`, which the Server Actions now redirect to), and status tabs **All**, **Verified**, **Pending** and **Needs action**. The list opens on All, so a Space a notice just named, and any Space that needs action, is on screen without a click (`host-setup-journey`: host-space-created-pending, host-sees-rejected).
- **What needs you and Recent reviews (`TSK-17.8`):** under the charts on `/host`, a row of two cards on the charts' two columns (one column below 768 px). #502's **Quick Launch** sits under this row.
  - **What needs you** (`HostAttentionCard`) lists what the Host can act on, one plain sentence per line, each line a single link whose name is the sentence (56 px tall). Most urgent first (`lib/host-dashboard/attention.ts`): a Seeker on the way (a Reserved unit with a running wait window, from `unit_states()`: "S7 at Kapihan Study Hall · A Seeker is on the way · 12 min left to check in", to the Space's check-in desk), soonest deadline first; a Space not approved, then taken down (to Your Spaces); a seat map out of date (to Occupancy), oldest first; a Space waiting for verification (to Your Spaces). At most 5 lines, then "and N more in Your Spaces". With nothing to show it says "You're all caught up"; if a read failed it says so instead.
  - **Out of date** means a Verified Space that is open now (`computeOperatingStatus`, D-027) whose newest `host_updated_at` (D-051) is more than 2 hours old. No rule set a number before; 2 hours is this design's assumption, kept in `STALE_SEAT_MAP_AFTER_MS`.
  - **Recent reviews** (`HostRecentReviewsCard`) shows the 3 newest visible reviews across the Host's Spaces: the mean of the four scores to one decimal with a star ("4.3", read as "4.3 out of 5"), the Space as a link to its profile, the age ("2 d ago"), and the comment shortened to 120 characters at a word break, ending in "…" (`shortenComment`; in text, not a CSS line clamp, so it wraps at 200% text instead of clipping; the whole comment is on the Space profile). "No reviews yet" when there are none.
  - **No Seeker or reviewer names:** a Host cannot read other people's `profiles` rows (RLS), and the cards don't need them. No table, policy or function changes: the page reads `unit_states()` once per Space for the charts and the list together (`fetchHostUnitStates`), and `units` labels and `reviews` as the Host (`lib/data/host-dashboard.ts`).
- **Metric Inspector (#497):** each KPI tile and chart has an `Explain …` button (48 × 48 px, around its icon) that opens a panel with the metric's formula and per-Space numbers. Focus moves into the panel and returns to the button on Escape or Close. Right-click on a tile opens the same panel.
- **Type:** Georgia (`font-heading`) for each page's one `<h1>` (`Dashboard`, `Your Spaces`, or the Space sub-page's title), section headings, Space card titles and KPI values, paired with Geist body text.
- **Spacing:** Full-width `px-4 sm:px-6 lg:px-10` gutters, `gap-5 lg:grid-cols-2` for `SpaceList` cards, `wrap-anywhere` on names and addresses for 200% text zoom, and `min-h-12` (48×48 px) interactive targets on all header, card action, and form buttons.
- **Components:** `SpaceList` renders `rounded-2xl border-border/80 bg-card shadow-sm` cards with structured `Daily hours` / `Last updated` metadata strips, `Setup checklist` (`bg-secondary/35`), icon-labeled workspace and management action buttons in `CardFooter`, and `SpaceForm` / `DeleteSpaceForm` with warm lamp-gold primary submit CTAs (`#f0c95c` with `#173c2d` text).
- **SpaceSubNav:** Shared `space-sub-nav.tsx` component mounted on every `/host/spaces/[spaceId]/*` sub-page, providing 48×48 px pill navigation links across `Occupancy`, `Check-in desk`, `Seat map`, `Photos`, `Tags`, and `Edit`, with `aria-current="page"` on the active section.
- **Sub-page breadcrumbs and titles (#447):** every `/host/spaces/[spaceId]/*` sub-page opens with a `Your Spaces / {Space name} / {page}` breadcrumb (`nav aria-label="Breadcrumb"`, a 48×48 px `Your Spaces` link, `aria-current="page"` on the last crumb) and a `font-heading text-3xl sm:text-4xl` title matching `/host`. Titles and crumbs that include the Space's name use `wrap-anywhere`, so a long name wraps at 360 px with 200% text. Edit and Delete also get the 48×48 px `Back to Spaces` button that Occupancy already had.
- **Space workspaces (#497, Luke's #496 layout on the Worq kit):** every `/host/spaces/[spaceId]/*` page opens with `SpaceWorkspaceHeader` (breadcrumb, title, actions, then the grouped section links **Daily Operations** / **Space Settings**, in that order on every page and screen size) and puts the page's own tool right under it, top-aligned. `WorkspaceWindow` draws a tool as a window (a bar with a dot, the tool's name and its controls; #502 dropped the three dots and the `Host /` trail). **Occupancy** keeps its large title, shows `{occupied} / {total} units occupied` and Host-updated chips instead of state tiles, and puts the seat map and Selected Unit Control in one window (phones follow the same layout). **Seat map** puts Grid / List in the window bar and the canvas, with its state legend, on a sage stage; the summary tiles and unit mix bar are gone. **Check-in** puts the scanner in a window and, on the right, the answer banner and Arrival verification; the six outcome cards are gone, and #502 replaced the Station specifications with the check-ins made from this screen. **Photos** and **Edit details** drop their tiles and progress bars, so the profile picture card, the upload box and the form start in the first screen. **Tags** and **Delete** lost their tiles in #502: Tags opens on the form, and Delete names what goes (zones, units, gallery photos, profile photo and tags) in one line.
- **Phone polish and workspace banners (#502):** on phones the portal uses 12 px gutters and compact headings, and the Dashboard title and the Your Spaces button share one line; controls stay 48 × 48 px. Every Space workspace header (breadcrumb, title and actions) sits on a banner: the Space's first gallery photo (`getSpaceCoverUrl` in `lib/data/space-cover.ts`, oldest upload first, as the public profile) under a deep pine scrim, or the deep pine ground alone, in ivory text with ivory focus rings; the section links stay on the light ground below. **Your Spaces** adds a search box (name, address, description, status, hours or last-updated date, every word of the query matching; `filterSpacesByQuery`, since #507), and each card shows its main actions (Occupancy and Check-in desk on a Verified Space, Edit details otherwise), a settings strip (Edit, Seat map, Photos, Tags, Delete), a **Details & checklist** toggle and, until set up, **Next setup steps** links. Below 640 px those rows are hidden and the card is the short one from before #502: a single link to Occupancy (Verified) or Edit details, whose workspace links reach the rest (PR #505). Card titles are `<h2>` under the page's `<h1>`. The **Dashboard** adds **Quick Launch** (Occupancy and Check-in for up to three Verified Spaces) and keyboard-selectable chart points; Occupied is slate sage in the Unit state mix. **Occupancy** drops its kicker and lead and adds a phone bar for the selected unit. The **Add a Space** wizard keeps a draft in `sessionStorage` (photos must be picked again) and asks before discarding it; Tags asks before leaving with unsaved changes. The portal has its own error page and loading skeletons.
- **Host top bar on public pages (#497, from #496):** a signed-in Host on `/spaces`, a Space profile, `/for-hosts` or `/privacy` keeps `HostTopBar` (the portal's `HostNav`, `NotificationBell` and `HostProfileMenu` on the public kit's 72 px nav), as a Seeker keeps `SeekerTopBar`, instead of the visitor's bar with a "Host portal" button. Administrators keep the "Admin portal" button.
- **Occupancy Refresh:** `occupancy-view.tsx` adds a manual `Refresh` button (with `motion-reduce:animate-none` on its spinner) and 30-second / tab-focus `router.refresh()` auto-refresh so new Seeker holds appear at the front desk without a manual reload.
- **Wording:** Preserves all glossary terms (`Space`, `Unit`, `Host`, `Administrator`, `Pending verification`) and existing accessible `sr-only` action contexts (`Seat map for ...`, `Occupancy for ...`, etc.).

### Portal Workflow & Full-Width Layout Unification (`feature/STORY-17-portal-elite-redesign`)

- **Preserved Merged Palette & Unified Pine Navigators (`app/globals.css`, `HostHeader`, `SeekerHeader`):** Retains the merged `main` Botanical Cream (`#f8f9f3`), Deep Pine Ink (`#173c2d`), Soft Sage (`#e5eddc`), and Lamp Brass (`#e7cb83`) tokens from `D-031`, while unifying Host and Seeker top navigators on the Administrator's Deep Night Pine (`bg-sidebar` `#102B20`) and Lamp Brass (`bg-brass` `#E7CB83`) styling. Focus rings on shared UI primitives (`components/ui/button.tsx`, `app/(public)/discovery.css`) drop animated `box-shadow` transitions so focus remains instantaneous.
- **Full-Width Edge-to-Edge Utilization:** Removes `max-w-6xl`, `max-w-7xl`, and `72rem` container caps across `HostLayout`/`HostHeader`, `SeekerLayout`/`SeekerHeader`, `AdminLayout`, `SiteHeader`, `SiteFooter`, `.discovery-container`, `/spaces`, `/for-hosts`, and the `AuthLayout` header so portals and card grids (`FeaturedSpacesCard` up to 4 columns on `2xl:`) utilize available horizontal screen space without unnecessary left/right margins.
- **Host Analytics, Segregated Cards & 5-Step Floating Create Space Wizard (`/host`):**
  - Default entry displays `HostAnalyticsPanel` (`lib/data/host-analytics.ts`, querying `unit_states` per Space and visible `reviews` without fabricated metrics). #497 moved the Space list and the create button (now `Add a Space`) to `/host/spaces`; see Host portal above.
  - `SpaceList` separates Verified, Pending verification and Needs action (`rejected` / `taken_down`) Spaces; since #497 it does so with status tabs that open on All.
  - `CreateSpaceWizardDialog` walks Hosts sequentially through **Details & Interactive `MapPinPicker`** → **Hours & Tier** → **6-Col Interactive Seat Map** (≥ 1 unit) → **Space Photos** (1–5 validated images) → **Amenity Tags & Verification Readiness Gate** (≥ 1 tag), backed by atomic creation + storage rollback (`prepareCompleteSpaceAction`, `rollbackIncompleteSpaceAction`, `finalizeCompleteSpaceAction`).
- **Streamlined Seeker Portal (`/seeker`):** Removes inline `ProfileForm`, `SeekerGuideCard`, and inline `ReservationHistoryCard` clutter from the default view (#484 then deleted `SeekerGuideCard` and `ReservationHistoryCard`: their hold rules show where they apply, on the Space profile's hold panel and the hold page); centers `/seeker` on active holds (`CurrentHoldCard`), quick map search (`FindSpaceCard`), and full-width `Explore Verified Spaces` (`FeaturedSpacesCard`, adapting across 1/2/3/4 columns), while surfacing `ProfileForm` inside `SeekerProfileDialog` in `SeekerHeader` and reservation history via the top-bar `My reservations` link (`/seeker/reservations`).
- **Public map link on `/admin/map` (#482):** the console map's header links to the public `/spaces` (`Open the public map`), so an Administrator can compare it with what Seekers see, even while no Space is Verified.
- **Administrator portal on the Worq kit (#498):** the portal is styled by `app/(dashboard)/admin/admin.css` (every rule under `.wq-ad-*`, so nothing reaches `/host` or `/seeker`), with the deep pine sidebar, a borderless collapse toggle, `Verification Standards` as a `<details>` block, and `NotificationBell`'s `layout="row"` for `Alerts & Updates`. `/admin` (`AdminAnalyticsOverview`, `lib/data/admin-analytics.ts`) opens with a queue rail (`Spaces waiting for approval`, `Reported reviews to check`, `Holds eligible for refund`, each linking to its list) above three views chosen by a pressed-button group: Overview (account breakdown Circle ↔ Line Graph, reservation fees, how paid holds ended), Revisions & Activity (Pending Spaces as new, Host revision or resubmitted, with the changed fields, read from `space_events`), and Space Quality & Supply (rating averages, Verified Spaces by price tier, status mix). `/admin/map` adds a `Pin check` list of Pending Spaces with the distance to the nearest campus, and shows a focused unverified Space's coordinates and nearest campus.
- **Smart search (#507):** the Administrator queues, **Your Spaces**, the Seeker dashboard search and `/spaces` share one dropdown (`components/search/smart-search-panel.tsx`, with the matcher and the Space suggestion builders in `lib/search/`). Before typing it lists up to six recent searches (kept in `localStorage` per portal); once the user types, it shows up to six matches, and hovering a row opens a preview card beside the list (inside it on wide bars, and under the row on phones) with a section of more details and workspace links. By keyboard, ↓ and ↑ move focus from the input through the rows, → enters the preview and ← returns, Enter picks a row, and Escape or leaving the search closes it; the rows are plain buttons and links, not a listbox (axe `nested-interactive`). Suggestions may match letters in order ("kph" → Kapihan); the lists under them need every word of the query to match. The Administrator queues alone keep the compound brand-prefix match from #470 ("Espacio-Presso" finds "Espacio").

## 4. Security and test matrix

No database tables, policies, or functions are added or changed in STORY-17, so pgTAP negative RLS tests are not applicable (D-042).

| Layer      | Case                                                                                                                   | Expected                                                                                         |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Vitest     | Component and page tests (`app/(public)/page.test.tsx`, etc.)                                                          | Updated in the same PR as any restyle; `npm run check` passes                                    |
| Playwright | Existing role journeys and accessibility specs (`e2e/*.spec.ts`)                                                       | Pass after restyle; selectors/copy updated in same PR if changed                                 |
| Manual     | Every restyled route at 360, 768, 1024 px, 200% text, and keyboard-only                                                | No horizontal scroll, 48×48 px controls, WCAG 2.1 AA contrast, no trap                           |
| Vitest     | `startup-lamp.test.tsx`: reduced motion on, session flag set, storage blocked                                          | Renders nothing in each case; otherwise renders with `aria-hidden`                               |
| Manual     | `/` in a new session: click Find a Space while the lamp shows; press Tab from page load                                | The click lands at once; focus goes to the page's first link                                     |
| Vitest     | `lib/host-dashboard/attention.test.ts`: arrivals, ended windows, the 2-hour rule at its edge, closed Spaces, order     | Each case lands in the right group and order; nothing for fresh Verified Spaces                  |
| Vitest     | `host-dashboard-cards.test.tsx`: empty, failed read, one link per line, 5-line cap, review score and no-comment        | "All caught up" only when loaded; "out of 5" for screen readers                                  |
| Manual     | `/host` as `host@example.test` with a held unit, a Pending Space and an old seat map, at 360/768/1024 px and 200% text | Lines in order, links land on the check-in desk, Your Spaces and Occupancy; no horizontal scroll |

## 5. Tasks and estimates

These rows become the story's TSK sub-issues once this doc is merged. Total: 10 points / 5 days (re-estimated after `TSK-17.1`; if the audit finds more than 10 points of design-change work, the remainder splits into `STORY-18`).

| Task     | What                                                                               | Owner                          | Points (1–10) | Days | Depends on                                       |
| -------- | ---------------------------------------------------------------------------------- | ------------------------------ | ------------- | ---- | ------------------------------------------------ |
| TSK-17.1 | Route-by-route UI/UX audit (360/768/1024 px, 200% text, keyboard) & finding triage | @fayeye-09, @JamesNino-Mandawe | 2             | 1    | —                                                |
| TSK-17.2 | Public landing startup lamp overlay (`startup-lamp.tsx`)                           | @fayeye-09                     | 1             | 0.5  | —                                                |
| TSK-17.3 | Public landing page, hero search, header, and footer refresh                       | @fayeye-09                     | 1             | 0.5  | TSK-17.2                                         |
| TSK-17.4 | Discovery, Space profile, and auth screens restyle                                 | @fayeye-09, @JamesNino-Mandawe | 1             | 0.5  | TSK-17.1, TSK-17.3                               |
| TSK-17.5 | Seeker portal, hold, and payment screens restyle                                   | @JamesNino-Mandawe             | 1             | 0.5  | TSK-17.1, TSK-17.3                               |
| TSK-17.6 | Host and Administrator portals restyle                                             | @JamesNino-Mandawe, @fayeye-09 | 1             | 0.5  | TSK-17.1, TSK-17.3                               |
| TSK-17.7 | Post-build UI review & restyle of STORY-13, STORY-14, STORY-16, STORY-20 screens   | @fayeye-09, @JamesNino-Mandawe | 1             | 0.5  | TSK-17.3; STORY-13, STORY-14, STORY-16, STORY-20 |
| TSK-17.8 | Host Dashboard: What needs you and Recent reviews                                  | @dreeyanzz                     | 2             | 1    | TSK-17.6                                         |

## 6. Build order

One PR per row, and every PR targets `main`. Rows 1 to 3 can run side by side: the audit doesn't wait for the pilot, or the pilot for the audit. Rows 4 to 6 wait for rows 2 and 3, and row 7 waits for row 2 and for each feature screen it reviews. Rows 4 to 7 each add their group's notes to §3.

| #   | Branch                                    | PR title                                                                      | Contains                                                                                                                                                                                          |
| --- | ----------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `feature/STORY-17-startup-lamp`           | `feat(STORY-17): add startup desk lamp overlay on landing page`               | `TSK-17.2`: `startup-lamp.tsx`, its test, `discovery.css`, `/`                                                                                                                                    |
| 2   | `feature/STORY-17-landing-page`           | `feat(STORY-17): refresh landing page layout, header and footer`              | `TSK-17.3`: `page.tsx`, hero search, `site-header.tsx`, footer, the card's contrast ratios                                                                                                        |
| 3   | `feature/STORY-17-audit`                  | `docs(STORY-17): record UI/UX audit findings and triage`                      | `TSK-17.1`: §3's "Audit findings" subsection, and the bug issues it links                                                                                                                         |
| 4   | `feature/STORY-17-discovery-auth`         | `feat(STORY-17): restyle discovery, space profile and auth screens`           | `TSK-17.4`: restyle + updated tests + §3 notes                                                                                                                                                    |
| 5   | `feature/STORY-17-seeker-portal`          | `feat(STORY-17): restyle seeker portal, hold and payment screens`             | `TSK-17.5`: restyle + updated tests + §3 notes                                                                                                                                                    |
| 6   | `feature/STORY-17-host-admin-portal`      | `feat(STORY-17): restyle host and administrator portals`                      | `TSK-17.6`: restyle + updated tests + §3 notes                                                                                                                                                    |
| 7   | `feature/STORY-17-s3-screen-review`       | `feat(STORY-17): restyle sprint 3 feature screens after UI review`            | `TSK-17.7`: post-build restyles for STORY-13/14/16/20 + §3 notes                                                                                                                                  |
| 8   | `feature/STORY-17-dashboard-and-ui-fixes` | `feat(STORY-17): add what needs you and recent reviews to the host dashboard` | `TSK-17.8`: the two cards, their logic and reads, tests, and this design's §3–§7 notes, in one PR at Adrian's request, with the portal-to-`/spaces` header fix and the steady sign-in photo frame |

## 7. Rejected alternatives

- **Replacing Worq tokens or introducing a dark theme:** rejected because D-031 locks the light-mode forest green/warm cream/sage token system and contrast ratios.
- **Changing Server Action contracts or database fields during restyle:** rejected because D-042 keeps what the system allows and stores with Adrian and Luke.
- **A startup overlay the visitor dismisses with a click:** rejected because it would add a click to the path SRS §3.2.1 counts from the landing page, and a keypress to the keyboard path. The lamp is decorative and ends on its own instead (§3).
- **Finishing the audit before any restyle:** rejected because the landing page pilot doesn't depend on the audit, and trying the direction on one key screen first (the Sprint 3 brief) gives the group restyles a direction to follow.
- **A separate design PR for each screen group's direction:** rejected because each group's notes are reviewed with its code instead (§3). A second design round per group would cost more than the restyle, the same reason D-074 gives for not rewriting older docs.

- **Seeker names on "What needs you" and reviewer names on Recent reviews:** rejected for `TSK-17.8` because a Host cannot read other people's profiles, and showing names would need a new function or policy, a schema change for a convenience.
- **"New since you last looked" for reviews:** rejected because it needs a last-seen column per Host; the card shows the newest instead.
- **More numbers or charts on the Dashboard (a "Today" strip of counts):** rejected because the page already has six figures, and the Dashboard should stay a calm, people-facing page.

## 8. Open questions

- None blocking design approval. If `TSK-17.1` uncovers more than 10 points of design-change work, split the overflow into `STORY-18` per `#336` and the Sprint 3 plan.

## 9. After the build

- What turned out different from this plan, and why: _to be filled when STORY-17 is done._
- Status line changed to `implemented YYYY-MM-DD`.
- Docs changed by this story.
- Who verified each acceptance criterion.
