# AGENTS.md: <PROJECT NAME>

> **What this file is.** The rules every AI coding agent follows in this
> project, written in one place. Agents read it at the start of every session,
> so a decision recorded here survives a new session, a `/clear` and a switch
> to another tool. People read it to see what the agents were told.
>
> **Who reads it.** Codex, Cursor and GitHub Copilot read this file directly,
> and Antigravity loads it, directly or through `GEMINI.md`. Claude Code reads
> `CLAUDE.md` and Gemini CLI reads `GEMINI.md`; each of those imports this
> file and adds notes for its own tool only, because two copies of a rule are
> two sources of truth and they drift apart. Section 11 lists every tool and
> what has been confirmed for it.
>
> **Slots.** A slot is a decision this project has not written down yet:
> text of more than one word in angle brackets, or an empty one, such as
> `<>` or TBD in a table cell. A single word in angle brackets, such as
> `<slot>`, reads as an HTML tag, and markup is not a slot; the exact rule is
> in `.claude/tools/lib/slot.mjs`. Only the slots in this file block code:
> each is filled before the first line of application code, because an empty
> one looks like a rule but decides nothing, and
> `node .claude/tools/agent-check.mjs` fails while one is left. A placeholder
> meant to stay, such as a command's argument, is written without angle
> brackets (`NOTES_DIR`).
>
> **For agents:** read this file in full at session start, and do not search
> the repository again for facts recorded here.

---

## Setup, while this file still has slots

The first job of any session in this folder until no slot is left. The owner's
only job is the brief; everything else below is the agent's.

**A project brought in with `tools/adopt.mjs`** gets this file from adopt but
no `docs/`, `README.md` or `DESIGN.md`. Its brief is its existing `README.md`
and `HANDOFF.md`. Skip steps 2 and 5; steps 3 and 6 touch this file only,
step 4 creates `docs/QUESTIONS.md`, and step 7 applies where
`tools/docs-drift.mjs` exists, which adopt seeds only where agent files are
committed.

1. **Get the brief into `docs/BRIEF.md`.** The owner fills in its sections or
   writes freely; a brief given in chat is copied there verbatim, under "The
   brief", before anything else. If there is no brief, ask for one and stop.
   A convention in its section 7 that the owner left in place is the owner's
   answer.
2. **Run the mechanical part:** `node tools/bootstrap.mjs --name "Project Name"
   --apply`, with the name from the brief, adding `--private-agents` when the
   brief says the repository goes to a shared team remote. If the brief does
   not say, that is the first question, because it decides whether this file
   is committed at all.
3. **Fill every slot the brief answers**: this file first, then `README.md`,
   `docs/PRD.md`, `docs/TODO.md`, `HANDOFF.md`, `DESIGN.md` if there is an
   interface, and `CONTRIBUTING.md` where agent files are private (bootstrap
   writes it only then); add the stack's dependency and build directories to
   `.gitignore` and its language settings to `.editorconfig`. Stack, commands
   and way of working are this project's own, taken from the brief. Nothing
   is carried over from another project, and a stack an operator profile
   mentions is background, not a default. Two kinds of slot are not asked:
   what this machine already runs (§10) is measured, with the date, while the
   project's own port is a choice, so it is proposed; and what follows from
   the stack once it is set (the directory map, the commands, the drift
   pairs) is written as the plan the walking skeleton makes true.
4. **Every slot the brief does not answer** becomes a numbered question in
   `docs/QUESTIONS.md` and stays a slot; one the brief answers in part keeps
   what it says and asks for the rest. Never fill one with a guess: a
   question may carry what the brief suggests, for the owner to confirm, and
   a choice is never filled with "none" unless the brief or the owner says
   so. A list item with nothing to hold is deleted.
5. **Decompose the PRD into `docs/TODO.md`**, step 1 of §0.1: Epic 0, the
   walking skeleton, then the core flows as atomic stories with testable
   criteria. A business rule a story needs and the brief does not settle is
   a question too.
6. **Delete what does not apply**: the Money section with no money; the Data
   section with no database; the Interface section and `DESIGN.md` with no
   interface; the server rows of §2, the paragraph about servers and
   `docs/DEPLOYMENT.md` when nothing is deployed; the Legal and privacy
   section of `docs/PRD.md` when no personal data is kept and nothing is sold.
