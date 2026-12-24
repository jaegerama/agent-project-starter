# Changelog

All notable changes to the starter are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

This is the starter's own history. A project created from it starts with the
empty changelog in `_starter/templates/CHANGELOG.md`. History before the
public import of 2026-10-05 is not published.

## [Unreleased]

## [0.9.1] - 2026-12-25

Fixes only, from an audit of 0.9.0. An entry that can turn a gate red says so,
and two entries under Security ask for a step by hand in a project that already
exists.

### Security

- `tools/bootstrap.mjs --private-agents` called the agent files private while
  git still tracked them, as in a repository GitHub makes from the template:
  `.gitignore` does nothing for a tracked file. It now takes them out of git's
  index and keeps them on disk. Earlier commits still hold them, and switching
  to one overwrites the files, so the report says when to commit and when to
  copy them. In a private project set up by an earlier release,
  `git ls-files AGENTS.md CLAUDE.md GEMINI.md .claude .github/copilot-instructions.md`
  should print nothing. If it prints files, run `git rm -r --cached` on them and
  commit, once every developer has a copy: pulling that commit deletes the files
  from a clone.
- `tools/adopt.mjs` took a repository git could not read, such as one with
  another owner, for one that commits its agent files, and wrote tracked files
  into it. It now refuses, shows git's error and writes nothing.
- `.claude/settings.json` denied reading `.env` only in the folder a session
  starts in, not `backend/.env`. adopt keeps a project's settings, so replace
  `Read(./.env)` and `Read(./.env.*)` there with `Read(**/.env)` and
  `Read(**/.env.*)`.

### Fixed

- `tools/gate.mjs` and docs-drift took the first code block anywhere after the
  gate's heading. A gate section with no block of its own ran the next one in
  the file, a deploy script for example, on every push. Only a block inside
  that section counts now, so a gate written in a later section turns red until
  it moves under its heading.
- Pushing from a linked worktree let a test in the gate change the project's
  own repository: git sets `GIT_DIR` for the hook, so a test that made a
  temporary repository committed to the project's branch instead.
  `tools/gate.mjs` no longer passes on the variables that name a repository.
- The slot check missed a slot over 120 characters, one that wraps onto the
  next line, `<?>`, and `TBD` before a full stop, after a bold label or as a
  list item, so a gate can turn red on one of these. In fenced or inline code a
  slot still ends on its line. It no longer counts `<200 ms and >80%`, an arrow,
  a redirect such as `<in.sql >out.log`, `<Link href={route}>` or a PHP tag. A
  `>` after a space is now a comparison, as a `<` before a space always was, so
  a slot with a space before its `>`, or a number right after it, is no longer
  found.
- The slot hook let application code through in a worktree under
  `.claude/worktrees/`, because `.claude/` is a setup folder.
- docs-drift called commands missing that exist: a package manager alone in its
  code span took the next word as a script, and so did `pnpm run --if-present`,
  `pnpm tsc` for an installed binary, `make -j 4 test`, a target from an
  included makefile, and subcommands such as `pnpm licenses` and `yarn dedupe`.
  A gate with no script or target this check can look up, such as one of `npx`
  lines or `pnpm -r lint`, was passed as compared; it is now skipped, which
  turns a gate red once setup is done and no other check compares a document
  with code.
- `tools/bootstrap.mjs` ignored an argument it did not know: `--name My App`
  named the project "My", and `--private-agent` left the agent files committed.
  It also ran in a linked worktree or a submodule, where it made a second
  repository. It now refuses each of these.
- `tools/adopt.mjs` stopped at a broken or looping link in `docs/` or
  `scripts/` after it had written files, with no report. Where one of
  `AGENTS.md`, `CLAUDE.md` and `GEMINI.md` is a link to another, it wrote the
  import line into the rules, and where `AGENTS.md` links to a missing file, it
  wrote that file; it now reports the link. It rewrote its own files on every run
  where they have CRLF line endings, and replaced `.claude/starter-version`
  without a backup. Where the starter had changed them since, it called an
  unchanged older `CLAUDE.md` customised and a project's own
  `.claude/settings.json` current; the report now names the change.
