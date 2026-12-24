# HANDOFF: the starter itself

The template for projects is `_starter/templates/HANDOFF.md`. This file is the
starter's own state. It lives in `_starter/`, so bootstrap deletes it from
every copy along with the rest of the starter's documentation.

Status per 2026-12-25.

---

## Next Immediate Steps

1. **Bring every project to 0.9.1** with adopt from the tagged release, dry run
   first, and take the two steps by hand its changelog names under Security.
2. **G4: a release used through a full cycle** in every project without a
   breaking fix or a HIGH finding. Done when every project has closed at least
   one piece of work on that release, committed with its gate green
   (agent-check included), and no session recorded the hook, agent-check,
   docs-drift or adopt blocking or passing wrongly. Checked at the dry run of
   the release after it. It counts from 0.9.1: the audit of 2026-12-25 found
   HIGH findings that 0.9.0 shipped with (recorded under Done), as 0.8.0 to
   0.8.2, 0.7.0 and 0.5.0 had before it.

## Done

- 2026-10-05: the audit before the first public release,
  `_starter/AUDIT-2026-10-05.md`. Every finding was reproduced before it was
  reported and every fix mutation-checked (27 mutations, 27 caught). Windows
  11, Node 24.13.1: `node _starter/selftest.mjs` 120 passed, 0 failed, 0
  skipped; `node tools/docs-drift.mjs` 1 passed, 2 skipped;
  `node .claude/tools/agent-check.mjs` red only on the template's 67 slots,
  by design.
- 2026-10-05: the first public release, 0.1.0, tagged `v0.1.0`.
- 2026-10-05: the first CI run of `.github/workflows/selftest.yml`, run
  37326266758 on `v0.1.0`: 4 of 4 jobs green (macOS and Windows on Node 24,
  Ubuntu on 22 and 24). The step fails on any failed case, so each job had 0
  failed; the per-job counts are in the job logs, which need a signed-in
  GitHub account to read.
- 2026-10-06: code comments cut to the constraint they state (only comment
  lines changed, checked line by line), and every em dash rewritten: 0 left
  in the repository. No person named but the copyright holder; no project
  named.
- 2026-10-06: Antigravity loads `AGENTS.md`. A fresh session in a clone loaded
  `AGENTS.md` and `GEMINI.md` as workspace rules and quoted the last sentence
  of `AGENTS.md` before using any tool. From its terminal, agent-check exited 1
  (`1 passed, 1 failed, 2 skipped of 4`, the slots, by design) and docs-drift
  exited 0.
- 2026-10-06: `tools/docs-drift.mjs` checks `make <target>` in the gate against
  the Makefile (5 cases, each mutation-checked). `review-severity.md` compared
  with ECC: no verbatim text beyond a table header, so no MIT notice is owed.
  `node _starter/selftest.mjs` 125 passed, 0 failed, 0 skipped.
- 2026-10-06: the profile check compares Antigravity's global rules,
  `~/.gemini/config/AGENTS.md`, with the master (mutation-checked).
  `node _starter/selftest.mjs` 127 passed, 0 failed, 0 skipped.
- 2026-10-07: adopt gives an old `GEMINI.md` pointer its import line (7
  mutations, each caught by exactly the cases written for it). Audit findings
  L5 and L6 closed: bootstrap drops `tools/adopt.mjs`, the last Setup step
  drops `tools/bootstrap.mjs`, and silent-failure-hunter can only read (3
  mutations, 3 caught). Windows 11, Node 24.13.1: `node _starter/selftest.mjs`
  136 passed, 0 failed, 0 skipped; `node tools/docs-drift.mjs` 1 passed, 2
  skipped; `node .claude/tools/agent-check.mjs` red only on the template's 67
  slots, by design.
- 2026-10-07: release 0.2.0, tagged `v0.2.0`.
- 2026-10-07: adopt brought every project that uses the starter to 0.2.0, dry
  run first. Another session had run adopt from this folder before the release
  commit, with the same code. In every project, agent-check passed 4 of 4 and
  a second dry run found nothing left to change.
