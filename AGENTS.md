<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Worq (Project StudyHub): guide for AI agents and humans

Worq (technical codename: StudyHub, D-026) is a web app for finding a study or co-working space and holding an open seat
**now**:

- **Seekers** search spaces on a map, filter them by curated tags, pick an exact unit on the host's seat map, and pay a sandbox reservation fee to hold it.
- **Hosts** keep their seat map current.
- **Administrators** verify spaces and moderate reviews.

**Course:** CPEPE361 Software Development 1.

**Team:**

- Adrian Seth Tabotabo: Project Manager, backend and database.
- Maria Faith Antigua: design system and user experience (D-042); maintains the board.
- Luke Miguel Dongque: auth and security.
- James Niño Mandawe: portal shells and QA.

**Stack:**

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui.
- Supabase (Postgres, Auth, Row-Level Security).
- Leaflet + OpenStreetMap (added with the map story).
- A sandbox payment gateway.
- Vercel.

Exact versions are in `package.json`.

**Read this file first, every session.** It is self-contained, so you can paste it whole
into a chat tool that cannot see the repository.

## Read order

1. This file.
2. [`docs/README.md`](docs/README.md): the map of every document, and which one wins
   when two disagree.
3. [`docs/SPRINT-3.md`](docs/SPRINT-3.md): the current sprint: who owns which story,
   who waits for whom, and how each story is tested.
4. [`docs/course/StudyHub_SRS.md`](docs/course/StudyHub_SRS.md): the requirements,
   cited as `FR-x.y`.
5. [`docs/DECISIONS.md`](docs/DECISIONS.md): what is already decided and what was
   rejected, cited as `D-NNN`.
6. [`docs/GLOSSARY.md`](docs/GLOSSARY.md): the words to use.
7. The shared flows the story uses, in [`docs/flows/`](docs/flows/README.md) (D-044).
8. The story's design doc in [`docs/design/`](docs/design/).
9. The issue you were given.

## How the app fits together

