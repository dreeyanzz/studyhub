# Working with git and pull requests

## Branches

**Format:** `feature/STORY-xx-short-desc`, with 2–4 lowercase words joined by hyphens.
The course requires this format, and the `pr-title` check enforces it.

- A fix uses the story whose code it fixes.
- A repository chore uses STORY-00.
- A shared flow uses STORY-00 too, because it serves several stories (D-044).

Start every branch from an up-to-date `main`:

```bash
git switch main
git pull
git switch -c feature/STORY-03-login-page
```

## Commits

**Format:** `type(scope): subject`, for example `feat(STORY-03): add the login form`.

- **Types:** `feat fix docs style refactor perf test build ci chore revert`.
- **Subject:** starts with a lowercase letter, uses the imperative ("add", not "added"), and has no full stop at the end.
- **Hooks:** the commit-msg hook rejects a byte-order mark and any subject that is not `type(scope): summary`. It does not check the case of the subject, the mood, or a trailing full stop — the `pr-title` check enforces the lowercase summary, and only on the PR title, which is the commit that lands on `main`. The pre-commit hook formats and lints the files you staged.

Keep commits small and focused. They are squashed when the PR merges, so the branch
commits are for you and your reviewer. The PR title and body are what stays on `main`.

## Commit messages and PR bodies on Windows

Windows PowerShell 5.1 writes files with a byte-order mark (BOM), or as UTF-16. Both break
commit messages and PR bodies, and the commit-msg hook and the `pr-title` check reject a
BOM.

- **Short message:** `git commit -m "feat(STORY-03): add the login form"` works in any
  shell.
- **Long message or PR body:** write it in Git Bash with a heredoc whose delimiter is
  quoted (`<<'EOF'`), or in your editor saved as UTF-8 without BOM.
- **PowerShell, if you must:**
  `[IO.File]::WriteAllText("$PWD\msg.txt", $text, [Text.UTF8Encoding]::new($false))`,
  then `git commit -F msg.txt`.
- **Never, in PowerShell 5.1:** `$text | Out-File msg.txt`, `$text > msg.txt`, or
  `Set-Content msg.txt $text`.

The shell also rewrites text inside double quotes before `git` or `gh` sees it. Plain text
like the short message above is safe, but Markdown is not:

- **PowerShell** treats the backtick as an escape character: `` `name` `` arrives as a
  line break followed by "ame".
- **Git Bash** runs anything between backticks as a command.
- **Both** replace `$word` with the value of a variable, usually nothing.

For a message, body or comment with backticks or `$`, use single quotes (in PowerShell,
`''` for an apostrophe), a PowerShell here-string in single quotes (`@'…'@`), a Git Bash
heredoc with a quoted delimiter (`<<'EOF'`), or a file.

## Opening a pull request

```bash
git push -u origin HEAD
gh pr create
```

You can also open the link that `git push` prints.

- **Title:** `type(STORY-xx): summary`, with the summary in lowercase.
- **Body:** fill in the template.
  - First line: `Closes #<task>`. Add `Refs #<story>`.
  - Delete lines that do not apply rather than leaving them empty. An empty `Closes #` or `Co-Authored-By:` line fails the check, and so does an HTML comment.
- **AI help:** if AI helped, say so under "AI assistance" and keep the last line as `Co-Authored-By: <tool> <email>`. Otherwise, delete that line.
- **Screenshots (UI changes):** fill in "Before and after" as the next section says (D-098).
- **Reviewer:** ask any teammate (GitHub automatically asks Adrian on `supabase/` and `.github/` changes; ask the named owner by hand for designs, flows and restyled UI, D-096).
- **Board:** move your task card to Code Review.

## Screenshots for UI changes

Every pull request that changes what a user sees shows it (D-098). A reviewer should be
able to judge the change from the PR alone, without checking out your branch.

1. **Shoot both sides on the local stack** with the seeded `@example.test` accounts,
   never cloud data (D-013). "Before" is `main` (`git switch --detach origin/main`; the
   dev server reloads), "after" is your branch. Use the same page, account, data and
   window size for both.
2. **Cover what the change touches:** desktop (1280 px) and phone (360 to 390 px), and
   every role that sees it (Seeker, Host, Administrator).
3. **Mark where to look.** Draw a ring or arrow on the changed spot, with a short label
   ("New: Check payment status"). In "before", mark the same spot ("No way to the payment
   status page"). Any image editor works; agents draw the rings with Playwright.
4. **Put them side by side** under a "Before and after" heading, one heading per screen or
   issue, with a caption that says what the pair shows and why it matters. If a UI change
   has nothing visible (deleted dead code, an invisible accessibility fix), say so in one
   line instead.
5. **Keep the images viewable after the merge.** The PR body becomes the commit on
   `main`, so its links must keep working.
   - **People:** drag the images into the PR description on GitHub.
   - **Agents:** push an image-only commit to `feature/STORY-xx-short-desc-screenshots`
     and link each file as `https://github.com/dreeyanzz/studyhub/blob/<branch>/<file>.png?raw=true`.
     Never open a PR from that branch, and never delete it.

PR #487 is the worked example: eight comparisons, each with a solid ring on what is new
and a dashed ring on where it was missing.

## Keeping your branch up to date

```bash
git fetch
git merge origin/main
```

Resolve any conflicts, run `npm run check`, then push. Day to day, you never need to
rebase or force-push. The one exception is repairing a stacked pull request (next
section), and a person does that, not an AI agent.

## Never stack pull requests

**Every PR targets `main`.** Squash merges put a new commit on `main`. So if your branch was built on top of another open PR's branch, it conflicts with itself once that PR merges.

If you already stacked one:

```bash
git fetch
git rebase --onto origin/main <last-commit-of-the-other-branch> <your-branch>
git push --force-with-lease
```

A person runs these commands, not an AI agent.

## Checks on every pull request

| Check      | What it verifies                                                                                      | Required? |
| ---------- | ----------------------------------------------------------------------------------------------------- | --------- |
| `checks`   | Install, typecheck, lint, format, unit tests, build                                                   | Yes       |
| `pr-title` | The PR title, the branch name, and the PR body                                                        | Yes       |
| `db`       | Migration order/immutability check (D-096), pgTAP tests, race tests, and generated types up to date   | Yes       |
| `e2e`      | The Playwright journeys and WCAG 2.1 AA accessibility sweep in `e2e/` on a seeded local stack (D-093) | Yes       |

All four required checks must be green. A PR also needs 1 approving review from a teammate, after which any teammate can squash-merge it or let auto-merge land it (D-014, D-096).

## Fixing common mistakes

| Problem                                    | Fix                                                                                                                         |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| You committed on `main` locally            | Run `git branch feature/STORY-xx-desc` to keep the work, then `git reset --hard origin/main` on `main`. Ask first if unsure |
| A commit message is wrong (not yet pushed) | `git commit --amend`                                                                                                        |
| The branch name is wrong                   | `git branch -m feature/STORY-xx-new-name`, push the new name, and open the PR from it                                       |
| `pr-title` failed                          | Edit the PR title or body on GitHub; the check runs again                                                                   |
| `format:check` failed                      | `npm run format`, then commit and push                                                                                      |