7. **Adapt the example checks in `tools/docs-drift.mjs`** to this stack's
   manifest, so that at least one compares a document with code: once this
   Setup section is gone, docs-drift fails until one does, and neither the
   story-heading check nor the `READERS` check counts. A check on a file the
   walking skeleton creates SKIPs until then. Leave the rest SKIP and say
   why in §4.1.
8. **Report** how many slots were filled, how many became questions, which
   sections were deleted, which skills §2.1 lists are not on disk, with how
   the owner installs each, and the output of `node .claude/tools/agent-check.mjs`.
   Then ask every question in one message, ordered so that the ones deciding
   what gets built come first, each with the answer the brief suggests where
   it suggests one, so that one reply can answer them all. A brief given in
   chat never showed the conventions in section 7 of `docs/BRIEF.md`: list
   them on one line, to accept or change.
9. **Delete this Setup section, and `tools/bootstrap.mjs` where it exists,**
   once the slot check is green. Both have done their job, and an inert section
   still costs every future session its context.

## 0. Project context (fill this first)

This section replaces "explain the project in the first chat message". Context
that lives in a chat message is gone on a new session, a `/clear`, or a switch
to another tool. Context that lives in this file is not.

| | |
|---|---|
| **Name** | <PROJECT NAME> |
| **One sentence** | <what it is, who uses it> |
| **What it is NOT** | <what is deliberately not built: see the note below> |
| **Prose language** | <the language prose is written in> |
| **UI language** | <i18n dictionaries / single language / no UI> |
| **First deliverable** | <docs first / a walking skeleton / a specific feature> |

The "is NOT" half matters more than it looks: one sentence like "no public
signup" settles a whole family of design arguments without a meeting.

### Ratified decisions (do not re-litigate)

A numbered list, each with one line of WHY. The reason is what stops the
decision being reopened by whoever reads this next, including the next session
of an agent. A decision with no reason gets reopened; a decision with a reason
gets reopened only when the reason stops being true, which is correct.

1. <e.g. single repository, no monorepo tooling, because ...>
2. <e.g. who owns the source of truth for X, because ...>

## 0.1 From PRD to Done

Work in stages that can each be verified. Never build several unverified
features in one leap.

1. **Decompose the PRD into `docs/TODO.md`**, during setup: epics and atomic
   stories, each with acceptance criteria checkable from a terminal (command
   output, HTTP status, a database query). Epic 0 is the walking skeleton.
2. **Build the walking skeleton first**: entrypoint, test runner, the gate in
   §4, and one passing assertion. No story past Epic 0 starts until the gate
   exits 0.
3. **One story at a time.** At most one story is `[WIP]`. Red, then green,
   then refactor. Record the real terminal proof in `HANDOFF.md`, mark the
   story `[DONE]`, and only then start the next, in a fresh session (`/clear`
   in Claude Code): `HANDOFF.md` carries what it needs, and the last story's
   context stays behind.

`node tools/docs-drift.mjs` checks the story headings in `docs/TODO.md` for
both rules: at most one story in WIP, and nothing past Epic 0 started before
it is DONE. Nothing in the repository can prove that the proof in
`HANDOFF.md` is real; the gate run again by the pre-push hook, not by the
agent that wrote the proof, can.

---

## 1. Hard limits for this project

| | |
|---|---|
| **Never touch** | <.env on the server? production? migrations by hand?> |
| **Deploy is done by** | <manually by the owner / a script / CI, and who may run it> |
| **CI** | <runs what, or "nothing: the pre-push hook runs the gate on this machine"> |
| **Never committed** | <secrets, dumps, private tooling> |

---

## 2. Stack (locked)

Locked means settled. Framework and setup choices are **never a reason to ask**,
so a session does not spend its first ten minutes proposing alternatives that
were already rejected.

| Layer | Choice | Notes |
|---|---|---|
| Language / runtime | <> | |
| Framework | <> | |
| Database | <> | |
| Migrations | <> | |
| Auth | <> | |
| Validation | <> | |
| Tests | <> | |
| Static analysis | <> | |
| Local environment | <how it runs on this machine: Docker Compose, or on the host> | Local only |
| Dev server | <where and how: host, Docker, a platform; web server; runtime version> | Never inferred from the local setup |
| Production | <where and how, as above> | Never inferred from the local setup |