- 2026-10-07: the byte order mark in adopt's import helper is an escape again,
  and a self-test invariant fails on the character (red on that file before
  the fix). adopt refuses an uncommitted source and records
  `.claude/starter-version` (7 mutations); its report names a project where no
  gate runs agent-check (4 mutations); docs-drift fails once setup is done and
  no check ran (3 mutations). Each mutation was caught by exactly the cases
  written for it. Windows 11, Node 24.13.1: `node _starter/selftest.mjs` 153
  passed, 0 failed, 0 skipped; `node tools/docs-drift.mjs` 1 passed, 2
  skipped; `node .claude/tools/agent-check.mjs` red only on the template's 67
  slots, by design.
- 2026-10-07: release 0.3.0, tagged `v0.3.0`.
- 2026-10-07: adopt brought every project that uses the starter to 0.3.0:
  `.claude/starter-version` reads `v0.3.0` in each, agent-check passed 4 of 4,
  and a second dry run found nothing left to change.
- 2026-10-07: the agnostic review, `_starter/AUDIT-2026-10-07-agnostic.md`: 15
  findings, all fixed with the owner's approval, and an HTML comment that the
  slot pattern counted as a slot. The profile checks became opt-in for a
  marked master (5 mutations) and the slot fix has 1, each caught by exactly
  the cases written for it. Windows 11, Node 24.13.1:
  `node _starter/selftest.mjs` 157 passed, 0 failed, 0 skipped;
  `node tools/docs-drift.mjs` 1 passed, 2 skipped;
  `node .claude/tools/agent-check.mjs` red only on the template's 69 slots,
  by design.
- 2026-10-07: B5 and H7 recorded as accepted limits, so no audit finding is
  open, and `AGENTS.md` §11 says plainly which tool loads are observed and
  which are only documented.
- 2026-10-07: G1. adopt brings a seeded file that is still one of the
  starter's own earlier copies up to date, with a backup, and keeps one the
  project changed (5 mutations, each caught by exactly its cases).
  `node _starter/selftest.mjs` 165 passed, 0 failed, 0 skipped;
  `node tools/docs-drift.mjs` 1 passed, 2 skipped.
- 2026-10-07: release 0.4.0, tagged `v0.4.0`: MINOR, because the commits since
  0.3.0 include a breaking fix and a feat while the starter is 0.x.
- 2026-10-07: the dry run before 0.4.0 reached any project showed adopt
  rewriting a current seeded file over its CRLF line endings. Fixed (1
  mutation, caught), and released as 0.4.1, tagged `v0.4.1`: PATCH, one fix.
  `node _starter/selftest.mjs` 166 passed, 0 failed, 0 skipped.
- 2026-10-07: adopt brought every project that uses the starter to 0.4.1, dry
  run first: `.claude/starter-version` reads `v0.4.1` in each, agent-check
  passed 4 of 4, no report line says a gate skips agent-check, and a second
  dry run found nothing left to change. Every project that had not customised
  its silent-failure-hunter got the read-only one through G1.
- 2026-10-07: G2. A sample project, a command-line tool in Python with
  committed agent files, went from a fresh clone through every Setup step to
  its walking skeleton with the gate green, its 16 questions answered for the
  test. What it tripped on is fixed: docs-drift's post-setup guard never
  fired, because the story check runs from day one (4 mutations); one-word
  placeholders such as `<model>` passed agent-check unfilled, and bootstrap
  left the Name row to the agent (5 mutations); the Setup steps, the README
  gate and the Definition of Done now say what the run needed. Each mutation
  was caught by exactly the cases written for it. The slot hook blocked
  a Write given as an MSYS path in a real session, so that path needs no fix.
  Windows 11, Node 24.13.1: `node _starter/selftest.mjs` 172 passed, 0
  failed, 0 skipped; `node tools/docs-drift.mjs` 1 passed, 2 skipped;
  `node .claude/tools/agent-check.mjs` red only on the template's 70 slots,
  by design.
- 2026-10-07: G3. The public API is in `_starter/README.md`, approved by the
  owner: the commands with their flags and exit codes, what each check
  decides, the files adopt manages and where, adopt's six promises, and how
  the version moves from 1.0.0. Each claim was checked against the code
  before it was written down.
