#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Wahyu Rahmadani. https://github.com/jaegerama/agent-project-starter
/**
 * The mechanical part of turning a copy of the starter into a project.
 *
 *     node tools/bootstrap.mjs --name "Acme Portal"           # dry run
 *     node tools/bootstrap.mjs --name "Acme Portal" --apply   # do it
 *     node tools/bootstrap.mjs --name "Acme Portal" --private-agents --apply
 *
 *   1. Replaces <PROJECT NAME> across the templates.
 *   2. Writes README.md, CHANGELOG.md and HANDOFF.md from _starter/templates/
 *      over the starter's own, and deletes what else belongs to the starter:
 *      _starter/, LICENSE, the starter's two workflows and tools/adopt.mjs.
 *   3. Starts a fresh git history when the copy carries the starter's.
 *   4. Prints the slots a human still has to fill, grouped by file.
 *   5. With --private-agents, keeps agent files out of git, for a repository
 *      that goes to a shared team remote: appends the .gitignore block, takes
 *      the ones git already tracks out of its index, and writes
 *      CONTRIBUTING.md for the people who do not have them.
 *   6. Points git at .githooks/, whose pre-push hook runs the gate, unless
 *      hooks already run there.
 *
 * It never fills a slot: a guessed decision reads exactly like a made one.
 * Dry run is the default because step 2 deletes a directory.
 */

import { readFileSync, writeFileSync, existsSync, rmSync, readdirSync, statSync } from 'node:fs'
import { join, relative, basename, sep } from 'node:path'
import { execFileSync } from 'node:child_process'
import { slotsOf } from '../.claude/tools/lib/slot.mjs'

const root = process.cwd()
const args = process.argv.slice(2)
const apply = args.includes('--apply')
const privateAgents = args.includes('--private-agents')
const nameIdx = args.indexOf('--name')
const name = nameIdx >= 0 ? args[nameIdx + 1] : null

const PLACEHOLDER = '<PROJECT NAME>'

const fail = (msg) => {
  console.error(`\n${msg}\n`)
  process.exit(1)
}

// A typo must not pass as a choice: `--private-agent` would leave the agent files committed.
const unknown = args.filter((arg, i) => !['--apply', '--private-agents', '--name'].includes(arg) && (nameIdx < 0 || i !== nameIdx + 1))
if (unknown.length) fail(`Unknown argument: ${unknown.join(' ')}\nA name with spaces goes in quotes: --name "My App"`)

// A flag is not a name: `--name --apply` must not name the project `--apply`.
if (!name || name.startsWith('-')) {
  fail(
    'Usage: node tools/bootstrap.mjs --name "<Project Name>" [--private-agents] [--apply]\n' +
      'Without --apply it only reports what it would do.',
  )
}

// Never dismantle the starter itself, which is reused. A clone takes the
// repository's name, so both names count.
if (['project-starter', 'agent-project-starter'].includes(basename(root).toLowerCase())) {
  fail(
    'This is the starter folder itself, not a copy of it.\n' +
      "Copy or clone it under the project's name, then run this from inside the copy.",
  )
}

// Here .git is a file, and the history reset below would put a separate repository in its place.
if (existsSync(join(root, '_starter')) && statSync(join(root, '.git'), { throwIfNoEntry: false })?.isFile()) {
  fail(
    'This is a linked git worktree or a submodule, not a repository of its own.\n' +
      'Run this in the project folder itself, before any worktree is made from it.',
  )
}

// Templates only: tools/ and .claude/ hold <...> that are not slots, such as
// regexes and the PLACEHOLDER constant above, which --apply would overwrite.
const TEMPLATE_FILES = ['AGENTS.md', 'README.md', 'CHANGELOG.md', 'CLAUDE.md', 'GEMINI.md', 'HANDOFF.md', 'DESIGN.md', 'CONTRIBUTING.md']
const TEMPLATE_DIRS = ['docs']

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry)
    if (statSync(full).isDirectory()) walk(full, out)
    else if (entry.endsWith('.md')) out.push(full)
  }
  return out
}