Delete rows that do not apply. A row filled with `-` is better than a row left
holding angle brackets.

**The local environment is not a mirror of the servers.** A project's Docker
setup is how it runs on this machine; the dev and production servers may run
without Docker, with another web server, other runtime versions and other
services. Never infer a server fact from a compose file, a Dockerfile or a
local image. What the servers run is recorded in the two rows above, or it is
a question.

**Node.js runs the repository's own checks** (`tools/*.mjs` and `.claude/`),
whatever language the application is written in. In a project that is not
written for Node.js, it is there only for those checks, and the application
keeps its own runtime. Node.js 22 or newer must be installed wherever an agent
works on this project: without it the slot hook lets every change through,
and the gate cannot run.

### 2.1 Agent skills (optional, installed by the owner)

A skill is a prompt the agent obeys, so **an agent never installs, updates or
fetches one**, and never downloads a `SKILL.md` over the network. The owner
installs skills. The agent uses only what is already on disk, and when a skill
listed here is missing it says so and works without it.

Skills this project uses: <each with its origin, how the owner installs it, what it is for and what it is not for; or "none">

A skill the owner uses in every project belongs in the operator profile, not
here.

Skills load on demand, only the ones the task at hand touches, to keep the
context small. Where a skill and this file disagree, this file wins: it holds
the project's rules.

---

## 3. Directory map

Only the directories that carry meaning, one line each on what belongs there
and, where it is not obvious, what does not.

```
<the directory tree>
```

**Colocation:** where the framework has a layout of its own (Laravel, Rails,
Django, the Next.js app router), follow it: the layout its documentation and
tooling expect beats a tidier one they do not. Where it has none, colocate by
feature: a feature's routes, handlers, components, tests and schemas in one
folder, so one change touches one place and an agent reads one folder, not five.

**Output isolation:** every generated file lands inside this tree. Never write
to a parent directory or a sibling project.

---

## 4. Commands

Write them exactly as the owner would type them. Not an approximation.

```bash
# install
<>
# dev
<>
# typecheck / static analysis
<>
# lint
<>
# format check
<>
# unit test
<>
# integration test        (or "none yet")
<>
# build
<>
# e2e                     (or "none yet")
<>
```

### The gate: all green, no exceptions

```bash
<the commands above, in the order they must run, as one block>
```

`node tools/gate.mjs` runs this block as written, a line at a time, and stops
at the first line that fails. Git runs it before every push through the
pre-push hook in `.githooks/`, which a project made by bootstrap has:
bootstrap points this clone at it, and any other clone runs
`git config core.hooksPath .githooks` once. Where a clone already runs hooks
of its own, bootstrap leaves them, and their pre-push hook calls the gate
instead. adopt installs no hook; the starter's README says how an adopted
project adds one. The checks run on this machine, so an agent adds no CI
workflow, GitHub Actions or another, unless the owner asks for one.

**Write down why each step is in that list, as you learn it.** Not what it does,
which the command shows, but what went wrong when it was missing.

> *The shape of such a note: "format check is in that line because CI runs it
> and this list did not, so work that was green here went red there."*

A step with no note is a step somebody will eventually remove as redundant.