- 2026-10-07: release 0.5.0, tagged `v0.5.0`: MINOR, because the commits since
  0.4.1 include a breaking change while the starter is 0.x. CI run
  37632563737 on the release commit: 4 of 4 jobs green (Ubuntu on Node 22 and
  24, macOS and Windows on 24).
- 2026-10-07: adopt brought every project that uses the starter to 0.5.0, dry
  run first. The only change was `.claude/starter-version`, which reads
  `v0.5.0` in each; agent-check passed 4 of 4, a second dry run found nothing
  left to change, and no report line says a gate skips agent-check.
- 2026-10-07: G2 in private-agents mode. A sample team project (an HTTP API in
  Node.js, a shared team remote) went through every Setup step to its walking
  skeleton with the gate green, and a teammate's clone without agent files ran
  the `CONTRIBUTING.md` gate green. What it tripped on is fixed: no
  `CONTRIBUTING.md` existed for the people without agent files, and committed
  documents sent them to `AGENTS.md` (6 mutations); a `CONTRIBUTING.md` gate
  step missing from the `AGENTS.md` gate went unnoticed (4 mutations); the
  Copilot pointer was outside the pointer check (1 mutation).
- 2026-10-07: the brief became a form. Both trials asked seven questions about
  conventions the brief implied; `docs/BRIEF.md` is now a seven-part form whose
  conventions hold unless changed, and Setup asks once, in one message. A
  third trial on the same project, by an agent with no other context, asked 13
  questions where the free-text brief raised 19: none about conventions, ten
  about the domain and operations. What it was unsure of is settled in the
  Setup steps, and bootstrap lists `ARCHITECTURE.md` as later work (1
  mutation). Each mutation was caught by exactly the cases written for it.
  Windows 11, Node 24.13.1: `node _starter/selftest.mjs` 183 passed, 0
  failed, 0 skipped; `node tools/docs-drift.mjs` 1 passed, 3 skipped;
  `node .claude/tools/agent-check.mjs` red only on the template's 70 slots,
  by design.
- 2026-10-08: the self-test refuses to run from a git worktree. Run there, its
  copies shared the parent repository, and two fixture tags, `v9.9.9` and
  `v9.9.10`, landed in the real one; both were local only, never pushed, and
  are deleted. In a worktree it now exits 1 at once; from a full clone it runs
  as before.
- 2026-10-08: release 0.6.0, tagged `v0.6.0`: MINOR, because the commits since
  0.5.0 include a feat while the starter is 0.x. Before it, each of its nine
  commits passed the self-test and docs-drift in an isolated clone. CI run
  37671277998 on the release commit: 4 of 4 jobs green (Ubuntu on Node 22 and
  24, macOS and Windows on 24).
- 2026-10-08: adopt brought every project that uses the starter to 0.6.0, dry
  run first. The changes were `.claude/tools/agent-check.mjs`, its old copy
  backed up, and `.claude/starter-version`, which reads `v0.6.0` in each;
  agent-check passed 4 of 4, a second dry run found nothing left to change,
  and no report line says a gate skips agent-check.
- 2026-10-08: guardrails and the local gate, from the owner's update. `AGENTS.md`
  §6 and the review ladder cover server secrets in client code, queries not
  scoped to the session's owner, a browser-facing database without its
  row-level rules, and destructive down-migrations; the interface rules cover
  labels, loading states and destructive actions; the PRD has a Legal and
  privacy section. `node tools/gate.mjs` runs the gate as written, and the
  pre-push hook bootstrap wires runs it before every push, so a new project
  needs no CI service; a real push to a local remote is refused while the gate
  is red and goes through once it is green (8 mutations).
- 2026-10-08: release 0.7.0, tagged `v0.7.0`: MINOR, because the commits since
  0.6.0 include a feat while the starter is 0.x. CI run 37745022231 on the
  release commit: 4 of 4 jobs green (Ubuntu on Node 22 and 24, macOS and
  Windows on 24).
