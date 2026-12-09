# Decisions

One log of every decision that another story builds on, that is costly to reverse, or that a reasonable teammate would have chosen differently (D-044).

**Format.** Each entry says what was decided, why, what was rejected, and when to revisit it, in about 15 lines or fewer.

**Citing.** Cite entries as `D-NNN` in code comments, design docs and PRs.

**Changing a decision.** The log is append-only. Mark the old entry "Superseded by D-NNN" and add a new one; don't rewrite history.

**Open questions** are `decision-needed` issues until they are settled here.

---

## D-001 · Reserve-now, current-state holds only

**Decision:** A Seeker can hold only a unit that is open **now**. There are no future bookings and no user-set study duration.

**Why:** It avoids the "seat still occupied when my booking starts" problem. The survey showed people check availability before leaving, not days ahead.

**Rejected:** Advance bookings with time slots, which need slot inventory the host cannot keep true.

**Revisit if:** Hosts ask for scheduled bookings after the course.

## D-002 · Availability is maintained by hosts

**Decision:** Hosts set unit states. Every availability view shows "host-updated · X min ago". Only holds made in the app are system-guaranteed.

**Why:** Sensors are out of scope, and the label is honest about freshness (SRS §2.6, §3.3).

**Rejected:** Occupancy sensors (hardware and cost), and calling host-maintained data "real-time".

## D-003 · Space → Zone → Unit, snap-grid map plus list view

**Decision:**

- A Space has Zones, and a Zone has Units. A unit is a seat, a standing desk, or a whole room with a capacity.
- Hosts build a snap-grid seat map.
- Seekers pick an exact unit. An accessible list view offers the same actions (SRS §3.2.2).

**Why:** A snap grid can be built in a semester and renders the same for Seekers.

**Rejected:** A freeform canvas editor (hard to build and to make accessible), and zone-level "any seat" holds.

## D-004 · Seat states and the two timers

**Decision:** States are `available → pending_payment → reserved → occupied → available` (SRS Figure 2). Hosts may set any unit to any state for walk-ins. There is **no** Maintenance state.

Two separate timers:

- the **payment window**: `pending_payment` back to `available`
- the **wait window**: `reserved` to no-show

Their lengths are decided in STORY-09's design.

**Rejected:** A Maintenance state (not in the SRS), and one shared "hold timer" (it mixes up two rules).

## D-005 · Prepaid reservation fee, sandbox only

**Amended by D-102:** a hold on a Host's rate package pays that package's price in place of the reservation fee.

**Gateway chosen by D-070**, which picks Stripe. It superseded D-056, which picked PayMongo.

**Decision:**

- A hold is guaranteed by a reservation fee, paid through a gateway's hosted checkout in test mode (PayMongo or Stripe).
- The fee is forfeited on a no-show.
- It is sandbox-refundable if the host cannot honour the hold (FR-5.3).

**Why:** It guards against no-shows without PCI scope: card and e-wallet data never touch StudyHub.

**Rejected:** No payment at all (leaves the no-show problem), and live payments (merchant onboarding and KYC).

## D-006 · Hybrid tags

**Superseded in part by D-069**: tags belong to a Space only. There are no zone or unit tags.

**Decision:** Platform-curated tags drive the filters. Host custom tags are display-only. Both exist at space level and unit level.

**Why:** Free-text tags break filtering (FR-1.2, FR-1.3).

**Rejected:** Free-text tags only, and curated tags only.

## D-007 · Supabase Auth, RLS, and the Supabase client only

**Decision:**

- Supabase Auth handles identity.
- Postgres Row-Level Security enforces the roles `seeker`, `host` and `admin`.
- The app talks to the database only through the Supabase client.

**Why:** RLS is the security boundary. An ORM or a direct connection runs as a database role outside per-user RLS.

**Rejected:** Custom JWT and bcrypt auth, and Prisma (named in the Planning Worksheet) or any direct connection.

**Note:** SRS §3.5.2 asks for "parameterized queries or an ORM". The Supabase client's parameterized queries meet it.

## D-008 · One active hold per unit, in one transaction

**Decision:**

- A unit has at most one active hold (`pending_payment`, `reserved` or `occupied`).
- A Seeker has at most one active hold.
- Both rules are enforced in a single atomic database transaction (FR-2.5).

**Why:** It prevents double-booking under concurrency.

**Rejected:** Checks in application code, and external locks such as Redis.

**Test:** Two concurrent holds on one unit give exactly one success.

## D-009 · Reviews only after check-in

**Decision:** A review needs a completed check-in at that space, and each visit allows one review (FR-4.1).

**Why:** It makes "verified" mean something.

## D-010 · How the app reads and writes

**Superseded in part by D-060**: the QR check-in scan is a Server Action on the Host's check-in page, not a route handler.

**Decision:**

- Server Components read, and Server Actions mutate (one `actions.ts` per route segment).
- Route handlers in `app/api/` exist only for callers outside the app: the payment webhook, the QR check-in scan, scheduled jobs, and the Supabase auth callback.

**Why:** Fewer moving parts, and RLS applies either way. This is how StudyHub implements SRS §3.6.1's "RESTful JSON APIs": JSON route handlers exist where an outside system calls in.

**Rejected:** A REST endpoint for every mutation, which adds boilerplate without adding safety.

## D-011 · Vercel only

**Decision:** The app is hosted on Vercel's Hobby plan, on Adrian's account. `main` deploys to production, and pull requests get preview deployments.

**Why:** SRS §2.4. The earlier "Vercel / Cloudflare" wording is dropped.

**Consequence:** Hobby cron jobs run at most once a day, so expiry of holds and payment windows must not depend on cron.

## D-012 · OpenStreetMap and Leaflet only

**Decision:** Maps use Leaflet with OpenStreetMap tiles.

**Why:** SRS §2.5 forbids proprietary per-query map APIs.

**Rejected:** Mapbox and Google Maps.

## D-013 · Synthetic data only

**Amended by D-061** for the cloud dev project's one Administrator.

**Amended by D-091** for the production project, whose accounts use real addresses on the team Gmail account.

**Amended by D-097** for the demo catalog's real Metro Cebu study and co-working hub names and approximate locations.

**Decision:** Seed and demo data are invented, and emails use `@example.test`. The admin account is seeded locally only, never in a cloud project.

**Why:** Seed passwords are public in this repository, and no real person's data belongs in a class demo.

## D-014 · Governance of `main`

**Amended by D-093** (`e2e` becomes a required check) **and D-096** (`update` removed so any teammate can squash-merge after 1 peer approval and green CI).

**Decision:** Two rulesets protect `main`. Their exported JSON is kept in `.github/rulesets/`.

- **A, "main: PR, CI, reviews, and merge control"** (`.github/rulesets/main-pr-ci-reviews.json`):
  - A PR is required. The approval count is 1.
  - Stale approvals are dismissed, and review threads must be resolved.
  - An extra approval is required for changes GitHub cannot attribute to a user account.
  - Squash merge only.
  - Required checks: `checks`, `pr-title` and `db`.
  - Restrict updates: Collaborators cannot merge or push directly to `main`.
  - Bypass: Repository Admin (Adrian) has `bypass_mode: "always"`. This allows Adrian to land PRs without false "ref protected" blockers, bypass pending reviews/CI when verified locally or during rapid iteration, and push directly when needed, while teammates remain strictly held to the PR, 1-review, and CI requirements.
- **B, "main: core integrity"** (`.github/rulesets/main-core-integrity.json`):
  - No force-push and no branch deletion.
  - The bypass list is empty: even the Repository Admin cannot accidentally delete `main` or rewrite its history.

**Why:** CPEPE361 requires PR reviews and team governance. On a personal repository, collaborators cannot be read-only, and classic "restrict pushes" is organisation-only. By splitting rulesets into core integrity (unbypassable) and PR/review policy (bypassed only by the Project Manager), the repository guarantees history safety and holds all teammates to course compliance while giving Adrian full merge authority and superuser velocity.

**Evolution:**