const rel = (f) => relative(root, f).split(sep).join('/')
const hasStarterDir = existsSync(join(root, '_starter'))
// The starter's own README and changelog sit at its root, so a new project takes these from _starter/templates/.
const FROM_TEMPLATES = ['README.md', 'CHANGELOG.md', 'HANDOFF.md']
const fromTemplates = hasStarterDir ? FROM_TEMPLATES.filter((f) => existsSync(join(root, '_starter', 'templates', f))) : []
const bodyOf = (file) => readFileSync(fromTemplates.includes(rel(file)) ? join(root, '_starter', 'templates', rel(file)) : file, 'utf8')
const templateFiles = () => [
  ...TEMPLATE_FILES.map((f) => join(root, f)).filter((f) => existsSync(f) || fromTemplates.includes(rel(f))),
  ...TEMPLATE_DIRS.map((d) => join(root, d))
    .filter((d) => existsSync(d))
    .flatMap((d) => walk(d)),
]
const files = templateFiles()

const touched = []
for (const file of files) {
  const body = bodyOf(file)
  if (body.includes(PLACEHOLDER)) touched.push(rel(file))
  else if (!fromTemplates.includes(rel(file))) continue
  if (apply) writeFileSync(file, body.split(PLACEHOLDER).join(name))
}

// First run only, while _starter/ is still there: by a later run a LICENSE may
// be the project's own. The tool files keep their SPDX notice. adopt runs only
// from the starter.
const STARTER_ONLY = ['_starter', 'LICENSE', '.github/workflows/selftest.yml', '.github/workflows/release.yml', 'tools/adopt.mjs']
const starterOnly = hasStarterDir ? STARTER_ONLY.filter((p) => existsSync(join(root, p))) : []

// GitHub would show a root CONTRIBUTING.md as the starter's own guide, so the
// template waits in _starter/; one the project already has is never replaced.
const CONTRIBUTING = 'CONTRIBUTING.md'
const contributingTemplate = join(root, '_starter', 'templates', CONTRIBUTING)
const hasContributing = existsSync(join(root, CONTRIBUTING))
const writeContributing = privateAgents && !hasContributing && existsSync(contributingTemplate)
if (writeContributing && apply) {
  writeFileSync(join(root, CONTRIBUTING), readFileSync(contributingTemplate, 'utf8').split(PLACEHOLDER).join(name))
}

if (apply) for (const p of starterOnly) rmSync(join(root, p), { recursive: true, force: true })
// An empty workflows folder left behind reads as a CI setup waiting to be filled.
const workflowsDir = join(root, '.github', 'workflows')
if (apply && existsSync(workflowsDir) && readdirSync(workflowsDir).length === 0) rmSync(workflowsDir, { recursive: true })

// A copy carries the starter's .git, and with it a private-agents project would
// push AGENTS.md. Reset only on the first run, when the root commit is the starter's.
const STARTER_ROOT = /^chore: import (?:the agent )?project starter\b/
let hasGit = existsSync(join(root, '.git'))
let inherited = false
if (hasGit) {
  try {
    const subjects = execFileSync('git', ['log', '--reverse', '--format=%s'], { cwd: root, encoding: 'utf8' })
    // A shallow clone holds only the tip, so the starter's root commit is not there to read.
    const shallow = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: root, encoding: 'utf8' }).trim() === 'true'
    inherited = STARTER_ROOT.test(subjects.split('\n')[0]) || (shallow && hasStarterDir)
  } catch {
    // A repository with no commits yet has no inherited history to remove.
  }
}
const resetHistory = inherited && hasStarterDir
if (resetHistory && apply) {
  rmSync(join(root, '.git'), { recursive: true, force: true })
  hasGit = false
}
let initError = null
if (!hasGit && apply) {
  try {
    execFileSync('git', ['init', '-q'], { cwd: root })
  } catch (error) {
    initError = error
    console.error(`  git init failed: ${error.message}`)
  }
}