Two steps belong in every gate whatever the stack: `node tools/docs-drift.mjs`
(this project's documents against its code) and, where `.claude/` exists,
`node .claude/tools/agent-check.mjs` (agent configuration). In a
private-agents repository the second one is not in the `CONTRIBUTING.md` gate,
because the people who read that file do not have `.claude/`; every other
command of that gate is in this one, and docs-drift fails when one is missing.

### 4.1 Document ↔ code pairs checked for drift

Used by `/docs-drift` and `tools/docs-drift.mjs`. The pattern: a document that
restates something the code defines, and what drifts between them.

| Document | Source of truth in code | What drifts |
|---|---|---|
| <doc and section> | <the file that defines it> | <the specific claims> |
| `CHANGELOG.md` | `git log --oneline` | Commits with no entry. The rule is the entry comes **first**. Checked by reading (`/docs-drift`), not by the script |
| `AGENTS.md` §4 | the project manifest | Gate commands that no longer exist, or were renamed |
| <config example> | <the module that reads it> | A variable in one and not the other: **either** direction is a defect |

This table is here rather than in `.claude/commands/docs-drift.md` because its
contents are a project decision, and a project rule lives in exactly one place.
Here it is also covered by the unfilled-slot check; in the command file it would
never be checked.

### Known traps

_Empty at first._ Fill it the first time something costs you an hour: a build
that fails only in a container, a watcher that does not watch, a test that
passes or fails depending on whether a service happens to be running. Symptom
first, then cause, then fix: people search by symptom.

---

## 5. Working rules specific to this project

The general working process (docs-first, scope containment, targeted reads,
verification, how to report) lives in the machine's operator profile and is
**not repeated here**: repeating it would create a second source of truth. A
machine without one installs the example from the starter repository,
`_starter/operator-profile.md`, before its first project. Only the project's
own rules belong in this section.

1. **Never scan:** <dependency and build directories>, `.git/`, and the
   lockfiles, migrations and volume mounts this project has.
2. <any other rule that only applies here>

### Defaults this project starts with

Every project created from the starter begins with the two rules below. They are
this project's own now: keep them, change them, or delete them.

**The minimal-code ladder.** The best code is the code never
written. Before writing application code, go down the ladder and stop at the
first rung that holds:

1. **YAGNI:** does this need to exist right now? Deletion before addition.
2. **Standard library:** does the language's standard library solve it?
3. **Native platform:** does a platform feature cover it? Prefer HTML elements,
   CSS, or a database constraint over custom application code.
4. **Existing dependencies:** does a package already in the manifest solve it?
5. **One-liner:** can it be one clear line?
6. **Minimum code:** no unrequested abstraction: no factory for one product, no
   interface for one implementation, no config for a constant.
7. **Intentional simplification:** mark it with a `simplification:` comment, in the
   language's own comment syntax, naming the boundary and the upgrade path.

**No new dependency without approval.** Never add a package (npm, pip, go get,
cargo, composer) unless `docs/PRD.md` names it or the owner approves it. Solve
the problem with the manifest and the standard library as they are.

---

## 6. Conventions

### Review severity

Every review and self-check uses the ladder in `.claude/rules/review-severity.md`.
Claude Code loads it at session start; other tools read it before a review.
This project's own CRITICAL shapes are added there, under its list, not here.

### Security (non-negotiable where it applies)

- Never log secrets, tokens, password hashes, or full account identifiers.
- Required configuration is checked at startup: a missing or malformed
  variable stops the application before it serves a request.
- A production error response carries no stack trace or internal detail; the
  log keeps it.
- Where there is an HTTP service, it sends baseline security headers, itself
  or through its reverse proxy: HSTS, `X-Content-Type-Options: nosniff`, a
  Content Security Policy with `frame-ancestors`, and a `Referrer-Policy`.
- An absolute URL the application builds, for a redirect or in an email,
  starts from the configured public base URL, never from the request's
  `Host`: behind a proxy that host is internal, and a client can forge it.
- **Where there is a server, authorization is decided there.** Client-side
  checks are cosmetic. Middleware alone is never sufficient: every entry point
  checks independently.
- Where the system has accounts, an error never distinguishes "no such account"
  from "wrong password".
- Where it has endpoints anyone can reach without logging in, each one is rate
  limited, and a form among them has bot protection too.
- Where files are uploaded, the server checks the size and the actual content
  type: the file name and the declared type are the client's word, not proof.
- Where code runs in a browser or an app, no server secret reaches it: a
  variable the build exposes to the client (`NEXT_PUBLIC_*`, `VITE_*` and the
  like) never holds a private key, a token or a service-role credential.
- Client code imports no server module, one that reads a secret or queries
  the database: the bundler ships every module the client imports. Where the
  framework can fail the build on such an import, through a server-only
  marker or a `.server` file name, the project uses it.
- Where a container image is built, `.dockerignore` excludes everything
  `.gitignore` does, and `.git`: Docker does not read `.gitignore`, so
  `COPY . .` would put a local `.env` into the image.
- Where records belong to a user or a tenant, every query is scoped to the
  owner taken from the server-side session. An ID the client sends is never
  enough to read, change or delete a record.
- Where the browser talks to the database directly (Supabase, Firebase and the
  like), its row-level rules stay on for every table it can reach, and nothing
  in the client bypasses them.
- A production manifest gives every dependency a version, never `*` or
  `latest`, and the lockfile is committed, so every install resolves the same
  versions.
- Where a webhook or callback changes state, it checks an idempotency key
  before it does, so a retried delivery never applies twice.
- An AI agent gets only the tools its task needs, whether it works on this
  code or runs inside the application, and a tool outside that task is not
  installed: text an agent reads can steer it, and it can misuse only the
  tools it has.
- <audit trail: which mutations write an audit row in the same transaction, and any lock on it; or "none">
- <signed callbacks: raw-byte signature check, constant-time compare, replay window, or "none">

### Reliability

- Every child process the code starts and every network call it makes has a
  timeout: one that hangs holds its worker, or the whole job, until something
  else kills it.
- A read that fails is reported as a failure, never as an empty result: a
  monitor that cannot reach its source says so, instead of showing no alerts.

### Money <delete this whole section if the system holds none>

- **Never a floating-point type for money.** <name the decimal type used here>
- Currency and tax rate come from configuration, never a literal.
- Rounding: <the rounding rule>, at <which level>, **once**.
- <Decimal places; if the currency has no minor unit, say so here.>

### Data <delete this whole section if the system keeps no database>

- Schema changes only via a migration. Never an ad-hoc alteration.
- In production, migrations only move forward: add the new shape, move to it,
  and remove the old one in a later release, so a rollback never needs a
  destructive down-migration.
- <Which entities soft-delete, and which may never be hard-deleted.>
- <Which tables are append-only, and what enforces it.>
- What the data must never break is a database constraint (`NOT NULL`,
  `UNIQUE`, `CHECK`, a foreign key), not only a check in application code.
- A list runs a fixed number of queries whatever its length: related rows are
  loaded in a batch, never one query per row.
- Every foreign key gets an index. Every list query gets an index that covers
  its **sort**, not only its filter: a screen that paginates by keyset needs
  the index to lead with the same columns the cursor uses.

### Interface <delete if this project is an API / CLI / library / job>

- Breakpoints verified before a story closes: <>
- Dictionary languages: <>
- <design system / component library>
- Direction comes from `DESIGN.md`, which the owner writes. Without it, any UI
  is a draft, not a deliverable.

Whatever the design, these hold, because they are about function and access
rather than style:

- WCAG 2.2 at level AA, which covers contrast, keyboard access with a visible
  focus, reflow without horizontal scrolling and a minimum target size.
- An empty, a loading and an error state for every view that shows data, the
  loading one in the shape of what loads, so nothing jumps when it arrives.
- Every control and link works: one whose feature or page does not exist yet
  is left out, or visibly marked as not available yet.
- A visible label on every form field: a placeholder disappears as the user
  types, so it is never the only one.
- A button or link says what it does, not "Learn more" or "Click here": a
  screen reader lists them out of context.
- A destructive action says what it destroys in its label and asks before it
  acts; colour alone never marks it.
- A not-found page leads back into the product, not to a framework's default
  screen.
- Where users set a password, its rules show while they type, not only as an
  error after submit.
- A one-time code field takes a pasted code and the platform's autofill
  (`autocomplete="one-time-code"` on the web).
- Money, quantities and metrics in tables and summaries use tabular figures
  (`font-variant-numeric: tabular-nums` on the web), so columns align and
  values do not shift as they update.
- A missing value shows a neutral mark, such as a dash, never a zero or an
  empty box that reads as data.
- A chart names the unit of what it plots, on its axis or in its tooltip.

---

## 7. Git & Semantic Versioning

- **Conventional Commits v1.0.0**: `type(scope)!: summary`, imperative mood,
  lowercase summary, no trailing period. The body explains why. Breaking
  changes use `!` before the colon and/or a `BREAKING CHANGE:` footer.
  Scopes: <list them: a closed list is what makes them searchable>.
  Language of commit messages: <the language commit messages are written in>.
- **Commit with the machine's own git config.** Never override the identity.
  Co-author and tool trailers (`Co-Authored-By` and the like): <allowed, required, or never>.
- Branches: <the branch model>.
- **`CHANGELOG.md` is updated BEFORE the code change**, not after.

### Semantic Versioning (SemVer 2.0.0)

Versions are `MAJOR.MINOR.PATCH`, and the commits since the last release decide
the bump. Types other than `feat` and `fix` have no effect of their own, as
Conventional Commits defines them.

| The commits since the last release include | Bump |
|---|---|
| `!` after the type, or a `BREAKING CHANGE:` footer | MAJOR, or MINOR while the version is `0.x` |
| `feat:` | MINOR |
| `fix:` or `perf:` | PATCH |
| only `docs:`, `test:`, `ci:`, `build:`, `chore:`, `refactor:`, `style:` | none: they ship with the next release |

- A project starts at `0.1.0`, and goes to `1.0.0` when it is ready for production.
- **One version everywhere:** the manifest (`package.json`, `pyproject.toml`,
  `version.go` or the like), the `CHANGELOG.md` heading and the git tag `vX.Y.Z`.
  A release is one commit, `chore(release): X.Y.Z`, that turns `[Unreleased]`
  into the version heading and is tagged.

---

## 8. Definition of Done

1. Acceptance criteria in `docs/TODO.md` all satisfied.
2. Story executed atomically (at most one story in `[WIP]` at any time).
3. Epic 0, the walking skeleton, verified before feature stories began.
4. The gate is green: every command in §4.
5. Authorization enforced on the server, with a negative test: a request without the permission is denied.
6. Mutating paths emit an audit row, where §6 names an audit trail.
7. Empty and error states handled; with an interface, a loading state too,
   and each one visible.
8. Zero unapproved dependencies added.
9. Real terminal execution evidence recorded in `HANDOFF.md` (HTTP status, exit code, test count). Synthetic claims without command output are rejected.
10. <i18n complete: every key in every dictionary.>
11. <Responsive at the breakpoints in §6.>
12. Data verified **persisted**, not just rendered optimistically.
13. `CHANGELOG.md` entry present.
14. Relevant `/docs` updated if behaviour diverged from spec.

Delete the items that do not apply to this project. An item left in that does
not apply teaches the reader this list can be skimmed.

---

## 9. Ask, don't assume

If a business rule, domain constraint, or credential is missing, **stop and
ask.** Never invent a default for:

<the ones that apply: pricing, tax, proration, refunds, retention, compliance, external API shapes>

If it costs money or breaks a law, it goes here.

Framework and setup choices are settled in §0–§2 and are never a reason to ask.

---

## 10. Environment

This table is the **local machine**. What the dev and production servers run
belongs in §2, and is never read off this table.

| | |
|---|---|
| **Machine** | <> |
| **Shell and its limitations** | <> |
| **Runtime versions** | <> |
| **Ports in use** | <the ports: this is the only place port numbers are recorded> |
| **Services that do not auto-start** | <> |
| **PATH / filesystem gotchas** | <> |
| **Containers run locally** | <memory limits, the volumes that hold data, the image tags; or "none"> |

Machine-wide limits, where this machine has any, live in its operator profile.

Record **which machine** a number was measured on. A timeout chosen on a 12-core
laptop is a different number on a 2-core server, and nothing in the number
itself says so.

---

## 11. Per-tool notes

| Tool | Reads at session start | Status |
|---|---|---|
| Claude Code | `CLAUDE.md`, which imports this file with `@AGENTS.md`, and `.claude/` (rules load automatically; commands, agents, settings) | **Observed 2026-09-24**: four sessions' transcripts list `AGENTS.md` among the files loaded through the import |
| Codex | This file, and `~/.codex/AGENTS.md` | **Documented, not yet observed**: Codex's own convention |
| Cursor | This file | **Documented, not yet observed**: Cursor's own convention |
| GitHub Copilot | This file, or `.github/copilot-instructions.md`, a pointer to it, in setups that read that file | **Documented, not yet observed**: Copilot's own convention |
| Gemini CLI | `GEMINI.md`, which imports this file with `@./AGENTS.md`, and `~/.gemini/GEMINI.md` | **Documented, not yet observed**: Gemini CLI documents `@` imports in `GEMINI.md` |
| Antigravity | This file and `GEMINI.md` as workspace rules, and `~/.gemini/config/AGENTS.md` as global rules | **Observed 2026-10-06**: a fresh session quoted the last sentence of this file before using any tool. Not yet separated: whether this file loads natively or through the import in `GEMINI.md` |

A tool that reads this file needs no file of its own. A tool that reads
another file gets a pointer: a file of at most 60 lines that names this one,
through an import line where the tool has one, and holds notes for that tool
only, none of which contradicts this file. To confirm a documented row, ask
a fresh session, before it uses any tool, to quote the last sentence of this
file, then mark the row observed, with the date.

**Another tool.** The table lists harnesses, the programs that load files and
run tools. The model behind one changes nothing: another model run through
Claude Code is a Claude Code session. To add a harness, find what it loads at
session start, give it a pointer if it does not read this file, and add its
row as documented, not yet observed.

Each tool also reads its own operator profile: `~/.claude/CLAUDE.md`,
`~/.codex/AGENTS.md`, `~/.gemini/GEMINI.md`, and `~/.gemini/config/AGENTS.md`
for Antigravity. The master is the first of `~/CLAUDE.md` and
`~/.claude/CLAUDE.md` that contains the line `<!-- operator-profile -->`.
Once one does, agent-check fails when the Codex, Gemini or Antigravity copy
differs from the master. A `~/.claude/CLAUDE.md` that is not the master is
compared only by its marked blocks, from `<!-- name:start -->` to
`<!-- name:end -->`: each must be in both files, word for word.

### Which of these is a mechanism, and which is still an intention

| Rule | Claude Code | The other tools |
|---|---|---|
| This file is in the agent's context | **Mechanism** (observed 2026-09-24): the `@AGENTS.md` import | Codex, Cursor, Copilot: native, documented, not yet observed. Gemini: the `@./AGENTS.md` import, documented, not yet observed. Antigravity: loaded at session start (observed 2026-10-06) |
| No application code until `AGENTS.md` is filled | **Mechanism for the file tools, once `.claude/settings.json` wires it**: the slot hook, `.claude/hooks/guard-slots.mjs`, blocks Write, Edit and NotebookEdit from any working directory. A file written through Bash is not seen | **Intention**: no hook, only `node .claude/tools/agent-check.mjs` |
| Zero unfilled slots in `AGENTS.md` | **Mechanism**: gate goes red | **Mechanism**: same gate, run by hand |
| Pointer files stay within 60 lines and name this file, and `CLAUDE.md` keeps its import line; what their notes say is not checked | **Mechanism**: gate goes red | **Mechanism** |
| At most one story in WIP; nothing past Epic 0 before it is DONE | **Mechanism**: `tools/docs-drift.mjs` reads the story headings | **Mechanism**: same gate, run by hand |
| The gate runs before every push | **Mechanism**: the pre-push hook, once `core.hooksPath` points at `.githooks/` (bootstrap sets it unless hooks already run; another clone sets it once; adopt installs no hook, §4), or once a hook that already runs calls the gate. `git push --no-verify` skips it | **Mechanism**: git runs it, whatever the harness |
| Secret files are not read | **Partial**: the Read tool and common shell readers are denied, even in `bypassPermissions` mode; an interpreter one-liner is not. The sandbox closes that, on macOS, Linux and WSL2 only. The `.env.*` deny covers `.env.example` too: the owner edits that file, and `tools/docs-drift.mjs` still reads it | **Intention** |
| No new dependency without approval | **Partial**: in the default permission mode, a command that is not allowlisted asks first. `bypassPermissions` and a direct edit of the manifest are not guarded | **Intention** |
| Docs-first, scope containment, CHANGELOG first | **Intention** | **Intention** |
| A failed read is reported as a failure (§6 Reliability) | **Mechanism for each reader listed** in `READERS` in `tools/docs-drift.mjs`: it runs against a source it cannot read. A reader left off the list is not checked | **Mechanism**: same gate, run by hand |
| The interface rules in §6 | **Intention**: no check runs them | **Intention** |
| Agent files match the current starter | **Mechanism only when** `node tools/adopt.mjs` is re-run from a clone of the starter, which records the release in `.claude/starter-version`; otherwise they drift silently | same |

Hooks are a Claude Code feature. Working in Codex or Antigravity, the hook row
guards nothing: run the gate yourself. Relying on a check that the tool you
are using does not run is the most expensive mistake in this repository.
