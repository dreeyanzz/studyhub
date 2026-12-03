# Seeker journey

**Status:** implemented 2026-11-15 · **Owner:** @fayeye-09 · **Approved by:** @dreeyanzz, @lukedongque ·
**Stories:** STORY-08, STORY-09, STORY-10, STORY-11 · **Decisions:** D-001, D-002, D-003, D-006, D-008, D-010, D-012, D-026, D-044, D-048, D-049, D-050, D-055, D-058, D-064, D-070, D-101

This journey follows a Seeker from discovery to a paid hold and booking token. It says what the Seeker sees, does and is told across search, the Space profile, authentication, the hold, sandbox checkout and dashboard. `e2e/seeker-journey.spec.ts` walks every path below but one, which stays a manual check.

## What this flow covers

- Search by a typed place or campus name or device location; map and list results; curated filters; and opening a Space profile (STORY-08).
- Reviewing a Space’s photos, hours, curated and Host custom tags, open status, and Available units per zone with Host-updated times; choosing a unit from the seat map or accessible list (STORY-11).
- Choosing an eligible wait window, authenticating as a Seeker when needed, making or cancelling a hold, and seeing a clear outcome when a unit cannot be held (STORY-09).
- Stripe hosted sandbox checkout and the return to Worq. The [sandbox payment confirmation flow](sandbox-payment-confirmation.md) (#175) owns callback handling and exact messages for duplicate, late and failed payments.
- The Reserved unit and booking token on the Seeker dashboard (STORY-10).
- What signed-out visitors can do at `/spaces` and see when they open a Space profile, and what signed-in non-Seeker roles see when they try to hold a unit (D-101).

This flow links, but does not redraw, the merged [reservation lifecycle](reservation-lifecycle.md) or [Space verification flow](space-verification.md). The [sandbox payment confirmation](sandbox-payment-confirmation.md) (#175) and check-in (#176) are separate flows. They own gateway callback details and check-in rules. This journey ends when the Seeker has the booking token. Cancellation of a paid Reserved hold after that point follows R8 in the reservation lifecycle; the fee is forfeited.

## Journey

```mermaid
flowchart TB
  subgraph seeker[Seeker]
    direction TB
    S0([Start]) --> S1[Open Space discovery]
    S1 --> S2[Search by place or campus, or use device location once signed in]
    S2 --> S2a[Optionally choose curated filters once signed in]
    S2a -->|seeker-filters-and-verification| S3{Matching Verified Spaces?}
    S3 -->|No: seeker-search-no-results| S4[Revise search or filters]
    S4 --> S2
    S3 -->|Yes: seeker-search-matches| S5[Compare map pins and result list]
    S5 --> S6[Select a Space]
    S6 --> S6a{Signed in?}
    S6a -->|No: seeker-signed-out-hold| S21[Ask to sign in or create an account]
    S21 -->|Sign in: seeker-login-returns-to-profile| S22[Return to the Space profile; refresh availability]
    S21 -->|Register: seeker-registration-returns-to-profile| S23[Create account; return to the Space profile; refresh availability]
    S22 --> S7
    S23 --> S7
    S6a -->|Yes| S7[Review photos, hours, tags and unit availability]
    S7 --> S8{Space open now?}
    S8 -->|No: seeker-space-closed| S9[Explain closed status; offer another Space]
    S9 --> S5
    S8 -->|Yes| S10{Available unit?}
    S10 -->|No: seeker-profile-no-available-unit| S11[Explain no units are Available; offer another Space]
    S11 --> S5
    S10 -->|Yes| S12{Active hold already exists?}
    S12 -->|Yes: seeker-existing-hold-opens-dashboard| S13[Show existing hold and link to its dashboard details]
    S12 -->|No: seeker-select-available-unit| S14[Choose an Available unit]
    S14 --> S15{Any wait window fits before closing?}
    S15 -->|No: seeker-no-wait-window-fits| S16[Explain no wait window fits; offer another Space]
    S16 --> S5
    S15 -->|Yes: seeker-wait-window-before-close| S17[Choose an eligible wait window]
    S17 --> S18{Signed in as a Seeker?}
    S18 -->|Yes: seeker-signed-in-hold| S25[Request the hold]
    S18 -->|No: seeker-non-seeker-role-cannot-hold| S20[Explain that holds require a Seeker account; no sign-in link]
    S20 --> S7
    S25 --> S26{Hold accepted?}
    S26 -->|No: seeker-hold-stale-unit-refresh| S27[Explain stale unit or changed eligibility; refresh availability]
    S27 --> S7
    S26 -->|Yes: seeker-hold-available-unit| S28[Show Pending Payment and payment-window end time]
    S28 --> S29{Seeker cancels before paying?}
    S29 -->|Yes| S30[Request cancellation]
    S29 -->|No: seeker-continues-to-checkout| S31[Continue to Stripe hosted sandbox checkout]
    S30 --> S40{Cancellation accepted?}
    S40 -->|Yes: seeker-cancel-pending-hold| S41[Show hold ended and unit released; return to profile]
    S40 -->|No: seeker-payment-wins-cancel-race| S42[Refresh reservation and payment status]
    S42 --> S43{Current hold state?}
    S43 -->|Reserved: seeker-payment-wins-cancel-race| S34
    S43 -->|Ended by Host: seeker-payment-wins-cancel-race| S32
    S43 -->|Expired unpaid: seeker-payment-wins-cancel-race| S36
    S43 -->|Expired paid: seeker-payment-wins-cancel-race| S38
    S41 --> S7
    S28 -->|Host overrides unpaid hold: seeker-unpaid-hold-host-override| S32[Explain hold ended; refresh availability]
    S32 --> S7
    S31 --> S33{Payment and hold outcome}
    S33 -->|Webhook confirms payment: seeker-hold-and-pay| S34[Show Reserved and booking token on dashboard]
    S33 -->|Return before webhook: seeker-payment-confirming-waits-for-webhook| S35[Keep Pending Payment; wait or refresh status; do not pay again]
    S35 -->|Webhook confirms: seeker-hold-and-pay| S34
    S35 -->|Window lapses unpaid: seeker-payment-window-lapses-unpaid| S36[Explain hold ended; return to current availability]
    S35 -->|Window lapses, payment confirmed: seeker-payment-window-lapses-paid| S38
    S33 -->|Failed while window open: seeker-payment-failure-retry| S37[Explain failure; offer retry only while hold remains active]
    S37 --> S31
    S33 -->|Window lapses unpaid: seeker-payment-window-lapses-unpaid| S36
    S33 -->|Window lapses, payment confirmed: seeker-payment-window-lapses-paid| S38
    S33 -->|Host overrides paid hold: seeker-paid-hold-host-override| S38[Explain reservation ended; fee remains paid pending an administrator refund]
    S36 --> S7
    S38 --> S7
    S34 --> S39([Journey ends: token ready for check-in])
  end

  subgraph product[Worq]
    direction TB
    P1[Return only Verified Spaces; show map and list results]
    P2[Apply curated filters with AND; custom tags are display only]
    P3[Show profile details; distinguish curated and Host custom tags]
    P4[Show open status and Host-updated time for each Available unit]
    P5[Offer only wait windows ending before Space closing time]
    P6[Allow holds only for Available units and eligible Seekers with no active hold]
    P7[Create one Pending Payment hold; unit unavailable to other Seekers]
    P8[On confirmed payment show Reserved and one booking token]
    P9[If a hold ends, show the reason and current unit state]
    P1 ~~~ P2 ~~~ P3 ~~~ P4 ~~~ P5 ~~~ P6 ~~~ P7 ~~~ P8 ~~~ P9
  end

  S2 -.-> P1
  S2a -.-> P2
  S7 -.-> P3
  S7 -.-> P4
  S17 -.-> P5
  S25 -.-> P6
  S26 -- Accepted --> P7
  S33 -- Confirmed --> P8
  S26 -- Refused or ended --> P9
  S33 -- Hold ended --> P9
```

Per D-058, after either sign-in or registration Worq returns the Seeker to the safe Space profile, rereads availability and requires a fresh unit selection. Login already supports a safe return target; STORY-09 must carry a validated, same-site Space-profile target through registration using `sanitizeReturnUrl` (or exporting `toSafePath`) from `lib/validation/auth.ts` (and via the auth callback if email confirmation is required), which currently redirects to the Seeker dashboard. Authentication never reserves the unit. The decision is recorded in [issue #186](https://github.com/dreeyanzz/studyhub/issues/186).

## Paths and test coverage

Every path but `seeker-payment-wins-cancel-race` is walked by `e2e/seeker-journey.spec.ts`, whose test titles start with the path IDs they prove. Its payments go to a stub of the Stripe API (`e2e/support/stripe-stub.ts`), and its webhooks are signed the way Stripe signs them. Each ID below appears verbatim in the diagram.

| Path ID                                     | Expected Seeker experience                                                                                                                                                                                                                                                          | Test that proves it                                                                                                                                                                                                                                                                              |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| seeker-search-no-results                    | Explain there are no matching Spaces and let the Seeker revise search or filters.                                                                                                                                                                                                   | `e2e/seeker-journey.spec.ts`: "seeker-search-no-results, seeker-search-matches, seeker-filters-and-verification: a Seeker revises a search with no results, opens a match, and filters with AND, never by custom tags or into non-Verified Spaces"                                               |
| seeker-search-matches                       | Show Verified Spaces in map and list; selecting either opens that Space profile.                                                                                                                                                                                                    | `e2e/seeker-journey.spec.ts`: "seeker-search-no-results, seeker-search-matches, seeker-filters-and-verification: a Seeker revises a search with no results, opens a match, and filters with AND, never by custom tags or into non-Verified Spaces"                                               |
| seeker-filters-and-verification             | Curated filters combine with AND; custom tags are not filters; only Verified Spaces appear.                                                                                                                                                                                         | `e2e/seeker-journey.spec.ts`: "seeker-search-no-results, seeker-search-matches, seeker-filters-and-verification: a Seeker revises a search with no results, opens a match, and filters with AND, never by custom tags or into non-Verified Spaces"                                               |
| seeker-space-closed                         | Show that the Space is closed now and offer no hold action.                                                                                                                                                                                                                         | `e2e/seeker-journey.spec.ts`: "seeker-space-closed, seeker-wait-window-before-close, seeker-no-wait-window-fits: a closed Space offers no hold, and the wait windows on offer end before closing time"                                                                                           |
| seeker-profile-no-available-unit            | Show that no units are Available; offer another Space or the results list.                                                                                                                                                                                                          | `e2e/seeker-journey.spec.ts`: "seeker-profile-no-available-unit: a profile whose units are all taken offers no hold"                                                                                                                                                                             |
| seeker-existing-hold-opens-dashboard        | For an authenticated Seeker who already has an active reservation, explain the one-active-hold rule and link to their current hold instead of looping through another profile.                                                                                                      | `e2e/seeker-journey.spec.ts`: "seeker-select-available-unit, seeker-signed-in-hold, seeker-hold-available-unit, seeker-existing-hold-opens-dashboard, seeker-cancel-pending-hold: a Seeker picks a unit and a wait window, holds it, is pointed to that hold from another Space, and cancels it" |
| seeker-select-available-unit                | Allow selection from the seat map or keyboard-accessible list.                                                                                                                                                                                                                      | `e2e/seeker-journey.spec.ts`: "seeker-select-available-unit, seeker-signed-in-hold, seeker-hold-available-unit, seeker-existing-hold-opens-dashboard, seeker-cancel-pending-hold: a Seeker picks a unit and a wait window, holds it, is pointed to that hold from another Space, and cancels it" |
| seeker-wait-window-before-close             | Offer only wait windows that end before closing time.                                                                                                                                                                                                                               | `e2e/seeker-journey.spec.ts`: "seeker-space-closed, seeker-wait-window-before-close, seeker-no-wait-window-fits: a closed Space offers no hold, and the wait windows on offer end before closing time"                                                                                           |
| seeker-no-wait-window-fits                  | If none fit before closing, explain why and do not offer a hold.                                                                                                                                                                                                                    | `e2e/seeker-journey.spec.ts`: "seeker-space-closed, seeker-wait-window-before-close, seeker-no-wait-window-fits: a closed Space offers no hold, and the wait windows on offer end before closing time"                                                                                           |
| seeker-signed-in-hold                       | A signed-in Seeker can request a hold after choosing a unit and eligible wait window.                                                                                                                                                                                               | `e2e/seeker-journey.spec.ts`: "seeker-select-available-unit, seeker-signed-in-hold, seeker-hold-available-unit, seeker-existing-hold-opens-dashboard, seeker-cancel-pending-hold: a Seeker picks a unit and a wait window, holds it, is pointed to that hold from another Space, and cancels it" |
| seeker-non-seeker-role-cannot-hold          | A signed-in Host or Administrator is told holds require a Seeker account, without a misleading sign-in link.                                                                                                                                                                        | `e2e/seeker-journey.spec.ts`: "seeker-signed-out-hold, seeker-login-returns-to-profile, seeker-non-seeker-role-cannot-hold: a signed-out visitor is asked to sign in and comes back to pick the unit again; a Host or Administrator is told holds need a Seeker account"                         |
| seeker-signed-out-hold                      | A signed-out visitor can search `/spaces` by text; filters, device location and Inspect seats ask them to sign in, and opening a Space profile sends them to sign in or create an account first (D-101).                                                                            | `e2e/seeker-journey.spec.ts`: "seeker-signed-out-hold, seeker-login-returns-to-profile, seeker-non-seeker-role-cannot-hold: a signed-out visitor is asked to sign in and comes back to pick the unit again; a Host or Administrator is told holds need a Seeker account"                         |
| seeker-login-returns-to-profile             | Sign-in returns to the safe Space profile, rereads availability and requires a fresh unit selection.                                                                                                                                                                                | `e2e/seeker-journey.spec.ts`: "seeker-signed-out-hold, seeker-login-returns-to-profile, seeker-non-seeker-role-cannot-hold: a signed-out visitor is asked to sign in and comes back to pick the unit again; a Host or Administrator is told holds need a Seeker account"                         |
| seeker-registration-returns-to-profile      | Registration returns to the safe Space profile (via email confirmation callback if active), rereads availability and requires a fresh unit selection. STORY-09 updates registration to validate and preserve the safe target using `sanitizeReturnUrl` (or exporting `toSafePath`). | `e2e/seeker-journey.spec.ts`: "seeker-registration-returns-to-profile: registering from the sign-in page a profile sends you to comes back to the profile to pick the unit again"                                                                                                                |
| seeker-hold-stale-unit-refresh              | If the unit or eligibility changed after the profile read, explain the refusal and refresh availability.                                                                                                                                                                            | `e2e/seeker-journey.spec.ts`: "seeker-hold-stale-unit-refresh: a hold on a unit someone else just took explains why it cannot go ahead"                                                                                                                                                          |
| seeker-hold-available-unit                  | Show Pending Payment and the payment-window end time; the hold prevents another Seeker from taking the unit.                                                                                                                                                                        | `e2e/seeker-journey.spec.ts`: "seeker-select-available-unit, seeker-signed-in-hold, seeker-hold-available-unit, seeker-existing-hold-opens-dashboard, seeker-cancel-pending-hold: a Seeker picks a unit and a wait window, holds it, is pointed to that hold from another Space, and cancels it" |
| seeker-cancel-pending-hold                  | A Seeker can cancel before payment without forfeiting a fee; the unit becomes Available again.                                                                                                                                                                                      | `e2e/seeker-journey.spec.ts`: "seeker-select-available-unit, seeker-signed-in-hold, seeker-hold-available-unit, seeker-existing-hold-opens-dashboard, seeker-cancel-pending-hold: a Seeker picks a unit and a wait window, holds it, is pointed to that hold from another Space, and cancels it" |
| seeker-continues-to-checkout                | If the Seeker keeps the hold, continue to hosted checkout while the payment window is active.                                                                                                                                                                                       | `e2e/seeker-journey.spec.ts`: "seeker-continues-to-checkout, seeker-payment-failure-retry, seeker-payment-confirming-waits-for-webhook, seeker-hold-and-pay: confirmation page shows waiting state until webhook completes, after a cancelled checkout, then Reserved with one booking token"    |
| seeker-unpaid-hold-host-override            | If the Host ends an unpaid hold (R5), explain it ended and refresh availability.                                                                                                                                                                                                    | `e2e/seeker-journey.spec.ts`: "seeker-unpaid-hold-host-override, seeker-paid-hold-host-override: a Host override ends an unpaid hold and a paid one, and each Seeker is told what happened"                                                                                                      |
| seeker-hold-and-pay                         | Once the webhook confirms payment (R2), show Reserved and one booking token.                                                                                                                                                                                                        | `e2e/seeker-journey.spec.ts`: "seeker-continues-to-checkout, seeker-payment-failure-retry, seeker-payment-confirming-waits-for-webhook, seeker-hold-and-pay: confirmation page shows waiting state until webhook completes, after a cancelled checkout, then Reserved with one booking token"    |
| seeker-payment-confirming-waits-for-webhook | If checkout returns before the webhook, keep Pending Payment visible and wait or refresh; never send the Seeker back to pay again while confirmation is pending.                                                                                                                    | `e2e/seeker-journey.spec.ts`: "seeker-continues-to-checkout, seeker-payment-failure-retry, seeker-payment-confirming-waits-for-webhook, seeker-hold-and-pay: confirmation page shows waiting state until webhook completes, after a cancelled checkout, then Reserved with one booking token"    |
| seeker-payment-failure-retry                | For a failed payment while the window remains open, follow #175’s outcome and offer retry only if that flow allows it.                                                                                                                                                              | `e2e/seeker-journey.spec.ts`: "seeker-continues-to-checkout, seeker-payment-failure-retry, seeker-payment-confirming-waits-for-webhook, seeker-hold-and-pay: confirmation page shows waiting state until webhook completes, after a cancelled checkout, then Reserved with one booking token"    |
| seeker-payment-window-lapses-unpaid         | Explain hold ended and refresh availability.                                                                                                                                                                                                                                        | `e2e/seeker-journey.spec.ts`: "seeker-payment-window-lapses-unpaid, seeker-payment-window-lapses-paid: an unpaid hold whose payment window ran out returns its unit, and a payment that arrives late is recorded for a refund"                                                                   |
| seeker-payment-window-lapses-paid           | Explain reservation ended and payment recorded pending an administrator refund; do not imply an automatic refund (Move P2, D-064).                                                                                                                                                  | `e2e/seeker-journey.spec.ts`: "seeker-payment-window-lapses-unpaid, seeker-payment-window-lapses-paid: an unpaid hold whose payment window ran out returns its unit, and a payment that arrives late is recorded for a refund"                                                                   |
| seeker-paid-hold-host-override              | If the Host overrides a paid Reserved hold (R9), explain the reservation ended and payment remains paid pending an administrator refund; do not imply an automatic refund.                                                                                                          | `e2e/seeker-journey.spec.ts`: "seeker-unpaid-hold-host-override, seeker-paid-hold-host-override: a Host override ends an unpaid hold and a paid one, and each Seeker is told what happened"                                                                                                      |
| seeker-payment-wins-cancel-race             | If payment confirmation wins while cancellation is in flight (N21), do not claim cancellation succeeded; refresh and show the resulting status.                                                                                                                                     | Manual check in STORY-09 design §4: confirm payment during cancellation and verify the refreshed status.                                                                                                                                                                                         |

The lifecycle’s pgTAP tests prove reservation and payment rules, including the one-active-hold rule, lapse expiry, cancellation race protection (N21), Host override outcomes (R5 and R9), and payment transitions. The journey’s Playwright tests prove what the Seeker sees across screens; they do not replace database tests.

## Choices

- **Use map and list as equal discovery and selection paths.** A Seeker can open a Space from either a map pin or a list result, and choose a unit from the seat map or accessible list (D-003). This rejects a map-only flow that blocks keyboard users.
- **Keep curated and Host custom tags distinct.** Curated tags are the only filters; custom tags are display-only (D-006).
- **Use Leaflet with OpenStreetMap tiles.** Map search follows the project map decision (D-012).
- **Label availability Host-updated, not live or real-time.** The status is Host-maintained and may be stale until refreshed (D-002).
- **Authenticate before the Space profile (D-101).** Signed-out visitors see every Verified Space on the map and list and can search by text; filters, device location and "Inspect seats" ask them to sign in, and opening a Space profile sends them to sign in and back. This replaces authenticating at the hold boundary, which put the sign-in wall after the visitor had already picked a unit, and rejects gating `/spaces` entirely. Only a signed-in Seeker may hold (FR-2.1 and lifecycle N5); D-001 defines the reserve-now model; D-008 covers one-active-hold limits.
- **Return to the profile after authentication and reselect (D-058).** Availability may change while a visitor authenticates. Login uses a safe return target; STORY-09 adds the same validated, same-site return behavior to registration using `sanitizeReturnUrl` (or exporting `toSafePath`) from `lib/validation/auth.ts` (and carrying it through the email callback if confirmation is required). This rejects carrying a selection forward as if it were still available.
- **Keep gateway detail in the payment flow.** This journey shows the handoff and return; #175 owns signatures, duplicate/late callbacks and exact failure messages (D-010, D-056).
- **Link rather than redraw reservation state transitions.** R4, R5, R8, R9, R11, N21 and payment rules remain defined by the [reservation lifecycle](reservation-lifecycle.md), preserving one source of truth (D-044, D-050).

## Delegated behavior

- **Payment confirmation:** #175 owns Stripe signatures, duplicate or late callbacks, failed-payment messaging and recovery (D-010, D-064, D-070). A browser return is not proof of payment; the webhook confirms R2.
- **Check-in:** this journey ends at the booking token. QR use, check-in and wrong-Space handling belong to #176.
- **Cancellation after payment:** a Seeker cancelling a paid Reserved hold from the dashboard follows R8 in the reservation lifecycle; the fee is forfeited. This happens after the journey endpoint.
- **Race outcomes:** if a cancel races with payment confirmation or a Host override, N21’s expected-status check decides which operation succeeds. STORY-09’s screen design names the refreshed outcome and its check.
