#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Wahyu Rahmadani. https://github.com/jaegerama/agent-project-starter
/**
 * Fails when a document and the code disagree about a number or a list.
 *
 *     node tools/docs-drift.mjs
 *
 * Node only, no dependencies, any stack: run it as a step of the gate. It checks
 * claims, not wording, because a test on wording fails on a typo fix and
 * teaches everybody to ignore it.
 *
 * This file belongs to the project. adopt adds it where it is missing and
 * updates a copy still equal to one of the starter's own earlier versions,
 * never one the project changed; in a private-agents repository it does
 * neither. The agent configuration checks live in
 * .claude/tools/agent-check.mjs. A new check is an entry in CHECKS that
 * computes the truth from the source and asserts the document says it, in
 * under ten lines.
 */

import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { spawn, spawnSync } from 'node:child_process'

const root = process.cwd()
const read = (p) => (existsSync(join(root, p)) ? readFileSync(join(root, p), 'utf8') : null)

// A check returns null (passed), a sentence (failed: what disagrees), or
// SKIP(reason) when it cannot run yet. A skip is not a pass, and the output says so.
const SKIP = (reason) => ({ skipped: reason })

// A package manager's own subcommands are not scripts: `pnpm lint` runs one,
// `pnpm install` is pnpm itself. npm runs a script only through `run`, or as `npm test`.
const BUILTIN = {
  pnpm: 'add approve-builds audit bin c cache cat-file cat-index config create dedupe deploy dlx doctor env exec fetch find-hash get help i ignored-builds import init install install-test it la licenses link list ll ln ls m multi outdated pack patch patch-commit patch-remove prune publish rb rebuild recursive remove rm root self-update set setup store t un uni unlink up update upgrade why',
  yarn: 'add audit autoclean bin cache config constraints create dedupe dlx exec explain global import info init install licenses link list login logout node npm outdated owner pack patch patch-commit plugin policies prune publish python rebuild remove self-update set tag tasks team unlink unplug up upgrade upgrade-interactive version versions why workspace workspaces',
  composer: 'archive audit browse bump cc check-platform-reqs clear-cache clearcache config create-project depends diagnose dump-autoload dumpautoload exec fund global help home i info init install licenses list outdated policy prohibits r reinstall remove repo repository require rm search self-update selfupdate show status suggests u uninstall update upgrade validate why why-not',
}
// `run` is one too: an option after it, as in `pnpm run --if-present build`, hides the script's name.
const builtin = Object.fromEntries(Object.entries(BUILTIN).map(([tool, words]) => [tool, new Set(['run', 'run-script', ...words.split(' ')])]))