- `docs/DEPLOYMENT.md` sent people to `AGENTS.md` for what each server runs and
  who may deploy, a file they do not have where agent files are private.

## [0.9.0] - 2026-12-04

A new check, for the readers a project lists, makes this a minor release. It
also fixes defects in adopt, bootstrap, the gate, the slot check and the
hunter agent, and corrects documents that said more than the checks do.

### Added

- `tools/docs-drift.mjs` checks the readers a project lists in `READERS`:
  each monitor or collector runs against a source it cannot read, and fails
  the check unless it prints the failure line declared for it. A reader that
  could not start fails as well, and so does one still running at the
  timeout, which stops its whole process tree. With no reader listed the
  check skips, so an empty list is never a pass. It compares no document
  with code, so after setup it does not stand in for a check that does.
  `AGENTS.md` §11 marks the rule as a mechanism for the listed readers only.
- `AGENTS.md` §6 Security: an AI agent gets only the tools its task needs,
  whether it works on the code or runs inside the application.

### Changed

- `.claude/settings.json` no longer lets `node tools/docs-drift.mjs` run
  without a prompt: it now runs the `READERS` commands through a shell, the
  reason `node tools/gate.mjs` was never on the list. adopt keeps a
  project's own allow list, so a project that lists readers removes the
  entry itself.
- A rule kept in two or three files now lives in one. The review ladder and
  `CLAUDE.md` no longer restate that Claude Code loads `.claude/rules/`, the
  project changelog template no longer restates the changelog-first rule of
  `AGENTS.md` §7, and `docs/PRD.md` follows Setup for a slot the brief leaves
  open and for when its Legal section goes.
- `docs/QUESTIONS.md`: a changed answer goes first in its cell, and the old
  one stays after it, struck through.

### Fixed

- `AGENTS.md` said things its checks do not. A slot is text of more than one
  word in angle brackets, since a single word is markup, and only the slots
  in `AGENTS.md` block code; at most one story is in WIP, not exactly one; a
  pointer file has at most 60 lines and names `AGENTS.md`; and section 11 now
  says how agent-check finds the master profile and compares its copies.
- An adopted project was promised a pre-push hook, and Setup steps written
  for a bootstrapped one. `AGENTS.md` §4 says adopt installs no hook, Setup
  says which steps apply after adopt, and the README says to copy
  `tools/gate.mjs` from the starter where adopt reports it missing.
- `AGENTS.md` §11 says the `.env.*` deny also covers `.env.example`, so the
  owner edits that file.
- The README no longer promises that from 1.0.0 only a major release changes
  how the checks behave: any release may, and its changelog entry says so.
- `.claude/agents/silent-failure-hunter.md` never loaded: Claude Code loads
  an agent only when its frontmatter has a `name`. The self-test now checks
  that every agent has one, equal to its file name.
- The slot check counted markup and comparisons a filled `AGENTS.md` may
  hold: a custom element such as `<my-widget>`, a closing or self-closing
  tag, a tag with a quoted attribute, and a comparison such as `p95 < 200
  ms`. Such a file kept the gate red and the slot hook blocking code.
- `tools/adopt.mjs` moved the slot hook by replacing its whole settings
  entry, so the other hooks in that entry were lost; now only the hook
  moves. Its refusal to adopt into the starter compared paths as text, so
  the starter's folder spelled in another case got through.
- `tools/bootstrap.mjs` reported a new repository and a wired pre-push hook
  when git was not on PATH to make them; each git line now says what git
  did, and what to run by hand when it failed. A shallow clone of the
  starter kept the starter's commit and origin; it is now recognised.
- `tools/gate.mjs` printed `exit 1` when its shell could not start, and hid
  why; it now prints the error.
- The self-test ran bootstrap's refusal case on its own root. bootstrap
  refuses by folder name, so in a clone under another name that run deleted
  the clone's history. It now runs on a copy.