- _2026-09-16:_ Ruleset A had 0 approvals while Adrian was setting up foundation before teammates onboarded (#72).
- _2026-09-18:_ Restored to 1 approval requirement once teammates onboarded. Admin bypass mode set to `always` on the PR/review policy ruleset to prevent false "Cannot update this protected ref" blocks during PR merges and permit local-CI verified direct pushes. Core integrity isolated with zero bypass.
- _2026-09-26:_ `db` added to the required checks once STORY-01 brought the first migrations (#89).

**Rejected:**

- Code-owner review, because Adrian cannot approve his own PRs.
- Convention only, because three collaborators could merge.
- A fork workflow, because there would be no shared branches.

**Revisit if:** The repository moves to a GitHub organisation.

## D-015 · Squash merges; the PR is the commit

**Decision:** Squash merge only. The PR title and body become the commit on `main` (settings `PR_TITLE` / `PR_BODY`). Every PR targets `main`, and PRs are never stacked.

**Why:** One readable commit per PR, which the `pr-title` check validates.

**Rejected:** `--no-ff` merge commits (from the first CONTRIBUTING draft). They make a noisy history, and every branch commit would need checking.

## D-016 · Plan gate: design before code

**Amended by D-096:** any teammate may merge a design PR once its named approvers (D-042, D-073) have approved it and CI is green.

**Decision:** Every story has a design doc (`docs/design/STORY-xx-*.md`) merged before its code starts. Adrian's merge is the approval. Fixes, chores and docs-only changes are exempt.

**Why:** Mistakes are cheapest to fix in a design, and the course already requires reviews.

**Rejected:** Plans that live only inside issues, which cannot be reviewed as a document.

## D-017 · Supabase environments

**Amended by D-066:** Luke writes the migrations for STORY-08 and STORY-10 too.

**Amended by D-090:** the production project is made ready for any day, in its own organization, and Adrian chooses when the app moves onto it.

**Amended by D-096:** merged migrations auto-push to `studyhub-dev` via GitHub Actions; `studyhub-prod` stays manual from Adrian's machine.

**Decision:**

- Adrian owns migrations and runs the local Docker stack.
- Teammates use one shared cloud dev project, which is migrated only from merged `main` (Adrian runs `supabase db push`). No schema edits happen in the dashboard.
- A production project is created before the Final phase.
- CI runs the pgTAP tests on a fresh local stack, in a `db` job that arrives with the first migration (STORY-01).

**Why:** Docker is heavy on laptops, and a single migration owner avoids version collisions.

## D-018 · Latest compatible versions, pinned exactly

**Decision:** Every dependency is pinned exactly, at the latest version that works with the rest of the toolchain. Right now that means:

- TypeScript stays on 5.9, because typescript-eslint accepts only versions below 6.1.
- ESLint stays on 9, because jsx-a11y rejects ESLint 10.
- Node 24 LTS.

Each upgrade is its own `build(deps)` PR.

**Rejected:** The latest of everything (it breaks lint), and Next.js 14 from the first Sprint plan.

## D-019 · Test layout

**Decision:**

- Unit tests sit next to the code: `lib/**/x.test.ts`, run with Vitest.
- Database policy tests live in `supabase/tests/` (pgTAP).
- Journeys live in `e2e/` (Playwright).
- Every table or policy change ships with negative tests.

**Rejected:** A separate `tests/unit/` folder (from the first Sprint plan).

## D-020 · One instruction file for every AI tool; AI credit

**Decision:**

- `AGENTS.md` is the only source of agent instructions. `CLAUDE.md` imports it, `.gemini/settings.json` points Gemini CLI at it, and Antigravity and Codex read it natively.
- The human who opens a PR owns and can explain every line.
- AI use is disclosed in the PR and with a `Co-Authored-By:` line.

**Why:** The Final phase verifies code authorship. And with one file there is no copy to drift from.

## D-021 · Markdown is the source; .docx is generated

**Decision:** Course documents are edited as `.md`. `npm run docs:docx` regenerates the `.docx` files with pandoc for submission.

**Rejected:** Keeping both formats by hand, because they drift.

## D-022 · Tracking

**Superseded by D-038**, which renames the second column each sprint.

**Decision:**

- A GitHub Project with exactly the course columns: Product Backlog, Sprint 1 Backlog, In Progress, Code Review, Done.
- Each story is a STORY-xx parent issue, with TSK sub-issues for its tasks.
- Estimates use points (1–10) and days.
- WIP limits: In Progress ≤ 4, Code Review ≤ 4.

Maria maintains the board; Adrian is Project Manager.

## D-023 · Branch names

**Decision:** Every branch is `feature/STORY-xx-short-desc` (course rule). Fixes go under the story they fix, and repository chores go under STORY-00.

**Rejected:** `type/desc` branches for work outside a story, which would break the course rule.

## D-024 · License (open)

**Status:** Open. There is no LICENSE file until the school's policy on course project IP has been checked. Until then, all rights are reserved by the team.

## D-025 · One reference document styles every course .docx

**Decision:** `scripts/reference.docx` holds the submission formatting — Times New Roman,
US Letter, one-inch margins — and `npm run docs:docx` passes it to pandoc for every course
document. It is the one `.docx` in the repository that is an input, so it is the one that
may be edited by hand; changing the look means editing its styles in Word and committing
it. Extends D-021.

**Why:** pandoc takes docx fonts and page size only from a reference document, and a
course submission has to look consistent across deliverables.

**Rejected:** Styling each exported file in Word (the next export overwrites it, which is
exactly what D-021 was written to prevent), and leaving Word's defaults, which gave Aptos
on whatever paper size the machine's locale picked.

**Consequence:** The `.docx` files exported before this entry were styled by the old
defaults. They change the next time anyone runs the export, so regenerate the whole set in
one PR rather than leaving a submission half-restyled.

## D-026 · Worq as application brand, StudyHub as technical codename

**Decision:** The consumer-facing application and product brand is **Worq**. The internal project, repository name (`dreeyanzz/studyhub`), package name, and academic course deliverable codename remains **StudyHub**.

**Why:** "Worq" provides a punchy, modern consumer brand suitable for both students seeking study spots and remote professionals/freelancers booking co-working spaces. Keeping "StudyHub" as the internal repository and technical codename avoids breaking git remotes for teammates, preserves CI workflow definitions, and maintains continuity with CPEPE361 course registrations and syllabus grading.

**Rejected:** A full codebase, repository, and course document rename (Option B), which would disrupt team git remotes, break external links, and create needless grading friction.

## D-027 · Sprint 1 profiles and spaces stay minimal

**`hourly_rate` rejection revisited by D-102:** Hosts may now set an Open-time hourly rate and an overtime rate, collected at the front desk.

**Last bullet amended by D-079:** a Host's edit to a Verified Space's name or location sends it back to Pending.

**Decision:**

- In Sprint 1, a profile holds a name and a phone number. A space holds a name, a description, an address, one opening and one closing time used every day, and a verification status.
- Study preferences and space tags move to STORY-08. Price arrives as the curated price-tier tag (STORY-08) and the reservation fee (STORY-09).
- A closing time earlier than the opening time means the space closes after midnight. Equal times mean it is open 24 hours.
- A Host's edit keeps a verified space verified until STORY-14 decides otherwise.

**Why:** Nothing in Sprint 1 reads preferences or tags. Storing either as free text now would clash with D-006's curated tags and need migrating later. The Midterm checks create, read, update and delete, which these fields already give. Until STORY-14 there is no Administrator screen, so sending an edited space back to pending would hide it with no way to approve it again.

**Rejected:** A `study_preferences` array and an `amenities` array in Sprint 1; an `hourly_rate` column (a reservation fee is not a rate, D-005); hours as free text; different hours for each weekday.

**Revisit:** STORY-08 for tags and preferences, and STORY-14 for re-verifying edited spaces.

## D-028 · Shared test accounts on the cloud dev project

**Amended by D-061:** the cloud dev project has one Administrator account.

**Amended by D-091** for the production project: real addresses, signed up through `/register`.

**Decision:**

- The cloud dev project has the seed's invented Seeker and Host accounts: `host@`, `host2@` and `seeker@example.test`. It never has the Administrator (D-013).
- Adrian registers them with `npm run db:accounts` as soon as the migrations are pushed, not after STORY-03. The script signs up through Supabase Auth, the same path `/register` uses, so the sign-up trigger gives each account its role. It is safe to re-run, and it checks every account's role and password.
- Their password is `CLOUD_DEV_ACCOUNT_PASSWORD`, never the seed's. Adrian sends it privately inside `.env.local`, with the keys (D-029).
- No spaces are seeded there. Hosts create them through STORY-05.

**Why:** Teammates need known accounts to log in and test as soon as their pages exist, without waiting for `/register`. Signing up tests the real trigger instead of going around it. The seed password is public, because the repository is (D-013), so a cloud account with it is open to anyone who learns the project's address.

**Rejected:** Running `seed.sql` on the cloud project (it holds the Administrator and the public password); waiting for STORY-03's `/register` (it blocks login testing for days); creating users in the Supabase dashboard (no role in the metadata, so every account would become a Seeker); reusing the seed password.

**Revisit:** When the production project is created (D-017). Its demo accounts follow the same rules.

## D-029 · Who holds which Supabase key

**Amended by D-061:** `npm run db:accounts` is the first thing to use the secret key.

**Amended by D-065:** every teammate's `.env.local` holds the cloud dev project's secret key too.

**Amended by D-090:** only Adrian holds the production project's database password, keys and secret key, in a Supabase organization of its own.

**Decision:**

- Every teammate's `.env.local` holds the cloud dev project's URL, its publishable key and `CLOUD_DEV_ACCOUNT_PASSWORD` (D-028). Adrian sends it privately: never in the group chat, an issue or a PR.
- The secret key stays with Adrian. Nothing uses it yet (STORY-01 design §0). The first design that needs it for an `app/api` route handler names who else holds it.

**Why:** Least privilege. The publishable key is safe to hand out, because Row-Level Security limits what it can do. The secret key bypasses RLS: every extra copy is one more place it can leak from, and a leak means rotating it for everyone.

**Rejected:** One identical `.env.local` for all four of us, with the secret key in it.

**Revisit:** The first design that needs `lib/supabase/admin.ts`.

## D-030 · Board automation

**Decision:** The project board (D-022) runs four built-in workflows: sub-issues are added automatically; anything added starts in Product Backlog; a pull request that closes an issue moves it to Code Review; closing an issue moves it to Done. Only issues are cards, never pull requests. "Pull request merged" and "Auto-close issue" stay off. The [board guide](guides/board-guide.md#automation) lists them.

**Why:** Cards should follow the work without anyone remembering to move them. On 26 Sep every workflow except the sub-issue one was found off, because the columns they set no longer existed. STORY-01 and its four tasks were closed but still sat in Sprint 1 Backlog and Code Review. One card per task keeps the five course columns readable.

**Rejected:** Moving every card by hand (it went stale within a day); pull requests as cards too (each task would appear twice); "Auto-close issue" (dragging a card to Done would close an issue whose pull request hasn't merged).

**Revisit:** If the course asks to see pull requests on the board.

## D-031 · One set of design tokens, light mode only

**Decision:**

- Every color, font and corner radius comes from the design tokens in `app/globals.css`. Components use token classes such as `bg-primary`, never raw hex values or a palette of their own.
- Sprint 1 ships light mode only. There is no theme switch, and the unused neutral `.dark` block is removed.
- The shadcn/ui controls are at least 48×48 px (SRS §3.2.2). Their smaller generated sizes are removed, so no story can pick one.

**Why:** Contrast is checked once per token pair, in STORY-02's design, and every page inherits the result. A second theme would double those checks, and no requirement asks for one.

**Rejected:** Colors chosen per page (contrast fixes drift apart); dark mode in Sprint 1; shadcn's default 24–36 px control sizes.

**Revisit if:** A story needs dark mode. It adds a `.dark` block whose pairs pass the same checks.

## D-032 · Administrator portal access

**Superseded by D-099**, which keeps every role, the Administrator included, in its own portal.

**Decision:** The `admin` role may open every portal: `/admin`, `/seeker` and `/host`. Seekers may open only `/seeker`, and Hosts only `/host`.

**Why:** Administrators verify spaces and moderate reviews and listings (SRS §3.1.5, FR-5.1, FR-5.2), which means seeing what Seekers and Hosts see. This settles the Sprint 1 brief's question and matches what STORY-06's tests assume.

**Rejected:** Restricting Administrators to `/admin`, which would leave them auditing the other portals through separate test accounts.

**Revisit:** If role impersonation or a separate auditor view is introduced.

## D-033 · Illustrative examples on the public landing page

**Decision:** Allow a photo hero, Host promotion, an explanatory panel and four clearly illustrative, noninteractive example cards as a follow-up to the original STORY-02 shell. Label examples "illustrative spaces, not live listings". No card links, buttons or tab stops; no search-like controls, seat counts, "open now" or availability states. Calls to action target `/register`, `/login` or `#how-it-works`. D-002 remains unchanged: examples never represent live inventory.

Use free-license Unsplash or Pexels photography with no identifiable people. Verify and record each photo's source page URL, photographer and license in the STORY-02 design; commit sensibly compressed assets rather than hotlinking. Text uses `rem` and must reflow with enlargement.

**Why:** Faith's Public reference communicates the visual direction without pretending later discovery features exist. Adrian accepted option A in [PR #117](https://github.com/dreeyanzz/studyhub/pull/117#issuecomment-5866841931). This decision documents that direction for review; it does not mark the follow-up implemented.

**Timing:** Merge the canonical design revision first, then create its estimated task. Build from fresh `main` after #116 and only once Adrian confirms Sprint 1 Musts (STORY-03, 04 and 05) are safe, or early Sprint 2.

**Rejected:** Filtering invented examples, clickable example inventory, implied availability, hotlinked/unattributed stock, and displacing Sprint 1 Musts to ship this Should.

**Revisit:** When real discovery lands in STORY-08; any real search controls follow that story's approved design.

## D-034 · AI agents review, and approve only on their human's instruction

**Decision:**

- An AI agent may review any pull request. Its review follows the agent review standard in [the reviewing guide](guides/reviewing-and-merging.md#ai-agents).
- It submits that review as an approval only when its human explicitly tells it to, for that pull request, after reading the review. The required checks must be green and nothing blocking may remain. Otherwise it submits the review as a comment, or as a request for changes.
- It never approves a pull request it opened, and it never merges.
- Every agent review ends with a line naming the tool and the human who authorized it. An approval counts as that human's review: they own it, as they own the code they merge (D-014).
- `.claude/settings.json` no longer blocks `gh pr review`. Merging stays blocked.

**Why:** Waiting for reviews held up Sprint 1's critical path: #115, #118 and #119 merged without one. The agents already read the design, run the checks and test the pages, so they can write the review. Tying each approval to a named person's instruction keeps CPEPE361's peer review and the Final phase's authorship check honest.

**Rejected:** Agents approving whenever they find nothing blocking, which would give approvals with no person behind them. Reviews only, with a person still clicking Approve, which adds a manual step once that person has read the review.

**Revisit if:** The course forbids AI-submitted approvals, or an agent's approval lets a real defect through.

## D-035 · AI agents keep the project board current on their human's instruction

**Decision:**

- When its human asks, an AI agent may update any card on the project board (D-022), not only its own human's. It may move a card between columns and set its points, estimate, MoSCoW and sprint. The [board guide](guides/board-guide.md#commands-for-agents) has the commands.
- When it moves another person's card to a new column, it leaves a one-line comment on that issue saying what moved and why, so the owner isn't surprised.
- Done stays automatic (D-030): an agent never moves an open issue to Done. Closing the issue does that, and agents still close issues only when asked, and then only as "not planned".
- The WIP limits and Maria's weekly check still apply.

**Why:** Cards lag behind the work whenever their owner is busy. On 30 Sep, TSK-04.4 had a pushed branch while its card sat in Sprint 1 Backlog, and STORY-06 sat in Sprint 1 Backlog with its design PR in review. Adrian's agent found both while reporting status but couldn't fix them. The board is what the course screenshots.

**Rejected:** Keeping "never move another person's cards" (the board goes stale, and fixing it falls to clicking by hand); agents moving cards without being asked (surprise moves on other people's work); agents dragging cards to Done (it would show unmerged work as finished, which D-030's automation exists to prevent).

**Revisit if:** A card an agent moved misstates someone's work, or the course asks that only a card's owner moves it.

## D-036 · Sprint 2 builds every Must Have

**Dates moved by D-045**, which ends Sprint 2 on Tuesday 1 December.

**Amended by D-066:** Luke writes the database half of STORY-08 and STORY-10, which this decision rejected.

**Decision:**

- Sprint 2 (Saturday 10 to Friday 23 October) holds every Must Have story, 55 points: STORY-07, STORY-08, STORY-09, STORY-10, STORY-11, STORY-12 and STORY-15 (D-037).
- STORY-09 (holds and sandbox payments) and STORY-10 (QR check-in and release) move in from Sprint 3. Adrian builds all of STORY-09, alongside STORY-07.
- As in Sprint 1, Adrian, the database owner, writes every migration, policy and pgTAP test, including the database half of STORY-08, STORY-10 and STORY-15.
- There is no cut line. If the critical path (STORY-07, then STORY-09, then STORY-10) slips, the Sprint 2 review decides what carries over.
- Sprint 3 keeps the Should Haves (STORY-13, STORY-14), any carry-over, and the preparation for Week 12.

**Why:** Adrian wants most of the application's core features in place at the Prefinal. The SRS measures the product by one journey, from finding a venue to holding a seat (SRS §3.2.1), and the drafts finished it only in Sprint 3. Sprint 1 delivered 44 points, five days early.

**Rejected:** The Sprint 2 draft's scope, discovery and the seat map only (34 points; no Seeker could hold a seat at the Prefinal); the booking journey without check-in (about 47 points); a cut line moving STORY-10 to Sprint 3 if STORY-09's hold wasn't merged by Monday 19 October; splitting STORY-09 between Adrian and Luke; Luke writing STORY-08's and STORY-10's migrations himself.

**Revisit:** At the Sprint 2 review, against what actually merged.

## D-037 · An Administrator makes a Space public

**Second bullet replaced by D-053**: a function changes `spaces.status`, not a policy and a grant.

**Amended by D-079:** a Host's resubmission, or an edit to a Verified Space's name or location, makes it Pending. Only an Administrator makes a Space Verified or Rejected.

**Decision:**

- A new Space stays Pending until an Administrator approves it on `/admin`; a rejected Space stays hidden (FR-5.1). This is STORY-15 (#166), in Sprint 2: James builds the page and its actions, and Adrian adds the policy.
- Only an Administrator may change `spaces.status`, through a policy and a grant for that column alone. Hosts and Seekers are never granted it (STORY-01).
- Rejection reasons, and sending an edited Space back to Pending (D-027), wait for STORY-14 or later.

**Why:** Search (STORY-08) shows only Verified Spaces, and the verification queue was planned for Sprint 3 (STORY-14). Without an approval step, a Host's new Space could never go public during the Prefinal demo.

**Rejected:** Seeding Verified Spaces for the demo (a new Space would never go public, so FR-5.1 would only be faked); keeping verification in STORY-14 and letting that story span two sprints.

**Revisit:** STORY-14's design, for rejection reasons and re-verification.

## D-038 · Tracking

Supersedes D-022, which named the second column "Sprint 1 Backlog" for good.

**Decision:**

- A GitHub Project with the course's five columns: Product Backlog, Sprint N Backlog, In Progress, Code Review, Done.
- The second column is renamed when each sprint starts: "Sprint 2 Backlog" now, then "Sprint 3 Backlog", as the [board guide](guides/board-guide.md) already says.
- Each story is a STORY-xx parent issue, with TSK sub-issues for its tasks.
- Estimates use points (1–10) and days.
- WIP limits: In Progress ≤ 4, Code Review ≤ 4.

Maria maintains the board; Adrian is Project Manager.

**Why:** The course screenshots the board each sprint, and its second column should name the sprint it shows. The board guide said to rename it while D-022 still named it "Sprint 1 Backlog", and the Sprint 2 draft asked which one wins (its §8.2).

**Rejected:** A permanent "Sprint Backlog" column (a screenshot wouldn't say which sprint it shows); a new column for each sprint (the course allows exactly five).

**Revisit if:** The course names the columns for Sprint 2 or 3 itself.

## D-039 · The seat map is a 6-column grid per zone

**Withdrawn by D-043**, with STORY-07's design. A new design may propose it again.

**Proposed again as D-062**, by STORY-07's new design (D-044).

**Decision:**

- Each zone of a Space's seat map is a band 6 cells wide, with as many rows as it needs. A seat or a standing desk takes one cell, and a whole room takes 2 or 3 cells in one row. Cells may stay empty, for aisles and gaps.
- The database rejects two units on overlapping cells, with an exclusion constraint, whatever the app checks first.
- Each change in the builder (adding, editing, moving or removing a unit, or changing a zone) saves at once through its own Server Action (D-010). There is no draft and no "Save layout" button.

**Why:** Six cells of 48 px fit a 360 px screen without scrolling sideways (SRS §3.2.2), and the bands match SRS Figure 3. One grid shape lets Hosts and Seekers share one renderer, so a saved map renders the same for both (FR-3.1). Saving each change keeps the grid and the list view on the same actions, and a closed tab loses nothing.

**Rejected:** Units in order with no positions (simplest, but no gaps, aisles or real layout); one floor-plan grid for the whole Space, with zones as areas on it (the most work, and a phone can't show it without zooming or scrolling sideways); editing a draft and saving the whole map at once (one large save, and the list view would need the same draft).

**Revisit if:** Hosts need rows wider than 6 cells, or rooms that span rows.

## D-040 · Venue photos are public

**Withdrawn by D-043**, with STORY-07's design. A new design may propose it again.

**Proposed again as D-063**, by STORY-07's new design (D-044).

**Decision:**

- Venue photos live in a public Supabase Storage bucket, `space-photos`, at `<space_id>/<file name>`. Each is at most 5 MB, and JPEG, PNG or WebP.
- Only the Host who owns the Space may upload, replace or delete its photos. Listing them follows the Space's own visibility (STORY-01).
- Deleting a Space removes its photos first: `deleteSpace` empties the Space's folder through the Storage API, then deletes the row. Once the row is gone, no policy matches those photos, and the bucket is public.

**Why:** Photos are for everyone who can see the Space (FR-1.3), and plain URLs keep STORY-11's gallery simple.

**Rejected:** A private bucket with short-lived signed URLs: tighter, but more work for STORY-11, and it protects little, because the photos become public once the Space is Verified.

**Accepted risk:** Anyone who has the exact URL of a Pending or Rejected Space's photo can open it. Nothing publishes those URLs.

**Revisit if:** A photo ever needs to stay private, such as a document for verification.

## D-041 · The Host-updated time counts only the Host's own changes

**Withdrawn by D-043**, with STORY-07's design. A new design may propose it again.

**Proposed again as D-051**, by the reservation lifecycle flow (D-044).

**Decision:**

- `units.state_updated_at` is when the Host last set or confirmed a unit's state. It is set when the Host adds the unit, and by every state change the Host makes: STORY-12's one-tap change, walk-ins included, and the check-ins and check-outs a Host records (STORY-10).
- Changes made by the system or by a Seeker leave it alone: a hold starting or lapsing (STORY-09), and a no-show or closing-time release (STORY-10).
- No trigger sets it. The database functions that let a Host change a state set it themselves.

**Why:** "Host-updated · X min ago" (D-002) tells a Seeker how long ago the Host last vouched for the map, and the Sprint 2 Definition of Done says it shows when a Host last updated it. If a lapsed hold moved the time, a seat the Host last checked at 9:00 would read "Host-updated · 2 min ago" at 11:12. A trigger can't tell the two kinds of change apart, because a lapsed hold can be released inside the Host's own request (expiry runs on read and on write, D-011).

**Rejected:** A trigger that stamps every state change (the label would overstate freshness); a trigger that stamps only when the caller is the Space's Host (wrong whenever a release runs in the Host's own request); a second timestamp for changes of any kind (nothing reads it yet).

**Revisit if:** A surface needs the time of the last change of any kind.

## D-042 · Maria owns the user experience

**Amended by D-073 and D-074:** in Sprint 3, the feature stories' design docs don't wait for Maria's approval, and Maria's and James's built UI wins over older docs on what users see.

**Fourth bullet amended by D-082:** GitHub no longer asks for Maria's review automatically. Her approval is still required where this entry says.

**Decision:**

- Maria decides the user experience of every story: what users see, do and are told. That covers screens and the order of steps, wording, empty, loading and error states, accessibility, the design system, and journeys that cross stories, such as a Seeker going from search to a hold.
- What the system allows, stores and enforces stays with the owner of the rule: Adrian for data and money, Luke for security. Where the two meet, both approve, and the design doc or D-entry names both. For example, Maria proposes how long a Seeker has to pay, and Adrian confirms how long a held unit can stay unavailable to everyone else. If they disagree, Adrian decides as Project Manager.
- A design doc for a story with screens needs Maria's approving review of the user's steps (§1) and the UI (§3) before Adrian merges it, unless Maria wrote it. STORY-07's design was approved before this entry, so Maria reviews its builder before that task starts; its tables don't wait.
- GitHub asks for Maria's review on design docs and on code pull requests that change UI files (`.github/CODEOWNERS`), but Maria's approval is required only on designs with screens. Everyone still builds and owns their own pages.

**Why:** Maria leads the design system (STORY-02, D-031) and set the landing page's direction (D-033). Every Sprint 2 story has screens, and one owner keeps them consistent. It also evens out Sprint 2, where Maria has 8 points and Adrian 25. Rules stay with their owners, so nobody has to defend a choice outside their own area in the Final phase.

**Rejected:** Each story's owner deciding its own screens (four people, four styles); Maria deciding everything a user meets, rules included (Row-Level Security and the payment check meet users too, and neither is UX); Maria's approval on every code pull request (the build would queue behind one reviewer); a UX review after the build (changes cost more by then).

**Revisit if:** Maria's reviews start to hold up the critical path.

## D-043 · Sprint 2's story designs start again

**Decision:**

- Sprint 2's story work starts again from its plan. STORY-07's design (#169) is withdrawn, so no Sprint 2 story has an approved design, and each one goes through its design doc again (D-016).
- D-039, D-040 and D-041 are withdrawn with it. A new design may propose any of them again.
- What set up Sprint 2 stays: its plan and brief, D-036, D-037, D-038 and D-042. So do the Sprint 1 bug fixes merged during Sprint 2 (#164, #165).
- D-042's note on STORY-07's earlier design no longer applies: the new design gets Maria's review like every other.

**Why:** The flows that cross stories, such as a reservation from its hold to its check-in, were not decided before the stories were designed, and Sprint 2's designs depend on each other. STORY-07's design had already fixed choices that belong to the stories it feeds: D-041 decided what moves the Host-updated time before STORY-11 or STORY-12 had a design.

**Rejected:** Keeping STORY-07's design and designing the other stories around it (its choices would bind stories designed later); deleting the withdrawn entries (this log is append-only).

## D-044 · Shared flows are decided before the story designs that use them

**Decision:**

- A flow that crosses stories gets its own doc in `docs/flows/`, drawn in Mermaid, and it is merged before any story design that uses it is written. This extends D-016. The design links the flow in its §1 and draws only its own part. It never re-decides a shared flow: changing one is a pull request to the flow doc. A flow's branch and pull request use STORY-00, because it serves several stories (D-023).
- A flow crosses stories when two or more stories build or read it. It gets its own doc only if, as well, two or more stories change the same state (such as the seat state), one person's steps run through two or more stories, a caller from outside the app takes part (D-010), or a timer changes a state (D-004, D-011). Any other flow stays in its story's design, and a story that only reads what another story builds waits for that story's design.
- Who draws a flow follows D-042: Maria draws journeys, Adrian draws flows about data and money, and Luke draws flows about security. The owners of the other areas a flow touches approve it, and Adrian settles a disagreement as Project Manager. The [flows index](flows/README.md) names each flow, who draws and approves it, what it waits for, which story designs wait for it, and its status. Changing any of those is a pull request to the index, not a new entry here.
- The diagram follows the question: usually a state diagram, a sequence diagram or a swimlane, but any kind that answers the question better may be used, in a flow or in the part a story design draws itself.
- Every diagram names its tests. Each arrow of a state diagram names what makes it, such as a database function, and the pgTAP test that proves it. Everything else a diagram shows names its test or its manual check.
- A choice made in a flow or a design also gets its own entry in this log when another story builds on it, when it is costly to reverse once data exists, or when a reasonable teammate would have chosen differently.

**Why:** Three stories change the seat state (STORY-09, STORY-10 and STORY-12), a fourth shows it (STORY-11), and a fifth creates the units (STORY-07). Designed one story at a time, the first design decided for the others, as D-041 did for the Host-updated time (D-043). A shared flow decided once, before the designs, gives every story the same answer and one place to change it. Each flow is drawn by the owner of what it decides (D-042). A test named for every arrow makes the diagram the checklist the build is reviewed against, so the code can't drift from it unnoticed. "A decision between real alternatives" fits almost any choice; the three tests say which ones this log needs.

**Rejected:** Deciding a shared flow in the first story design that touches it (what D-043 undid); one design doc for all of Sprint 2 (seven stories behind one review); Adrian drawing every flow (D-042 gives the journeys to Maria and security to Luke); a doc for every flow (most flows belong to one story, and its design already draws them); diagrams as images, like `docs/course/diagrams/` (a pull request can't show what changed in one); writing a story design alongside a flow it uses, on assumptions about that flow (how STORY-07's design got ahead of the stories it feeds).

**Consequence:** D-004 and the Sprint 2 plan (§8) leave several questions to STORY-09's design, such as the lengths of the two timers, the fee and the gateway. Where another story builds on an answer, the flow that covers it settles it, and STORY-09's design links it. The plan stays as baselined (D-043).

**Revisit if:** A merged flow keeps changing while its stories are built, or most flows turn out to serve one story.

## D-045 · Sprint 2 ends on Tuesday 1 December

**Superseded by D-072**, which ends Sprint 2 on Monday 16 November.

**Decision:**

- Sprint 2 runs from Saturday 10 October to Tuesday 1 December 2026, and its review and the Prefinal demo are on its last day. This moves only D-036's end date: Sprint 2 still holds every Must Have, 55 points.
- Sprint 3 starts after Sprint 2 ends. Its dates are set when it is planned, at the Sprint 2 review.
- The Sprint 2 plan stays as baselined (D-043). The Sprint 2 brief and the board's Sprint field change to match this entry.

**Why:** D-043 restarted every Sprint 2 story design on 20 October, and D-044 puts the shared flows before them, so no Sprint 2 story had a design by 23 October. A later deadline keeps D-036's scope, so the Prefinal demo still shows the whole booking journey.

**Rejected:** Keeping 23 October and carrying every unfinished story over to Sprint 3, as D-036 allows when the critical path slips (the Prefinal demo would show none of the booking journey); a smaller Sprint 2 (D-036 rejected the smaller drafts).

**Revisit if:** The critical path can't be merged by 1 December.

## D-046 · A unit's seat state is worked out, never stored

**Decision:**

- A unit's seat state (D-004) is worked out each time it is read: the status of its active hold if it has one, or else the state its Host last set. No column stores it.
- A unit stores only its Host-set state, `units.host_state` (Available, Reserved or Occupied, never Pending Payment), and the Host-updated time (D-051).
- A reservation's status is `pending_payment`, `reserved` or `occupied` while it is a hold, and `expired`, `no_show`, `completed` or `cancelled` once it ends. A payment's status is one of the SRS's four: `pending`, `paid`, `forfeited` or `refunded` (SRS §3.8). An unpaid hold that ends leaves its payment `pending`.
- The [reservation lifecycle](flows/reservation-lifecycle.md) draws every move between them.

**Why:** A hold lives only in `reservations`, so a unit and its hold can never disagree. Holds never write the unit's row, which keeps the Host-updated time honest (D-051). The SRS outranks a flow, so the payment keeps the SRS's statuses.

**Rejected:** A `units.state` column that every function keeps in step with `reservations` (two copies of one fact, and reads would still need the lapse rule); a fifth payment status, `expired`, for an unpaid hold (not in the SRS, and no money moved).

**Revisit if:** Working the seat state out on every read becomes too slow.

## D-047 · Lapses are recorded first, by every database function

**Decision:**

- No scheduled job ends a hold (D-011). Every database function that reads or changes holds first records the lapses on the units it touches: a lapsed payment window ends a hold `expired`, a lapsed wait window ends it `no_show` with the fee forfeited, and closing time ends visits and resets Host-set states (D-048).
- So nothing reads a hold, a payment or a seat state straight from the tables. Seekers, Hosts and the app read them through these functions, and `anon` and `authenticated` get no grant on `reservations` or `payments`.
- Every function that changes a hold locks rows in one order: units, then reservations, then payments. The lapse step looks for lapses without a lock, and locks only the units it has something to record on, in id order, checking again once they are locked. A read with nothing to record takes no lock.
- The [reservation lifecycle](flows/reservation-lifecycle.md#who-may-call-each-function) states who may call each function. Supabase grants new functions to `anon` and `authenticated` by default, so each one revokes that first. Every `security definer` function sets an empty `search_path`.

**Why:** The rule lives in one function, and the stored records are up to date whenever anyone looks. The lapse is written inside the database, so app code still only reads in Server Components (D-010). Locking only what it records keeps reads from queuing behind holds, so nobody can stall a Space by reading it in a loop.

**Rejected:** Working lapses out in every reader and recording them at the next write (every reader would have to apply the rule itself); a sweep by Vercel cron (at most once a day, D-011); a sweep by Supabase Cron alone (it runs inside Postgres, so D-011's limit doesn't apply, but a read between two sweeps would still show a lapsed hold).

**Revisit if:** Sprint 3's payment records (FR-5.3) need lapses recorded on Spaces nobody has opened. A Supabase Cron sweep that calls the same function is then the backstop.

## D-048 · Closing time ends every visit and Host-set state

**Decision:**

- A Space's hours (D-027) are read in Asia/Manila time, UTC+8. A Space has no time zone of its own.
- When a Space's closing time passes, each visit there ends `completed`, and each unit its Host set to Reserved or Occupied returns to Available without moving the Host-updated time (D-051).
- A Seeker can hold a unit only while its Space is open, and only if the payment window and the chosen wait window both end by the next closing time. So no hold is pending or reserved at closing time.
- A Host can't change a Space's hours in a way that would end an active hold early or cut it short. The database refuses, as it refuses deleting a held unit (D-052), so the rule above still holds after a change of hours.
- A Space open 24 hours has no closing time. A visit there ends at check-out or at the Host's tap, and a Host-set state lasts until the Host changes it.

**Why:** FR-2.4 returns units to Available at closing, so they don't sit Occupied overnight (STORY-10). Worq's Spaces are in the Philippines, as STORY-05 already assumed when it showed times in `Asia/Manila`. Without the refusal, a shorter day could close on a Seeker who has paid and is on the way.

**Rejected:** A time zone column on each Space (no Space needs one); cutting a wait window short at closing (the Seeker would pay for a wait they don't get); a maximum visit length in 24-hour Spaces (Hosts are the source of truth for releasing seats, SRS §3.1.3); letting a change of hours count only from the next day (a Host closing early today would still show as open); ending the holds a change of hours cuts into (new moves, and a paid Seeker would lose their seat).

**Revisit if:** A Space outside UTC+8 joins, or forgotten visits pile up in 24-hour Spaces.

## D-049 · What a hold covers and costs

**Amended by D-102:** a hold on a paid rate package pays the package price, not the fee.

**Decision:**

- A hold covers one unit, and a whole room is one unit: one Seeker, one hold and one fee. A room's capacity is shown, not enforced (FR-2.1; §8 of the Sprint 2 plan left this open).
- The payment window and the reservation fee are one value each for the whole system, kept in the database. A hold copies the fee onto its payment, so changing the fee never rewrites a record.
- Each Space has a maximum wait window, set by its Host within system limits. The Seeker picks a wait window up to it, and it starts when the payment is confirmed (D-004).
- STORY-09's design sets the payment window, the limits and the fee: Maria proposes them, and Adrian confirms (D-042).

**Why:** FR-2.1 treats a room as one unit and asks for host-allowed bounds on the wait window. A fixed fee needs no pricing form in Sprint 2, and a copied fee keeps paid records true.

**Rejected:** One hold per person, up to a room's capacity (it breaks D-008's one active hold per unit); a fee each Host sets (a pricing form for a sandbox fee); a payment window each Host sets (it protects every Seeker from abandoned checkouts, not one Host's Space).

**Revisit if:** Hosts ask to price rooms differently from seats.

## D-050 · Ending a hold early

**Decision:**

- A Host may set the state of a unit with an active hold after the app warns them (FR-3.2). The database ends the hold only when the call names the hold the Host saw, its reservation and its status, and refuses if either has changed. The hold ends `cancelled`, or `completed` if the Seeker had checked in. A paid fee stays `paid` until an Administrator refunds it (FR-5.3, STORY-14).
- A Seeker may cancel their own hold, naming the status they saw. Before paying, it ends `cancelled` and costs nothing. After paying, it ends `cancelled` and the fee is forfeited, as for a no-show, but the unit is released at once.
- A Seeker who has checked in checks out from their dashboard, or the Host's tap ends the visit.

**Why:** FR-3.2 lets a Host set any unit, and D-005 refunds a fee when the Host can't honour the hold. Without a cancel, a Seeker who leaves the checkout keeps their one hold (D-008) until the payment window lapses. Forfeiting a paid cancel matches D-005's no-show rule, so a paid hold can't be dropped for free. Naming what the person saw means a payment confirmed at the same moment can't turn a free cancel into a forfeit, and a stale screen can't cancel a hold that was paid, or end a visit that began, after the Host looked.

**Rejected:** Blocking a Host's tap on a held unit (FR-3.2 says any unit, with a warning); a yes-or-no `override` flag (it acts on whatever the hold has become by then); refunding a Seeker who cancels after paying (holding seats "just in case" would cost nothing); refunding at once when a Host overrides (gateway refunds arrive with STORY-14).

**Accepted risk:** Hold cycling. A Seeker can hold, cancel for free and hold again, all day, and throwaway accounts could keep a whole Space in Pending Payment. In sandbox even paying costs nothing, so no fee rule would stop it during the course.

**Revisit:** STORY-14's design, which could refund a Host's override at once; and hold cycling, if real payments come in, or a test or the demo shows it happening.

## D-051 · The Host-updated time counts only the Host's own taps

Proposes D-041 again, which D-043 withdrew, now from the reservation lifecycle (D-044).

**Decision:**

- `units.host_updated_at` is the time behind "Host-updated · X min ago" (D-002). It is set when the Host adds a unit (STORY-07), and by every tap that sets a unit's state (STORY-12), walk-ins and overrides included, even one that keeps the state.
- Nothing else moves it: holds, payments, lapses, cancels, check-ins, check-outs, closing time, or the Host editing a unit's label, type or place on the grid.
- No trigger sets it. The function behind the tap does.

**Why:** The label tells a Seeker how long ago the Host last vouched for the states they set by hand. The app's own holds are guaranteed (D-002) and need no freshness label. If a lapsed hold moved the time, a seat the Host last checked at 9:00 would read "Host-updated · 2 min ago" at 11:12. A plain `updated_at`, the glossary's earlier name, would also move when a Host renames a unit.

**Rejected:** A trigger that stamps every state change (it overstates freshness); counting check-ins (a check-in proves the app's hold, not the Host's map); a generic `updated_at`.

**Revisit if:** A screen needs the time of the last change of any kind.

## D-052 · A held unit can't be deleted or changed, and a visit outlives its unit

**Decision:**

- The database refuses to delete a unit with an active hold, or a zone or a Space that has one, after recording lapses (D-047). The Host ends the hold first, with an override (D-050).
- It also refuses to change a held unit's label, type, capacity or place on the grid.
- Both refusals are `before` row triggers: on `units` for deleting and changing, which runs once the unit's row is locked; and on `zones` and `spaces` for deleting, which lock their units in id order before checking. So a hold that is committing at the same moment either blocks the delete or change, or waits for it.
- An ended reservation outlives its unit: its unit link is cleared, and it keeps its Space, so a visit still allows its review (D-009). A visit is a reservation with a check-in, and each allows one review.
- Deleting a Space deletes its ended reservations and their payments.

**Why:** Deleting a held unit would delete a paid record, and send a Seeker to a seat that no longer exists. Changing it would send them to a different seat from the one they held. A review needs the visit and its Space, not the unit.

**Rejected:** Deleting active holds along with their unit (it loses paid records); a check in a policy, or on the zone row alone (it can miss a hold that is committing); allowing edits and always showing the current label (the Seeker held it for what it was); archiving units instead of deleting them (every read would have to skip archived units); keeping a deleted Space's payments (nothing reads them before STORY-14).

**Revisit:** STORY-14's design, if payment records must outlive their Space.

## D-053 · A Space's status changes only through `set_space_status`

Replaces D-037's second bullet. D-037's other bullets stand.

**Amended by D-084:** a Host's resubmission (`public.resubmit_space`) and a trigger for a name or location edit also change `spaces.status`, each only to Pending.

**Decision:**

- `public.set_space_status`, a `security definer` function that STORY-15 adds, is the only way to change `spaces.status`. It refuses anyone who isn't an Administrator with `42501`, and makes only the moves the [Space verification flow](flows/space-verification.md) draws (D-054).
- No role is granted `spaces.status`, Administrators included, so a direct write still fails with `42501` (STORY-01).
- `authenticated` may run the function, and `anon` may not. STORY-15's Server Actions call it (D-010).
- The function also takes the `updated_at` the Administrator saw, and refuses if the Space has changed since. So an approval covers the version they read, though the Host may still edit it afterwards (D-027).

**Why:** A grant goes to a database role, and Seekers, Hosts and Administrators are all `authenticated`. So D-037's grant on the column would reach Hosts too, and the Hosts' own update policy would then let a Host verify their own Space. An Administrator's policy can't take that back, because Postgres lets an update through when any one policy allows it. A function checks the person's role (`private.has_role`), as the reservation lifecycle's functions do for holds (D-047).

**Rejected:** D-037's policy and grant (above); the grant plus an Administrator's update policy and a trigger that refuses everyone else (three pieces, and the policy would also let Administrators edit every Host's details); a database role for Administrators, set in their sign-in token by an auth hook (the most moving parts, and every policy would need checking against the new role); deciding whatever the Space holds when the click arrives (a Host's edit made during the review would be approved unseen).

**Revisit if:** Administrators need to edit a Space's details (FR-5.2, STORY-14).

## D-054 · In Sprint 2, an Administrator decides only Pending Spaces

**Amended by D-079** for Sprint 3: rejection reasons, resubmitting, a second review after a name or location edit, and taking a Space down.

**Amended by D-084 and D-085:** a taken-down Space has a status of its own, an Administrator can undo a decision, and a take-down cancels the holds whose visit hasn't started.

**Decision:**

- A Space is in the verification queue from the moment it's created (D-037), with or without units. An Administrator approves it, which makes it Verified, or rejects it, which makes it Rejected (STORY-15).
- In Sprint 2 the decision is final: a Verified or Rejected Space never moves again. Its Host can still delete it (STORY-05), unless it has an active hold (D-052).
- STORY-14's design may add taking a Verified Space down, a second review of a Rejected one, rejection reasons, and sending an edited Space back to Pending (D-027, D-037), each by a pull request to the Space verification flow. Taking a Space down must also say what happens to its active holds.

**Why:** These are the two moves STORY-15's acceptance criteria name. FR-5.1 asks a person to judge a Space, so approval needs no checklist, and an approved Space with no units has nothing to hold. While no Space leaves Verified, every Space with a hold is Verified, because a hold needs one. So verification never has to end a hold.

**Rejected:** approving only a Space that has a unit (a rule in place of the Administrator's judgment); a `draft` status the Host submits from (a fourth status the SRS doesn't have); an Administrator taking a Verified Space down while it has no active hold, or reversing a rejection (an undo, but a bigger `/admin` in Sprint 2); the Host asking for a second review (it breaks D-037's "only an Administrator", and without a reason the Host doesn't know what to fix); taking a Space down at any time and cancelling its holds (a new move for the reservation lifecycle).

**Accepted risk:** A decision made by mistake can't be undone in Sprint 2. A Space rejected by mistake can only be deleted and created again, which loses its seat map.

**Revisit:** STORY-14's design.

## D-055 · Only a Verified Space is public, and a hidden one reads as not found

**Decision:**

- Only its Host and Administrators can read a Pending or Rejected Space (STORY-01). Seekers, other Hosts and signed-out visitors get zero rows, for the Space and, through the reservation lifecycle, for its units.
- Search (STORY-08) filters `status = 'verified'` itself, because RLS also returns a Host's own Pending Spaces to them, and every Space to an Administrator.
- A link to a hidden Space gets the same not-found page as a Space that doesn't exist (STORY-11), so nobody else learns that it exists.

**Why:** FR-5.1 keeps an unverified venue out of public search. With RLS alone, an Administrator's map would show the whole verification queue. A "not public yet" page could only come from a function that admits the Space exists, to anyone with its link.

**Rejected:** Search relying on RLS alone; a "not public yet" page for hidden Spaces.

**Revisit if:** A Seeker with a hold needs to see a Space that has left Verified, once STORY-14 lets one leave it.

## D-056 · The sandbox gateway is PayMongo

**Superseded by D-070**, which picks Stripe.

**Decision:**

- Reservation fees are paid through PayMongo's hosted checkout (Checkout Sessions), in test mode, as D-005 requires. Card and e-wallet details never reach Worq.
- A payment counts once PayMongo's `checkout_session.payment.paid` webhook event reaches the route in `app/api/` (D-010). The sandbox payment confirmation flow (#175) draws how, including the signature check.
- A PayMongo checkout stays open until it is paid or expired. PayMongo expires one on request, but has no setting that ends it when the payment window lapses, so a payment can arrive after its hold has lapsed (P2 in the [reservation lifecycle](flows/reservation-lifecycle.md)). The sandbox payment confirmation flow settles what follows.

**Why:** PayMongo is a Philippine gateway with a test mode, and its hosted checkout keeps card data away from Worq (D-005). Stripe doesn't appear to be generally open to businesses registered in the Philippines, though sources disagree. The Sprint 2 brief asked for the gateway first, because its account and test keys take time, and the payment confirmation flow needs its webhook and how its checkout ends.

**Rejected:** Stripe (by most accounts not open to Philippine businesses); leaving the choice to STORY-09's design (the payment confirmation flow, drawn before it, needs the gateway).

**Revisit if:** PayMongo's test mode can't do what the payment confirmation flow or STORY-09 needs.

## D-057 · The Space's Host sees which reservation holds each unit

**Decision:**

- `public.unit_states` also returns each held unit's `reservation_id` to the Space's Host, and `null` to everyone else and for a unit with no hold. STORY-09 adds it along with holds, and STORY-12's occupancy view reads it ([reservation lifecycle](flows/reservation-lifecycle.md#reading-a-state)).
- The Host's view shows a unit with a `reservation_id` as a Seeker's hold, warns before a tap on it (FR-3.2), and passes `set_unit_state` that `reservation_id` and the seat state it saw (D-050).
- Nobody else gets it, and nobody gets the Seeker or the booking token behind a hold (N18, N25).

**Why:** A tap that ends a hold must name it (D-050), and the Host's view had no way to: `unit_states` returned states and times only, and no grant lets the app read `reservations` (D-047). A seat state of Reserved or Occupied also reads the same whether a Seeker's hold or the Host's own tap set it, so the view couldn't tell when to warn. A reservation's id says nothing about its Seeker, and the Host already sees the hold's state.

**Rejected:** a separate function that lists a Space's holds for its Host (a second read of the same rows, with its own lapse step and grant); naming the hold by its status alone (a hold that ends and a new one with the same status, between the Host's look and their tap, would be overridden unseen, which is why D-050 rejected a yes-or-no flag); returning the `reservation_id` to everyone (nobody else needs it).

**Revisit if:** An Administrator needs to act on holds (STORY-14).

## D-058 · Re-select a unit after authentication

**Decision:**

- After sign-in or registration from a hold prompt, return the Seeker to the Space profile through a validated, same-site return target. Discard the pre-authentication unit selection, reread availability, and require the Seeker to choose an Available unit again. Authentication does not create a hold.
- STORY-09 carries the safe Space-profile return target through both sign-in and registration. If the unit is no longer Available, show its current state and do not create a hold.

**Why:** Availability can change while someone authenticates. Returning to the profile makes the fresh availability check and new selection explicit.

**Rejected:** Returning directly to the previously selected unit after revalidation. It carries pre-authentication state forward and can imply that the earlier selection still holds.

**Revisit if:** Usability testing shows that reselection causes substantial abandonment, or the authentication flow changes.

## D-059 · Booking token format and QR encoding

**Decision:**

- When a sandbox payment is confirmed (R2), the reservation receives an unguessable 12-character uppercase booking token stored in `reservations.booking_token` (FR-2.3).
- The token uses Douglas Crockford's uppercase base32 alphabet (`0123456789ABCDEFGHJKMNPQRSTVWXYZ`), omitting `I`, `L`, and `O` (to prevent confusion with digits `1` and `0`) and `U` (to prevent accidental obscenity). Input normalization (`lib/check-in`) maps lowercase to uppercase, strips whitespace and hyphens, maps `O`/`o` to `0`, and `I`/`i`/`L`/`l` to `1`.
- Length is 12 characters, providing exactly 60 bits of cryptographic entropy ($32^{12} = 2^{60}$). The database enforces uniqueness with a `UNIQUE` index on `reservations(booking_token)`.
- The Seeker dashboard (`/seeker`) displays the token grouped as `ABCD-EFGH-JKMN` directly under an SVG QR code.
- The QR code encodes only the raw 12-character token string. It does not encode URLs, query parameters, `space_id`, or Seeker personal data.
- The [check-in flow](flows/check-in.md) draws the full sequence.

**Why:** Exactly 60 bits of entropy eliminates brute-force guessing while keeping manual typing and oral communication clear and error-tolerant. Eliminating URLs and `space_id` from the QR code keeps tokens out of browser history and query string server logs, and ensures cross-Space verification always validates against the scanning Host's actual location.

**Rejected:** Mixed-case alphabets (difficult to read or speak aloud); raw UUIDs (too long for manual entry); encoding URLs or `space_id` in the QR code payload.

**Revisit if:** Physical scanner hardware integrations require barcodes or alternate encodings.

## D-060 · Space-scoped check-in and mutation safety

**Decision:**

- Check-in requires both the booking token and the Host's `space_id` (`public.check_in(p_token, p_space_id)`). The `space_id` is determined by the Host's portal context (`/host/spaces/[spaceId]/check-in`), never by the Seeker's QR code.
- Check-in mutations execute exclusively via Next.js Server Actions using HTTP POST with CSRF origin checks (`actions.ts`, D-010).
- The function verifies that the caller is the authenticated Host of `p_space_id`, locks the unit row then the reservation row, and checks that the reservation's unit belongs to `p_space_id`.
- If a Seeker presents a token at another Space, the check-in fails with SQLSTATE `P0001` hint `wrong_space`, leaving the Seeker's reservation untouched in its `reserved` state.

**Why:** Eliminates CSRF vulnerabilities from GET-based check-in links and ensures multi-space Hosts or mistaken Seekers are alerted to wrong-location arrivals without losing reservations or forfeiting fees.

**Rejected:** Performing state changes on HTTP GET; global unscoped check-in; taking `space_id` from the Seeker's QR code.

**Revisit if:** Standalone hardware kiosks without browser sessions require an API check-in endpoint.

## D-061 · An Administrator on the cloud dev project

Amends D-013 and D-028 for the cloud dev project only, and ends D-029's "Nothing uses it yet".

**Amended by D-065:** every teammate holds this account's password and the secret key.

**Amended by D-091:** the production project's Administrator is planned, a real address promoted with `npm run db:promote-admin`.

**Decision:**

- The cloud dev project has one Administrator account: `admin@example.test`, registered and promoted by `npm run db:accounts`. The production project still has no Administrator until planned (D-028).
- The account signs up through Supabase Auth as a Seeker (`role: 'seeker'`, `full_name: 'Alma Reyes'`), the same path the other test accounts use, and is then promoted to `admin` in `public.profiles` using `SUPABASE_SECRET_KEY`.
- The account's password is `CLOUD_DEV_ADMIN_PASSWORD` from `.env.local`, separate from `CLOUD_DEV_ACCOUNT_PASSWORD` and the seed password. Adrian holds it and gives it privately only to whoever tests `/admin` (such as James for STORY-15).
- `scripts/register-cloud-accounts.mjs` runs on Adrian's machine only, so `SUPABASE_SECRET_KEY` remains on Adrian's machine (D-029).

**Why:** James builds `/admin` and its Approve and Reject actions (STORY-15, D-053) against the cloud dev project (D-017). Without an Administrator account there, the page cannot be opened or verified, preventing Spaces from reaching `verified` status for search (STORY-08) and profile/holds (STORY-11, STORY-09) on the shared dev project and blocking the Prefinal demo (D-045). Signing up as a Seeker and promoting via the secret key respects the sign-up trigger's refusal of `admin` (STORY-01) without exposing the secret key to teammates.

**Rejected:** Testing `/admin` exclusively on the local Docker stack (prevents team verification on the shared dev project and blocks V2/V3 in the Prefinal demo); promoting via a migration (would run on every database including production, and account data does not belong in migrations); sharing `SUPABASE_SECRET_KEY` with teammates (violates D-029 least privilege); reusing `CLOUD_DEV_ACCOUNT_PASSWORD` for the Administrator (anyone with the shared test password could verify or reject Spaces).

**Revisit:** When production deployment accounts and verification procedures are decided before the Final phase.

## D-062 · The seat map is a 6-column grid per zone

Proposes D-039 again, which D-043 withdrew, now that the flows STORY-07 uses are merged (D-044).

**Decision:**

- Each zone of a Space's seat map is a band 6 cells wide, with as many rows as it needs. A seat or a standing desk takes one cell, and a whole room takes 2 or 3 cells in one row. Cells may stay empty, for aisles and gaps.
- The database rejects two units on overlapping cells, with an exclusion constraint, whatever the app checks first.
- Each change in the builder (adding, editing, moving or removing a unit, or changing a zone) saves at once through its own Server Action (D-010). There is no draft and no "Save layout" button.

**Why:** Six cells of 48 px fit a 360 px screen without scrolling sideways (SRS §3.2.2), and the bands match SRS Figure 3. One grid shape lets Hosts and Seekers share one renderer, so a saved map renders the same for both (FR-3.1). Saving each change keeps the grid and the list view on the same actions, and a closed tab loses nothing. The reservation lifecycle and the Host setup journey leave the layout to this story, so D-043's reason for withdrawing it no longer applies.

**Rejected:** Units in order with no positions (simplest, but no gaps, aisles or real layout); one floor-plan grid for the whole Space, with zones as areas on it (the most work, and a phone can't show it without zooming or scrolling sideways); editing a draft and saving the whole map at once (one large save, and the list view would need the same draft).

**Revisit if:** Hosts need rows wider than 6 cells, or rooms that span rows.

## D-063 · Venue photos are public

Proposes D-040 again, which D-043 withdrew, now that the flows STORY-07 uses are merged (D-044).

**Amended by D-092:** whatever deletes a Space, or its owner's account, empties its photo folder first.

**Decision:**

- Venue photos live in a public Supabase Storage bucket, `space-photos`, at `<space_id>/<file name>`. Each is at most 5 MB, and JPEG, PNG or WebP.
- Only the Host who owns the Space may upload, replace or delete its photos. Listing them follows the Space's own visibility (STORY-01).
- Deleting a Space removes its photos first: `deleteSpace` empties the Space's folder through the Storage API, then deletes the row. Once the row is gone, no policy matches those photos, and the bucket is public. From STORY-09, it first checks for an active hold, because the database refuses that delete (D-052), and the photos would already be gone.

**Why:** Photos are for everyone who can see the Space (FR-1.3), and plain URLs keep STORY-11's gallery simple.

**Rejected:** A private bucket with short-lived signed URLs: tighter, but more work for STORY-11, and it protects little, because the photos become public once the Space is Verified.

**Accepted risk:** Anyone who has the exact URL of a Pending or Rejected Space's photo can open it. Nothing publishes those URLs.

**Revisit if:** A photo ever needs to stay private, such as a document for verification.

## D-064 · A payment after its hold ended is recorded, and the hold stays ended

**Decision:**

- When PayMongo confirms a payment for a hold that has already ended `expired` or `cancelled`, `confirm_payment` records the payment as `paid` and leaves the reservation as it is (P2 in the [reservation lifecycle](flows/reservation-lifecycle.md)). The Seeker gets no unit and no booking token.
- The Seeker's return page says the payment was recorded and that an Administrator can refund it. STORY-14's design adds the refund (P1, FR-5.3). Until then, the record stays `paid`.
- Only a `pending` payment moves. A repeated message never changes a payment that is `paid`, `forfeited` or `refunded`.
- The [sandbox payment confirmation flow](flows/sandbox-payment-confirmation.md) draws how.

**Why:** A PayMongo checkout stays open after its hold lapses, so a slow payer is a normal path, and D-056 left what follows to this flow. By then someone else may hold the unit (N3), or the Seeker may hold another (D-008), so the old hold can't safely come back. Refunds arrive only with STORY-14, in Sprint 3, so this has to work without one, and a `paid` payment on an ended hold is how STORY-14 finds them.

**Rejected:** Bringing the hold back when nobody else has taken the unit (it breaks N11, and the outcome would depend on luck); moving the Seeker to another open unit (they didn't choose it); a refund inside the webhook (gateway refunds arrive with STORY-14); a new payment status for late payments (D-046 keeps the SRS's four).

**Revisit:** STORY-14's design, and if real payments come in.

## D-065 · Every teammate holds the cloud dev project's keys

Amends D-029 and D-061, for the cloud dev project only.

**Amended by D-096:** any teammate may squash-merge pull requests after 1 peer approval and CI, and `studyhub-dev` migrations auto-push on merge to `main`.

**Decision:**

- Every teammate's `.env.local` holds what Adrian's does: the cloud dev project's URL and publishable key, `CLOUD_DEV_ACCOUNT_PASSWORD`, `CLOUD_DEV_ADMIN_PASSWORD` and `SUPABASE_SECRET_KEY`. Adrian sends it privately, never in the group chat, an issue or a PR.
- In the project's Supabase organization, Luke is an Administrator, and Maria and James are Developers. A Developer can read the keys and run SQL, but can't generate a new JWT secret, change Auth settings, reset the database password, or pause or delete the project.
- That organization holds only Worq's projects, because on the Free plan a role covers every project in it.
- Nothing else moves. Adrian stays the database owner and runs `supabase db push` and `npm run db:accounts` (D-017), and only Adrian merges (D-014). Schema changes still go through migrations, never the dashboard. The secret key still never reaches client code or `NEXT_PUBLIC_`, and agents still never write to a shared database.
- The production project's keys are decided when it is created, before the Final phase (D-017). Creating it in this organization gives these roles on it too, so that is decided first.

**Why:** We are four students on a project that D-013 keeps to invented data, so the cost of a leak is small: rebuilt test data and a rotated key. With one person holding everything, the other three wait on Adrian to look something up in the dashboard or to try something as the Administrator. Luke is an Administrator because Luke owns auth and security (D-042) and only an Administrator can change Auth settings, and so that someone besides Adrian can restore a paused project or replace a leaked key. Maria and James need to see the keys and the data, not to change the project.

**Rejected:** Giving each person only what their story needs, as D-029 and D-061 did (least privilege, but it makes Adrian a bottleneck for little protection on this project); every teammate as an Administrator (any of them could delete the project or reset its database password by accident, and Maria's and James's work needs neither); the Read-Only role for Maria and James (it needs the paid Team plan); sharing merge rights as well (a merge can need `supabase db push` right after it, and one merger keeps the D-entries in order, D-014); moving the repository to a GitHub organization so that several people can be its admins (GitHub allows one owner on a personal repository, and the move isn't worth it for a class project).

**Accepted risk:** The secret key bypasses Row-Level Security and now sits on four laptops, where four people's AI tools could read it. Anyone holding it can read or change everything on the project, every account on it included. If it is committed or posted, Adrian or Luke rotates it in the dashboard, and Adrian sends everyone a new `.env.local`. A Developer can also change the schema with SQL in the dashboard, and only the rule against it stops them.

**Revisit:** Before the Final phase, when the production project is created, or as soon as real people's data could reach the cloud dev project.

## D-066 · Luke writes the database half of STORY-08 and STORY-10

Amends D-017 and D-036, which rejected this.

**Extended by D-094:** Luke writes STORY-16's database half too.

**Amended by D-096:** CI checks migration timestamp order and immutability automatically, and `studyhub-dev` migrations auto-push on merge to `main`.

**Decision:**

- Luke writes the migrations, policies, pgTAP tests and database functions for STORY-08 (its tag tables) and STORY-10 (check-in, check-out and release), on a local stack, from those stories' merged designs (D-016).
- Adrian stays the database owner: Adrian writes every other database change, reviews and merges Luke's migrations, and runs `supabase db push` right after merging (D-014, D-017). Maria and James still name what they need in their designs.
- With two writers, a migration's pull request merges only if its timestamp is later than every migration on `main`, and any function it replaces starts from its latest definition on `main`. `docs/DEVELOPMENT.md` has the steps.
- STORY-10's functions still wait for STORY-09's reservations, because they extend `public.unit_states` and `private.record_lapses`, which STORY-09 changes first (the reservation lifecycle flow).
- The Sprint 2 plan stays as baselined (D-043). The Sprint 2 brief changes to match this entry.

**Why:** The brief had STORY-08's filters and STORY-10's check-in waiting for Adrian's SQL while Adrian also builds STORY-07 and STORY-09, the start of the critical path. Luke owns security (D-042) and already drafts `public.check_in` in the check-in flow. The Final phase checks authorship, so a story's owner should be able to explain its SQL. D-036 gave no reason for its rejection, and D-017's reason for a single owner, version collisions, is what the two checks above are for.

**Rejected:** Keeping every database change with Adrian (D-036), which leaves the wait above; every teammate writing migrations (more writers and more collisions, when Maria's and James's stories need little SQL); Luke running `supabase db push` (merging and pushing are one step, and only Adrian merges).

**Revisit if:** Two migrations collide on `main` or on the cloud dev project. Otherwise, at the Sprint 2 review.

## D-067 · A hold's payment window, fee and wait windows

**Amended by D-102:** the ₱50 fee is now what a hold pays only when it has no paid package.

**Decision:**

- The payment window is 10 minutes, and the reservation fee is ₱50.00, kept as 5000 centavos. Each is one value in `private.reservation_settings`, and a hold copies the fee onto its payment (D-049).
- A wait window is 15 to 120 minutes, in 15-minute steps. Each Space's Host sets a maximum within those limits, 60 minutes until they change it. A Seeker picks a wait window up to that maximum that ends, with the payment window, before closing time (D-048).
- Changing any of these is a migration. [STORY-09's design](design/STORY-09-reserve-now-holds.md) keeps them.

**Why:** Ten minutes is enough for a test checkout by card or e-wallet, and an abandoned hold blocks a unit for no longer than that. ₱50 is a believable small fee, and well above the smallest amounts PayMongo charges. Two hours lets a Host keep a seat for a Seeker who crosses the city, and 15-minute steps keep the list of choices short.

**Rejected:** A 5-minute payment window (a Seeker who stops at the e-wallet step pays late, P2); a 15-minute one (an abandoned hold blocks a unit for longer); a ₱20 fee (it may sit at PayMongo's minimum) and a ₱100 one; wait windows up to 30 or 60 minutes (too short for a long commute); any number of minutes instead of steps (a long list for no gain).

**Revisit if:** A test or the demo shows Seekers running out of time to pay, or Hosts ask for longer wait windows.

## D-068 · Holding a unit and paying for it are two steps

**Decision:**

- "Hold this unit" makes the hold (R1) and opens the hold page, `/seeker/reservations/[id]`. It shows the fee, when the payment window ends and the chosen wait window, with "Continue to payment" and "Cancel hold".
- "Continue to payment" makes the PayMongo checkout, or reuses the one the hold already has (W2).
- These are the calls the [sandbox payment confirmation flow](flows/sandbox-payment-confirmation.md) draws in its §1.1, split across two taps. No move or branch changes.

**Why:** The [Seeker journey](flows/seeker-journey.md) puts a Pending Payment screen between the hold and the checkout (S28 to S31), so a Seeker sees how long they have and can cancel before they leave Worq. A Seeker who closes the checkout tab also has a page to come back to.

**Rejected:** One tap straight to PayMongo, as the payment confirmation flow's sequence draws it (the Seeker never sees the payment window in Worq, and the journey's cancel step disappears).

**Revisit if:** Maria's walk-throughs show the extra tap costs Seekers more than it helps them.

## D-069 · Tags belong to a Space, not to single units

Supersedes D-006's "Both exist at space level and unit level". The rest of D-006 stands: curated tags drive the filters, and custom tags are display-only.

**Decision:**

- Curated and custom tags belong to a Space. There are no zone or unit tags.
- A unit is described by its own data: its type (seat, standing desk or room), a room's capacity, and the zone it sits in. The unit-type filter reads the type (FR-1.2).
- The SRS says the same from version 2.1: §3.1.1, Figure 1 and the Tag entity in §5.

**Why:** Sprint 2 built Space tags only (STORY-08's `space_curated_tags` and `space_custom_tags`), and its plan made zone and unit tags a Could Have. No requirement needs them: FR-1.2's unit or room type filter reads `units.unit_type`, and FR-1.3 asks for a Space's tags. Unit tags would need new tables with RLS tests, a tag panel for each unit, new filter rules and changes to the profile, a story of roughly 5 to 8 points in a full Sprint 3 (#292).

**Rejected:** Building unit tags in Sprint 3 (the cost above, for detail a Host can already give in a custom tag or the description). Zone tags (about half that cost, and D-006 and the SRS would still change).

**Revisit if:** Hosts or Seekers ask to tag or filter single seats, for example by an outlet at the seat, after the course.

## D-070 · The sandbox gateway is Stripe

**Amended by D-102:** the Checkout Session's one line item is the copied payment amount, which is a package's price when the hold has one.

**Supersedes D-056**, which picked PayMongo.

**Decision:**

- Reservation fees are paid through Stripe Checkout, a hosted Checkout Session in a Stripe sandbox, as D-005 requires: one line item for the copied fee in `php` (5000 centavos, D-067), and Adaptive Pricing off, so the Seeker always sees ₱50.00. The sandbox's Dashboard settings choose the payment methods (card, Link and Apple Pay by default). Card details never reach Worq.
- A payment counts once a `checkout.session.completed` event with `payment_status` `paid` reaches the route in `app/api/` (D-010), signed in its `Stripe-Signature` header. A delayed method, if the settings ever offer one, completes unpaid and is paid in a later `checkout.session.async_payment_succeeded`, which counts the same way. The [sandbox payment confirmation flow](flows/sandbox-payment-confirmation.md) draws how. The gateway reference (FR-2.3) is the session's PaymentIntent, `pi_…`.
- A Stripe checkout can't expire sooner than 30 minutes after it is made, which is longer than the payment window, so a payment can still arrive after its hold has lapsed (P2, D-064). Worq asks for 31 minutes, the minimum plus a minute for clock drift, and expires a checkout on request when it loses a race or its hold ends.
- Worq calls Stripe's API with `fetch` and checks the signature itself, as the flow's §3.1 draws it. Every call sends `Stripe-Version: 2026-10-28.endive`, the sandbox's default API version on 2026-11-14, and the Dashboard's webhook endpoint uses the same version. `stripe listen` renders events at the sandbox's default, so the default stays on it too. A new version changes this entry, the code and the endpoint together. The keys are `STRIPE_SECRET_KEY` (only `sk_test_` or `rk_test_`, D-005) and `STRIPE_WEBHOOK_SECRET`. Locally, `stripe listen` forwards real sandbox events to the dev server.
- D-064, D-067 and D-068 name PayMongo. They hold for Stripe unchanged.

**Why:** PayMongo's account setup takes too long to have test keys in time for the demo. A Stripe sandbox needs no business activation, so D-056's reason against Stripe, that it isn't open to Philippine businesses, doesn't arise while Worq stays in test mode (D-005). On 2026-11-14 the team's US sandbox made and expired a ₱50.00 checkout in pesos, and took a test card payment through to a Reserved unit on the local stack. And the Stripe CLI can forward webhooks to a local server, which PayMongo couldn't.

**Rejected:** Keeping PayMongo (no test keys in time); the `stripe` npm package (a new dependency, and it throws one error type for a bad signature and an old timestamp, which the flow answers differently, W3 and W4); Stripe's thin events (they carry only ids, so the route would fetch the session before `confirm_payment`); naming the payment methods in each checkout with `allowed_payment_method_types` (the Dashboard settings already give card, Link and Apple Pay, and `payment_method_types` is gone since `2026-09-30.endive`); leaving the API version unpinned (upgrading the sandbox's default would change what the route receives).

**Revisit if:** Worq takes real payments (a live Stripe account needs a business in a country Stripe supports), or the sandbox can't do what STORY-09 needs.

## D-071 · Check-in keeps a strict deadline, with no grace period

**Decision:** `public.check_in` and the lapse step treat a wait window as over the moment the database clock passes `wait_window_ends_at` (N10). A check-in that arrives even a second later finds the hold a no-show, with its fee forfeited (R7). There is no grace period after the deadline. This settles #199.

**Why:** It is what the approved [check-in flow](flows/check-in.md) and the [reservation lifecycle](flows/reservation-lifecycle.md) draw, and STORY-10 built and tested it (`10-check-in-release.sql`, C2 and N10). The Seeker picks their own wait window, from 15 minutes up to the Space's longest, and sees it count down, so the margin is theirs to choose. A grace period would need a migration and new pgTAP tests the day before the Sprint 2 review (D-072).

**Rejected:** A grace period of 30 to 60 seconds after `wait_window_ends_at`. It moves the deadline the Seeker sees, and a unit would stay held after its countdown said it was released.

**Revisit if:** Seekers miss check-in by seconds in practice, for example at the Sprint 3 demo.

## D-072 · Sprint 2 ends on Monday 16 November

**Supersedes D-045**, which ended Sprint 2 on Tuesday 1 December.

**Decision:**

- Sprint 2 runs from Saturday 10 October to Monday 16 November 2026. Its review and the Prefinal deadline are on its last day.
- Sprint 2's scope doesn't change: every Must Have, 55 points (D-036). All seven Sprint 2 stories were merged by 15 November, and STORY-10's close-out finishes the last one.
- Sprint 3 starts after Sprint 2 ends. Its dates are set when it is planned, at the Sprint 2 review.
- The Sprint 2 plan stays as baselined (D-043). The Sprint 2 brief, the board guide and the board's Sprint field change to match this entry.

**Why:** The course's Prefinal deadline is Monday 16 November, earlier than the 1 December D-045 planned for.

**Rejected:** Keeping 1 December in the docs (it would no longer match the course); cutting scope (nothing needs cutting, because every Sprint 2 story is merged).

**Revisit if:** The course moves the Prefinal deadline again.

## D-073 · Sprint 3's feature screens get their UI review after they're built

**Amended by D-082:** GitHub no longer asks for Maria's review on UI files.

**Decision:**

- In Sprint 3, Adrian and Luke build STORY-13, STORY-14, STORY-16 and STORY-20 end to end, screens included (D-075).
- Their design docs merge without Maria's approval of the user's steps and the UI, an exception to D-042's third point. GitHub still asks for Maria's review on UI files (`.github/CODEOWNERS`), but it isn't required.
- Maria and James review those screens once they're built, and restyle what doesn't fit, in STORY-17.

**Why:** Sprint 3 reworks the UI anyway, so a review of each feature's screens before the build would review screens that are about to change. Adrian and Luke can build without waiting for Maria and James's audit.

**Rejected:** Maria approving each feature design's screens first, as D-042 says (D-042's own reason, that changes cost more after the build, is accepted here as a cost); Maria and James building the feature screens, as tasks inside those stories (Adrian and Luke own their stories end to end).

**Revisit if:** Restyling the feature screens can't finish before the last merge on 5 December.

## D-074 · Maria's and James's built UI wins on what users see

**Decision:**

- Once Maria or James merge a change to a screen, that screen as built is the reference for what users see there: layout, look, wording, and the order of steps on the screen. It wins over any older flow or design doc on those points.
- It stays below the course brief, the SRS and this log. The SRS still binds the UI (WCAG 2.1 AA and 48 × 48 px controls, SRS §3.2.2), and changing a UI decision, such as D-031's light mode only, takes a new entry here. What the system allows and stores stays with the docs and its owners (D-042).
- Older design docs aren't rewritten to match. Each one with screens carries one note at its top, and [the docs map](README.md#which-document-wins) says so. STORY-17's design doc is the written record of the new look.
- After Maria or James restyle a screen, a pull request by anyone else that changes its look needs Maria's or James's approval. Changes to its behaviour or data don't.

**Why:** Today's UI was mostly generated, and Maria and James are reworking it in Sprint 3. Rewriting every older doc to match each restyle (AGENTS.md rule 7) would cost more than the restyle.

**Rejected:** Ranking the built UI above the SRS (the SRS is graded); each UI pull request updating the older docs it makes stale; leaving the docs above the code, so that every restyle reads as a bug against an older design.

**Revisit if:** A disagreement about what a screen should show can't be settled from the built screen.

## D-075 · Sprint 3: scope, dates, owners and the cut order

**Cut order amended by D-083:** the confirmation email is never cut.

**Owners amended by D-094:** Adrian builds STORY-13 and STORY-14 end to end, and Luke builds STORY-16 end to end.

**Decision:**

- Sprint 3 runs from Tuesday 17 November to Sunday 6 December 2026. The last merge is Saturday 5 December, and the Final is Monday 7 December. There are no other date targets.
- Its stories: STORY-17 (UI/UX refresh), STORY-13 (reviews), STORY-14 (moderation, payment records and refunds), STORY-16 (reservation history, Hold again and the confirmation email), STORY-20 (verification follow-ups, split out of STORY-14) and STORY-19 (hardening). STORY-18 is kept for a second UI/UX story if the audit splits STORY-17.
- The work splits by layer. Maria and James own the UI/UX. Adrian builds `supabase/`, `app/api/`, the Stripe refund, the email, the production project and CI, draws both flows and writes the feature designs. Luke builds `lib/data/`, `lib/validation/`, Server Actions, pages, components and their tests, writes each feature design's screens section, and approves Adrian's pull requests (D-014).
- A UI change is a **fix**, which makes a screen match its merged design and goes under the story that built it with no design doc (D-016), or a **design change**, which goes into STORY-17.
- If time runs short, work is cut from the bottom of this order: UI/UX fixes; UI/UX design changes; reviews and moderation; history and Hold again; refunds; rejection reasons, resubmitting and the second review; taking a Space down; the email. The production project is never cut (D-017).

**Why:** Sprint 2 left the Should Haves and nothing else, and the team wanted Sprint 3 to be about the UI. Adrian chose the backend layer, so each feature story has a backend and an app owner.

**Rejected:** a separate hardening week (the Final is on 7 December); owners by story, each person building whole stories; dropping the email (the draft's condition, no new cost, still holds with D-078); weekly date targets.

**Revisit if:** The Final moves, or the cut order is reached.

## D-076 · Reviews: what they hold, who can post one, and who sees them

**Amended by D-087:** the noise rating is labelled and stored as Quietness, where 5 is very quiet.

**Decision:**

- A Seeker can review a reservation once it has a check-in, during the visit or any time after, with no deadline. Each reservation allows one review (D-009).
- A review holds four required ratings from 1 to 5, for noise, Wi-Fi reliability, cleanliness and comfort (FR-4.1), and an optional comment of up to 500 characters. The overall rating is the average of the four.
- Its author can edit it, which shows "edited", or delete it. A review an Administrator hid or removed can't be edited back into view.
- Reviews are public: a signed-out visitor reads them. The averages appear on the Space profile and the Space card. Search isn't sorted or filtered by rating in Sprint 3.
- A reviewer is shown by first name and last initial, with "Checked-in visit".

**Why:** The check-in already proves the Seeker was there, so waiting for the visit to end adds nothing. The four ratings are the SRS's own.

**Rejected:** only after the visit is completed; a review deadline; a separate overall rating, or only an overall rating; reviews that can't be edited; full names, or anonymous reviews.

**Revisit if:** Reviews written during a visit turn out to be unreliable.

## D-077 · Hold again opens the Space profile with the same unit picked

**Decision:** From a past reservation, Hold again opens its Space's profile with the same unit picked in the hold panel, if that unit is Available now. Otherwise it shows the seat map and says why: the unit is taken, the Space is closed or no longer listed, or the unit was removed. It never holds anything by itself, and never for later (D-001).

**Why:** The Seeker still sees today's state and fee before holding, and the hold goes through STORY-09's checks like any other.

**Rejected:** one tap re-holding the same unit and going straight to payment (a hold the Seeker didn't check); a plain link to the profile.

**Revisit if:** Seekers mostly want a different unit at the same Space.

## D-078 · The hold confirmation email goes through Resend's free tier

**Superseded by D-089:** the email goes through a team Gmail account over SMTP.

**Decision:**

- When a payment confirms a hold, Worq emails the Seeker once, sent from `app/api/` through Resend's free tier, with no domain of our own. The key lives only in environment variables.
- Without a verified domain, Resend delivers only to its account owner's address. So the account, and the demo Seeker who receives the email, use one mailbox made for the team's demo, never a teammate's personal address. This amends D-013 for that one account, as D-061 did for the Administrator.
- Local tests and CI never call Resend. STORY-16's design says how they check the email instead.

**Why:** It costs nothing and shows the email working at the Final.

**Rejected:** buying a domain so anyone receives the email (a cost); Gmail SMTP with an app password (a personal account's secret in Vercel); an in-app notice instead of an email.

**Revisit if:** The team buys a domain.

## D-079 · Rejection reasons, resubmitting, and the edits that need a new approval

**Amends D-027, D-037 and D-054.**

**Amended by D-083:** the email is never cut, so taking a Space down is now the first thing cut.

**Amended by D-084 to D-086:** the Space verification flow's change (#340) settles what this entry left to it. A taken-down Space is `taken_down`, a take-down cancels holds whose visit hasn't started, and Administrators get a list of changes and a live notice.

**Decision:**

- Rejecting a Space needs a reason, and its Host sees it.
- The Host can edit a Rejected Space and resubmit it, which returns it to Pending for a second review.
- A Host's edit to a Verified Space's name or location sends it back to Pending. It leaves search until an Administrator approves it again, the Host is warned before saving, the queue marks it "Edited", and holds already made there keep running. Other edits, such as hours, tags, photos, the seat map and occupancy, leave its status as it is.
- An Administrator can take a Verified Space down. It is the last thing cut before the email (D-075).
- A Host's edit or resubmission can make a Space Pending, never Verified or Rejected: only an Administrator decides (D-037).
- The Space verification flow changes first (D-044, #340). It says what status a taken-down Space has, and how a Space with holds leaves Verified, which D-054's invariant didn't allow.

**Why:** A reason is useless if the Host can't fix the Space and resubmit it. A name or location makes it a different place, while Hosts change hours, tags and seat maps all the time.

**Rejected:** every edit needing a new approval (a Space would leave the map whenever its hours change); name, location and photos (reported content is what moderation is for); keeping a rejection final (D-054's accepted risk).

**Revisit if:** Hosts change what a Space is through edits this rule doesn't cover.

## D-080 · How reviews are moderated

**Decision:**

- A review's status is `visible`, `hidden` or `removed`. A report is a separate record, with who filed it, why (spam, offensive, not about this Space, other, plus an optional note), and which version of the review it was about. A review stays visible while it is reported.
- A signed-in user who isn't the author may report each version of a review once. An edit makes a new version, so earlier reporters can report the new text, and only the author can make a review reportable again. Users never see versions, only "edited".
- Nothing hides a review automatically. From `/admin`, an Administrator hides, removes or dismisses a reported review, and restores or removes a hidden one. Hiding can be undone; removing can't. Each of these closes the review's open reports, and acts only on the version the Administrator saw.
- Only Administrators read reports, besides each reporter's own. Authors and reporters are told nothing beyond a label on the review: no reason, no notification.
- History has two layers: each review and report records who acted last and when, and a moderation log keeps every action in order. `/admin` lists Reported, Hidden and Removed reviews; Removed is read-only.

**Why:** Several people can report one review, and an Administrator needs to say "this one is fine". A report count that hides reviews is easy to game with a class-sized group of users.

**Rejected:** "reported" as a review status; one report per user, ever (an edit could turn a dismissed review offensive); reports keeping a copy of the text; editing closing reports; hiding after a number of reports; hide and remove meaning the same; a single history layer.

**Revisit if:** Reviews need reasons sent to their authors.

## D-081 · When a review can be posted, edited or deleted, and who sees it

**Decision:**

- A Seeker can post or edit a review of their visit whatever its Space's status, because the visit was real. Others read it only while the Space is Verified (D-055). For a hidden Space, the Seeker writes it from their reservation history (STORY-16).
- An author can delete only a visible review, and may then post a new one for that visit. A hidden or removed review keeps the visit used, so moderation can't be undone by deleting and posting again.
- Only the check-in matters: a refund doesn't take away a review.
- A review is deleted with its Space, its visit or its author's account, as reservations are (D-052).
- A reviewer is shown by a short name worked out from `full_name` when it is read: the first word and the last word's initial, the name as it is if it is one word, or "Worq Seeker" if it is empty. Reads never return the full name.

**Why:** It follows D-009 (a review needs a visit) without making a Seeker wait on a Host's renaming. The short name keeps profiles private without new profile fields.

**Rejected:** posting only while the Space is Verified; deleting any review, with or without posting again; separate first and last name fields on profiles (a migration and a form change for a display name).

**Revisit if:** Reviews of hidden Spaces cause confusion when the Space comes back.

## D-082 · Maria is no longer a code owner

**Amends D-042 and D-073.**

**Decision:**

- `.github/CODEOWNERS` lists only Adrian. GitHub no longer requests Maria's review automatically on design docs, shared flows and UI files.
- Her approval is still required where this log says so: design docs with screens (D-042), except Sprint 3's feature stories (D-073); the shared flows the [flows index](flows/README.md) names her for (D-044); and look changes to a screen she or James restyled (D-074). The author requests her review by hand on those.
- Nothing else changes. Code owner reviews were never required by the rulesets (D-014).

**Why:** Adrian decided it on 19 November. Since D-073, Maria reviews Sprint 3's feature screens after they're built, so an automatic request on every pull request that touches a UI file asks her for reviews nobody waits for.

**Rejected:** keeping the automatic request.

**Revisit if:** A pull request that needed Maria's approval merges without it.

## D-083 · The confirmation email is never cut

**Amends D-075 and D-079.**

**Decision:**

- The hold confirmation email (STORY-16) leaves the cut order. Like the production project (D-017), it is never cut, and the Sprint 3 plan lists it as a Must Have instead of a Could Have.
- The other seven items keep their order, so taking a Space down is now the first thing cut and the UI/UX fixes are still the last.
- How the email is sent isn't decided here: STORY-16's design settles its provider (D-078).

**Why:** Adrian decided on 22 November, while planning the Space verification flow's change (#340), that the Final needs the email, so a slow sprint mustn't drop it. It still costs nothing (D-078).

**Rejected:** keeping it the first thing cut (D-075); making it the last thing cut, which would still let it go.

**Revisit if:** The email can't be sent without a cost, or the sprint runs so short that a Must Have is at risk.

## D-084 · A taken-down Space has a status of its own, and a decision can be undone

**Amends D-053, D-054 and D-079.**

**Decision:**

- `space_status` gains `taken_down`, shown as "Taken down". An Administrator takes a Verified Space down with a reason, as for a rejection (D-079). Each reason is typed, required and at most 500 characters, and only the Space's Host and Administrators read it.
- An Administrator can undo a rejection (Rejected → Verified) and put a Taken down Space back (Taken down → Verified), without the queue.
- The Host can resubmit a Rejected or Taken down Space with no edit first and no limit. It returns to Pending, and the queue marks it "Resubmitted", with the last reason.
- A Verified Space goes back to Pending (D-079) only when its name, address or map pin gets a different value. Adding a pin it didn't have counts.
- The status changes only through `set_space_status` (Administrators), `resubmit_space` (the Space's Host) and a trigger for the edit. No role writes the column (D-053).
- **Amended (2026-12-09, pending @dreeyanzz sign-off, STORY-17 [A1]):** All four `/admin/verification` lists — including **Pending** — order Spaces newest `status_changed_at` first so the most recently submitted, edited, or resubmitted Space appears at the top of the queue for immediate Administrator review. `/admin` keeps separate lists of Pending, Verified, Rejected, and Taken down Spaces.

**Why:** Adrian decided on 22 November, while planning #340, that a Space pulled from public view should read differently from one never approved, to its Host and on `/admin`, and that an Administrator should be able to undo a mistaken rejection. The cost is one enum value, and fixing `hold_terms` and `unit_states`, which check for `pending` or `rejected` instead of "not Verified".

**Rejected:** filing a taken-down Space under Rejected (cheaper, but the two read alike); sending it back to Pending (the queue the Administrator just took it out of); a take-down that is final, or that only an Administrator can undo; picking a reason from a list; needing an edit before a resubmit, or limiting resubmits.

**Revisit if:** Hosts resubmit the same Space over and over without fixing it.

## D-085 · A take-down cancels the holds whose visit hasn't started

**Amends D-054.**

**Decision:**

- When an Administrator takes a Space down, or rejects one that a Host's edit sent back to Pending, its Pending Payment holds are cancelled and their Stripe checkout closed, and its Reserved holds are cancelled and their fees refunded through STORY-14's sandbox refund (FR-5.3, D-005). These are the reservation lifecycle's R13 and R14.
- Occupied holds keep running to check-out or closing time, with no refund, because the Host honoured them. A Host's name or location edit cancels nothing (D-079).
- A refund that fails stays `paid` on the payments page for an Administrator to retry. A payment that gets through anyway is the payment flow's P2, refunded from the same page. Putting the Space back doesn't bring cancelled holds back.
- The Seeker's hold page says the Space was taken down and the fee is refunded. Nothing is emailed.

**Why:** Adrian chose it on 22 November: a Seeker who paid shouldn't travel to a Space an Administrator has pulled, and D-005 already refunds a hold the Host can't honour. The refund is safe in the cut order, which drops taking a Space down before refunds (D-075).

**Rejected:** letting every hold run to its end (Seekers would still travel there that day); refusing a take-down while a hold is active (a busy Space might never be free of holds); ending visits under way, with or without a refund; letting a checkout in progress finish, then refunding it.

**Revisit if:** Sandbox refunds fail often enough to leave Seekers waiting, or Hosts ask for visits under way to end too.

## D-086 · A Space's list of changes, and a live notice for the Administrator

**Decision:**

- Each Space keeps a list of changes, `space_events`. It records every status move but creation and deletion, with who made it, when and its reason, and every change to the Space's name, address or map pin, as old → new, whatever its status. Only Administrators read it, only the database writes it, and it is deleted with its Space.
- On `/admin` it reads newest first. Everything since the Space was last Verified stands out, and the newest entry stands out most.
- While an Administrator has a Space open, a change to its row reaches them at once through Supabase Realtime, and their decision waits until the latest version has loaded. `set_space_status`'s version check (D-053) stays as the backstop.
- Supabase Realtime is new to the project: `spaces` joins its publication, and each listener hears only about rows its row level security lets it read.

**Why:** Adrian wants an Administrator to see everything that changed since they approved a Space, with the latest change standing out, and to hear about a Host's edit while they look, instead of only being refused when they click.

**Rejected:** showing only the latest change; comparing with the version just before the latest edit (two edits would hide the first); listing edits to the description, hours and price tier too (noise); checking for changes every 15 to 30 seconds (a delay, though no new tool); no notice, only D-053's refusal on click.

**Revisit if:** Realtime proves unreliable on Supabase's free plan, or Administrators need photos, tags and the seat map watched too.

## D-087 · FR-4.1's noise rating is shown and stored as Quietness

**Amends D-076.**

**Decision:** The rating FR-4.1 calls "noise" is labelled "Quietness" and stored as `reviews.quietness`, from 1 to 5, where 5 is very quiet. Wi-Fi reliability, cleanliness and comfort keep their names. So a higher number is better for all four, and the overall rating stays their average (D-076).

**Why:** Adrian decided on 22 November, while planning STORY-13's design. "Noise" from 1 to 5 reads both ways, and if 5 meant noisy, a noisy Space would score higher overall.

**Rejected:** keeping "Noise" with a hint that 5 means quiet (the label still invites the wrong reading); 5 meaning very noisy (it breaks the overall average).

**Revisit if:** The SRS is revised, or Seekers misread the label in testing.

## D-088 · Sandbox refunds: which fees, what records them, and why

**Decision:**

- An Administrator can refund a fee only when it is `paid` and its hold ended without a check-in: a Host's override (R9), a take-down (R14, D-085), or a payment that arrived after its hold ended (P2). A forfeited fee, a visit that happened and an active hold's fee can't be refunded. A refund is always the whole fee, once.
- The refund call records it. The Server Action asks Stripe, with one idempotency key per payment, so a double click or a retry refunds once. Stripe keeps a key for at least 24 hours and may drop it after that, so when Stripe refuses a refund, or the call fails or times out, the action looks for an earlier refund on that payment intent and, if there is one, records it. If that search fails too, nothing is recorded, and the Administrator tries again. When Stripe accepts the refund (succeeded or pending), the action records it through `public.record_refund`, which only Administrators may run and which checks the rule above again.
- Each refund keeps Stripe's refund id, who made it, when, and a typed reason of up to 300 characters, which only Administrators read. The Seeker sees that the payment was refunded.

**Why:** Adrian chose these on 22 November, for STORY-14's design. The rule is FR-5.3's case, a Host who can't honour a paid hold, and D-005 already forfeits a fee for the Seeker's own no-show. Recording from the call needs no change to the Stripe endpoint, and STORY-20's take-down (D-085) reuses it.

**Rejected:** recording from Stripe's refund webhook (one more event on the deployed endpoint and in `stripe listen`, and a delay before the Seeker sees it); refunding forfeited fees at the Administrator's judgment; refunding any paid or forfeited fee; partial refunds; refunds without a reason.

**Revisit if:** A refund Stripe accepted as pending later fails, or Seekers dispute forfeited fees.

## D-089 · The hold confirmation email goes through a team Gmail account

**Supersedes D-078.**

**Decision:**

- When a payment confirms a hold (R2, `confirm_payment` answers `confirmed`), Worq emails the Seeker once, to the address they signed up with. The Stripe webhook route sends it with Next's `after()`, once Stripe has its answer, through Gmail's SMTP with an app password.
- The email is plain text: the Space, the unit, when the wait window ends in Asia/Manila time, and a link to the hold page. It never contains the booking token.
- Adrian creates the account for the team, with 2-Step Verification. `GMAIL_USER` and `GMAIL_APP_PASSWORD` live only in Vercel's Production environment and in Adrian's `.env.local`, never in Preview, CI, code or chat. Without them, nothing is sent. The team knows the address, not the password.
- Addresses ending in `@example.test` are skipped (D-013), so seeded accounts and tests never send. A failed send is logged and never retried.

**Why:** Adrian chose a team Gmail account on 18 November, while planning the review lifecycle, so the email reaches real addresses without paying for a domain. Resend without a domain delivers only to its owner's inbox. D-078 had rejected Gmail because it would put a personal account's secret in Vercel, and a team account answers that. The rest was settled on 22 November, in STORY-16's design.

**Rejected:** Resend's free tier without a domain (one inbox, D-078); buying a domain (a cost); a teammate's personal Gmail; sending from Preview deployments, which would email whoever signs up on cloud dev from every pull request; the booking token in the email (whoever has it gets the seat); retrying a failed send (Vercel's free plan runs scheduled jobs at most once a day, D-011).

**Revisit if:** Gmail limits or blocks the account, or the team buys a domain.

## D-090 · A production project ready for any day, at production level

**Amends D-017 and D-029.**

**Decision:**

- Worq is built to be presented and pitched as a product, not only for the course. So `studyhub-prod` is made ready to run the app on any day, and Adrian chooses the day Vercel's Production environment moves onto it. Until then, worqph and every preview use cloud dev.
- It lives in a Supabase organization of its own, with Adrian as its only member: on the Free plan, a role in an organization covers every project in it, and `lamph-org` gives the team roles for cloud dev (D-065). Only Adrian holds its database password, keys and secret key (D-029).
- Migrations reach it from merged `main` only, after cloud dev, with `supabase db push --db-url` and a connection string in Adrian's `.env.local`, never by re-linking the CLI.
- Supabase Auth runs at production level: email confirmation on, STORY-03's password rules, the site and redirect addresses on worqph, and the team Gmail account as its SMTP sender (D-089).
- Payments stay in Stripe's sandbox (D-005, SRS §1.2), with its one webhook endpoint on worqph. So after the switch a sandbox payment on a preview, which still uses cloud dev, is never confirmed, and payments are tried locally with the Stripe CLI or `npm run webhook:simulate`.

**Why:** Adrian decided it on 22 November, in STORY-19's design: the team wants to pitch Worq as close to the real product as it can be, without having to choose the switch date yet.

**Rejected:** a fixed switch date, either now or on 5 December; production in `lamph-org`, where every teammate would hold a role on it; the team reaching production, as on cloud dev; Supabase's built-in email sender, which sends a few emails an hour and isn't meant for production; live payments.

**Revisit if:** The team pays for Supabase, or adds members who need production.

## D-091 · Production accounts use real addresses

**Amends D-013, D-028 and D-061 for the production project.**

**Decision:**

- Production's accounts for each role use real addresses on the team Gmail account, with a `+` tag: `+host`, `+seeker` and `+admin`. Gmail delivers them all to the one team inbox, and Supabase treats each as its own account.
- Each signs up on worqph's `/register` on the switch day, once worqph runs on production, and confirms by email, like any user. The Administrator signs up as a Seeker and is then promoted with the production secret key (`npm run db:promote-admin`), on Adrian's machine only.
- Adrian chooses their passwords and gives them privately to teammates for rehearsals. `seed.sql` never runs on production, and demo Spaces are built through the app.
- D-013's invented people and `@example.test` addresses still hold for the repository, the seed, the tests and cloud dev.

**Why:** Adrian chose it on 22 November: real addresses are what production has, so sign-up confirmation, password resets and STORY-16's email all really happen. The `+` tags keep anyone's personal address out of it.

**Rejected:** `@example.test` addresses on production (no email could reach them); teammates' personal addresses; a separate Gmail account for each role; a production seed script.

**Revisit if:** Gmail stops treating `+` addresses as one inbox, or the team buys a domain.

## D-092 · Whatever deletes a Space empties its photos first

**Amends D-063. Settles #218.**

**Decision:**

- Whatever deletes a Space, or the account that owns it, empties `space-photos/<space_id>` first, as `deleteSpace` does (D-063).
- In Sprint 3, nothing in the app deletes an account or a listing, so the only other way is deleting an account in the Supabase dashboard. Before that, the Space's Host deletes their Spaces in the app, or the folders are emptied on the dashboard's Storage page (`DEVELOPMENT.md`).
- A later story that adds deleting accounts or listings empties the folders first.

**Why:** Adrian chose #218's first option on 22 November, in STORY-19's design. The bucket is public, so a photo left behind stays readable by anyone with its address, but only a dashboard deletion leaves one behind today.

**Rejected:** a daily sweep of folders whose Space is gone (a route handler with the secret key and a cron job, for a gap only the dashboard opens); a trigger on `spaces` (Supabase refuses deletes in `storage.objects`, and the files would stay).

**Revisit if:** A story adds deleting accounts or listings, or a photo is found left behind.

## D-093 · The accessibility sweep runs on every pull request, and e2e becomes required

**Amends D-014's required checks once it lands.**

**Decision:**

- `e2e/accessibility.spec.ts` visits every route, signed out and as each role, against axe's WCAG 2.1 A and AA rules (`@axe-core/playwright`), and checks what axe can't: 48 × 48 px controls, no horizontal scrolling at 360, 768 and 1024 px, nothing clipped at 200% text, and a keyboard path with visible focus.
- It finds elements by role and label, never by styling, so it follows Maria and James's restyle. A failure on a restyled screen is fixed by whoever restyled it, as a STORY-17 fix (D-074, SRS §3.2.2).
- A manual keyboard and screen-reader pass runs after the last restyle, before the last merge.
- Once the sweep lands, `e2e` joins `checks`, `pr-title` and `db` as a required check, and `AGENTS.md` lists four. The sweep's pull request updates `AGENTS.md` and the ruleset file, and Adrian applies the rule when it merges.

**Why:** Adrian chose it on 22 November. A sweep run once at the end would find problems far from the pull request that caused them, and the restyle changes every screen in the last two weeks.

**Rejected:** a sweep only at the end, or only by hand; selectors tied to class names or layout, which the restyle would break; leaving `e2e` optional.

**Revisit if:** The sweep is too slow for every pull request, or axe's rules disagree with the SRS.

## D-094 · Adrian builds STORY-13 and STORY-14 end to end, and Luke builds STORY-16

**Amends D-075's owners, and extends D-066.**

**Decision:**

- Adrian builds STORY-13 (reviews) and STORY-14 (the administration console) end to end: the database, the Stripe refund, and the pages, actions and their tests. Their ten tasks are #359 to #368.
- Luke builds STORY-16 (reservation history, Hold again and the confirmation email) end to end: `my_reservation_history` with its pgTAP tests, the email through the team Gmail account (D-089), and the pages. As with D-066, Adrian reviews and merges his migration, and runs `supabase db push` right after.
- STORY-19 and STORY-20 keep D-075's split: Adrian the backend, Luke the app side. Luke still approves Adrian's pull requests (D-014), and Maria and James still review the new screens once they're built (D-073).
- The three designs aren't rewritten. Their owner lines and task owners change, and a note at the top of each points here.

**Why:** Adrian chose to build STORY-13 and STORY-14 himself on 23 November, while creating their tasks. With one owner, the critical path (STORY-13's tables, then its screens and STORY-14's) has no handoff between two people. Luke taking STORY-16 in exchange evens the load: by the designs' points, STORY-20 aside, about 18 for Adrian and 9 for Luke, against 21 and 6 without the swap. The Sprint 3 Plan's totals, STORY-20 included, become 22 and 10.

**Rejected:** keeping D-075's split for STORY-13 and STORY-14 (a handoff on every page of the critical path); Adrian taking both with no swap (21 points against 6, with 12 days left); Luke also taking STORY-20 end to end, its design included (more change than the load needs, for the story first in the cut order).

**Revisit if:** Adrian falls behind on STORY-13 or STORY-14, so that Luke takes back their pages, or STORY-16's history waits on STORY-13 and STORY-14's tables with nothing else for Luke to build.

## D-095 · Sign-in and sign-up with Google OAuth only, with one-time role confirmation

**Settles #379. Extends STORY-01 and STORY-03. Drawn in [`docs/flows/google-oauth.md`](flows/google-oauth.md).**

**Decision:**

- Worq adds **Continue with Google** on `/login` and `/register` alongside email and password. Apple Sign In is not added.
- The OAuth flow starts from a Server Action (`signInWithGoogle`, `D-010`) using Supabase Auth's PKCE flow with `prompt: 'select_account'`, and completes in `app/api/auth/callback/route.ts` while preserving `returnUrl` (`D-058`) and an optional `seeker` or `host` preselection hint.
- `public.profiles` gains `role_confirmed boolean not null default true` with no `UPDATE` grant. `private.handle_new_user()` detects OAuth sign-ups from server-owned `raw_app_meta_data ->> 'provider'`, sets `role = 'seeker'` and `role_confirmed = false`, and truncates `full_name` to 100 characters. Existing rows and email/password sign-ups stay `role_confirmed = true`.
- `private.has_role()` requires `role_confirmed = true`, so Postgres Row-Level Security blocks unconfirmed OAuth accounts from every Seeker, Host and Administrator action (`D-007`).
- Brand-new Google users land on `/choose-role` to confirm an editable **Full name** (pre-filled from Google, 1–100 characters) and pick **Seeker** or **Host** once (never **Administrator**, `D-013`) through `public.complete_oauth_role(p_role, p_full_name)`. Once `role_confirmed` is `true`, the function refuses any further role change. `/choose-role` also offers **Log out** (`scope: 'local'`) to switch accounts.
- Supabase Auth's default automatic identity linking for verified emails stays on: an existing confirmed Seeker, Host or Administrator who signs in with Google keeps their existing `profiles` row (`role_confirmed = true`) and skips `/choose-role`.
- `supabase/config.toml` keeps `[auth.external.google]` disabled by default so local Docker and CI run without Google credentials; Google OAuth is enabled in the Supabase Dashboard on `studyhub-dev` and `studyhub-prod`, and automated tests cover the flow via pgTAP, Vitest and Playwright against the local stack.

**Why:** Adrian chose Option 3 on #379 on 24 November: Google OAuth lets Seekers and Hosts sign in without a new password at zero cost, whereas Apple Sign In requires a paid Apple Developer Program membership (USD 99/year). Using `profiles.role_confirmed` with a one-time `security definer` function and gating `private.has_role()` keeps `profiles.role` non-null and immutable by direct writes, prevents unconfirmed accounts from bypassing role choice, and avoids breaking any existing query or test.

**Rejected:** Apple Sign In (paid Apple Developer account required); defaulting every Google sign-up silently to Seeker with no Host option (blocks Hosts who want Google sign-in); making `profiles.role` nullable (ripples across generated types and every existing query); letting `proxy.ts` alone enforce `/choose-role` without gating `private.has_role()` (violates `D-007`); skipping the editable Full name field on `/choose-role` (leaves empty or over-long Google names uneditable before Host Spaces reach `/admin`).

**Revisit if:** Worq adds an iOS app or Apple Developer account later (re-evaluating Sign in with Apple), or adds a second OAuth provider that does not return verified emails.

## D-096 · Any teammate can merge after 1 peer approval and CI, and dev migrations auto-push

**Amends D-014, D-016, D-017, D-065 and D-066.**

**Decision:**

- Ruleset A (`.github/rulesets/main-pr-ci-reviews.json`) removes `{ "type": "update" }` ("Restrict updates"). Any teammate with write access may squash-merge a pull request once it has 1 peer approval, all review threads resolved, and all four required CI checks (`checks`, `pr-title`, `db` and `e2e`) green. Direct pushes to `main` remain blocked by the `pull_request` rule, Ruleset B (no force-push or branch deletion) stays unchanged, and Adrian keeps Repository Admin bypass for emergencies.
- Repository auto-merge (`allow_auto_merge`) is enabled so a pull request squash-merges automatically once approved and CI finishes.
- `.github/CODEOWNERS` narrows from `* @dreeyanzz` to `/supabase/` and `/.github/` (`@dreeyanzz`) so Adrian is only auto-requested on database and CI/CD changes. Domain-approval rules still apply by hand: design docs (D-016, D-042, D-073), shared flows (D-044) and look changes to restyled screens (D-074). AI agents still never merge, approve without instruction, push to `main`, change rulesets or run `supabase db push` (D-034).
- The `db` CI job runs `scripts/check-migration-order.mjs` (`npm run db:check-order`) on every pull request before starting Docker: it blocks edits, renames or deletes of applied migrations (AGENTS.md rule 9) and rejects any new migration whose timestamp is not strictly newer than `main`'s latest (D-066).
- `.github/workflows/db-push-dev.yml` automatically runs `npx supabase db push --db-url "$SUPABASE_DEV_DB_URL" --yes` on every push to `main` that changes `supabase/migrations/`, with `cancel-in-progress: false` and never `--include-seed` (D-013) or `--include-all`. `SUPABASE_DEV_DB_URL` is a GitHub Actions secret holding `studyhub-dev`'s Session Pooler URI (port 5432, IPv4-compatible). `studyhub-prod` stays completely isolated and manual from Adrian's machine (D-090).

**Why:** Adrian decided it on 24 November: routing every merge and dev `db push` through one person bottlenecked Sprint 3 while four CI checks (including `db:race` and the WCAG 2.1 AA `e2e` sweep, D-093) already guard `main`. Keeping 1 peer approval preserves CPEPE361's peer-review requirement without waiting specifically on Adrian, and a scoped `SUPABASE_DEV_DB_URL` secret automates cloud dev migrations without exposing a Supabase account token that could reach `studyhub-prod`.

**Rejected:** Dropping required peer approvals to `0` (removes GitHub-enforced peer review required by CPEPE361 and the Sprint DoD); keeping Adrian as the sole merger with Luke as backup (still bottlenecks on one or two people); using `SUPABASE_ACCESS_TOKEN` in GitHub Actions (account-wide scope reaches `studyhub-prod`'s separate organization, violating D-090); leaving `studyhub-dev` migrations manual after teammates can merge (Vercel deploys `main` immediately, leaving the live app ahead of the schema).

**Revisit if:** Peer-merged pull requests break `main` or miss domain approvals, or `studyhub-dev` auto-pushes hit migration collisions.

## D-097 · Faithful 50-space Metro Cebu demo catalog (local + cloud parity)

**Amends D-013** for demo Space names, addresses, and approximate coordinates only.

**Decision:**

- A single idempotent script (`scripts/seed-demo-spaces.mjs`, invoked via `npm run db:seed:demo` for cloud dev and `npm run db:seed:demo:local` for local Docker Supabase) seeds **50 real Metro Cebu study and co-working spaces** across all 13 campus clusters in `lib/geo/campuses.ts`, along with synthetic `@example.test` user accounts, zones, units, curated and custom tags, uploaded cover photos in `space-photos`, verification `space_events`, reservations, payments, reviews, review reports, and moderation events covering every status and substate in the schema.
- Real Metro Cebu study/co-working hub names and approximate barangay/corridor addresses are used so the discovery map, campus searches, and Final defense demo feel authentic to Cebu. All user accounts, emails (`@example.test`), phone numbers, reservations, payments, and reviews remain strictly synthetic (D-013).
- `supabase/seed.sql` stays minimal and untouched so pgTAP (`npm run db:test`), race tests (`npm run db:race`), and Playwright E2E (`npm run test:e2e`) keep their fixed 3-Space fixtures and fast CI runtime.

**Why:** Adrian decided it on 28 November: seeding 50 realistic Cebu hubs via one shared script gives local and cloud dev identical, rich data across every Space, Unit, Reservation, Payment, and Review state without coupling CI tests to 50 spaces or breaking `seed.sql` fixtures.

**Rejected:** Expanding `supabase/seed.sql` to 50 spaces (breaks pgTAP/E2E fixed-count assertions and cannot upload binary cover photos to Supabase Storage); keeping invented-only Space names in the demo catalog (less recognizable during a Cebu class demo).

**Revisit if:** Any featured hub requests removal of its name from the class demo catalog, or if production switches to live Host-onboarded listings only.

## D-098 · Every pull request that changes the UI shows annotated before/after screenshots

**Extends D-014, D-042 and D-074.**

**Decision:**

- Any pull request that changes what a user sees (a page, component, layout, wording or style under `app/`, `components/` or CSS) puts **before and after screenshots** in its body, under a **Before and after** heading. "Before" is `main`; "after" is the branch.
- Each screenshot **marks where to look**: a ring or arrow on the changed spot, with a short label. In "after", mark what is new or different. In "before", mark the same spot, where it was missing or looked different. A reviewer should never have to hunt for the change.
- Cover every role and width the change affects: at least desktop (1280 px) and phone (360 to 390 px), on the local stack with seeded `@example.test` accounts (D-013), never cloud data.
- Each pair gets a **caption** saying what it shows and why it matters. A UI change with nothing visible to show (deleted dead code, an invisible accessibility fix) says so in one line instead.
- Images must stay viewable after the squash merge, because the PR body becomes the commit on `main`. People can drag them into the PR description on GitHub. Agents push an image-only commit to a `feature/STORY-xx-…-screenshots` branch and link the files. Never delete those branches: deleting one breaks the images in `main`'s history.
- Reviewers, people and agents alike, request changes on a UI pull request that has no screenshots.

**Why:** Adrian decided it on 2 December after PR #487, which fixed six navigation bugs with annotated before/after comparisons: "I want that for every PR concerning UI, screenshots should be provided." Maria and James approve restyled UI (D-074) and shouldn't have to run every branch to see a change, and the Final phase needs evidence of what each PR changed. Plain side-by-side pairs made reviewers hunt for small differences, so each shot marks the spot.

**Rejected:** Screenshots only on request (easy to forget, and reviewers end up approving UI they haven't seen); only "after" shots (they don't show what changed); committing screenshots into the code tree (bloats `main` for something only the review needs).

**Revisit if:** Reviews start using Vercel preview deployments for every UI pull request, which would make static screenshots redundant.

## D-099 · Each role stays in its own portal; another role's portal redirects to yours

**Supersedes D-032.**

**Decision:**

- Each role opens only its own portal: Seekers `/seeker/**`, Hosts `/host/**`, Administrators `/admin/**`. Opening another role's portal redirects to your own root (`/seeker`, `/host` or `/admin`), as Seekers and Hosts already were. An Administrator who opens `/seeker` or `/host`, or logs in with a `returnUrl` there, lands on `/admin`.
- Each role's root URL is that role's dashboard, and its other pages live under it. For Administrators that makes `/admin` the dashboard and moves the Space Verification queue to `/admin/verification` (#480 makes that change).
- The Administrator console has no links into the Seeker or Host portals, and those portals have no "Admin Console" link back. The Host portal's "Only Hosts create Spaces" note for Administrators goes too.
- Public pages (`/`, `/spaces`, `/for-hosts`, `/privacy`) stay open to every role, through each portal's footer (#482, #483).
- `lib/auth/role-guard.ts` (`proxy.ts`) enforces it. RLS stays the security boundary (D-007); this only decides which pages render.

**Why:** Adrian decided it on 2 December 2026 while planning how #480 and #487 merge. An Administrator who opened `/seeker` or `/host` saw their own empty portal ("You have no Spaces", no holds), not any real Seeker's or Host's view, so D-032's "see what Seekers and Hosts see" never happened. It only added links that led to empty pages, and a second notion of "home" for Administrators.

**Rejected:** Keeping D-032 with links in the console sidebar (#481, built in #487 and taken back out); moving those links to the footer (still leads to empty portals); real role impersonation (needs server-side session switching and audit logging, too large for Sprint 3).

**Revisit if:** Worq adds role impersonation or an auditor view that shows a real Seeker's or Host's data.

## D-100 · The landing page gets its own route group on the taste-skill kit

**Changes the `/` parts of the STORY-17 design (`docs/design/STORY-17-ui-ux-refresh.md`): the startup lamp and the hero search box.**

**Decision:**

- `/` moves from `app/(public)/page.tsx` to its own route group, `app/(landing)/`. It has its own layout, nav (`landing-nav.tsx`) and footer (`landing-footer.tsx`). `/for-hosts`, `/spaces`, `/privacy` and the auth and dashboard routes keep the shared `SiteHeader` and `SiteFooter`, unchanged.
- The page is built on the taste-skill design kit, copied unchanged into `public/assets/` and loaded as plain files only while `/` is mounted. `landing-kit.tsx` sets the kit's `data-*` attributes on `<html>` and removes them when the visitor leaves. The root layout runs `head-script.ts` as a `beforeInteractive` script that returns at once on every path but `/`. ESLint and Prettier ignore `public/assets/`.
- The hero has one main action, **Find a seat** → `/spaces`, where the search field lives. The hero search box (SRS §3.7.1 in the STORY-17 design) goes. The Seeker dashboard and `/spaces` keep theirs, and `e2e/role-journeys.spec.ts` now goes through Find a seat.
- The startup desk lamp overlay (`startup-lamp.tsx`), the typing headline and the sketch pattern are removed. The hero's one-time entrance animation replaces them, and it never blocks a click.
- Every product fact on the page comes from the code: the ₱50 fee and 10-minute payment window (D-049), the 15 to 120-minute wait window (D-067), one active hold per Seeker, and one review per checked-in visit (D-087). The page shows the product as live HTML (seat map, filters, hold steps, Host builder, receipt), not screenshots.

**Why:** Adrian asked on 3 December 2026 for a ground-up landing redesign to the taste-skill standard (figma.com and x.ai as the bar), with "Find a seat" as the main action. The kit needs attributes on `<html>` and its own stylesheets, and a route group keeps both away from every other page. The lamp covered the first screen on each load, and SRS §3.4 page speed is measured there.

**Rejected:** Restyling `app/(public)/page.tsx` in place (the kit's global classes would reach `/for-hosts` and `/spaces`); keeping the hero search box (it competed with Find a seat, the one main action the brief asked for); keeping the startup lamp alongside the kit's entrance (two intros on one load).

**Revisit if:** Maria or James want the hero search box back on `/` (D-042), or the kit's script weight (taste-skill perf flags about 1.3 MB of parsed JavaScript, mostly the Next.js runtime) shows up in STORY-19's page-speed checks.

## D-101 · Signed-out visitors search by text; opening a Space profile asks them to sign in

**Changes the seeker journey's "Authenticate at the hold boundary" choice (`docs/flows/seeker-journey.md`) and the STORY-11 design's "accessible to anyone" profile route.**

**Decision:**

- A signed-out visitor at `/spaces` sees every Verified Space on the map and in the list and can search by typed place or campus name. The curated filters, device location and "Inspect seats" ask them to sign in or create an account first (a prompt in place, not a redirect).
- Opening a Space profile (`/spaces/<id>`) signed out redirects to `/login?returnUrl=/spaces/<id>`. After sign-in or registration the visitor lands back on that profile and picks a unit there (D-058 is unchanged).
- A signed-in Host or Administrator still opens profiles and is still told that holds need a Seeker account.
- `app/(discovery)/spaces/[spaceId]/page.tsx` does the redirect and `discovery-shell.tsx` hides the gated controls. Neither is a security boundary: the data stays behind RLS (D-007), and Verified Spaces stay readable to anyone.

**Why:** Adrian decided on 4 December 2026, while merging the STORY-17 redesign, to keep the gate its `/spaces` overhaul (785e3f2) added. The seat map, filters and location search are what a Worq account is for, and signing in before the profile makes sure the visitor sees availability they can act on, rather than meeting a sign-in wall only when they press Hold.

**Rejected:** Keeping the flow's open profiles and authenticating only at the hold (the merged behaviour until now; it hands the visitor a sign-in wall after they have already picked a unit); gating `/spaces` entirely (a visitor could not see whether Worq covers their area before making an account).

**Revisit if:** Maria (D-042) or user testing finds signed-out visitors leaving at the sign-in prompt, or the course's Final phase reviewers expect public Space profiles.

## D-102 · Hosts sell rate packages, and a hold on one pays its price

**Amends D-005, D-049, D-067 and D-070, and revisits D-027's rejected `hourly_rate`.**

**Decision:**

- A Host may list rate packages for a Space: a category, a name, a duration and a price in pesos (`public.space_packages`). They are optional, and set in the Create Space wizard's Rate Menu step or later on `/host/spaces/<id>/packages`. Changing them doesn't send a Verified Space back to Pending.
- A Space also has an overtime rate (`spaces.overtime_rate_php`, ₱50 an hour by default) and may opt into Open-time (`allows_open_time`, off by default) with its own hourly rate (`open_time_rate_php`).
- When a Space has packages and no Open-time, every hold and walk-in picks one (`hold_unit` and `check_in_walk_in` refuse with `invalid_package`). A Space with no packages works as before.
- A hold on a package copies its name, duration, price and the overtime rate onto the reservation, so a later edit never changes a booking. Its payment is the package price in centavos, in place of the ₱50 reservation fee. A ₱0 package, an Open-time hold, or a Space with no packages still pays the ₱50 fee.
- Time past a package's duration is overtime: 5 minutes' grace, then each started hour at the overtime rate. Open-time is each started hour at its rate, one hour minimum. `check_out` and `check_out_walk_in` work out these balances. The Host collects them at the front desk; nothing extra goes through Stripe.

**Why:** Adrian accepted #504 in review on 9 December 2026 ("Fix it on his branch"). Study hubs in Metro Cebu sell passes (two hours, half day, whole day), and a flat ₱50 fee told Seekers nothing about what a visit costs. Charging the package online means the Seeker has paid for their pass when they arrive. Balances that depend on when a Seeker leaves can't be charged ahead of time, so they stay with the Host.

**Rejected:** Keeping the flat fee and showing packages only as information (the Seeker still pays twice, and the price they see isn't the one they're charged); charging overtime through Stripe at check-out (a second checkout for every overstay, and the Seeker may already have left); Open-time on by default (a Host who sells passes would find Seekers holding with no package).

**Accepted risk:** A no-show, or a Seeker's cancel after paying, forfeits the whole package price, not ₱50 (D-005, D-050: the rules are unchanged, only the amount grows). Overtime and Open-time balances are only shown, never recorded as paid.

**Revisit if:** Maria (D-042) or testers find the package picker or the front-desk balance unclear, or Worq leaves sandbox mode (D-005).

## D-103 · A walk-in is a session of its own, not a reservation

**Decision:**

- A Host checks a walk-in customer into an Available unit from the occupancy page: a customer name, an optional note, and a package (or Open-time, when the Space allows it). This writes `public.walk_in_sessions` and sets the unit's Host-set state to Occupied.
- Only `check_in_walk_in`, `check_out_walk_in` and `host_occupied_sessions`, all `security definer`, write or list sessions, and each checks that the caller owns the Space. No role may insert or update the table directly. Its select policy shows a session only to the Space's Host and to Administrators.
- Checking a walk-in out shows the time spent and any overtime or Open-time balance (D-102), ends the session, and makes the unit Available again.
- A unit with an active hold, or an active walk-in, can't take another walk-in (`unit_not_available`).

**Why:** A walk-in has no Seeker account, no payment and no booking token, so a reservation row would need all three to be optional and would weaken their checks (D-047). STORY-12's override already marks a unit Occupied, but it records no one and no start time, so the Host couldn't see how long a walk-in had stayed. Adrian accepted this with #504 on 9 December 2026.

**Rejected:** Reusing `reservations` with a null Seeker (every reservation rule would need a walk-in exception); recording only the override, as STORY-12 does (no name, no start time, no balance).