// Commands are read from code only, fenced or inline: in prose, "pnpm or yarn" is not a command.
const codeIn = (md) => [...md.matchAll(/```[^\n]*\n([\s\S]*?)```|`([^`\n]+)`/g)].map((m) => m[1] ?? m[2]).join('\n')
const scriptsInvoked = (md) =>
  [...codeIn(md).matchAll(/\b(npm|pnpm|yarn|composer)[ \t]+(run(?:-script)?[ \t]+)?([a-z][a-z0-9:_-]*)/g)].flatMap(([, tool, run, name]) => {
    if (run) return [{ tool, run, name }]
    if (tool === 'npm') return name === 'test' || name === 't' ? [{ tool, name: 'test' }] : []
    return builtin[tool].has(name) ? [] : [{ tool, name }]
  })
// yarn, and pnpm without `run`, also start an installed dependency's binary by its name, as in `pnpm tsc`.
const isBinary = ({ tool, run, name }) => (tool === 'yarn' || (tool === 'pnpm' && !run)) && existsSync(join(root, 'node_modules', '.bin', name))

// `make <target>` past flags, their numbers and VAR=value; -C and -f point at another makefile, so those are skipped.
const makeInvoked = (md) =>
  [...codeIn(md).matchAll(/\bmake((?:[ \t]+(?:-\S+|\S+=\S*|\d+))*)[ \t]+([A-Za-z_][\w.-]*)/g)]
    .filter(([, flags]) => !/[ \t]-[Cf]/.test(flags))
    .map(([, , target]) => target)
// Rule targets start a line; `VAR := x` and `VAR ::= x` assign, and .PHONY and patterns are not targets.
const makeTargets = (makefile) =>
  new Set(
    [...makefile.matchAll(/^([^\s#:=][^:#=]*?)\s*::?(?![=:])/gm)]
      .flatMap(([, names]) => names.trim().split(/\s+/))
      .filter((t) => !t.startsWith('.') && !/[%$]/.test(t)),
  )
// The makefile with the text of each file it includes. An include that names a variable or a pattern stays as a line.
// A .env defines no target, and a sandbox may refuse to open it.
const withIncludes = (makefile, seen = new Set()) =>
  makefile.replace(/^ *[-s]?include[ \t]+(.*)$/gm, (_, names) =>
    names
      .trim()
      .split(/\s+/)
      .map((f) => {
        if (/[$*?[\\]/.test(f)) return `include ${f}`
        if (seen.has(f) || /(^|\/)\.env/.test(f)) return ''
        seen.add(f)
        return withIncludes(read(f) ?? '', seen)
      })
      .join('\n'),
  )

// The block tools/gate.mjs runs: the first fenced one in the section whose heading names the gate.
const gateBlock = (md) => {
  for (const heading of md.matchAll(/^(#{2,4}) .*\bgate\b.*$/gim)) {
    const rest = md.slice(heading.index + heading[0].length)
    const end = rest.search(new RegExp(`^#{1,${heading[1].length}} `, 'm'))
    const fence = rest.match(/```[^\n]*\n([\s\S]*?)```/)
    if (fence && (end < 0 || fence.index < end)) return fence[1]
  }
  return null
}
// One command per entry.
const gateCommands = (md) => {
  const block = gateBlock(md ?? '')
  if (!block) return null
  return block
    .split(/&&|;|\n/)
    .map((c) => c.trim().replace(/\s+/g, ' '))
    .filter((c) => c && !c.startsWith('#'))
}

// AGENTS.md §6 Reliability: each monitor or collector, given a source it cannot read
// through `env`, must print `reports`. `run` is the command as the owner types it.
const READERS = [
  // { run: './scripts/monitor', env: { SOURCE_URL: 'http://127.0.0.1:9' }, reports: /cannot reach/ },
]
const READ_TIMEOUT_MS = 60_000
// The shell tools/gate.mjs uses: sh, or cmd.exe on Windows outside Git Bash.
const shell = process.platform !== 'win32' ? '/bin/sh' : process.env.MSYSTEM ? 'sh' : true
// sh exits 126 or 127 when it cannot find or run the command. cmd.exe exits 1, as a failing
// reader may, so there the sign is the line it prints for a name that cannot exist.
const NOT_STARTED = [126, 127]
const NO_SUCH = 'docs-drift-no-such-command'
let cmdMissing
const didNotStart = async ({ status, out }) => {
  if (shell !== true) return NOT_STARTED.includes(status)
  cmdMissing ??= await runReader(NO_SUCH, {})
  const [before, after] = String(cmdMissing.out ?? '').trim().split(NO_SUCH)
  return after !== undefined && status === cmdMissing.status && out.trim().startsWith(before) && out.trim().endsWith(after)
}

// Killing only the shell leaves the reader running and holding its files.
const killTree = (pid) => {
  try {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(pid), '/t', '/f'], { stdio: 'ignore', timeout: 10_000 })
    else process.kill(-pid, 'SIGKILL')
  } catch {
    // Already exited: nothing left to stop.
  }
}