## [0.8.2] - 2026-11-12

Template documents and rules only; bootstrap changes just to place the new
document in its report. No feature or fix in the tools, so this is a patch
release.

### Added

- `AGENTS.md` §6 Security: absolute URLs start from the public base URL,
  client code imports no server module, and `.dockerignore` keeps out of the
  image what `.gitignore` keeps out of the repository.
- `AGENTS.md` §6 Reliability, a new section: a timeout on every child process
  and network call, and a failed read reported as a failure, never as an
  empty result.
- `docs/DEPLOYMENT.md`: what a release must not lose, what a deploy can
  break, and how a release is made, checked and rolled back. bootstrap lists
  it as work for before the first deploy, and Setup deletes it when nothing
  is deployed.
- `AGENTS.md` §6 Interface: every control and link works, and a button or
  link says what it does.
- `docs/ARCHITECTURE.md` holds the API conventions, the data model with the
  constraints the database enforces, the auth and tenancy design, and each
  entity's lifecycle; `docs/TODO.md` has milestones and a working set per
  story; `DESIGN.md` has the dials and the layout per breakpoint; `docs/PRD.md`
  lists the other user journeys.

### Changed

- `docs/README.md` names the testing document a project adds when someone
  other than the author tests it `TESTING.md`: a matrix of test id, category,
  scenario, preconditions, input, expected result and status.
- `AGENTS.md`, `CLAUDE.md`, `docs/BRIEF.md` and the two READMEs no longer
  repeat each other on the slot hook, the import line, the brief given in
  chat, and "ask me".

## [0.8.1] - 2026-10-21

Template rules and a release workflow only: nothing here adds a feature to
the tools or fixes a defect in them, so this is a patch release.

### Added

- `AGENTS.md` §6: baseline security headers for an HTTP service, a version
  for every production dependency with the lockfile committed, an idempotency
  key checked before a webhook changes state, tabular figures for numbers in
  tables and summaries, a neutral mark for a missing value, and the unit on
  every chart.
- The review ladder ranks a webhook processed without its idempotency key as
  CRITICAL, and lists its first HIGH shapes: a floating dependency version,
  and money or metrics shown without tabular figures.
- `docs/PRD.md` asks which third parties process user data, how a breach is
  notified, and which dependency licenses the project accepts.
- Pushing a version tag publishes its GitHub Release, with that version's
  section of this changelog as the notes, so people who watch the repository
  hear of each release. bootstrap removes the workflow from projects, as it
  does the self-test workflow.

## [0.8.0] - 2026-10-08

### Added

- adopt names a seeded file it keeps although the starter changed it after the
  release the project records, with the `git diff` that shows the change. A
  project that adds its own shapes to the review ladder, as the ladder asks,
  keeps its copy, and until now received none of the starter's changes to it
  without being told.
- `AGENTS.md` §6: required configuration checked at startup, no stack trace
  in a production response, uploads checked on the server by size and actual
  content, bot protection on public forms, database constraints for what the
  data must never break, a fixed number of queries per list, a not-found page
  that leads back, password rules shown while typing, and a one-time code
  field that takes paste and autofill.
- adopt seeds `tools/gate.mjs` into a committed project that has none, as a
  new project gets it; wiring it to a pre-push hook stays the project's call.
- Setup's report names the skills `AGENTS.md` §2.1 lists that are not on
  disk, with how the owner installs each, which §2.1 now asks for; a skill
  used in every project belongs in the operator profile.

### Changed

- The starter's own README and changelog are at its root, where a visitor
  looks for them. A new project's `README.md`, `CHANGELOG.md` and
  `HANDOFF.md` come from `_starter/templates/`: bootstrap writes them, and
  adopt seeds `CHANGELOG.md` and `HANDOFF.md` from there. What a project
  receives is unchanged.
- The review ladder treats a gap an outer layer reliably blocks as a
  hardening note, except in payments, authorization and the audit trail.