- 2026-10-08: adopt brought every project that uses the starter to 0.7.0, dry
  run first. The changes were `.claude/hooks/guard-slots.mjs`, its old copy
  backed up, and `.claude/starter-version`, which reads `v0.7.0` in each;
  agent-check passed 4 of 4, and a second dry run from a clean clone of the
  tag found nothing left to change. adopt writes neither `.githooks/` nor
  `tools/gate.mjs`: an existing project puts its gate into a pre-push hook
  itself, or keeps the hooks it already runs.
- 2026-10-08: a HIGH in 0.7.0, fixed. bootstrap set `core.hooksPath` over
  hooks that already ran: a repository's own files in `.git/hooks`, or a
  hooks path set before, by husky or a machine-wide directory, all stopped
  running without a word. It now wires `.githooks/` only where no hooks run,
  and otherwise says to add the gate to their pre-push hook. The bootstrap
  calls those cases check read no global git config, so a maintainer's own
  hooks path cannot turn the suite red. Windows 11, Node 24.13.1: 199 passed,
  0 failed; 5 of 5 mutations caught exactly.
- 2026-10-08: adopt names a kept seed that the starter changed after the
  project's recorded release, with the `git diff` to read. The review ladder
  asks each project for its own shapes, so its copy is customised and kept,
  and 0.7.0's two new CRITICAL shapes reached no project that had added one,
  with nothing to say so. The first notices come with the release after
  0.7.0: a project already on 0.7.0 is not told about those two. A recorded
  release the starter lacks gets no notice rather than a false one. Windows
  11, Node 24.13.1: 202 passed, 0 failed; 4 of 4 mutations caught exactly.
- 2026-10-08: the owner's second template update, where it holds for any
  project. `AGENTS.md` §6 checks configuration at startup, keeps production
  errors quiet, checks uploads on the server, and adds bot protection,
  database constraints, a fixed number of queries per list, a not-found page
  that leads back, live password rules and a one-time code field that takes
  paste and autofill. Each story starts in a fresh session, and Setup reports
  the skills §2.1 lists that are not on disk, with how to install each.
- 2026-10-08: adopt seeds `tools/gate.mjs` into a committed project that has
  none, as a new project gets it, and its docblock no longer says a hook
  calls it: an adopted project may have no hook. Wiring it to a pre-push
  hook stays the project's call; a private-agents project gets no tracked
  seed, as before. Windows 11, Node 24.13.1: 203 passed, 0 failed; 1 of 1
  mutation caught exactly.
- 2026-10-08: the starter's own README and changelog moved to its root, and
  the project templates for `README.md`, `CHANGELOG.md` and `HANDOFF.md` to
  `_starter/templates/`: the root had shown an empty template changelog while
  the real history sat in `_starter/`. bootstrap writes the templates over the
  starter's files and removes the `.github/workflows/` folder it used to leave
  empty; adopt seeds from the templates, and its kept-seed notice reads a
  release from before the move at the old path. Windows 11, Node 24.13.1: 209
  passed, 0 failed; 6 of 6 mutations caught exactly.
- 2026-10-08: every document reworked so that a reader new to coding agents
  and an expert both find their way. The README says what the starter is for,
  how a project runs, how to start one and how to update it, with the words
  it uses; each rule lives in one file and the others refer to it. A
  sentence-by-sentence comparison of all documents found 22 repeated pairs
  before and one after: the two pointer files, which each name their own
  tool. The self-test now fails on any relative link or heading anchor that
  leads nowhere. The two audit reports and `_starter/INTAKE.md` are removed;
  every tag up to v0.7.0 still holds them. Windows 11, Node 24.13.1: 210
  passed, 0 failed; 1 of 1 mutation caught exactly.
- 2026-10-08: release 0.8.0, tagged `v0.8.0`: MINOR, because the commits since
  0.7.0 include a feat while the starter is 0.x. Before it, the README and the
  guide were read against every changelog entry, which found two defects that
  were fixed inside the release: three entries filed under Removed, and a
  README that promised the pre-push gate to adopted projects, which adopt does
  not wire. CI run 37798246151 on the release commit: 4 of 4 jobs green
  (Ubuntu on Node 22 and 24, macOS and Windows on 24).