// git runs hooks only from the configured path, and on macOS and Linux only when the file is executable.
const PRE_PUSH = '.githooks/pre-push'
// Setting core.hooksPath turns off .git/hooks and any path set before, so hooks that already run are kept.
let hooksPath = ''
try {
  hooksPath = execFileSync('git', ['config', '--get', 'core.hooksPath'], { cwd: root, encoding: 'utf8' }).trim()
} catch {
  // git exits 1 when the key is unset.
}
const hooksDir = join(root, '.git', 'hooks')
const ownHooks = existsSync(hooksDir) ? readdirSync(hooksDir).filter((f) => !f.endsWith('.sample')) : []
const keptHooks = hooksPath
  ? hooksPath === '.githooks'
    ? ''
    : `core.hooksPath is already ${hooksPath}`
  : ownHooks.length
    ? `.git/hooks has its own (${ownHooks.join(', ')})`
    : ''
const wireHooks = hasStarterDir && existsSync(join(root, PRE_PUSH)) && !keptHooks
let hooksError = null
if (wireHooks && apply) {
  try {
    execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root })
    execFileSync('git', ['add', '--chmod=+x', '--', PRE_PUSH], { cwd: root })
  } catch (error) {
    hooksError = error
    console.error(`  git hooks not wired: ${error.message}`)
  }
}

const PRIVATE_FILES = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', '.github/copilot-instructions.md', '.claude/']
// The same files for git's index: .gitignore matches a name with no folder before it at any depth.
const PRIVATE_PATHS = PRIVATE_FILES.map((f) => (/\/./.test(f) ? f : `:(glob)**/${f}${f.endsWith('/') ? '**' : ''}`))
// The marker makes a second run a no-op instead of a second block.
const IGNORE_MARKER = '# agent files: private (bootstrap --private-agents)'
const IGNORE_BLOCK = [
  '',
  IGNORE_MARKER,
  '# Agent configuration and memory are per-developer, and each developer may use',
  '# a different tool. Durable rules that humans need live in CONTRIBUTING.md and',
  '# docs/, which are committed. Git cannot restore anything below, so back it up',
  '# before something rewrites it; the backup pattern is ignored too, because one',
  '# `git add -A` would otherwise send it to a remote that must never receive it.',
  ...PRIVATE_FILES,
  '.claude.backup-*/',
  '',
].join('\n')
const gitignorePath = join(root, '.gitignore')
const gitignoreBody = existsSync(gitignorePath) ? readFileSync(gitignorePath, 'utf8') : ''
const alreadyPrivate = gitignoreBody.includes(IGNORE_MARKER)
if (privateAgents && !alreadyPrivate && apply) writeFileSync(gitignorePath, gitignoreBody + IGNORE_BLOCK)

// .gitignore does nothing for a file git already tracks, as in a repository GitHub made from the template.
let tracked = 0
let untrackError = null
if (privateAgents && hasGit && !resetHistory) {
  try {
    tracked = execFileSync('git', ['ls-files', '--', ...PRIVATE_PATHS], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean).length
    // -f, because this run has just changed AGENTS.md; --cached leaves every file on disk.
    if (tracked && apply) execFileSync('git', ['rm', '-r', '-q', '-f', '--cached', '--ignore-unmatch', '--', ...PRIVATE_PATHS], { cwd: root })
  } catch (error) {
    untrackError = error
    console.error(`  agent files not untracked: ${error.message}`)
  }
}

// AGENTS.md slots block the gate; the rest are counted apart, so this number
// always matches the gate's.
const slotsIn = (file) =>
  !apply && fromTemplates.includes(rel(file)) ? slotsOf(bodyOf(file)) : existsSync(file) ? slotsOf(readFileSync(file, 'utf8')) : []

const blocking = slotsIn(join(root, 'AGENTS.md'))
const remaining = templateFiles()
  .filter((f) => rel(f) !== 'AGENTS.md')
  .map((f) => [rel(f), slotsIn(f).filter((s) => !(apply && s === PLACEHOLDER))])
  .filter(([, slots]) => slots.length > 0)
// Written when the project reaches them, not before the first line of code.
const LATER = new Map([
  ['docs/ARCHITECTURE.md', 'when the second component appears'],
  ['docs/DEPLOYMENT.md', 'before the first deploy'],
])
const beforeCode = remaining.filter(([f]) => !LATER.has(f))
const later = remaining.filter(([f]) => LATER.has(f))