- Each story starts in a fresh session, with `HANDOFF.md` carrying what the
  next one needs.
- The template documents state each rule once: why a decision needs its
  reason, the rules for stories and questions, and why pointer files hold no
  rules each live in one file, and the others refer to it. `AGENTS.md` opens
  with what it is, who reads it and what a slot is, and section 11 gives each
  tool its own row; the brief explains its terms; the README and
  `CONTRIBUTING.md` templates say the gate runs before a push, as the hook
  does.
- The README is written for readers new to coding agents as well as experts:
  what the starter is for, how a project runs, how to start one and how to
  update it to a new release, and the words it uses. It points to section 11
  of `AGENTS.md` and to the public API instead of copying them.
- `_starter/README.md` keeps what only it holds: what bootstrap does, the two
  modes, the public API, which now lists the `HANDOFF.md` adopt seeds once and
  the import line it adds to pointers, and the release steps, which now
  publish a GitHub Release so that people who watch the repository hear of
  each one.
- The PRD's performance slot names Core Web Vitals as one kind of budget.

### Removed

- `_starter/AUDIT-2026-10-05.md`, `_starter/AUDIT-2026-10-07-agnostic.md` and
  `_starter/INTAKE.md`. Every audit finding is closed or accepted, with the
  accepted ones and their reasons in `_starter/HANDOFF.md`; INTAKE repeated
  `AGENTS.md` and had fallen behind it. Every tag up to v0.7.0 still holds
  them.

### Fixed

- bootstrap no longer turns off hooks that already run: it leaves
  `core.hooksPath` unset where `.git/hooks` holds hooks of its own, and
  unchanged where the repository or the machine already sets it. The report
  says to add `node tools/gate.mjs` to their pre-push hook instead.
- bootstrap removes the `.github/workflows/` folder that deleting the
  starter's own workflow leaves empty, so a new project holds no CI folder.

## [0.7.0] - 2026-10-08

### Added

- `node tools/gate.mjs` runs the gate as `AGENTS.md` §4 writes it, or as
  `CONTRIBUTING.md` does where there is no `AGENTS.md`, and stops at the first
  failing line.
- bootstrap points git at `.githooks/`, whose pre-push hook runs the gate
  before every push, in whatever harness made the change.
- `AGENTS.md` §6 keeps server secrets out of client code, scopes every query
  to the user or tenant of the session, keeps a browser-facing database behind
  its row-level rules, and lets production migrations only move forward.
- The review ladder names both new security shapes as CRITICAL.
- `docs/PRD.md` has a Legal and privacy section for a product that keeps
  personal data or takes payments; Setup deletes it otherwise.
- `DESIGN.md` asks the owner for the spacing scale and how surfaces show depth.

### Changed

- A new project runs its checks on the owner's machine: the brief's
  conventions say so unless changed, and an agent adds no CI workflow unless
  the owner asks for one.
- The interface rules ask for a visible label on every field, a loading state
  in the shape of what loads, and a destructive action named in its label and
  confirmed, never marked by colour alone.
- Skills load only when the task at hand touches them.

## [0.6.0] - 2026-10-08

### Added

- docs-drift fails when the `CONTRIBUTING.md` gate has a command the
  `AGENTS.md` gate lacks, so an agent never runs less than people must.
- `AGENTS.md` §11 and `_starter/README.md` say how to add an agent harness:
  the harness, not the model behind it, decides what is loaded and enforced.

### Changed

- `docs/BRIEF.md` is a seven-part form the owner fills, with conventions that
  hold unless changed; a brief in free text still works.
- Setup asks every question in one message, what decides the build first, each
  with the answer the brief suggests where it suggests one.
- Setup says that a project's own port is proposed rather than measured, that
  a slot the brief answers in part asks for the rest, that a choice is never
  filled with "none" unless someone said so, and that a business rule a story
  needs is a question too.
- The README template's documents table and `docs/TODO.md` no longer send
  readers to `AGENTS.md`, which a private-agents repository does not commit.