const runReader = (run, env) =>
  new Promise((resolve) => {
    // A process group of its own on POSIX, so one signal reaches everything the command starts.
    const child = spawn(run, { shell, env: { ...process.env, ...env }, detached: process.platform !== 'win32', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    let out = ''
    child.stdout.on('data', (d) => (out += d))
    child.stderr.on('data', (d) => (out += d))
    // In its own group the reader misses the terminal's Ctrl+C, so pass it on.
    const interrupt = () => {
      killTree(child.pid)
      process.exit(130)
    }
    const done = (result) => {
      clearTimeout(timer)
      process.off('SIGINT', interrupt)
      resolve(result)
    }
    const timer = setTimeout(() => {
      killTree(child.pid)
      child.stdout.destroy()
      child.stderr.destroy()
      child.unref()
      done({ timedOut: true })
    }, READ_TIMEOUT_MS)
    process.on('SIGINT', interrupt)
    child.on('error', (error) => done({ error }))
    child.on('close', (status, signal) => done({ status, signal, out }))
  })

const CHECKS = [
  {
    name: 'the gate in AGENTS.md and CONTRIBUTING.md runs commands that actually exist',
    run() {
      // A renamed script leaves the documented gate calling one that is gone. A
      // private-agents repository shows its gate in CONTRIBUTING.md, so both are read.
      const doc = [read('AGENTS.md'), read('CONTRIBUTING.md')].filter(Boolean).join('\n')
      if (!doc) return SKIP('no AGENTS.md or CONTRIBUTING.md yet')

      const npm = read('package.json')
      const composer = read('composer.json')
      const makefile = ['GNUmakefile', 'makefile', 'Makefile'].map((p) => read(p)).find(Boolean) ?? null
      if (!npm && !composer && !makefile) {
        return SKIP('no package.json, composer.json or Makefile: adapt this check to your manifest')
      }

      const declared = new Set([
        ...(npm ? Object.keys(JSON.parse(npm).scripts ?? {}) : []),
        ...(composer ? Object.keys(JSON.parse(composer).scripts ?? {}) : []),
      ])
      const invoked = scriptsInvoked(doc)
      const missing = [...new Set(invoked.filter((s) => !declared.has(s.name) && !isBinary(s)).map((s) => s.name))]
      const rules = withIncludes(makefile ?? '')
      const targets = makeTargets(rules)
      const made = makeInvoked(doc)
      // An include that was not followed may define a target the rest lacks.
      const missingTargets = /^include /m.test(rules) ? [] : [...new Set(made)].filter((t) => !targets.has(t))
      const problems = [
        missing.length && `scripts the manifest does not define: ${missing.join(', ')}`,
        missingTargets.length && `make targets the Makefile does not define: ${missingTargets.join(', ')}`,
      ].filter(Boolean)

      if (problems.length) return `the gate runs ${problems.join(', and ')}`
      // A gate of npx and node lines gives nothing to look up, and that is not a pass.
      const found = invoked.length + made.filter((t) => targets.has(t)).length
      return found ? null : SKIP('the gate has no package script and no make target this check can look up: adapt it to the commands the gate runs')
    },
  },

  {
    name: 'every command of the CONTRIBUTING.md gate is also in the AGENTS.md gate',
    // Two documents, no code. An agent that runs less than people must reports done while CI fails.
    comparesDocWithCode: false,
    run() {
      const people = gateCommands(read('CONTRIBUTING.md'))
      const agents = gateCommands(read('AGENTS.md'))
      if (!people || !agents) return SKIP('needs a gate block in both CONTRIBUTING.md and AGENTS.md')
      if ([...people, ...agents].some((c) => c.startsWith('<') && c.endsWith('>'))) return SKIP('a gate is still a slot')
      const missing = people.filter((c) => !agents.includes(c))
      return missing.length === 0 ? null : `the AGENTS.md gate lacks ${missing.join(', ')}`
    },
  },

  {
    name: 'docs/TODO.md has one story in WIP at most, and nothing past Epic 0 started before it is DONE',
    // Reads documents only, and runs from day one: the post-setup guard does not count it.
    comparesDocWithCode: false,
    run() {
      // AGENTS.md §0.1, checked. A story is a heading like `### [WIP] S1.2 title`.
      const todo = read('docs/TODO.md')
      if (!todo) return SKIP('no docs/TODO.md yet')
      const stories = [...todo.matchAll(/^#{2,4}\s*\[(TODO|WIP|REVIEW|DONE|BLOCKED)\]\s*S(\d+)\.\d+/gm)].map(([, status, epic]) => ({
        status,
        epic: Number(epic),
      }))
      if (stories.length === 0) return SKIP('no story headings like `### [TODO] S0.1` in docs/TODO.md')

      const wip = stories.filter((s) => s.status === 'WIP').length
      const skeletonOpen = stories.some((s) => s.epic === 0 && s.status !== 'DONE')
      const early = stories.filter((s) => s.epic > 0 && ['WIP', 'REVIEW', 'DONE'].includes(s.status)).length
      const problems = [
        wip > 1 && `${wip} stories are in WIP, and one at a time is the rule`,
        skeletonOpen && early > 0 && `${early} story(s) past Epic 0 started before the walking skeleton is DONE`,
      ].filter(Boolean)
      return problems.length === 0 ? null : problems.join('; ')
    },
  },

  {
    name: 'every documented environment variable is read, and every variable read is documented',
    run() {
      // Example, half-written: extend it to your config module. Drift either way is a
      // defect: an unread variable misleads, and a missing one fails the deploy at boot.
      const example = read('.env.example')
      if (!example) return SKIP('no .env.example yet')

      const documented = new Set([...example.matchAll(/^([A-Z][A-Z0-9_]*)=/gm)].map((m) => m[1]))
      if (documented.size === 0) return '.env.example parsed to zero variables: check the format'

      return SKIP('half-written: extend it to scan your config module and compare both ways')
    },
  },

  {
    name: 'every reader in READERS reports a failed read as a failure, not as an empty result',
    // Runs code and compares no document: the post-setup guard does not count it.
    comparesDocWithCode: false,
    async run() {
      if (READERS.length === 0) return SKIP('no reader listed: add each monitor or collector to READERS, with a source it cannot read')
      const problems = []
      for (const { run, env, reports } of READERS) {
        const r = await runReader(run, env)
        if (r.timedOut) problems.push(`\`${run}\` did not finish within ${READ_TIMEOUT_MS / 1000} s`)
        else if (r.error) problems.push(`\`${run}\`: ${r.error.message}`)
        // Checked first: the shell's "not found" line could match `reports`.
        else if (await didNotStart(r)) problems.push(`\`${run}\` did not start: ${r.out.trim().split(/\r?\n/)[0]}`)
        else if (!reports.test(r.out)) problems.push(`\`${run}\` exited ${r.status ?? r.signal} without printing ${reports}`)
      }
      return problems.length === 0 ? null : problems.join('; ')
    },
  },
]

let failed = 0
let ran = 0
let compared = 0
let skipped = 0

for (const check of CHECKS) {
  let result
  try {
    result = await check.run()
  } catch (error) {
    result = `the check itself threw: ${error.message}`
  }

  if (result && typeof result === 'object' && 'skipped' in result) {
    skipped += 1
    console.log(`SKIP  ${check.name}\n      ${result.skipped}`)
    continue
  }
  ran += 1
  if (check.comparesDocWithCode !== false) compared += 1
  if (result) {
    failed += 1
    console.error(`FAIL  ${check.name}\n      ${result}\n`)
  } else {
    console.log(`ok    ${check.name}`)
  }
}

// The denominator is part of the result: "0 ran, 2 skipped" is not a pass.
console.log(`\n${ran - failed} passed, ${failed} failed, ${skipped} skipped of ${CHECKS.length}`)

if (CHECKS.length === 0) {
  console.error('FAIL  no checks are defined, and an empty suite is not a green suite')
  process.exit(1)
}

// Setup ends by deleting the Setup section of AGENTS.md; after that, comparing no document with code is red.
const agents = read('AGENTS.md')
if (compared === 0 && agents !== null && !/^## Setup\b/m.test(agents)) {
  console.error(
    '\nFAIL  setup is done (AGENTS.md has no Setup section), yet no check compared a document' +
      '\n      with code: adapt one of the examples above to a file this project really has,' +
      '\n      or create the file one of them reads.',
  )
  process.exit(1)
}

if (compared === 0) {
  console.error(
    '\nNo document was compared with code. That is expected on a new project and it is' +
      '\nnot a pass: until a check runs, the rules it guards are aspiration. Adapt' +
      '\nthe examples above to files this project really has.',
  )
}

process.exit(failed === 0 ? 0 : 1)