- **Server Components read. Server Actions mutate.** There is one `actions.ts` per route segment. Route handlers in `app/api/` exist only for callers outside the app: the payment webhook, scheduled jobs, and the Supabase auth callback (D-010). The QR check-in scan is a Server Action on the Host's check-in page (D-060).
- **Postgres Row-Level Security is the security boundary.** `proxy.ts` (Next 16's replacement for `middleware.ts`) only refreshes the session and redirects. Delete it and the data must still be safe.
- **The app reaches the database only through the Supabase client** (D-007). No ORM, no direct connection.
- **The secret key bypasses RLS.** It never appears in client code or behind `NEXT_PUBLIC_`. ESLint blocks importing a secret-key client outside `app/api/`.

## Layout

```
app/                  routes: (landing)/ (public)/ (auth)/ (dashboard)/{seeker,host,admin}/ api/
app/**/_components/   components used by one route only
components/ui/        shadcn/ui primitives (added through `npx shadcn add`)
components/<domain>/  components shared across routes
hooks/                shared client hooks
lib/utils.ts          cn()
lib/supabase/         client.ts, server.ts, public.ts (cookie-free anon),
                      admin.ts (secret key; app/api only), proxy.ts,
                      database.types.ts (generated)
lib/validation/       Zod schemas shared by browser and server
lib/data/             server-only query helpers
lib/<domain>/         pure logic: no database, no session, no React; tests next to it
supabase/             config.toml, migrations/, tests/ (pgTAP), seed.sql
e2e/                  Playwright journeys
scripts/              repo scripts (docx export)
docs/                 README (map), DECISIONS, GLOSSARY, ONBOARDING, DEVELOPMENT,
                      SPRINT-1, SPRINT-2, SPRINT-3, guides/, flows/ (shared flows), design/,
                      course/ (course deliverables)
notes/                postmortems
```

Most of that tree does not exist yet; it is where files go when a story creates them. On
`main` today there are only `app/` (the root layout, STORY-17's landing page at `/` in `(landing)/` (its own layout, nav and footer, built on the taste-skill kit in `public/assets/`, D-100), STORY-02's public shell in
`(public)/` (with STORY-17's `/for-hosts` Host page, STORY-08's discovery map in `spaces/`, STORY-11's Space profile in `spaces/[spaceId]/` with STORY-09's hold panel and STORY-13's community reviews, and STORY-21's `privacy/` policy page), STORY-03's `(auth)/` pages (with STORY-21's Google OAuth button and `choose-role/` onboarding page) and `api/auth/callback/`, STORY-09's `api/webhooks/stripe/`, STORY-04's
`(dashboard)/seeker/` portal (with STORY-09's hold and return pages in `reservations/[id]/`, and STORY-16's reservation history in `reservations/`), STORY-05's Host portal and Space actions in
`(dashboard)/host/` (STORY-17's Dashboard at the root and Your Spaces list in `spaces/`, with STORY-12's occupancy views and actions, STORY-11's photo
page, STORY-08's tags page, STORY-10's check-in desk, and #504's rate packages page and walk-in desk), and STORY-15's Administrator portal in `(dashboard)/admin/` (with STORY-17's telemetry dashboard at the root, Space Verification in `verification/`, in-portal Discovery Map in `map/`, STORY-14's review moderation page in `moderation/`, and Payments page in `payments/`)),
`components/ui/`
(STORY-02's six primitives, STORY-12's `alert-dialog`, STORY-13's `dialog`, and STORY-17's `progressive-action-status`), `components/brand/` (STORY-17's Worq mark), `components/discovery/`
(STORY-08's Space card and price tier badge), `components/packages/` (#504's rate card and stay tracker), `components/reservation/` (STORY-10's
booking QR code), `components/review/` (STORY-13's shared review form and rating summary), `components/search/` (STORY-17's shared 3-stage smart search panel), `components/seat-map/` (STORY-07's shared
renderer), `components/space/` (STORY-11's freshness badge), `proxy.ts` (STORY-03), `lib/utils.ts`, `lib/auth/`
(STORY-03's role guard), `lib/check-in/` (STORY-10's booking token normalization and
wait-window countdown), `lib/data/` (STORY-07's seat map, STORY-08's discovery search,
STORY-09's reservation queries, STORY-13's review queries, STORY-14's admin moderation and payment queries, STORY-16's reservation history and STORY-17's Host Dashboard reads), `lib/geo/` (STORY-08's Haversine distance,
campus dictionary, and STORY-17's `nominatim.ts` explicit Metro Cebu geocoder), `lib/host-dashboard/` (STORY-17's Host Dashboard to-do list and recent reviews), `lib/occupancy/` (STORY-12's override rules), `lib/packages/` (#504's overtime and Open-time totals), `lib/payments/`
(STORY-09's Stripe checkout, webhook and hold refusals, STORY-14's Stripe refund, and STORY-20's take-down cleanup), `lib/progress/` (STORY-17's `stages.ts` progressive action copy shared with `hooks/use-progressive-action.ts`), `lib/reservations/` (STORY-09's
fee, time and countdown formatters, and STORY-16's Manila date formatter), `lib/search/` (STORY-17's incremental smart search matcher, highlight segments and Space suggestion builders), `lib/seat-map/`
(STORY-07's grid rules), `lib/space/` (STORY-15's shared Space formatters, and
STORY-11's opening status, freshness and availability),
`lib/supabase/` (`client.ts`, `server.ts`, `public.ts`, `proxy.ts`, STORY-09's `admin.ts` for `app/api`
only, and the generated types),
`lib/validation/` (the auth, profile, Space, occupancy, seat map, verification,
search, tags, reservation, check-in, Stripe webhook, Space photo, review, admin and reservation history rules), `scripts/`,
`supabase/` (config, migrations, tests and seed), `e2e/` (STORY-06's Playwright smoke
test, the form-values test from #146, STORY-15's space-verification test, STORY-12's host-occupancy test, STORY-08's discovery accessibility test, STORY-10's check-in journey test, STORY-13's reviews journey test, STORY-14's administration console test, STORY-16's reservation history test, STORY-19's route-wide accessibility sweep and role-journey gap tests, STORY-21's Google OAuth onboarding test, and the Host setup and Seeker journey tests, with shared Playwright helpers and the Stripe stub in `e2e/support/`) and `docs/`. The other route groups and
`app/api/` routes, other `components/<domain>/` folders, and `hooks/` arrive with the stories that need them.

## Commands

> Keep this block true. A PR that changes a script updates it.

```bash
npm install            # Node 24 (see .nvmrc)
npm run dev            # http://localhost:3000
npm run check          # typecheck + lint + format check + unit tests
npm test               # unit tests only (Vitest)
npm run test:e2e       # Playwright tests (needs local stack running)
npm run build          # production build (CI runs it too)
npm run format         # Prettier, writes changes
npm run db:start       # local Supabase in Docker (migration writers, and Playwright tests)
npm run db:reset       # re-apply every migration, then seed.sql
npm run db:test        # pgTAP policy tests
npm run db:race        # concurrent hold, payment and check-in race tests
npm run db:new <name>  # new migration file
npm run db:check-order # verify migrations are append-only and newer than origin/main (D-066, D-096)
npm run db:types       # regenerate lib/supabase/database.types.ts
npm run db:accounts    # register the cloud dev project's test accounts (D-028, D-061)
npm run db:seed:demo -- --reset        # seed 60 Metro Cebu demo spaces + packages + photos + avatars + users to cloud dev (D-097)
npm run db:seed:demo:local -- --reset  # seed the same 60 Metro Cebu demo spaces to local Supabase (D-097)
npm run db:promote-admin -- <email>  # promote a confirmed production account to Administrator (Adrian only, D-091)
npm run stripe:listen  # forward Stripe sandbox events to the local webhook (Stripe CLI, D-070)
npm run webhook:simulate -- <reservation-id>  # send a signed test payment event to the local webhook
npm run docs:docx      # regenerate the course .docx files (needs pandoc)
npm run docs:docx -- <filter>  # only documents whose filename contains <filter>
```

Required CI checks on `main`:

- `checks`
- `pr-title`
- `db`
- `e2e`

These job names are a contract, because renaming one blocks every PR.

## Working rules

1. **Cite the source.** Non-obvious code, designs and PRs cite `FR-x.y` or `D-NNN`. If
   you cannot name a source, say you are assuming.
2. **Vague request: stop.** Say what is unclear, give 2–3 concrete options with a
   recommendation, and wait. If the answer shapes other work, open a `decision-needed`
   issue.
3. **Plan gate.** No code for a story until its design doc is merged (D-016), and no
   design doc until the shared flows it uses are merged (D-044). Before changing code,
   write your plan and get it confirmed.
4. **Small changes.** One concern per PR.
5. **Tests ride along.** A feature and its tests land together. Every table or policy
   change ships with negative tests for both questions: the wrong user gets **zero
   rows**, and the right user **cannot** make forbidden writes to their own rows.
6. **Verify, then claim.** Run the commands before saying something works, and say how
   you verified it in the PR. Never tick an acceptance box you did not check yourself.
7. **Update the docs you make stale, in the same PR.** That includes a rule that a
   postmortem settles.
8. **Synthetic data only** (D-013): invented people, `@example.test` emails.
9. **Never edit an applied migration.** Add a new one. A schema change regenerates
   `db:types` in the same PR.
10. **No schema changes outside migrations.** No dashboard SQL, and no AI or MCP tool
    writing to a shared database.
11. **If a whole test suite fails at once**, stash your change and re-run on `main`
    before reading your own diff.
12. **Use the glossary's words** in code, UI and docs.

## Git and pull requests

- **`main` is protected** (D-014, D-096). Every change is a pull request, squash-merged, and direct pushes to `main` are blocked. Any teammate can squash-merge once CI is green and the PR is approved (or enable auto-merge).
  - **Reviews:** 1 approving review from a teammate is required (D-014, D-096); nobody can approve their own PR. Domain-approval rules still apply where `DECISIONS.md` says so (designs D-016/D-073, flows D-044, restyled UI D-074).
- **Branch:** `feature/STORY-xx-short-desc`. The course requires it.
  - Several small branches per story are fine.
  - A fix uses the story it fixes; repo chores and shared flows use STORY-00 (D-044).
- **Commits on your branch:** `type(scope): subject`. Types: `feat fix docs style refactor perf test build ci chore revert`. The commit-msg hook checks this.
- **PR title:** `type(STORY-xx): summary`, with the summary starting in lowercase.
- **PR body:** fill in the template. It becomes the commit on `main`. Put `Closes #<task>` on the first line (and `Refs #<story>`).
- **UI changes show before/after screenshots** in the PR body, desktop and phone, each with a ring and a label on where to look (D-098). See [Screenshots for UI changes](docs/guides/working-with-git-and-prs.md#screenshots-for-ui-changes).
- **Every PR targets `main`. Never stack PRs.** To catch up with `main`, run `git merge origin/main` on your branch.

## If you are an AI agent

- **You may:**
  - create branches, commit, push feature branches, open pull requests, and request reviews;
  - comment on issues and PRs;
  - review PRs to [the agent review standard](docs/guides/reviewing-and-merging.md#ai-agents), and submit a review as an approval only when your human explicitly tells you to for that PR (D-034);
  - for your human's own stories: create the TSK issues from a merged design doc's §5 and attach them as sub-issues, edit their labels and assignees, and set their board fields and columns ([board guide](docs/guides/board-guide.md#commands-for-agents));
  - when your human asks, update any card on the project board, including another person's: move it between columns and set its fields. Comment on the issue when you move another person's card, and never move an open issue to Done, because closing the issue does that (D-035).
- **You may never:**
  - merge a pull request
  - approve a pull request without your human's explicit instruction for that PR, or one you opened
  - push to `main` or force-push
  - run `supabase db push` or `supabase link`
  - write to a shared database
  - change repository settings or rulesets
  - close issues, unless asked, and then only as "not planned"
- If a task seems to need one of these, that is the signal to stop and ask, not to find a way around it. `.claude/settings.json` blocks the main commands for Claude Code, but these rules apply to every tool.

### The story loop

Most work here is done by an agent while a teammate prompts it. When your human says
**"Start my Sprint 3 story"** or **"Continue my story"**, run this loop on your own.
Stop only at the 🛑 points.

1. **Find the story.** Run `git switch main && git pull`, then
   `gh issue list --assignee @me --label type:story --state open`. Read the story
   issue, the human's section of `docs/SPRINT-3.md`, and every `FR-x.y` and `D-NNN`
   the story cites. If they have more than one story, work on the lowest-numbered one
   that isn't blocked.
2. **Flows first.** [`docs/flows/README.md`](docs/flows/README.md) lists the shared
   flows, who draws each, what each waits for, and which story designs wait for them
   (D-044).
   - **Your human draws a flow that has no PR yet:** if the index says it waits for a
     flow that isn't merged, tell your human which, and skip it. Otherwise draw it
     before the story designs that wait for it, as that page says, on
     `feature/STORY-00-flow-<short-name>`. Open the PR with the title
     `docs(STORY-00): draw the <name> flow`, `Closes #<its issue>` as the first body
     line, `Refs #<story>` for each story that waits for it, and the reviewers that page
     names. 🛑 Stop until it merges.
   - **Your human's flow PR is open:** answer its review comments, then 🛑 wait for the
     merge.
   - **The story's design waits for someone else's flow that isn't merged:** 🛑 tell
     your human which flow, and who draws it. Review its PR meanwhile.
   - **Every flow the story's design waits for is merged, or its design is:** go on.
3. **Check the design gate.** Is `docs/design/STORY-xx-*.md` merged on `main`?
   - **No doc yet, and the sprint brief names someone else as its author** (for example,
     Adrian writes STORY-05's): 🛑 tell your human to wait for it.
   - **No doc yet:** write it from `docs/design/TEMPLATE.md` on `feature/STORY-xx-design`.
     Read the flows it uses and the design docs of the stories it depends on first. Its
     §1 links each flow and draws only this story's part. Open the PR (title
     `docs(STORY-xx): design <summary>`, first body line `Refs #<story>`, reviewer
     `dreeyanzz`, plus `fayeye-09` if the story has screens, D-042). In Sprint 3,
     Adrian writes the feature stories' designs, Luke adds their screens section and
     approves, and Maria's approval isn't needed (D-073, D-075). 🛑 Stop: no code until
     it merges.
   - **Design PR open:** answer its review comments, then 🛑 wait for the merge.
   - **Merged:** go on.
4. **Tasks.** If the story has no TSK sub-issues yet, create one per row of the design's
   §5, then remove `needs-design` from the story.
5. **Pick the next task** in the design's §6 build order whose dependencies are merged
   on `main`. 🛑 If every remaining task is blocked, tell your human what it waits for
   and who owns that.
6. **Build it** on `feature/STORY-xx-short-desc`, branched from a fresh `main`. Move its
   card to In Progress. Touch only the files the design names. Before writing Next.js
   code, read the relevant guide in `node_modules/next/dist/docs/`. Tests go in with
   the code.
7. **Verify.** Run `npm run check`, plus `npm run db:test` if you changed SQL, plus the
   manual checks in the design's §4. Fix until everything passes. Never report a check
   you did not run.
8. **Explain it.** Walk your human through the diff in plain English: what each file
   does, and why. They must be able to defend every line in the Final phase.
   🛑 Wait for their go-ahead.
9. **Open the PR.** Fill in the template: first line `Closes #<task>`, then
   `Refs #<story>`, the AI assistance section, and for a UI change the annotated
   before/after screenshots (D-098). Request review from a teammate (plus
   Adrian for `supabase/` or `.github/` changes, or the named owner for designs, flows
   and restyled UI, D-096), and move the task's card to Code Review.
   🛑 Stop until the PR merges or your human asks for the next task.

**Stop and ask** (your human asks Adrian, or Maria about what users see, D-042) when:

- the story or its design is unclear;
- the work needs another story's files, a table or policy that doesn't exist yet
  (Adrian writes those, except that Luke writes STORY-08's, STORY-10's and STORY-16's, D-066, D-094), or a
  change to a decision;
- the story needs a shared flow that has no doc in `docs/flows/` yet (D-044);
- the approved design, or a merged flow, turns out to be wrong;
- the same step has failed twice.

Never build your own copy of something another story owns. For example, don't run
`npx shadcn add` for a primitive that STORY-02 hasn't merged yet.

### Reviewing a pull request

When your human says **"Review PR #N"**, follow
[the agent review standard](docs/guides/reviewing-and-merging.md#ai-agents) (D-034):

1. **Check it yourself.** Read the PR, its task, its story, and the flows and design
   sections it touches. Check out the branch, run `npm run check` and `npm run build`
   (and `npm run db:test` for SQL), and the design's §4 manual checks against the local
   stack.
2. **Explain it.** Walk your human through the PR in plain English: the verdict, each file,
   and each finding with its severity. If they ask you to fix something on the author's
   branch, push the fix and list it in the review for the author to check.
3. **Post the review** in the standard's format, as a comment, or as a request for changes
   if something blocking remains.
4. 🛑 **Approve only on instruction.** Submit it as an approval only if your human then
   says to approve this PR, the required checks are green, nothing blocking remains, and
   you did not open the PR. Never merge.

## Windows: writing commit and PR text

Windows PowerShell 5.1 writes files with a byte-order mark (BOM) or as UTF-16.

- **Never** create a commit message or PR body with `Out-File`, `>` or `Set-Content`.
- **Use one of these instead:**
  - `git commit -m`
  - a Git Bash heredoc with a quoted delimiter (`<<'EOF'`)
  - `[IO.File]::WriteAllText($path, $text, [Text.UTF8Encoding]::new($false))`, followed by `git commit -F` or `gh pr create --body-file`
- The commit-msg hook and the `pr-title` check both reject a BOM.

The shell also rewrites text inside double quotes before `git` or `gh` receives it. That
garbles commit messages, PR and issue bodies, and comments:

- **PowerShell:** the backtick is the escape character, in `@"…"@` here-strings too, so
  Markdown code loses its backticks and some letters. `` `name` `` arrives as a line break
  followed by "ame", and `` `address` `` as a bell character followed by "ddress".
- **Git Bash:** anything between backticks runs as a command, in a heredoc with an
  unquoted delimiter too.
- **Both:** `$word` becomes the value of a variable of that name, usually nothing, and
  `$(…)` runs as a command.
- **So pass that text** in single quotes (in PowerShell, write `''` for an apostrophe), in
  a PowerShell here-string in single quotes (`@'…'@`, its closing `'@` at the start of a
  line), in a Git Bash heredoc with a quoted delimiter (`<<'EOF'`), or in a file with `-F`
  or `--body-file`.

## Documentation duties

Every non-trivial change leaves a trace in the right place:

| What happened                                                                                                                   | Where it goes                              |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Ordinary work                                                                                                                   | The PR body (it becomes the commit)        |
| A decision that another story builds on, that is costly to reverse, or that a reasonable teammate would have chosen differently | A new entry in `docs/DECISIONS.md` (D-044) |
| A flow that several stories share                                                                                               | `docs/flows/<name>.md` (D-044)             |
| A story's design                                                                                                                | `docs/design/STORY-xx-*.md`                |
| Something broke or cost real debugging                                                                                          | A postmortem in `notes/`                   |
| A new term, or a word used two ways                                                                                             | `docs/GLOSSARY.md`                         |
| An open question                                                                                                                | A `decision-needed` issue                  |
| A new script, command or environment value                                                                                      | The Commands block and `DEVELOPMENT.md`    |

## AI credit

- The person who opens the PR owns the work and must be able to explain every line. The Final phase includes code authorship verification.
- Disclose AI use in the PR's "AI assistance" section, and end the PR body with a `Co-Authored-By:` line naming the tool.
  - For Claude, use `Co-Authored-By: Claude <noreply@anthropic.com>`.
  - For other tools, see `docs/guides/using-ai-assistants.md`.
- Agents add the same trailer to commits they write.

## Docs map

- [`docs/README.md`](docs/README.md): map, ground-truth order, where things go
- [`docs/SPRINT-3.md`](docs/SPRINT-3.md): the Sprint 3 brief in plain English: who
  does what, who waits for whom, how to test, and the dates
- [`docs/SPRINT-2.md`](docs/SPRINT-2.md): the Sprint 2 brief, kept as the record of
  how Sprint 2 ran
- [`docs/SPRINT-1.md`](docs/SPRINT-1.md): the Sprint 1 brief, kept as the record of
  how Sprint 1 ran
- [`docs/DECISIONS.md`](docs/DECISIONS.md): decisions and what was rejected
- [`docs/GLOSSARY.md`](docs/GLOSSARY.md): the words to use
- [`docs/ONBOARDING.md`](docs/ONBOARDING.md): agent-run machine setup
- [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md): accounts, environments, secrets, daily
  loop
- [`docs/guides/`](docs/guides/): planning a story, git and PRs, reviewing and merging,
  testing, AI assistants, postmortems, the board
- [`docs/flows/`](docs/flows/README.md): the flows several stories share, drawn before
  the designs that use them (D-044)
- [`docs/design/`](docs/design/): one design doc per story, plus the template
- [`docs/course/`](docs/course/): SRS, planning worksheet, sprint plans, board snapshots
- [`notes/`](notes/): postmortems