- The PRD writes a non-functional requirement the brief leaves out as "not
  stated", and asks about it only when a story depends on it.
- The Definition of Done's authorization test no longer assumes roles.
- docs-drift's failure after setup also says that creating the file a check
  reads is enough.

### Fixed

- With `--private-agents`, bootstrap writes `CONTRIBUTING.md` from a template:
  the gate and the rules the people without agent files need. The ignore block
  and `AGENTS.md` §4 already sent them there, and nothing created it.
- agent-check holds `.github/copilot-instructions.md` to the pointer rules
  too, as `AGENTS.md` §11 already said it did. This can turn a gate red where
  that file grew rules of its own.
- bootstrap lists the slots of `docs/ARCHITECTURE.md` as later work, as that
  file says, not among those to fill before application code.

## [0.5.0] - 2026-10-07

### Added

- `_starter/README.md` defines the public API: the commands, checks, files and
  adopt promises a version number protects, and how the version moves.

### Changed

- **Breaking:** adopt installs releases only. It refuses a starter whose files
  differ from its latest release tag; `--allow-unreleased` overrides it for
  testing, and `--allow-dirty` implies it.
- `AGENTS.md` says how to write a placeholder meant to stay, such as a
  command's argument, so that the slot check does not count it.
- Setup says which slots are measured or planned rather than asked, when
  "none" may be written, and what to delete when nothing is deployed.
- The README points at the gate instead of copying it.
- The Definition of Done says Epic 0, as §0.1 does, and asks for a loading
  state only where there is an interface.

### Fixed

- Once setup is done, docs-drift fails until a check compares a document with
  code. The story-heading check no longer counts: the template's `docs/TODO.md`
  made it run from day one, so setup could end with nothing compared. This can
  turn a gate red: a committed project whose `tools/docs-drift.mjs` adopt
  updates, and which compares nothing with code.
- Every placeholder in the templates is one the slot check counts. One-word
  placeholders such as `<model>` read as HTML tags, so `AGENTS.md` passed
  agent-check with them unfilled.
- bootstrap fills the Name row of `AGENTS.md` §0 with the project's name.

## [0.4.1] - 2026-10-07

### Fixed

- adopt no longer rewrites a seeded file that differs from the starter's copy
  only in its line endings.

## [0.4.0] - 2026-10-07

### Added

- adopt updates a seeded file that still equals one of the starter's earlier
  versions, with a backup; a file the project changed is kept.
- `_starter/AUDIT-2026-10-07-agnostic.md`: a review of whether the starter is
  free of project, stack and owner assumptions.

### Changed

- **Breaking:** agent-check's profile checks run only when the master profile
  (`~/CLAUDE.md` or `~/.claude/CLAUDE.md`) carries the line
  `<!-- operator-profile -->`. To keep them, add the line to the master and
  copy the master over its copies again.
- agent-check compares every block marked `<!-- name:start -->` …
  `<!-- name:end -->`, whatever its name, between the master profile and
  `~/.claude/CLAUDE.md`.
- The `AGENTS.md` template no longer prescribes a commit language, a trailer
  policy or particular agent skills; each is a slot.
- The template's interface rules are WCAG 2.2 AA and an empty, a loading and an
  error state for every view that shows data; `DESIGN.md` keeps only the
  direction fields.
- The template's security, data and container rules apply only where a system
  has accounts, endpoints, a database or local containers; the data section
  can be deleted like the money section.
- The template states its lessons in general terms, and calls the ladder for
  minimal code by what it does, with a `simplification:` marker.
- The operator profile is described as optional, the public README asks for
  one before the first project, and the example leaves the trailer policy to
  whoever installs it.
- `.gitignore` and `.editorconfig` carry no stack-specific entries; Setup adds
  the stack's own.
- `AGENTS.md` §11 marks Codex, Cursor, Copilot and Gemini CLI as documented but
  not yet observed.
- The audit findings B5 and H7 are recorded as accepted limits.

### Fixed