- 2026-10-08: adopt brought every project that uses the starter to 0.8.0, dry
  run first. It refreshed the copies of `.claude/agents/silent-failure-hunter.md`
  and `.github/copilot-instructions.md` that were never customised, seeded
  `tools/gate.mjs` where agent files are committed, and named every customised
  file the starter had changed since v0.7.0, with its `git diff`. It changed
  tracked files only where agent files are committed; agent-check passed 4 of
  4 in every project, and a second dry run found nothing left to change.
- 2026-10-09: a pushed version tag now publishes its GitHub Release, through
  `.github/workflows/release.yml`, with the version's changelog section as
  the notes: no release had ever been published, so "watch releases" reached
  no one. Its notes step was run by hand against this changelog: v0.8.0 gives
  that section, word for word, and a version with no section fails. bootstrap
  removes the workflow from projects with the self-test workflow. It first
  runs at the next tag. Windows 11, Node 24.13.1: 210 passed, 0 failed; 1 of 1
  mutation caught exactly.
- 2026-10-21: the owner's third template update, where it holds for any
  project: baseline security headers, a version for every production
  dependency with the lockfile committed, an idempotency key before a webhook
  changes state, tabular figures, a neutral mark for a missing value, the
  unit on every chart, three PRD slots, and the review ladder's first HIGH
  shapes. Windows 11, Node 24.13.1: 210 passed, 0 failed; prose only, so no
  new case.
- 2026-10-21: release 0.8.1, tagged `v0.8.1`: a patch, because the commits
  since 0.8.0 are template rules and a release workflow with no feature or fix
  of their own, released so that new projects get the rules now. CI run
  39591503965 on the release commit: 4 of 4 jobs green. The tag's push ran the
  release workflow for the first time (run 39591750026), and it published the
  GitHub Release v0.8.1 with that version's changelog section as the notes.
  The tags before it have no Release; publishing them by hand is optional.
- 2026-10-21: adopt brought every project that uses the starter to 0.8.1, dry
  run first. It changed only `.claude/starter-version`, and named every
  customised file the starter had changed since v0.8.0. agent-check passed 4
  of 4 in every project, and a second dry run found nothing left to change.
- 2026-11-12: the owner's fourth template update, where it holds for any
  project: `docs/DEPLOYMENT.md`, which bootstrap lists with `ARCHITECTURE.md`
  as later work; the data model, auth and API conventions in
  `ARCHITECTURE.md`; milestones and a working set per story; the other
  journeys in the PRD; layout and dials in `DESIGN.md`; and §6 rules for
  absolute URLs, client imports, `.dockerignore`, timeouts, failed reads,
  working controls and button labels. Windows 11, Node 24.13.1: 210 passed,
  0 failed; the changed case caught 2 of 2 mutations, each red alone.
- 2026-11-12: a scan for near-duplicate sentences and clauses across the
  tracked documents. The slot hook, the brief given in chat, the import
  line's history and "ask me" now each have one home. The pairs left are the
  two pointer files, the WIP rule `docs/TODO.md` keeps for readers without
  `AGENTS.md`, the hunter's own list, and documents bootstrap deletes from a
  project. Windows 11, Node 24.13.1: 210 passed, 0 failed.
- 2026-11-12: release 0.8.2, tagged `v0.8.2`: a patch, because the commits
  since 0.8.1 are template documents and rules with no feature or fix of
  their own. CI run 43221455432 on the release commit: 4 of 4 jobs green. The
  tag's push ran the release workflow (run 43221740272), which published
  GitHub Release v0.8.2, marked latest.
- 2026-11-12: adopt brought every project that uses the starter to 0.8.2, dry
  run first. It changed only `.claude/starter-version` and named no kept seed
  as changed since v0.8.1; agent-check passed 4 of 4 in each, a second dry
  run found nothing left to change, and no project's git status changed.
- 2026-11-12, G4 for 0.8.0, at this dry run: every project committed work on
  it before 0.8.1 arrived, every project's gate runs agent-check (adopt names
  none without), and no project's handoff or changelog records a starter tool
  blocking or passing wrongly. Whether each gate was green on that work only
  the projects' own hooks and CI saw; their sessions are asked to confirm it.
