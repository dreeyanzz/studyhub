# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Seekers:** Students and remote workers (such as in Metro Cebu) looking for a study or co-working space and needing to hold an open seat **now**.
- **Hosts:** Space owners and staff who maintain their space profile, photos, tags, seat map, real-time occupancy, and QR check-in desk.
- **Administrators:** Platform operators who verify spaces, moderate community reviews, and oversee payments.

## Product Purpose

Worq (technical codename: StudyHub) helps Seekers discover verified study and co-working spaces on a map, see live seat availability, pick an exact unit on the Host's seat map, and pay a sandbox reservation fee to hold it immediately. Success means Seekers can reliably find and secure a specific seat before arriving, Hosts can keep occupancy accurate without manual overhead, and Administrators can maintain trust across listings and reviews.

## Positioning

Unlike general directory or room-booking sites, Worq lets Seekers choose an **exact seat/unit on the Host's live seat map** and hold it **now** with a sandbox reservation fee and QR check-in.

## Operating Context

- **Public discovery:** Landing page (`/`), host info page (`/for-hosts`), interactive map & tag search (`/spaces`), space profile with hold panel & reviews (`/spaces/[spaceId]`), and privacy policy (`/privacy`).
- **Authentication & onboarding:** Login, registration, Google OAuth, and role selection (`/login`, `/register`, `/choose-role`).
- **Role portals:** Seeker dashboard and reservations (`/seeker`, `/seeker/reservations`, `/seeker/reservations/[id]`), Host space management, seat map editor, occupancy, photos, tags, and QR check-in (`/host`, `/host/spaces/[spaceId]/*`), and Admin verification, moderation, map, and payments (`/admin`, `/admin/moderation`, `/admin/payments`, `/admin/map`).

## Capabilities and Constraints

- Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Supabase (Postgres + Auth + RLS), Leaflet + OpenStreetMap, and Stripe sandbox payments.
- Postgres Row-Level Security (RLS) is the security boundary; Server Components read and Server Actions mutate.
- Synthetic data only (`@example.test` emails, invented people).
- Preserve all existing routes, roles, and course/project terminology defined in `docs/GLOSSARY.md`.

## Brand Commitments

- **Name:** Worq (user-facing brand; StudyHub is the technical codename).
- **Mark:** Existing Worq brand mark in `components/brand/`.
- **Terminology:** Follow `docs/GLOSSARY.md` across code, UI, and documentation (e.g., Seeker, Host, Administrator, Space).

## Evidence on Hand

- Existing Next.js application in `app/` and `components/` with seeded Metro Cebu demo spaces (`scripts/seed-demo-spaces.mjs`).
- Requirements, architecture decisions, and glossary in `docs/course/StudyHub_SRS.md`, `docs/DECISIONS.md`, and `docs/GLOSSARY.md`.
- Do not fabricate customer testimonials, production usage metrics, or unverified third-party claims.

## Product Principles

1. **Seat-level certainty:** Show real, up-to-date seat availability and exact unit selection rather than vague capacity estimates.
2. **Speed to hold:** Minimize friction between finding a space on the map and locking in a seat with QR check-in.
3. **Role clarity:** Keep Seeker, Host, and Administrator workflows distinct, scannable, and predictable.
4. **Trust & verification:** Surface verified spaces, clear pricing tiers, freshness indicators, and moderated reviews.

## Accessibility & Inclusion

- Maintain route-wide accessibility verified by `@axe-core/playwright` (`e2e/`) and `eslint-plugin-jsx-a11y`.
- Support keyboard navigation, clear focus states, and sufficient color contrast across public pages, map/seat-map views, and role dashboards.