const verb = apply ? '' : ' (would be)'
// The git lines report what git did, and a failed step says what to run by hand.
const gitFailed = (error) => (error.code === 'ENOENT' ? 'git is not on PATH' : 'git failed, see above')
console.log(`\n${apply ? 'DONE' : 'DRY RUN, nothing was changed'}\n`)
console.log(`  project name      ${name}`)
console.log(`  ${PLACEHOLDER} replaced in${verb}  ${touched.length} files`)
for (const f of touched) console.log(`      ${f}`)
console.log(`  project templates ${fromTemplates.length ? `${fromTemplates.join(', ')} written from _starter/templates/${verb}` : 'already in place'}`)
console.log(`  starter files     ${hasStarterDir ? `${starterOnly.join(', ')} deleted${verb}` : 'already gone'}`)
console.log(
  `  git               ${
    initError
      ? `${resetHistory ? 'starter history removed, but ' : ''}NOT initialised (${gitFailed(initError)}): run git init`
      : resetHistory
        ? `starter history removed, fresh repository initialised${verb}`
        : inherited
          ? "WARNING: history starts with the starter's commits; left alone because _starter/ is gone"
          : hasGit
            ? 'already a repo'
            : `initialised${verb}`
  }`,
)
console.log(
  `  agent files       ${
    !privateAgents
      ? 'committed (default; --private-agents for a shared team remote)'
      : untrackError
        ? `NOT private, git may still track them (${gitFailed(untrackError)}): run this again once git works`
        : `${alreadyPrivate ? 'private (block already in .gitignore)' : `private, .gitignore block appended${verb}`}${
            tracked
              ? `; ${tracked} files taken out of git's index${verb}, kept on disk\n` +
                '      Commit this on the main branch before you fill them in: earlier commits still\n' +
                '      hold them. Switching to one, or to a branch cut before this commit, overwrites\n' +
                '      them, and merging or coming back deletes them, so copy them out first.'
              : ''
          }`
  }`,
)
console.log(
  `  ${CONTRIBUTING}   ${
    !privateAgents
      ? 'none: AGENTS.md is committed and holds the rules'
      : hasContributing
        ? 'kept: the project already has one'
        : writeContributing
          ? `written from the template${verb}: the gate and rules people need`
          : "not written: the starter's template is gone"
  }`,
)
console.log(
  `  git hooks         ${
    hooksError
      ? `NOT wired (${gitFailed(hooksError)}): run git config core.hooksPath .githooks, then git add --chmod=+x ${PRE_PUSH}`
      : wireHooks
        ? `${PRE_PUSH} runs the gate before every push${verb}`
        : keptHooks
          ? `left as they are, ${keptHooks}: add node tools/gate.mjs to their pre-push hook`
          : 'left as they are'
  }`,
)

const show = (file, slots) => {
  console.log(`  ${file}`)
  for (const slot of slots.slice(0, 8)) console.log(`      ${slot}`)
  if (slots.length > 8) console.log(`      … and ${slots.length - 8} more`)
}

if (blocking.length) {
  console.log(`\n  BLOCKS THE GATE, ${blocking.length} slots in AGENTS.md:\n`)
  show('AGENTS.md', blocking)
}

if (beforeCode.length) {
  const total = beforeCode.reduce((n, [, s]) => n + s.length, 0)
  console.log(`\n  Fill before application code, ${total} slots:\n`)
  for (const [file, slots] of beforeCode) show(file, slots)
}

if (later.length) {
  console.log('\n  Later, when the project reaches them:\n')
  for (const [file, slots] of later) show(`${file}, ${LATER.get(file)}`, slots)
}

if (!blocking.length && !remaining.length) console.log('\n  No slots left.')

console.log(
  apply
    ? '\nNext:\n' +
        '  follow the Setup section at the top of AGENTS.md: brief in docs/BRIEF.md,\n' +
        '  slots filled from it, unanswered ones as questions in docs/QUESTIONS.md,\n' +
        '  then node .claude/tools/agent-check.mjs until the slot check is green\n' +
        (starterOnly.includes('LICENSE') ? "  the starter's LICENSE is gone: add this project's own, if it needs one\n" : '')
    : '\nRun again with --apply to actually do it.\n',
)