- 2026-12-04: the owner's fifth template update, where it holds for any
  project: docs-drift runs each reader a project lists in `READERS` against a
  source it cannot read and fails unless the reader prints its failure line,
  and §6 Security gives an AI agent only the tools its task needs. The
  self-test now indents every line of a failure's detail, because a FAIL line
  inside one read as a second failed case to `mutate.mjs`. 7 of 7 mutations
  caught exactly, four of them run again after that fix. A review before the
  release added three fixes: a timeout stops the reader's whole process tree,
  since killing only the shell left the reader running and holding the
  self-test's folder; a reader that could not start fails, though the
  shell's own error line can match `reports`; and the check no longer counts
  as a document compared with code. Windows 11, Node 24.13.1: 218 passed, 0
  failed in Git Bash; 5 of 5 mutations of those fixes caught exactly. A run
  there with MSYSTEM unset still ran sh: the MSYS2 runtime passes MSYSTEM to
  every Windows program it starts. Run from PowerShell, cmd.exe exits 1 for
  a command it cannot find, not 9009, so the check learns cmd.exe's own line
  instead, and CI runs the self-test in PowerShell too.
- 2026-12-04, G4 for 0.8.2: every project closed work on it, and no
  project's records name a starter tool blocking or passing wrongly. G4
  restarts all the same, because the review before 0.9.0 found HIGH findings
  that 0.8.0 to 0.8.2 shipped with: the hunter agent never loaded, for want
  of a `name` in its frontmatter; a self-test case could dismantle a clone
  kept in a folder of another name; and `AGENTS.md` promised an adopted
  project a pre-push gate that adopt never installs.
- 2026-12-04: release 0.9.0, tagged `v0.9.0`: a minor release, for the new
  reader check, with fixes to the tools and corrected documents. Before the
  push, Windows 11, Node 24.13.1: 233 passed in Git Bash, and 232 passed with
  1 skipped, a bash-only case, in PowerShell; 17 mutations of the tool fixes
  and 5 of the last fixes caught exactly. CI run 47368752933 on the release
  commit: 5 of 5 jobs green, the new PowerShell job on Windows included. The
  tag's push ran the release workflow (run 47370091596), which published
  GitHub Release v0.9.0.
- 2026-12-04: adopt brought every project that uses the starter to 0.9.0, dry
  run first. It updated agent-check and the slot library, and the hunter
  agent and `tools/gate.mjs` where a project had never changed them, and it
  named the kept seeds the starter changed since v0.8.2 for each project's
  session to review. agent-check passed 4 of 4 in each, a second dry run
  found nothing left to change, and no project's git status changed.
  Observed the same day: once the hunter's file named it, Claude Code listed
  the agent in the session that made the change.
- 2026-12-25: an audit of 0.9.0, every tool and every document, for fixes
  only. Three findings were HIGH: `bootstrap --private-agents` called agent
  files private that git still tracked; a gate section with no code block of
  its own ran the next block in the file on every push; and a push from a
  linked worktree let a test in the gate commit to the project's own branch.
  The changelog holds the rest. Three reviews by an agent that had not written
  the fixes found twenty more defects before the commits. The four HIGH ones
  were all in the new slot rule: once a slot may wrap, a `<` and a `>` lines
  apart look like a pair, and each exception for that hid a real slot. The rule
  now asks more of a `>` the further it is from its `<`. Each finding was
  reproduced before it was fixed, except the `.env` deny rules, which rest on
  the path patterns in the Claude Code documentation. The self-test now pushes
  its fixture to a path and not to `origin`, which in a copy bootstrap failed
  to reset is still the starter's own remote. The dry run into every project
  before the release found one more: adopt called a settings file current that
  still had the old `.env` patterns. Of 324 cases, on Windows 11 with Node
  24.13.1: 323 passed, 0 failed, 1 skipped in Git Bash, and 322 passed, 0
  failed, 2 skipped in PowerShell. Ubuntu in WSL, Node 24.15.0: 320 passed, 0
  failed, 4 skipped. No case was skipped on all three. 125 mutations caught
  exactly.