- An HTML comment is no longer counted as an unfilled slot.

## [0.3.0] - 2026-10-07

### Added

- adopt refuses to copy starter files that have uncommitted changes;
  `--allow-dirty` overrides it to test adopt itself.
- adopt records the installed release in the project's
  `.claude/starter-version`.
- adopt reports a project in which no gate runs agent-check.

### Changed

- docs-drift fails once setup is done, that is once `AGENTS.md` has no Setup
  section, and no check ran; Setup asks for at least one check that runs.

### Fixed

- adopt's import helper wrote the byte order mark as a literal character; it is
  an escape again, and the self-test rejects the character in any file.

## [0.2.0] - 2026-10-07

### Added

- adopt adds the `@./AGENTS.md` import to a `GEMINI.md` pointer that lacks it.
- docs-drift checks the `make <target>` commands of a gate against the
  Makefile.

### Changed

- `AGENTS.md` §11 records that Antigravity loads `AGENTS.md` at session start.
- Code comments state their constraint in one or two lines.
- Documents, command output and test fixtures carry no em dash, and story
  headings read `### [STATUS] S0.1: title`.

### Removed

- bootstrap removes `tools/adopt.mjs` from new projects, and the last Setup
  step removes `tools/bootstrap.mjs`.

### Fixed

- The profile check compares Antigravity's global rules,
  `~/.gemini/config/AGENTS.md`, with the master.
- Statements in `AGENTS.md` and `_starter/INTAKE.md` that had fallen behind the
  code.

### Security

- silent-failure-hunter can only read (Read, Grep, Glob); it no longer has
  Bash.

## [0.1.0] - 2026-10-05

The first public release.

### Added

- The public repository, imported without the details of other private
  repositories.
- A landing page (`.github/README.md`), a maintenance guide
  (`_starter/README.md`) and the audit behind this release
  (`_starter/AUDIT-2026-10-05.md`).
- CI runs the self-test and docs-drift on Ubuntu, macOS and Windows, and
  `.gitattributes` keeps every checkout LF.
- An example operator profile (`_starter/operator-profile.md`), and the
  `@./AGENTS.md` import in `GEMINI.md`.
- docs-drift checks that at most one story is in WIP and that nothing past
  Epic 0 starts before it is done.

### Changed

- Each rule has one home: the review ladder in
  `.claude/rules/review-severity.md`, the working process in the operator
  profile, and only the owner's direction in `DESIGN.md`.
- `AGENTS.md` follows a framework's own layout (§3), decomposes the PRD first
  (§0.1), maps commit types to version bumps as Conventional Commits does (§7),
  and states what each rule is in each tool (§11).

### Fixed

- The docs-first hook failed open after a `cd`, and let through `docs/../`
  paths, NotebookEdit and application code under `tools/`.
- The gate-command check read package-manager subcommands as scripts, and
  passed `npm test` with no `test` script.
- bootstrap could dismantle a clone named `agent-project-starter`, took
  `--apply` as a project name, and left the starter's `LICENSE` in projects.
- Slots that wrapped onto a second line, and placeholder words such as `TBD`,
  went uncounted; the pointer check accepted an import inside code; the
  60-line pointer limit had two definitions; and the profile checks went red
  on machines without one particular layout.

### Security

- `git push -f`, `git clean` and the common home credential files are denied.
  The denies hold in `bypassPermissions` mode, but do not stop an interpreter.
- Agents never install, update or fetch a skill; the owner installs skills.

[Unreleased]: https://github.com/jaegerama/agent-project-starter/compare/v0.9.1...HEAD
[0.9.1]: https://github.com/jaegerama/agent-project-starter/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.8.2...v0.9.0
[0.8.2]: https://github.com/jaegerama/agent-project-starter/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/jaegerama/agent-project-starter/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.4.1...v0.5.0
[0.4.1]: https://github.com/jaegerama/agent-project-starter/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/jaegerama/agent-project-starter/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/jaegerama/agent-project-starter/releases/tag/v0.1.0
