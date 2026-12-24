#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Wahyu Rahmadani. https://github.com/jaegerama/agent-project-starter
/**
 * Runs the gate exactly as it is written: the first fenced block in the section
 * whose heading names the gate, in AGENTS.md, or in CONTRIBUTING.md where there
 * is no AGENTS.md. From the project root:
 *
 *     node tools/gate.mjs
 *
 * Each line runs in order, and the first one that fails ends the run with its
 * exit code. A pre-push hook that calls it, such as the one bootstrap wires in
 * .githooks/, runs the gate on this machine before anything is pushed.
 */

import { readFileSync, existsSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

const fail = (message) => {
  console.error(`gate: ${message}`)
  process.exit(1)
}

const source = ['AGENTS.md', 'CONTRIBUTING.md'].find((f) => existsSync(f))
if (!source) fail('no AGENTS.md or CONTRIBUTING.md here: run this from the project root')

// The section ends at the next heading of its level: a block after that is something else, such as a deploy.
const gateBlock = (md) => {
  for (const heading of md.matchAll(/^(#{2,4}) .*\bgate\b.*$/gim)) {
    const rest = md.slice(heading.index + heading[0].length)
    const end = rest.search(new RegExp(`^#{1,${heading[1].length}} `, 'm'))
    const fence = rest.match(/```[^\n]*\n([\s\S]*?)```/)
    if (fence && (end < 0 || fence.index < end)) return fence[1]
  }
  return null
}
const block = gateBlock(readFileSync(source, 'utf8'))
if (!block) fail(`${source} has no code block under a heading that names the gate`)

const lines = block
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'))
if (lines.length === 0) fail(`the gate in ${source} is empty`)
if (lines.some((l) => l.startsWith('<') && l.endsWith('>'))) fail(`the gate in ${source} is still a slot: fill it first`)

// Lines run in sh, or in cmd.exe on Windows outside Git Bash, where sh-only syntax fails.
// git sets MSYSTEM for the hooks it starts, so the pre-push hook always gets sh.
const shell = process.platform !== 'win32' ? '/bin/sh' : process.env.MSYSTEM ? 'sh' : true

// In a worktree git sets GIT_DIR for its hooks, and a test that makes its own repository would then change this one.
// The GIT_CONFIG ones locate no repository: they hold settings, such as safe.directory in a container.
const env = { ...process.env }
const local = spawnSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' }).stdout ?? ''
for (const name of local.split('\n')) if (!name.startsWith('GIT_CONFIG')) delete env[name]

for (const line of lines) {
  console.log(`gate: ${line}`)
  const { status, error } = spawnSync(line, { shell, env, stdio: 'inherit' })
  if (status !== 0) {
    // A shell that cannot start leaves no exit code, only the error.
    console.error(`gate: FAILED, ${error ? `the shell did not start (${error.message})` : `exit ${status ?? 1}`}: ${line}`)
    process.exit(status ?? 1)
  }
}
console.log(`gate: green, ${lines.length} line(s) from ${source}`)