## Decisions taken

- Team repositories keep agent files private (`bootstrap --private-agents`).
  adopt refuses to write a private file that git does not ignore.
- adopt never wires the slot hook while `AGENTS.md` has slots: in a project
  with a running session it would block real work.
- The public history starts at the import of 2026-10-05. The private history
  before it describes other private repositories and is not published.
- The owner installs skills; an agent never fetches one (`AGENTS.md` §2.1).
- The starter's `LICENSE` stays out of projects; the tool files carry its
  SPDX notice instead.
- 1.0.0 comes when all of these hold; until then the starter stays at 0.x,
  released by the rules of `AGENTS.md` §7 (2026-10-07):
  1. every project the starter is used in runs the current release: adopt's
     dry run finds nothing to change, `.claude/starter-version` names the
     release, and the report has no line saying no gate runs agent-check;
  2. no audit finding is open, and CI is green on Ubuntu, macOS and Windows
     for the release commit;
  3. every tool row in `AGENTS.md` §11 says observed, or says plainly why not;
  4. the starter is agnostic: it names no project it is used in, assumes no
     language or stack, and holds no preference of its owner as a rule. The
     license and copyright notices are the owner's, and stay;
  5. G1 to G4 are done: G1 to G3 are recorded under Done, and G4 is in Next
     Immediate Steps.
- Releases and tags happen only when the owner asks, following the release
  steps in `_starter/README.md`; a pushed tag is never moved (2026-10-07).
- From 1.0.0 a version protects the public API in `_starter/README.md`
  (2026-10-07). A fix that brings a tool back to its documentation is PATCH
  even when it can turn a gate red, because the documentation is the
  contract; its changelog entry says that it can.
- G4 is measured by use, not by time (2026-10-07): time that passes without
  the release being used proves nothing.
- The brief is a form, and Setup asks once (2026-10-07): the convention
  questions both trials raised cost the owner a reply and prevented nothing.
- The starter supports harnesses, not models (2026-10-07): a model behind a
  harness changes nothing it relies on; adding a harness follows
  `_starter/README.md`.
- A project's checks run on the machine that made the change, before every
  push, not in a CI service (2026-10-08, the owner's rule for every project).
  The template's design choices stay the owner's per project: the starter
  names no colours, grid or component library, and no skill list. A skill an
  owner uses in every project belongs in that owner's operator profile.
- The owner's second update of 2026-10-08 was applied where it holds for any
  project. Not applied: segmented one-time code boxes, which break paste,
  autofill and screen readers; button padding, which is style and lives in
  `DESIGN.md`; `node tools/gate.mjs` in the allow list, which would run any
  line written into the gate block, an install included, without a prompt;
  third-party install commands, none verified and one malformed; and an e2e
  example naming an unverified package. The ladder's outer-layer exception
  stops at payments, authorization and the audit trail, where §6 says
  middleware alone is never sufficient.
- The owner's third update of 2026-10-21 was applied where it holds for any
  project. Not applied: a rule against a greeting banner and one toolbar row
  for data controls, which are layout choices for `DESIGN.md`, the second
  able to break reflow on a narrow screen; and metric cards joined in a strip
  with 1px dividers, which is style. The manifest rule bans floating versions
  and asks for the lockfile, without exact pins in the manifest, which the
  lockfile already gives. The license policy is a non-functional requirement
  rather than a legal-and-privacy line, because Setup deletes that section
  from a product that keeps no personal data.
- The owner's fourth update of 2026-11-12 was applied where it holds for any
  project. Not applied: a Playwright config and `npx playwright test` as the
  e2e default, which assume one stack and add a dependency nobody approved; a
  mandatory list of four skills in §2.1, because skills an owner uses in every
  project belong in that owner's operator profile, an agent never installs
  one, and three of the four could not be checked against a source; file
  names in the §3 map, which is each project's own; visual rules in
  `DESIGN.md`, which holds the owner's direction while the filter against
  generic output is the owner's skills, and one of them named a Tailwind
  token; a 44 px target, where WCAG 2.2 AA asks for 24 px and anything larger
  is a design choice; a `TESTING.md` in every project, which would repeat the
  acceptance criteria and the gate, so it stays a document a project adds
  when someone else tests it; and a rule against synthetic test evidence,
  which item 9 of the Definition of Done already is.
- The owner's fifth update of 2026-12-04 was applied where it holds for any
  project. The failed-read check runs only the readers a project lists, since
  no file name or code pattern finds one in every stack. It looks for the
  failure line each reader declares, not for a non-zero exit, which a command
  that never started gives too. A shell's sign that the command could not
  start fails on its own: exit 126 or 127 from sh, and from cmd.exe exit 1
  with the line it prints for a missing command. `node tools/docs-drift.mjs`
  left the allow list because it now runs those commands through a shell,
  the reason `node tools/gate.mjs` never joined it. Not applied: a mandatory
  third-party skill, i-have-adhd (github.com/ayghri/i-have-adhd), in
  `_starter/operator-profile.md`, for the reasons the fourth update's skill
  list was not, and an install line that has the agent fetch the skill's
  repository and follow it. Asked again on 2026-12-07, as one line in that
  file naming the skill, its repository and an install command pointing at
  the repository's `AGENTS.md`: still not applied. That file is the example
  any owner may start from, not one owner's profile, so a skill it names
  would be a rule for owners who never chose it. The install command would
  also have the agent fetch and follow another repository's file, which
  `AGENTS.md` §2.1 rules out.
- In a private-agents project, `CONTRIBUTING.md` carries the gate and the
  commit rules only (2026-10-08): the gate and CI hold the mechanical part,
  and the security rules and the Definition of Done stay with the agents in
  `AGENTS.md`, with no second copy to keep in step.
- Two findings of the audit before 0.1.0 are accepted limits, not open work
  (2026-10-07). B5: the deny rules keep secret files from the Read tool and
  the common shell readers, even in `bypassPermissions` mode, but an
  interpreter one-liner still reads them; only the sandbox stops that, and it
  does not run on native Windows. H7: nothing ties a commit to its changelog
  entry, because entries are not keyed to commits and such a check would be
  noise; the maintenance steps put the entry first.
- The audit of 2026-12-25 left these as limits, because each needs a parser or
  an option that costs more than the case it covers: docs-drift judges
  `cd web && npm run build` against the root manifest; the slot check does not
  see `**TBD**` or `TBD, see Q3` in a table cell, and takes `<input disabled>`
  for a slot; `bootstrap --private-agents` cannot take a file out of earlier
  commits, so its report warns instead; and bootstrap and adopt set no timeout
  on their own git calls.
- Whether Antigravity loads `AGENTS.md` natively or through the `GEMINI.md`
  import needs no further test: adopt gives every old pointer the import, so
  it loads either way, and the tested session loaded it once with both present.
- `.claude/rules/review-severity.md` needs no import in Claude Code: every
  file in `.claude/rules/` loads at session start, as session transcripts and
  the Claude Code memory documentation show. A note in the ladder once said
  nothing loaded it.
- A project file keeps a rule it needs even where the example operator
  profile repeats it, as `/gate` keeps two of its verification rules: the
  operator profile is optional (2026-12-04).

## Blocked and pending

- Confirming the Gemini CLI import, and that Codex, Cursor and Copilot load
  `AGENTS.md` (§11), waits on a session in each tool. Codex and Gemini CLI
  are not installed where the starter is maintained, and no Cursor or Copilot
  session has been run there. Until one runs, §11 says documented, not yet
  observed.

## Daily commands

```bash
node _starter/selftest.mjs                         # the starter's tests: green before any commit
node _starter/mutate.mjs mutations.json            # break a fix on purpose, in copies: the right case goes red
node tools/docs-drift.mjs                          # the starter's gate, with the self-test
node .claude/tools/agent-check.mjs                 # agent config (red on template slots, by design)
node tools/adopt.mjs --into ../some-project --allow-unreleased   # verify a release candidate (dry run)
node tools/adopt.mjs --into ../some-project                      # from a release tag: dry run first
node tools/adopt.mjs --into ../some-project --apply
```
