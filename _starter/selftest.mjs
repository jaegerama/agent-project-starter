#!/usr/bin/env node
/**
 * The starter's own tests: slot pattern, hook, agent-check, bootstrap, adopt
 * and the docs-drift examples. Green before every commit, from the starter's root:
 *
 *     node _starter/selftest.mjs
 *
 * Each case pins a defect that was found and fixed once. It writes only to a
 * temporary directory and runs agent-check against a fake home, so the real
 * operator profile is never touched. bootstrap deletes it from projects.
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, cpSync, readdirSync, statSync, appendFileSync, symlinkSync } from 'node:fs'
import { join, relative, sep, dirname, basename } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'

const root = process.cwd()
if (!existsSync(join(root, '_starter', 'selftest.mjs'))) {
  console.error('Run this from the starter root: node _starter/selftest.mjs')
  process.exit(1)
}
// In a git worktree .git is a file that points at the parent repository, so every copy
// below would share its refs: the fixtures' tags once landed in the real repository.
if (existsSync(join(root, '.git')) && !statSync(join(root, '.git')).isDirectory()) {
  console.error('Run the self-test from a full clone, not a git worktree: its copies would write into the parent repository.')
  process.exit(1)
}
const { slotsOf, SLOT: SLOT_PATTERN } = await import(pathToFileURL(join(root, '.claude/tools/lib/slot.mjs')).href)
const { isPointer } = await import(pathToFileURL(join(root, '.claude/tools/lib/pointer.mjs')).href)

let passed = 0
let failed = 0
let skipped = 0
// Every detail line is indented: a FAIL line inside one would read as a failed case to mutate.mjs.
const check = (name, ok, detail = '') => {
  if (ok) passed += 1
  else failed += 1
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${name}${!ok && detail ? `\n      ${String(detail).replace(/\n/g, '\n      ')}` : ''}`)
}
const skip = (name, reason) => {
  skipped += 1
  console.log(`SKIP  ${name}\n      ${reason}`)
}
const section = (title) => console.log(`\n== ${title}`)

const node = (cwd, args, extra = {}) => spawnSync('node', args, { cwd, encoding: 'utf8', ...extra })
const git = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8' })
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null)

const tmp = mkdtempSync(join(tmpdir(), 'starter-selftest-'))
const copyStarter = (name) => {
  const dir = join(tmp, name)
  cpSync(root, dir, { recursive: true })
  return dir
}
// Hash of every file outside .git, to prove a dry run or a refusal wrote nothing.
const treeHash = (dir) => {
  const h = createHash('sha256')
  const walk = (d) => {
    for (const e of readdirSync(d).sort()) {
      if (e === '.git') continue
      const full = join(d, e)
      if (statSync(full).isDirectory()) walk(full)
      else h.update(relative(dir, full).split(sep).join('/')).update(readFileSync(full))
    }
  }
  walk(dir)
  return h.digest('hex')
}
// Claude Code sets CLAUDE_PROJECT_DIR, and the hook prefers it to the payload,
// so no call inherits it from the shell running this suite.
const baseEnv = { ...process.env }
delete baseEnv.CLAUDE_PROJECT_DIR
// Only node's folder on PATH, as on a machine without git or sh; Windows may spell the key Path.
const nodeOnly = { ...Object.fromEntries(Object.entries(baseEnv).filter(([k]) => k.toUpperCase() !== 'PATH')), PATH: dirname(process.execPath) }
const runHook = ({ project, cwd = project, input, env = { CLAUDE_PROJECT_DIR: project } }) =>
  node(cwd, [join(project, '.claude/hooks/guard-slots.mjs')], {
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...baseEnv, ...env },
  }).status
const write = (file_path, cwd) => ({ tool_name: 'Write', tool_input: { file_path }, cwd })
const hook = (cwd, file, input) => runHook({ project: cwd, input: input ?? write(join(cwd, file), cwd) })
const HOOK_CMD = 'node "$CLAUDE_PROJECT_DIR/.claude/hooks/guard-slots.mjs"'
// A missing file reads as no hooks, so a refused adopt fails its cases instead of stopping the suite.
const hookCommands = (body) =>
  (JSON.parse(body ?? '{}').hooks?.PreToolUse ?? []).flatMap((m) => (m.hooks ?? []).map((h) => h.command)).filter((c) => c.includes('guard-slots'))

section('slot pattern')
const slotCases = [
  ['<PROJECT NAME>', true],
  ['<what it is, who uses it>', true],
  ['<Indonesian / English>', true],
  ['<https://example.com or none>', true],
  ['| **Name** | <> |', true],
  ['| Tests | <> | |', true],
  ['<>', true],
  ['- Dictionary languages: <>', true],
  // generic types and tags
  ['Map<string, Item>', false],
  ['<div>', false],
  ['<slot>', false],
  // markup and comparisons a filled AGENTS.md may hold; a slot that starts with a tag name or holds a setting still counts
  ['</main>', false],
  ['one line <br/> and the next', false],
  ['<br />', false],
  ['<my-widget>', false],
  ['<main id="content">', false],
  ['<img alt="">', false],
  ['p95 < 200 ms, as shown under Settings>Alerts', false],
  ['p95 <200 ms and coverage >80%', false],
  ['Keep p95 <200 ms on the list page and\ncoverage >80% everywhere.', false],
  ['Small uploads (<half the quota) go straight to storage, larger ones (>half) in chunks.', false],
  ['The target is <200 ms on the list page, and p99>500 ms is an incident.', false],
  // far from its `<`, a `>` glued to what follows is an operator
  ['The target is <200 ms on the list page, and\np99>=500 ms is an incident.', false],
  ['An API call answers in <200 ms; the alert is set under\nSettings>Alerts.', false],
  [`An API call answers in <200 ms${', as the load balancer measures it'.repeat(4)}; the alert is under Settings>Alerts.`, false],
  ['Hosting stays **<$20** a month, and the owner gets an alert at\n**>$25**.', false],
  ['Load it:\n\n    psql app <db/schema.sql\n    npm test 2>/dev/null', false],
  ['- Retention: <30 days or 90 days>.', true],
  ['- Retention: <30 days, or 90 days where the\n  law asks for it, see DATA-2>.', true],
  // arrows, on one line and across two
  ['Uploads <5 MB pass unchanged.\nLarger ones go web -> worker.', false],
  ['The rules live in app/Domain <- here, and\npublic/storage -> ../storage.', false],
  ['a <b and c => d', false],
  ['app/Domain <- the rules live here, as shown under Settings>Rules', false],
  ['Sync runs app <-> server, as shown under Settings>Sync', false],
  ['- Branches: <feature -> develop -> main; who merges is open, see GIT-2>.', true],
  ['p95 <= 200 ms, as shown under Settings>Alerts', false],
  ['<Link href={route}>', false],
  ['cat <<EOF > .npmrc', false],
  ['<?php echo $total; ?>', false],
  ['<!DOCTYPE html>', false],
  ['<a link to the design, or none>', true],
  ['<e.g. PORT=3000, or none>', true],
  ['- Callback: <the path, for example /cb?state={state}>', true],
  ['- <e.g. PORT={port}, or none>', true],
  ['- Database: <?which database>', true],
  ['<<the project name>>', true],
  ['The code is in app/Http/<the model>Controller.php.', true],
  ['Turn it on with `<the variable for the nightly job>=1`.', true],
  // a slot answered in part outgrows any length limit, and wraps like the prose around it
  [`| Production | <${'the web server is not chosen yet, '.repeat(6)}see OPS-3> | |`, true],
  ['- Branches: <`main` and one branch per story; whether a pull\n  request needs a review is open, see GIT-2>.', true],
  // in code it ends on its line, because there `<` also redirects and points
  ['```bash\ndiff <(git ls-files docs) <(ls docs)\nnpm test 2> errors.log\n```', false],
  ['1. Load it:\n\n   ~~~bash\n   psql app <db/schema.sql\n   npm test 2> errors.log\n   ~~~', false],
  ['1. ```bash\n   psql app <db/schema.sql\n   npm test 2> errors.log\n   ```', false],
  ['Load it with `psql app <db/schema.sql >load.log`, and wait until the\nprompt ">" is back.', false],
  ['Files <1 MB open at once, and the `>` key opens the next.', false],
  ['Load it with `psql app <db/schema.sql 2>&1`.', false],
  ['```\n<the directory tree: app/ -> pages, lib/ -> shared code>\n```', true],
  ['```\nls\n```\n<what it is, who\nuses it>\n```\nls\n```', true],
  // HTML comments, such as the block markers an installer appends to AGENTS.md
  ['<!-- notes:start -->', false],
  ['text <!-- a note --> more', false],
  // git identities: every filled AGENTS.md has one in §7
  ['Jane Doe <jane@example.com>', false],
  ['see <https://keepachangelog.com/en/1.1.0/>', false],
  // <> that is not an empty slot
  ['  <>', false],
  ['return <></>', false],
  ['a fragment `<>` in prose', false],
  ['no unfilled <> slots remain', false],
  // placeholder words: what an agent writes to turn the gate green
  ['| **Name** | TBD |', true],
  ['| Tests | <TBD> |', true],
  ['- Production: TODO', true],
  ['| Runtime | ? |', true],
  ['| Runtime | <?> | |', true],
  ['- Branches: TBD.', true],
  ['1. **Never scan:** TBD', true],
  ['2. TBD', true],
  ['- [ ] <>', true],
  // a list of statuses, and "and so on"
  ['- TODO', false],
  ['- ...', false],
  ['| `docs/TODO.md` | stories |', false],
  ['Status: `TODO` · `WIP`', false],
  ['| Deploy | - |', false],
]
for (const [text, want] of slotCases) {
  check(`${want ? 'slot    ' : 'no slot '} ${JSON.stringify(text)}`, slotsOf(text).length > 0 === want)
}
// Without an end, one stray `<` would take everything up to the next `>` as a slot.
const nextBlocks = ['\n\n', '\r\n\r\n', '\n- ', '\n  * ', '\n2. ', '\n| ', '\n> ', '\n## ', '\n```\n', '\n~~~\n']
const openEnded = nextBlocks.filter((b) => slotsOf(`if a <b then${b}c> d`).length > 0)
check('a stray < ends with its paragraph, list item, table row, quote, heading or at a code block', openEnded.length === 0, JSON.stringify(openEnded))
check('a wrapped slot is listed on one line', slotsOf('- Branches: <one branch\r\n  per story>.').join() === '<one branch per story>', slotsOf('- Branches: <one branch\r\n  per story>.').join())
check('three empty slots on three lines count as three', slotsOf('| a | <> |\n| b | <> |\n<>\n').length === 3)
const template = read(join(root, 'AGENTS.md'))
const templateSlots = slotsOf(template)
check(
  'the template has named AND empty slots (the 25 empty ones were once invisible)',
  templateSlots.some((s) => s.startsWith('<> at line')) && templateSlots.includes('<PROJECT NAME>'),
  `found: ${templateSlots.length}`,
)
const templateFiles = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', 'DESIGN.md', ...readdirSync(join(root, '_starter', 'templates')).map((f) => `_starter/templates/${f}`), ...readdirSync(join(root, 'docs')).filter((f) => f.endsWith('.md')).map((f) => `docs/${f}`)]
// A placeholder the pattern misses is never listed and never blocks: two template slots over its old length limit were not.
const uncounted = templateFiles.flatMap((f) => {
  const body = read(join(root, f))
  const counted = slotsOf(body)
  return [...body.matchAll(/<(?!!--)[^<>]*\s[^<>]*>/g)].map(([t]) => t.replace(/\s+/g, ' ')).filter((t) => !counted.includes(t)).map((t) => `${f} ${t}`)
})
check('every placeholder of more than one word in the templates is one the slot check counts', uncounted.length === 0, uncounted.join('\n'))
// A one-word placeholder reads as an HTML tag or a custom element, so the slot check skips it: `Branches: <model>` once passed as filled.
const NOT_PLACEHOLDERS = ['AGENTS.md <slot>', 'docs/ARCHITECTURE.md <slug>', 'docs/TODO.md <epic>', 'docs/TODO.md <n>']
const oneWord = templateFiles
  .flatMap((f) => (read(join(root, f)).match(/(?<![A-Za-z0-9_])<(?:[A-Za-z_][A-Za-z0-9_.]*|[a-z][a-z0-9]*(?:-[a-z0-9]+)+)>/g) ?? []).map((t) => `${f} ${t}`))
  .filter((t) => !NOT_PLACEHOLDERS.includes(t))
check('every placeholder in the templates is one the slot check counts', oneWord.length === 0, oneWord.join('  '))
// U+FEFF shows in no editor and no diff; code that needs one writes the escape.
const BOM = String.fromCharCode(0xfeff)
const withBom = git(root, 'ls-files').stdout.split('\n').filter(Boolean).filter((f) => (read(join(root, f)) ?? '').includes(BOM))
check('no file in the starter carries an invisible U+FEFF character', withBom.length === 0, withBom.join(' '))
// A link to a moved or deleted file still renders, so only a check finds it dead.
const anchorsOf = (body) =>
  body
    .split('\n')
    .filter((l) => /^#{1,6} /.test(l))
    .map((l) => l.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, '').replace(/ /g, '-'))
const documents = git(root, 'ls-files', '*.md').stdout.split('\n').filter((f) => f && existsSync(join(root, f)))
const deadLinks = documents.flatMap((doc) =>
  [...read(join(root, doc)).replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s]+)\)/g)]
    .map((m) => m[1])
    .filter((link) => !/^[a-z]+:/i.test(link))
    .filter((link) => {
      const [path, anchor] = link.split('#')
      // A template is written to the project's root, so its links resolve from there.
      const from = doc.startsWith('_starter/templates/') ? '' : dirname(doc)
      const target = path ? join(root, from, path) : join(root, doc)
      return !existsSync(target) || (anchor !== undefined && !anchorsOf(read(target)).includes(anchor))
    })
    .map((link) => `${doc} -> ${link}`),
)
check('every relative link in the documents reaches a file and a heading that exist', deadLinks.length === 0, deadLinks.join('  '))

section('slot hook (starter itself, AGENTS.md has slots)')
check('application code is blocked (exit 2)', hook(root, 'src/app.ts') === 2)
for (const f of ['AGENTS.md', 'CLAUDE.md', 'HANDOFF.md', 'DESIGN.md', 'LICENSE', '.gitattributes', 'docs/BRIEF.md', 'tools/adopt.mjs', 'tools/docs-drift.mjs', 'tools/gate.mjs', '.githooks/pre-push', '.claude/settings.json']) {
  check(`setup file allowed: ${f}`, hook(root, f) === 0)
}
check('malformed input fails open, as documented', hook(root, 'x', 'not json') === 0)
check('application code under tools/ is blocked', hook(root, 'tools/server.ts') === 2)
check('.githooks/ opens for its one hook, not for other files', hook(root, '.githooks/app.ts') === 2)
check('a relative path that climbs out of docs/ is blocked', runHook({ project: root, input: write('docs/../src/app.ts', root) }) === 2)
check(
  'a notebook outside setup is blocked (NotebookEdit names notebook_path)',
  runHook({ project: root, input: { tool_name: 'NotebookEdit', tool_input: { notebook_path: join(root, 'src', 'nb.ipynb') }, cwd: root } }) === 2,
)
const docsDir = join(root, 'docs')
check('session cwd moved to docs/: still blocked (a cd once opened it)', runHook({ project: root, cwd: docsDir, input: write(join(root, 'src', 'app.ts'), docsDir) }) === 2)
check('a relative path from a moved cwd resolves against that cwd', runHook({ project: root, cwd: docsDir, input: write('../src/app.ts', docsDir) }) === 2)
check(
  'without CLAUDE_PROJECT_DIR the payload cwd is the root',
  runHook({ project: root, cwd: docsDir, input: write(join(root, 'src', 'app.ts'), root), env: {} }) === 2,
)
// In a worktree session CLAUDE_PROJECT_DIR stays the main checkout, and the worktree lies inside .claude/, a setup folder.
const wtHost = join(tmp, 'worktree-host')
cpSync(join(root, '.claude'), join(wtHost, '.claude'), { recursive: true })
cpSync(join(root, 'AGENTS.md'), join(wtHost, 'AGENTS.md'))
const wtPath = '.claude/worktrees/story'
check('application code in a worktree under .claude/worktrees/ is blocked', hook(wtHost, `${wtPath}/src/app.ts`) === 2)
check('a setup file in that worktree is allowed', hook(wtHost, `${wtPath}/docs/BRIEF.md`) === 0)
mkdirSync(join(wtHost, wtPath), { recursive: true })
writeFileSync(join(wtHost, wtPath, 'AGENTS.md'), '# AGENTS.md\n\nrules\n')
check('a worktree is judged by its own AGENTS.md where it has one', hook(wtHost, `${wtPath}/src/app.ts`) === 0)
// `git worktree add .claude/worktrees/feat/login` puts the root one folder deeper, where its .git file is.
const wtNested = '.claude/worktrees/feat/login'
mkdirSync(join(wtHost, wtNested), { recursive: true })
writeFileSync(join(wtHost, wtNested, '.git'), 'gitdir: ../../../../.git/worktrees/login\n')
check(
  'a worktree in a deeper folder: its setup files are allowed, its application code is blocked',
  hook(wtHost, `${wtNested}/AGENTS.md`) === 0 && hook(wtHost, `${wtNested}/src/app.ts`) === 2,
)
const settingsCommand = hookCommands(read(join(root, '.claude/settings.json'))).join()
check('settings.json starts the hook from $CLAUDE_PROJECT_DIR', settingsCommand === HOOK_CMD, settingsCommand)
const deny = JSON.parse(read(join(root, '.claude/settings.json'))).permissions?.deny ?? []
// ./.env covers the session's own folder only, and a monorepo keeps its secrets one level down.
const wantDeny = ['Read(**/.env)', 'Read(**/.env.*)', 'Read(~/.ssh/id_*)', 'Bash(git push --force:*)', 'Bash(git push -f:*)', 'Bash(git clean:*)']
check('settings.json denies secrets, home credentials, force pushes and git clean', wantDeny.every((r) => deny.includes(r)), wantDeny.filter((r) => !deny.includes(r)).join(' '))
// Without a tools line a subagent gets every tool, Bash included.
const hunterLine = read(join(root, '.claude/agents/silent-failure-hunter.md')).match(/^tools:(.*)$/m)
const hunterTools = hunterLine ? hunterLine[1].split(',').map((t) => t.trim()).filter(Boolean) : []
check(
  'silent-failure-hunter can only read: Read, Grep, Glob',
  hunterTools.length > 0 && hunterTools.every((t) => ['Read', 'Grep', 'Glob'].includes(t)),
  hunterLine ? hunterTools.join(', ') : 'no tools line',
)
// Claude Code loads an agent file only when its frontmatter names it.
const agentsDir = join(root, '.claude', 'agents')
const agentFiles = readdirSync(agentsDir).filter((f) => f.endsWith('.md'))
const unnamed = agentFiles.filter((f) => {
  const head = read(join(agentsDir, f)).match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? ''
  return head.match(/^name: *(.+?) *\r?$/m)?.[1] !== f.slice(0, -'.md'.length)
})
check('every agent in .claude/agents/ has a name: equal to its file name, so Claude Code loads it', agentFiles.length > 0 && unnamed.length === 0, unnamed.join(' ') || 'no agent file')
// Claude Code runs hook commands through bash, Git Bash on Windows.
if (process.platform !== 'win32' || process.env.MSYSTEM) {
  const viaBash = spawnSync('bash', ['-c', settingsCommand], {
    cwd: docsDir,
    input: JSON.stringify(write(join(root, 'src', 'app.ts'), docsDir)),
    env: { ...baseEnv, CLAUDE_PROJECT_DIR: root },
    encoding: 'utf8',
  })
  check('the settings.json command blocks from a subdirectory, run through bash', viaBash.status === 2, `exit ${viaBash.status}: ${viaBash.stderr}`)
} else {
  skip('the settings.json command blocks from a subdirectory, run through bash', 'not inside Git Bash (MSYSTEM unset), so no bash to run it with')
}

section('agent-check (fake home, real profile untouched)')
const home = join(tmp, 'home')
// A profile opts in to the profile checks with this line; a marked block may carry any name.
const MARK = '<!-- operator-profile -->\n'
const block = '<!-- shared:start -->\n# SHARED\nthe block\n<!-- shared:end -->\n'
const notes = '<!-- notes:start -->\nmore\n<!-- notes:end -->\n'
const writeHome = () => {
  rmSync(home, { recursive: true, force: true })
  for (const d of ['.claude', '.codex', '.gemini']) mkdirSync(join(home, d), { recursive: true })
  const master = `${MARK}# profile\n\nrules\n\n${block}${notes}`
  writeFileSync(join(home, 'CLAUDE.md'), master)
  writeFileSync(join(home, '.codex', 'AGENTS.md'), master)
  writeFileSync(join(home, '.gemini', 'GEMINI.md'), master)
  writeFileSync(join(home, '.claude', 'CLAUDE.md'), `# global\n\n${block}${notes}`)
}
const ac = copyStarter('ac')
const env = { ...process.env, USERPROFILE: home, HOME: home }
const agentCheck = () => node(ac, ['.claude/tools/agent-check.mjs'], { env })
const line = (out, name) => (out.stdout + out.stderr).split('\n').find((l) => l.includes(name)) ?? ''
const pointer = read(join(ac, 'CLAUDE.md'))

writeHome()
let out = agentCheck()
check('baseline: red only on template slots', out.status === 1 && line(out, 'unfilled <> slots').startsWith('FAIL'))
check('baseline: pointers, profile and marked blocks green', ['still pointers', 'operator profile', 'marked blocks'].every((n) => line(out, n).startsWith('ok')))
// Not required by the gate, whose adopted projects keep their own GEMINI.md; pinned for the template.
check("the template's GEMINI.md imports AGENTS.md on a line of its own", /^@\.\/AGENTS\.md\s*$/m.test(read(join(root, 'GEMINI.md'))))

writeFileSync(join(ac, 'CLAUDE.md'), pointer + '\n'.repeat(70))
check('pointer grown past 60 lines -> red', line(agentCheck(), 'still pointers').startsWith('FAIL'))
writeFileSync(join(ac, 'CLAUDE.md'), '# CLAUDE.md\n\nsee the rules file\n')
check('pointer that lost its AGENTS.md reference -> red', line(agentCheck(), 'still pointers').startsWith('FAIL'))
// Claude Code skips an import inside code, so neither of these loads AGENTS.md.
writeFileSync(join(ac, 'CLAUDE.md'), pointer.replace(/^@AGENTS\.md$/m, '`@AGENTS.md`'))
check('pointer whose import sits in backticks -> red', line(agentCheck(), 'still pointers').startsWith('FAIL'))
writeFileSync(join(ac, 'CLAUDE.md'), pointer.replace(/^@AGENTS\.md$/m, '```\n@AGENTS.md\n```'))
check('pointer whose import sits in a code block -> red', line(agentCheck(), 'still pointers').startsWith('FAIL'))
const sixty = ['# CLAUDE.md', '', '@AGENTS.md', ...Array.from({ length: 57 }, (_, i) => `line ${i}`)].join('\n') + '\n'
writeFileSync(join(ac, 'CLAUDE.md'), sixty)
check('pointer of exactly 60 lines -> still a pointer', line(agentCheck(), 'still pointers').startsWith('ok') && isPointer(sixty))
writeFileSync(join(ac, 'CLAUDE.md'), pointer)
// Copilot reads its own file, a pointer like the others, and once nothing checked it.
const copilot = join(ac, '.github', 'copilot-instructions.md')
const copilotPointer = read(copilot)
writeFileSync(copilot, copilotPointer + '\n'.repeat(70))
check('Copilot pointer grown past 60 lines -> red', line(agentCheck(), 'still pointers').startsWith('FAIL'))
writeFileSync(copilot, copilotPointer)

appendFileSync(join(home, '.codex', 'AGENTS.md'), 'drift\n')
check('a profile mirror drifts -> red', line(agentCheck(), 'operator profile').startsWith('FAIL'))
writeHome()
writeFileSync(join(home, '.claude', 'CLAUDE.md'), `# global\n\n${block}${notes.replace('more', 'other')}`)
check('a marked block in ~/.claude/CLAUDE.md drifts -> red, whatever its name', line(agentCheck(), 'marked blocks').startsWith('FAIL'))
writeFileSync(join(home, '.claude', 'CLAUDE.md'), `# global\n\n${block}`)
check('a marked block of the master missing from ~/.claude/CLAUDE.md -> red', line(agentCheck(), 'marked blocks').startsWith('FAIL'))
for (const p of ['CLAUDE.md', '.codex/AGENTS.md', '.gemini/GEMINI.md']) writeFileSync(join(home, p), `${MARK}# profile\n`)
writeFileSync(join(home, '.claude', 'CLAUDE.md'), '# global\n')
check('no marked block anywhere -> SKIP, not a pass', line(agentCheck(), 'marked blocks').startsWith('SKIP'))
// Other machines keep other layouts; none of them is drift.
const homeWith = (files) => {
  rmSync(home, { recursive: true, force: true })
  mkdirSync(home, { recursive: true })
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(home, p, '..'), { recursive: true })
    writeFileSync(join(home, p), body)
  }
}
homeWith({ '.claude/CLAUDE.md': `# global\n\n${block}` })
out = agentCheck()
check(
  'blocks in ~/.claude/CLAUDE.md, no marked profile -> SKIP, not red',
  line(out, 'marked blocks').startsWith('SKIP') && line(out, 'operator profile').startsWith('SKIP'),
  `${line(out, 'marked blocks')} / ${line(out, 'operator profile')}`,
)
homeWith({ 'CLAUDE.md': `${MARK}# my notes\n` })
check('a marked ~/CLAUDE.md with no Codex or Gemini copy -> SKIP, not red', line(agentCheck(), 'operator profile').startsWith('SKIP'))
// Different notes per tool are a choice; only a marked master asks for identical copies.
homeWith({ '.claude/CLAUDE.md': '# my Claude Code notes\n', '.codex/AGENTS.md': '# my Codex notes\n' })
check('unmarked: different Claude Code and Codex notes -> SKIP, not red', line(agentCheck(), 'operator profile').startsWith('SKIP'))
homeWith({ '.claude/CLAUDE.md': `${MARK}# profile\n\n${block}`, '.codex/AGENTS.md': `${MARK}# profile\n\n${block}` })
out = agentCheck()
check('marked master in ~/.claude/CLAUDE.md, matching Codex copy -> green', line(out, 'operator profile').startsWith('ok'))
check('a master in ~/.claude/CLAUDE.md has no block to compare with itself -> SKIP', line(out, 'marked blocks').startsWith('SKIP'))
appendFileSync(join(home, '.codex', 'AGENTS.md'), 'drift\n')
check('marked master in ~/.claude/CLAUDE.md, drifted Codex copy -> red', line(agentCheck(), 'operator profile').startsWith('FAIL'))
// Antigravity's global rules are ~/.gemini/config/AGENTS.md; they once held an older, separate profile.
homeWith({ 'CLAUDE.md': `${MARK}# profile\n`, '.gemini/config/AGENTS.md': '# other rules\n' })
check("Antigravity's rules differ from the master -> red", line(agentCheck(), 'operator profile').startsWith('FAIL'))
homeWith({ 'CLAUDE.md': `${MARK}# profile\n`, '.gemini/config/AGENTS.md': `${MARK}# profile\n` })
check("Antigravity's rules identical to the master -> green", line(agentCheck(), 'operator profile').startsWith('ok'))
writeHome()

section('bootstrap')
// bootstrap keeps a core.hooksPath it finds, so the runs that check the hooks read no global git config.
const emptyGitconfig = join(tmp, 'empty.gitconfig')
writeFileSync(emptyGitconfig, '')
const isolatedGit = { env: { ...baseEnv, GIT_CONFIG_GLOBAL: emptyGitconfig } }
const bootstrap = (dir, ...args) => node(dir, ['tools/bootstrap.mjs', ...args], isolatedGit)
const freshRepo = (name) => {
  const dir = copyStarter(name)
  rmSync(join(dir, '.git'), { recursive: true, force: true })
  spawnSync('git', ['init', '-q'], { cwd: dir, ...isolatedGit })
  return dir
}
// A copy, never the root: in a clone under any other name, --apply would dismantle the clone.
const itself = join(mkdtempSync(join(tmp, 'itself-')), 'project-starter')
cpSync(root, itself, { recursive: true })
check('refuses to run inside the starter itself', node(itself, ['tools/bootstrap.mjs', '--name', 'X', '--apply']).status === 1)
// A clone takes the repository's name, and CI checks out into a folder of that name.
const clone = join(mkdtempSync(join(tmp, 'clone-')), 'agent-project-starter')
cpSync(root, clone, { recursive: true })
check(
  'refuses to run in a clone named agent-project-starter',
  node(clone, ['tools/bootstrap.mjs', '--name', 'X', '--apply']).status === 1 && existsSync(join(clone, '_starter')),
)
const noName = copyStarter('no-name')
check(
  'refuses a missing name ("--name --apply" once applied, named --apply)',
  node(noName, ['tools/bootstrap.mjs', '--name', '--apply']).status === 1 && existsSync(join(noName, '_starter')),
)
// `--name My App` once named the project "My", and a mistyped --private-agents set up the committed mode.
for (const [what, ...given] of [
  ['a name with a space and no quotes', '--name', 'My', 'App'],
  ['a flag it does not know', '--name', 'My App', '--private-agent'],
]) {
  const typo = node(noName, ['tools/bootstrap.mjs', ...given, '--apply'])
  check(`refuses ${what}`, typo.status === 1 && existsSync(join(noName, '_starter')), typo.stdout + typo.stderr)
}
// A linked worktree's .git is a file, and the history reset once put a separate repository in a folder made to be removed.
const linkedFrom = copyStarter('demo-linked')
const linkedTree = join(linkedFrom, '.claude', 'worktrees', 'setup')
git(linkedFrom, 'worktree', 'add', '-q', '-b', 'setup', linkedTree)
const runInTree = () => node(linkedTree, [join(root, 'tools', 'bootstrap.mjs'), '--name', 'Demo App', '--apply'])
const inTree = runInTree()
check(
  'refuses to run in a linked git worktree',
  inTree.status === 1 && statSync(join(linkedTree, '.git')).isFile() && existsSync(join(linkedTree, '_starter')),
  inTree.stdout + inTree.stderr,
)
rmSync(join(linkedTree, '_starter'), { recursive: true, force: true })
check('a later run in a linked worktree goes ahead: with _starter/ gone it resets no history', runInTree().status === 0 && statSync(join(linkedTree, '.git')).isFile())

const committed = copyStarter('demo-committed')
const before = treeHash(committed)
const dryRun = node(committed, ['tools/bootstrap.mjs', '--name', 'Demo App', '--private-agents'])
check('dry run changes nothing', treeHash(committed) === before)
check("the dry run lists the slots of the project's README template, not of the starter's own README", dryRun.stdout.includes('<the install command>'), dryRun.stdout)
check("private mode, dry run: agent files that go with the starter's history are not reported as tracked", dryRun.stdout.includes('starter history removed') && !dryRun.stdout.includes("git's index"), dryRun.stdout)

out = bootstrap(committed, '--name', 'Demo App', '--apply')
check('apply exits 0', out.status === 0, out.stderr)
check('bootstrap points git at .githooks/, so the pre-push hook runs the gate', git(committed, 'config', '--local', '--get', 'core.hooksPath').stdout.trim() === '.githooks')
// Windows keeps no exec bit, and git on macOS and Linux skips a hook without one.
check('the pre-push hook is staged executable', git(committed, 'ls-files', '-s', '--', '.githooks/pre-push').stdout.startsWith('100755'))
// Setting core.hooksPath turns off the hooks that already run, and nothing says so.
const ownHooks = freshRepo('demo-own-hooks')
writeFileSync(join(ownHooks, '.git', 'hooks', 'pre-commit'), '#!/bin/sh\n')
const ownHooksRun = bootstrap(ownHooks, '--name', 'Demo App', '--apply')
check(
  'hooks of its own in .git/hooks: core.hooksPath stays unset, and the report says where the gate goes',
  git(ownHooks, 'config', '--local', '--get', 'core.hooksPath').status === 1 &&
    ownHooksRun.stdout.includes('.git/hooks has its own (pre-commit): add node tools/gate.mjs to their pre-push hook'),
  ownHooksRun.stdout,
)
const hooksPathSet = freshRepo('demo-hooks-path')
git(hooksPathSet, 'config', 'core.hooksPath', '.husky')
const hooksPathRun = bootstrap(hooksPathSet, '--name', 'Demo App', '--apply')
check(
  'a core.hooksPath set before, as husky sets it, is kept',
  git(hooksPathSet, 'config', '--local', '--get', 'core.hooksPath').stdout.trim() === '.husky' && hooksPathRun.stdout.includes('core.hooksPath is already .husky'),
  hooksPathRun.stdout,
)
const hooksPathOurs = freshRepo('demo-hooks-path-ours')
git(hooksPathOurs, 'config', 'core.hooksPath', '.githooks')
check('a core.hooksPath already at .githooks is wired, not reported as foreign', bootstrap(hooksPathOurs, '--name', 'Demo App', '--apply').stdout.includes('runs the gate before every push'))
// Without git, the report once claimed a new repository and a wired hook.
const noGitCase = 'git not on PATH: exit 0, and the report says git did not run and what to run by hand'
const noGitPrivateCase = 'git not on PATH, private mode: the report does not call the agent files private'
if (spawnSync('git', ['--version'], { env: nodeOnly }).error?.code === 'ENOENT') {
  const noGit = copyStarter('demo-no-git')
  rmSync(join(noGit, '.git'), { recursive: true, force: true })
  const noGitRun = spawnSync(process.execPath, ['tools/bootstrap.mjs', '--name', 'Demo App', '--apply'], { cwd: noGit, env: nodeOnly, encoding: 'utf8' })
  check(
    noGitCase,
    noGitRun.status === 0 &&
      /^ {2}git +NOT initialised \(git is not on PATH\): run git init$/m.test(noGitRun.stdout) &&
      /^ {2}git hooks +NOT wired \(git is not on PATH\): run git config core\.hooksPath \.githooks, then git add --chmod=\+x \.githooks\/pre-push$/m.test(noGitRun.stdout),
    noGitRun.stdout + noGitRun.stderr,
  )
  const noGitPrivate = copyStarter('demo-no-git-private')
  const noGitPrivateRun = spawnSync(process.execPath, ['tools/bootstrap.mjs', '--name', 'Demo App', '--private-agents', '--apply'], { cwd: noGitPrivate, env: nodeOnly, encoding: 'utf8' })
  check(noGitPrivateCase, /^ {2}agent files +NOT private, .*\(git is not on PATH\): run this again /m.test(noGitPrivateRun.stdout), noGitPrivateRun.stdout + noGitPrivateRun.stderr)
} else {
  for (const c of [noGitCase, noGitPrivateCase]) skip(c, `git is in node's own folder, ${dirname(process.execPath)}, so no PATH hides it`)
}
// ARCHITECTURE.md and DEPLOYMENT.md say when they are written, and the report once said otherwise.
const [, fillAndLater = ''] = out.stdout.split('Fill before application code')
const [fillNow, fillLater = ''] = fillAndLater.split('Later, when the project reaches them')
check(
  'ARCHITECTURE.md and DEPLOYMENT.md are listed as later work, each with when, not before application code',
  !fillNow.includes('docs/ARCHITECTURE.md') &&
    !fillNow.includes('docs/DEPLOYMENT.md') &&
    fillLater.includes('docs/ARCHITECTURE.md, when the second component appears') &&
    fillLater.includes('docs/DEPLOYMENT.md, before the first deploy'),
)
check('_starter/ deleted', !existsSync(join(committed, '_starter')))
check(
  "the other starter-only files are gone: LICENSE, the starter's two workflows",
  ['LICENSE', '.github/workflows/selftest.yml', '.github/workflows/release.yml'].every((p) => !existsSync(join(committed, p))),
)
check('no empty .github/workflows/ is left behind, so a project starts with no CI setup at all', !existsSync(join(committed, '.github', 'workflows')))
// The starter's own README and changelog sit at its root; a project once received the starter's history as its own.
const asTemplate = (f) => read(join(root, '_starter', 'templates', f)).split('<PROJECT NAME>').join('Demo App')
check(
  "README.md, CHANGELOG.md and HANDOFF.md are the project's templates, not the starter's own",
  ['README.md', 'CHANGELOG.md', 'HANDOFF.md'].every((f) => read(join(committed, f)) === asTemplate(f)),
  ['README.md', 'CHANGELOG.md', 'HANDOFF.md'].filter((f) => read(join(committed, f)) !== asTemplate(f)).join(' '),
)
check('tools/adopt.mjs is gone: it refuses to run outside the starter', !existsSync(join(committed, 'tools', 'adopt.mjs')))
const mjsUnder = (dir) => readdirSync(dir, { recursive: true }).map(String).filter((f) => f.endsWith('.mjs')).map((f) => join(dir, f))
const unmarked = ['.claude', 'tools'].flatMap((d) => mjsUnder(join(committed, d))).filter((f) => !read(f).includes('SPDX-License-Identifier: MIT'))
check('every tool file a project receives keeps the MIT notice', unmarked.length === 0, unmarked.join(' '))
check(
  'no <PROJECT NAME> left in the templates',
  ['AGENTS.md', 'README.md', 'CLAUDE.md', 'HANDOFF.md', 'DESIGN.md'].every((f) => !(read(join(committed, f)) ?? '').includes('<PROJECT NAME>')),
)
check('the Name row of AGENTS.md §0 holds the name', read(join(committed, 'AGENTS.md')).includes('| **Name** | Demo App |'))
check(
  "the starter's inherited git history is gone (Explorer copies .git too)",
  git(committed, 'rev-list', '--all', '--count').stdout.trim() === '0',
)
git(committed, 'add', '-A')
const stagedCommitted = git(committed, 'diff', '--cached', '--name-only').stdout.split('\n')
check('committed mode: AGENTS.md and .claude/ would be committed', stagedCommitted.includes('AGENTS.md') && stagedCommitted.some((f) => f.startsWith('.claude/')))
check('committed mode: no CONTRIBUTING.md, since AGENTS.md is committed and holds the rules', !existsSync(join(committed, 'CONTRIBUTING.md')))
out = node(committed, ['tools/bootstrap.mjs', '--name', 'Demo App', '--apply'])
check('second run: "already a repo", history untouched', out.stdout.includes('already a repo'))
check('a new project ignores adopt backups from day one', git(committed, 'check-ignore', '-q', '.claude.backup-adopt-x/CLAUDE.md').status === 0)

const priv = copyStarter('demo-private')
node(priv, ['tools/bootstrap.mjs', '--name', 'Demo App', '--private-agents', '--apply'])
// Read before the second run, which would replace a name the first one missed.
const firstGuide = read(join(priv, 'CONTRIBUTING.md')) ?? ''
node(priv, ['tools/bootstrap.mjs', '--name', 'Demo App', '--private-agents', '--apply'])
git(priv, 'add', '-A')
const stagedPrivate = git(priv, 'diff', '--cached', '--name-only').stdout.split('\n').filter(Boolean)
check(
  'private mode: no agent file would be committed (11 once stayed tracked)',
  !stagedPrivate.some((f) => /^(AGENTS|CLAUDE|GEMINI)\.md$|^\.claude\/|copilot-instructions/.test(f)),
  stagedPrivate.join(' '),
)
check('private mode: the .gitignore block appears once after two runs', read(join(priv, '.gitignore')).split('bootstrap --private-agents').length - 1 === 1)
// The people without agent files once got no committed gate at all.
check(
  'private mode: CONTRIBUTING.md is written, named, and committed',
  firstGuide.startsWith('# Contributing to Demo App\n') && stagedPrivate.includes('CONTRIBUTING.md'),
)
const toAgents = (dir) =>
  ['README.md', 'CONTRIBUTING.md', 'docs/TODO.md'].filter((f) => (read(join(dir, f)) ?? '').replace(SLOT_PATTERN, '').includes('AGENTS.md'))
check('private mode: README, CONTRIBUTING.md and docs/TODO.md send nobody to the ignored AGENTS.md', toAgents(priv).length === 0, toAgents(priv).join(' '))
const ownGuide = copyStarter('demo-own-contributing')
writeFileSync(join(ownGuide, 'CONTRIBUTING.md'), '# How we work\n')
node(ownGuide, ['tools/bootstrap.mjs', '--name', 'Demo App', '--private-agents', '--apply'])
check("private mode: the project's own CONTRIBUTING.md is kept", read(join(ownGuide, 'CONTRIBUTING.md')) === '# How we work\n')
const download = copyStarter('demo-download')
rmSync(join(download, '.git'), { recursive: true, force: true })
out = bootstrap(download, '--name', 'Demo App', '--private-agents')
check('private mode, dry run before there is a repository: the agent files are reported private', /^ {2}agent files +private, /m.test(out.stdout), out.stdout + out.stderr)
// .gitignore does nothing for a file git already tracks, as in a repository GitHub made from the template.
const tracking = freshRepo('demo-tracked-agents')
// The names .gitignore gets match at any depth, so a nested agent file is private too.
mkdirSync(join(tracking, 'apps', 'api', '.claude'), { recursive: true })
for (const f of ['AGENTS.md', '.claude/settings.json']) writeFileSync(join(tracking, 'apps', 'api', f), '{}\n')
git(tracking, 'add', '-A')
git(tracking, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'Initial commit')
// git refuses to untrack a file whose staged content is neither in the last commit nor on disk.
appendFileSync(join(tracking, 'AGENTS.md'), '\nstaged\n')
git(tracking, 'add', 'AGENTS.md')
const agentFilesIn = (dir) => git(dir, 'ls-files').stdout.split('\n').filter((f) => /(^|\/)((AGENTS|CLAUDE|GEMINI)\.md$|\.claude\/)|^\.github\/copilot-instructions\.md$/.test(f))
const trackedBefore = agentFilesIn(tracking).length
out = bootstrap(tracking, '--name', 'Demo App', '--private-agents')
check(
  'private mode, dry run: the agent files git already tracks are counted, and stay tracked',
  trackedBefore > 0 && agentFilesIn(tracking).length === trackedBefore && new RegExp(`agent files .*\\b${trackedBefore} files\\b.*would be`).test(out.stdout),
  out.stdout,
)
out = bootstrap(tracking, '--name', 'Demo App', '--private-agents', '--apply')
check(
  'private mode: git stops tracking the agent files it had, at any depth, and they stay on disk',
  agentFilesIn(tracking).length === 0 && ['AGENTS.md', '.claude/settings.json', 'apps/api/AGENTS.md'].every((f) => existsSync(join(tracking, f))),
  `${agentFilesIn(tracking).join(' ')}\n${out.stdout}`,
)
// Going back to a commit that holds them overwrites the private copies, and returning deletes them, without a word from git.
check('and the report says when to commit and when to copy them, because earlier commits still hold them', /Commit this on the main branch before you fill them in: earlier commits still[\s\S]*copy them out/.test(out.stdout), out.stdout)

const later = copyStarter('demo-later')
rmSync(join(later, '_starter'), { recursive: true, force: true })
out = node(later, ['tools/bootstrap.mjs', '--name', 'Demo App', '--apply'])
check(
  'inherited history with _starter/ gone: warned and kept (it may hold real commits)',
  out.stdout.includes('WARNING') && Number(git(later, 'rev-list', '--all', '--count').stdout.trim()) > 0,
)
check("a later run leaves LICENSE alone (by then it may be the project's own)", existsSync(join(later, 'LICENSE')))
// A clone made with --depth 1 was once taken for a project's own repository, starter commit and origin kept.
const shallowSource = copyStarter('shallow-source')
git(shallowSource, 'add', '-A')
git(shallowSource, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'tip', '--allow-empty')
const shallow = join(tmp, 'demo-shallow')
git(tmp, 'clone', '-q', '--depth', '1', pathToFileURL(shallowSource).href, shallow)
const wasShallow = git(shallow, 'rev-parse', '--is-shallow-repository').stdout.trim() === 'true'
out = bootstrap(shallow, '--name', 'Demo App', '--apply')
check(
  "a shallow clone of the starter loses the starter's commit and origin, as a full clone does",
  wasShallow && git(shallow, 'rev-list', '--all', '--count').stdout.trim() === '0' && git(shallow, 'remote').stdout.trim() === '',
  `shallow before: ${wasShallow}\n${out.stdout}${out.stderr}`,
)

section('new project lifecycle (the false green of 2026-09-23)')
const agentsPath = join(committed, 'AGENTS.md')
const agentsBody = read(agentsPath)
const { SLOT } = await import(pathToFileURL(join(committed, '.claude/tools/lib/slot.mjs')).href)
check('before setup: application code blocked', hook(committed, 'src/pos.ts') === 2)
writeFileSync(agentsPath, agentsBody.replace(SLOT, '(answered)'))
out = node(committed, ['.claude/tools/agent-check.mjs'], { env })
check('named slots filled, empty ones not: gate still red', out.status === 1)
check('named slots filled, empty ones not: code still blocked', hook(committed, 'src/pos.ts') === 2)
writeFileSync(agentsPath, agentsBody.replace(SLOT, '(answered)').replace(/<>/g, '(answered)'))
out = node(committed, ['.claude/tools/agent-check.mjs'], { env })
check('every slot filled: gate green', out.status === 0, out.stdout + out.stderr)
check('every slot filled: code allowed', hook(committed, 'src/pos.ts') === 0)

section('adopt')
// The starter under test is mid-edit while this runs; the cases that need a clean source make one.
const adopt = (target, apply) => node(root, ['tools/adopt.mjs', '--into', target, '--allow-dirty', ...(apply ? ['--apply'] : [])])
const IGNORE_PRIVATE = 'AGENTS.md\nCLAUDE.md\nGEMINI.md\n.github/copilot-instructions.md\n.claude/\n.claude.backup-*/\n'
const makeRepo = (name, files) => {
  const dir = join(tmp, name)
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(dir, p, '..'), { recursive: true })
    writeFileSync(join(dir, p), body)
  }
  git(dir, 'init', '-q')
  git(dir, 'add', '-A')
  git(dir, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')
  return dir
}
const rules =
  '\uFEFF# CLAUDE.md: Fixture\n\n' +
  '├── CLAUDE.md                 # this file\n' +
  Array.from({ length: 80 }, (_, i) => `- rule ${i + 1}, identity Jane Doe <jane@example.com>`).join('\n') +
  '\n'

check('refuses when the target is the starter', adopt(root, false).status === 1)
// Where the file system ignores case, the same folder spelled in another case is still the starter.
const caseCase = 'refuses the starter spelled in another case'
const flipped = join(dirname(root), basename(root) === basename(root).toUpperCase() ? basename(root).toLowerCase() : basename(root).toUpperCase())
if (flipped !== root && existsSync(flipped)) {
  out = adopt(flipped, false)
  check(caseCase, out.status === 1 && out.stderr.includes('The target is the starter itself'), out.stdout + out.stderr)
} else {
  skip(caseCase, 'the file system is case-sensitive, so that spelling is another folder')
}
check('refuses to run from outside the starter', node(tmp, [join(root, 'tools/adopt.mjs'), '--into', tmp]).status === 1)

const team = makeRepo('team', { '.gitignore': IGNORE_PRIVATE, 'CLAUDE.md': rules, 'HANDOFF.md': '# HANDOFF\n' })
const teamBefore = treeHash(team)
out = adopt(team, false)
check('dry run changes nothing', treeHash(team) === teamBefore && out.status === 0)
out = adopt(team, true)
check('private mode detected', out.stdout.includes('private agents'))
const moved = read(join(team, 'AGENTS.md'))
check('rules moved verbatim: only the title differs', moved === rules.replace('# CLAUDE.md', '# AGENTS.md'))
check('the BOM is kept (a title rename was once lost to one)', (moved ?? '').startsWith('\uFEFF# AGENTS.md'))
check('CLAUDE.md is the starter pointer, with the import', read(join(team, 'CLAUDE.md')) === read(join(root, 'CLAUDE.md')))
const backups = readdirSync(team).filter((e) => e.startsWith('.claude.backup-adopt-'))
check('the original CLAUDE.md is backed up byte for byte', backups.length === 1 && read(join(team, backups[0], 'CLAUDE.md')) === rules)
check('self-references carried over by the move are listed for review', out.stdout.includes('review AGENTS.md:3'))
check('a filled AGENTS.md (git identities included) gets the hook wired', (read(join(team, '.claude/settings.json')) ?? '').includes('guard-slots.mjs'))
check('nothing tracked changed in the team repository', git(team, 'status', '--porcelain').stdout.trim() === '')
const teamAfter = treeHash(team)
adopt(team, true)
check('second run: idempotent, no new backup', treeHash(team) === teamAfter && readdirSync(team).filter((e) => e.startsWith('.claude.backup-adopt-')).length === 1)

const exposed = makeRepo('exposed', { '.gitignore': IGNORE_PRIVATE.replace('GEMINI.md\n', ''), 'CLAUDE.md': rules })
const exposedBefore = treeHash(exposed)
out = adopt(exposed, true)
check('private repo that does not ignore GEMINI.md: refused, exit 1', out.status === 1 && out.stderr.includes('GEMINI.md'))
check('the refusal wrote nothing (checked before any write)', treeHash(exposed) === exposedBefore)

const trackedIgnored = makeRepo('tracked-ignored', { '.claude/settings.json': '{}\n' })
writeFileSync(join(trackedIgnored, '.gitignore'), IGNORE_PRIVATE)
writeFileSync(join(trackedIgnored, 'AGENTS.md'), '# AGENTS.md\n\nrules\n')
out = adopt(trackedIgnored, true)
check('private repo that ignores a path it still tracks: the refusal says how git lets go of it', out.status === 1 && out.stderr.includes('git rm --cached'), out.stderr)
// With no answer from git, a private repository once read as a committed one, and files its team would push were written.
const unreadable = makeRepo('unreadable-git', { '.gitignore': IGNORE_PRIVATE, 'AGENTS.md': '# AGENTS.md\n\nrules\n' })
writeFileSync(join(unreadable, '.git', 'config'), '[core\n')
const unreadableBefore = treeHash(unreadable)
out = adopt(unreadable, true)
check('a repository git cannot read: refused, nothing written', out.status === 1 && out.stderr.includes('git cannot read') && treeHash(unreadable) === unreadableBefore, out.stdout + out.stderr)
// Here git still answers rev-parse, and fails only when asked what it ignores.
const halfRead = makeRepo('half-read-git', { '.gitignore': IGNORE_PRIVATE, 'AGENTS.md': '# AGENTS.md\n\nrules\n' })
git(halfRead, 'config', 'core.bare', 'true')
const halfReadBefore = treeHash(halfRead)
out = adopt(halfRead, true)
check("a repository where git cannot say what it ignores: refused with git's own error, nothing written", out.status === 1 && out.stderr.includes('must be run in a work tree') && treeHash(halfRead) === halfReadBefore, out.stdout + out.stderr)
// adopt once stopped at a broken link after writing: no report, and its backups not ignored.
const brokenLinks = makeRepo('broken-links', { '.gitignore': 'x\n', 'AGENTS.md': '# AGENTS.md\n\nrules\n', 'docs/a.md': 'x\n', 'scripts/run.sh': 'x\n' })
for (const p of ['docs/old', 'scripts/gate-old']) symlinkSync(join(tmp, 'gone'), join(brokenLinks, p), 'junction')
for (const p of ['docs/loop', 'scripts/gate-loop']) symlinkSync(join(brokenLinks, p), join(brokenLinks, p), 'junction')
out = adopt(brokenLinks, true)
check(
  'broken and looping links under docs/ and scripts/: adopt finishes, reports, and ignores its backups',
  out.status === 0 && out.stdout.includes('DONE') && read(join(brokenLinks, '.gitignore')).includes('.claude.backup-*/'),
  out.stdout + out.stderr,
)

const fresh = makeRepo('fresh', { '.gitignore': 'node_modules/\n', 'README.md': '# fresh\n' })
out = adopt(fresh, true)
check('no agent files: AGENTS.md seeded from the template', (read(join(fresh, 'AGENTS.md')) ?? '').includes('## Setup'))
check('slots remain: the hook is NOT wired (it would block running work)', !(read(join(fresh, '.claude/settings.json')) ?? '').includes('guard-slots.mjs'))
check('HANDOFF.md seeded where there is none, from the template', read(join(fresh, 'HANDOFF.md')) === read(join(root, '_starter', 'templates', 'HANDOFF.md')).split('<PROJECT NAME>').join('fresh'))
check("CHANGELOG.md seeded from the template, not the starter's own history", read(join(fresh, 'CHANGELOG.md')) === read(join(root, '_starter', 'templates', 'CHANGELOG.md')))

// A new project mid-setup keeps the hook its copy of the starter wired.
const hookEntry = (command) => JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Write|Edit|NotebookEdit', hooks: [{ type: 'command', command }] }] } }, null, 2)
const midSetup = makeRepo('mid-setup', {
  '.gitignore': 'node_modules/\n',
  'AGENTS.md': read(join(root, 'AGENTS.md')),
  'CLAUDE.md': read(join(root, 'CLAUDE.md')),
  '.claude/settings.json': hookEntry('node .claude/hooks/guard-slots.mjs'),
})
out = adopt(midSetup, true)
check('new project mid-setup: its hook is kept, and moved to the current command', hookCommands(read(join(midSetup, '.claude/settings.json'))).join() === HOOK_CMD, out.stdout)
const oldPath = makeRepo('old-hook-path', {
  '.gitignore': 'node_modules/\n',
  'AGENTS.md': '# AGENTS.md\n\nrules\n',
  '.claude/settings.json': hookEntry('node tools/hooks/guard-slots.mjs'),
})
adopt(oldPath, true)
const migrated = read(join(oldPath, '.claude/settings.json'))
check(
  'hook at the old tools/hooks/ path: moved to exactly one current entry',
  hookCommands(migrated).join() === HOOK_CMD && JSON.parse(migrated ?? '{}').hooks?.PreToolUse?.length === 1,
  migrated,
)
// Moving the guard once dropped every other hook in its entry.
const sharedEntry = makeRepo('shared-hook-entry', {
  '.gitignore': 'node_modules/\n',
  'AGENTS.md': '# AGENTS.md\n\nrules\n',
  '.claude/settings.json': JSON.stringify({ hooks: { PreToolUse: [{ matcher: 'Write|Edit', hooks: [{ type: 'command', command: 'node .claude/hooks/guard-slots.mjs' }, { type: 'command', command: 'node .claude/hooks/format.mjs' }] }] } }),
})
adopt(sharedEntry, true)
const shared = read(join(sharedEntry, '.claude/settings.json'))
check(
  'an old guard sharing its entry: only the guard moves, the other hook keeps that entry and its matcher',
  hookCommands(shared).join() === HOOK_CMD &&
    (JSON.parse(shared ?? '{}').hooks?.PreToolUse ?? []).some((m) => m.matcher === 'Write|Edit' && (m.hooks ?? []).map((h) => h.command).join() === 'node .claude/hooks/format.mjs'),
  shared,
)

const agentsOnly = { '.gitignore': 'x\n', 'AGENTS.md': '# AGENTS.md\n\nrules\n' }
const pointerCase = (name, claude) => makeRepo(name, claude === null ? agentsOnly : { ...agentsOnly, 'CLAUDE.md': claude })
const custom = read(join(root, 'CLAUDE.md')).replace('| Agent | `silent-failure-hunter` |', '| Agents | `silent-failure-hunter`, `db-reviewer` |')
const oldPointer = '# CLAUDE.md\n\nThis project\'s rules live in **[AGENTS.md](AGENTS.md)**. Read it in full at\nsession start.\n'

const pIdentical = pointerCase('p-identical', read(join(root, 'CLAUDE.md')))
// Matched on the CLAUDE.md line itself: "current" appears on other lines too.
check('pointer identical to the starter: "current"', /^ {2}CLAUDE\.md +current$/m.test(adopt(pIdentical, false).stdout))
const pCustom = pointerCase('p-custom', custom)
adopt(pCustom, true)
check("customised pointer with the import is kept (a project's own table was once nearly erased)", read(join(pCustom, 'CLAUDE.md')) === custom)
const pOld = pointerCase('p-old', oldPointer)
adopt(pOld, true)
check(
  'old pointer asking in words: only the import line is added',
  read(join(pOld, 'CLAUDE.md')) === oldPointer.replace('# CLAUDE.md\n', '# CLAUDE.md\n\n@AGENTS.md\n'),
)
const pNone = pointerCase('p-none', null)
adopt(pNone, true)
check('no pointer at all: the full pointer is written', read(join(pNone, 'CLAUDE.md')) === read(join(root, 'CLAUDE.md')))
// Where links are off, as on Windows by default, git checks a link out as a file that holds only its path.
const pLinkFile = pointerCase('p-link-file', 'AGENTS.md')
out = adopt(pLinkFile, true)
check('a CLAUDE.md that links to AGENTS.md, checked out as a file: reported, not written to', read(join(pLinkFile, 'CLAUDE.md')) === 'AGENTS.md' && /CLAUDE\.md +CONFLICT: a link/.test(out.stdout), out.stdout)
// The other way round, a short file of rules that says AGENTS.md is a link to it reads as a pointer.
const linkedRules = '# Rules\n\nAGENTS.md is a link to this file.\n\n- Never push to main.\n'
for (const [i, link] of ['CLAUDE.md', './CLAUDE.md', 'GEMINI.md'].entries()) {
  const p = link.replace('./', '')
  const dir = makeRepo(`p-back-link-file-${i}`, { '.gitignore': 'x\n', [p]: linkedRules, 'AGENTS.md': link })
  out = adopt(dir, true)
  check(
    `an AGENTS.md that links to ${link}, checked out as a file: reported, and neither is changed`,
    read(join(dir, p)) === linkedRules && read(join(dir, 'AGENTS.md')) === link && new RegExp(`${p.replace('.', '\\.')} +CONFLICT: AGENTS\\.md is a link`).test(out.stdout),
    out.stdout,
  )
}
// A write through a broken link makes the missing file, wherever it is. A junction needs no rights on Windows.
const pGone = makeRepo('p-gone', { '.gitignore': 'x\n', 'CLAUDE.md': '# CLAUDE.md\n\n- Never push to main.\n' })
symlinkSync(join(tmp, 'gone-agents'), join(pGone, 'AGENTS.md'), 'junction')
out = adopt(pGone, true)
check('an AGENTS.md that links to a missing file: reported, and nothing is written through it', out.status === 0 && !existsSync(join(tmp, 'gone-agents')) && /AGENTS\.md +CONFLICT: a link/.test(out.stdout), out.stdout + out.stderr)
const linksCase = 'CLAUDE.md, GEMINI.md and AGENTS.md that link to one another: the rules stay as they were (the import line once landed in them)'
const pLinks = makeRepo('p-links', agentsOnly)
const pBackLinks = ['CLAUDE.md', 'GEMINI.md'].map((p, i) => [p, makeRepo(`p-back-link-${i}`, { '.gitignore': 'x\n', [p]: linkedRules })])
let linksMade = true
try {
  for (const p of ['CLAUDE.md', 'GEMINI.md']) symlinkSync('AGENTS.md', join(pLinks, p))
  for (const [p, dir] of pBackLinks) symlinkSync(p, join(dir, 'AGENTS.md'))
} catch {
  linksMade = false
}
if (linksMade) {
  out = adopt(pLinks, true)
  const back = pBackLinks.map(([p, dir]) => [adopt(dir, true).stdout, read(join(dir, p)), p])
  check(
    linksCase,
    read(join(pLinks, 'AGENTS.md')) === agentsOnly['AGENTS.md'] &&
      /CLAUDE\.md +CONFLICT: a link/.test(out.stdout) &&
      back.every(([report, body, p]) => body === linkedRules && report.includes('CONFLICT: AGENTS.md is a link to it') && report.includes(p)),
    read(join(pLinks, 'AGENTS.md')) + out.stdout + back.flat().join('\n'),
  )
} else {
  skip(linksCase, 'this account may not create symbolic links')
}
// The gate and adopt must count a 60-line file the same way.
const pSixty = makeRepo('p-sixty', { '.gitignore': 'x\n', 'CLAUDE.md': sixty })
check('a 60-line CLAUDE.md is a pointer to adopt as well', /CLAUDE\.md +CONFLICT: a pointer/.test(adopt(pSixty, false).stdout))

// A GEMINI.md seeded before the import existed is never missing, so adopt once left it as it was.
// CRLF, as a Windows checkout wrote it.
const oldGemini = "# GEMINI.md\r\n\r\nThis project's rules live in **[AGENTS.md](AGENTS.md)**. Read it in full at\r\nsession start.\r\n"
const gOld = makeRepo('g-old', { ...agentsOnly, 'GEMINI.md': oldGemini })
const gOldBefore = treeHash(gOld)
out = adopt(gOld, false)
check('old GEMINI.md, dry run: the import is reported and nothing is written', treeHash(gOld) === gOldBefore && /GEMINI\.md +import line added \(would\)/.test(out.stdout), out.stdout)
adopt(gOld, true)
check('old GEMINI.md asking in words: only the import line is added', read(join(gOld, 'GEMINI.md')) === oldGemini.replace('# GEMINI.md\r\n', '# GEMINI.md\r\n\n@./AGENTS.md\n'))
const gBackups = readdirSync(gOld).filter((e) => e.startsWith('.claude.backup-adopt-'))
check('the old GEMINI.md is backed up byte for byte', gBackups.length === 1 && read(join(gOld, gBackups[0], 'GEMINI.md')) === oldGemini)
const gOldAfter = treeHash(gOld)
adopt(gOld, true)
check('second run: the GEMINI.md import is not added twice', treeHash(gOld) === gOldAfter)
const geminiKept = {
  'imports with ./ and carries a project note': read(join(root, 'GEMINI.md')) + '\nThe mobile client lives in app/.\n',
  'imports without ./': '# GEMINI.md\n\n@AGENTS.md\n\nRules live in AGENTS.md.\n',
  'holds rules of its own': ['# GEMINI.md', '', 'See AGENTS.md.', ...Array.from({ length: 70 }, (_, i) => `- rule ${i + 1}`)].join('\n') + '\n',
}
for (const [what, body] of Object.entries(geminiKept)) {
  const dir = makeRepo(`g-kept-${Object.keys(geminiKept).indexOf(what)}`, { ...agentsOnly, 'GEMINI.md': body })
  adopt(dir, true)
  check(`GEMINI.md that ${what}: kept byte for byte`, read(join(dir, 'GEMINI.md')) === body)
}

// agent-check guards nothing unless a gate runs it.
const gateCases = {
  'no gate runs agent-check: the report says so': [{ '.claude/commands/gate.md': '# Gate\n\nRun npm test.\n' }, true],
  'a /gate command runs agent-check: no warning': [{ '.claude/commands/gate.md': '# Gate\n\nThen `node .claude/tools/agent-check.mjs`.\n' }, false],
  'a scripts/ gate runs agent-check: no warning': [{ '.claude/commands/gate.md': '# Gate\n\nRun scripts/gate.sh.\n', 'scripts/gate.sh': 'node .claude/tools/agent-check.mjs\n' }, false],
  'a /gate command this run seeds counts, even in a dry run': [{}, false],
}
for (const [name, [files, warns]] of Object.entries(gateCases)) {
  const dir = makeRepo(`gate-${Object.keys(gateCases).indexOf(name)}`, { ...agentsOnly, ...files })
  check(name, /^ {2}agent-check +run by no gate/m.test(adopt(dir, false).stdout) === warns)
}

// A seeded file still equal to one of the starter's own earlier copies was never customised.
const oldestOf = (p) => git(root, 'show', `${git(root, 'log', '--format=%H', '--', p).stdout.trim().split('\n').at(-1)}:${p}`).stdout
const hunterPath = '.claude/agents/silent-failure-hunter.md'
const oldHunter = oldestOf(hunterPath)
check('fixture: the oldest silent-failure-hunter differs from the current one', oldHunter.length > 0 && oldHunter !== read(join(root, hunterPath)))
const seedOld = makeRepo('seed-old', { ...agentsOnly, [hunterPath]: oldHunter })
out = adopt(seedOld, false)
check(
  'an untouched old seed, dry run: reported, nothing written',
  /silent-failure-hunter\.md +updated \(would\)/.test(out.stdout) && read(join(seedOld, hunterPath)) === oldHunter,
  out.stdout,
)
adopt(seedOld, true)
check('an untouched old seed is brought up to date (a fix to it once never reached a project)', read(join(seedOld, hunterPath)) === read(join(root, hunterPath)))
const seedBackups = readdirSync(seedOld).filter((e) => e.startsWith('.claude.backup-adopt-'))
check('the old seed is backed up byte for byte', seedBackups.length === 1 && read(join(seedOld, seedBackups[0], hunterPath)) === oldHunter)
const seedCrlf = makeRepo('seed-crlf', { ...agentsOnly, [hunterPath]: oldHunter.replace(/\n/g, '\r\n') })
adopt(seedCrlf, true)
check('the same old seed with CRLF line endings is brought up to date too', read(join(seedCrlf, hunterPath)) === read(join(root, hunterPath)))
// The current copy as a Windows checkout writes it is current, not an earlier copy to rewrite.
const currentCrlf = read(join(root, hunterPath)).replace(/\n/g, '\r\n')
const seedCurrentCrlf = makeRepo('seed-current-crlf', { ...agentsOnly, [hunterPath]: currentCrlf })
out = adopt(seedCurrentCrlf, true)
check(
  'the current seed with CRLF line endings is current: not rewritten, no backup',
  read(join(seedCurrentCrlf, hunterPath)) === currentCrlf &&
    /silent-failure-hunter\.md +current$/m.test(out.stdout) &&
    !readdirSync(seedCurrentCrlf).some((e) => e.startsWith('.claude.backup-adopt-')),
  out.stdout,
)
// A Windows checkout once had its owned files rewritten and backed up on every run.
const crlfPaths = ['CLAUDE.md', '.claude/tools/agent-check.mjs', '.claude/tools/lib/slot.mjs', '.claude/tools/lib/pointer.mjs', '.claude/hooks/guard-slots.mjs']
const ownedCrlf = makeRepo('owned-crlf', { ...agentsOnly, ...Object.fromEntries(crlfPaths.map((p) => [p, read(join(root, p)).replace(/\n/g, '\r\n')])) })
out = adopt(ownedCrlf, true)
check(
  'owned files and CLAUDE.md with CRLF line endings are current: not rewritten, no backup',
  crlfPaths.every((p) => read(join(ownedCrlf, p)).includes('\r\n') && new RegExp(`^ {2}${p.replace(/[.]/g, '\\.')} +current$`, 'm').test(out.stdout)) &&
    !readdirSync(ownedCrlf).some((e) => e.startsWith('.claude.backup-adopt-')),
  out.stdout,
)
const customHunter = `${oldHunter}\nProject note: also check the queue workers.\n`
const seedCustom = makeRepo('seed-custom', { ...agentsOnly, [hunterPath]: customHunter })
adopt(seedCustom, true)
check('a seed the project changed is kept byte for byte', read(join(seedCustom, hunterPath)) === customHunter)
// A tracked seeded file in a private-agents repository is never written.
const driftPath = 'tools/docs-drift.mjs'
const oldDrift = oldestOf(driftPath)
const seedPrivate = makeRepo('seed-private', { '.gitignore': IGNORE_PRIVATE, 'AGENTS.md': '# AGENTS.md\n\nrules\n', [driftPath]: oldDrift })
adopt(seedPrivate, true)
check(
  'private repo: an old tracked seed is left alone, nothing tracked changes',
  read(join(seedPrivate, driftPath)) === oldDrift && git(seedPrivate, 'status', '--porcelain').stdout.trim() === '',
)
const seedTracked = makeRepo('seed-committed', { ...agentsOnly, [driftPath]: oldDrift })
adopt(seedTracked, true)
check('committed repo: an old tracked seed is brought up to date', read(join(seedTracked, driftPath)) === read(join(root, driftPath)))
check('committed repo: tools/gate.mjs is seeded where it is missing, as a new project has it', read(join(seedTracked, 'tools', 'gate.mjs')) === read(join(root, 'tools', 'gate.mjs')))

section('adopt: a committed source, and the version it records')
const src = copyStarter('src-clean')
git(src, 'add', '-A')
git(src, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'wip', '--allow-empty')
git(src, 'tag', 'v9.9.9')
const adoptFrom = (source, target, ...extra) => node(source, ['tools/adopt.mjs', '--into', target, ...extra])
const versionIn = (dir) => read(join(dir, '.claude', 'starter-version'))
const commitIn = (dir, file, text) => {
  appendFileSync(join(dir, file), text)
  git(dir, 'add', '-A')
  git(dir, '-c', 'commit.gpgsign=false', 'commit', '-qm', `change ${file}`)
  return git(dir, 'rev-parse', '--short', 'HEAD').stdout.trim()
}

const v1 = makeRepo('v-release', agentsOnly)
out = adoptFrom(src, v1, '--apply')
check('a clean source at a release: adopt records the tag', out.status === 0 && versionIn(v1) === 'v9.9.9\n', out.stdout + out.stderr)
check('second run from the same source: the version is current', /starter-version +current: v9\.9\.9$/m.test(adoptFrom(src, v1).stdout))
const sha = commitIn(src, '.claude/tools/lib/pointer.mjs', '// a change after the release\n')
// A project receives releases only; work in progress stays in the starter.
const vPast = makeRepo('v-past-release', agentsOnly)
const vPastBefore = treeHash(vPast)
out = adoptFrom(src, vPast, '--apply')
check(
  'a source past its release: refused, nothing written',
  out.status === 1 && /not at a release/.test(out.stderr) && treeHash(vPast) === vPastBefore,
  out.stdout + out.stderr,
)
adoptFrom(src, v1, '--apply', '--allow-unreleased')
check('--allow-unreleased: the tag plus the commit that changed an owned file', versionIn(v1) === `v9.9.9+${sha}\n`, versionIn(v1))
const v1Backups = readdirSync(v1).filter((e) => e.startsWith('.claude.backup-adopt-')).map((e) => read(join(v1, e, '.claude', 'starter-version')))
check('the version file is backed up before a new release replaces it, like every file adopt replaces', v1Backups.includes('v9.9.9\n'), v1Backups.join())
commitIn(src, '_starter/HANDOFF.md', '\nA note.\n')
check(
  'a commit to a file adopt does not copy leaves the version alone',
  new RegExp(`starter-version +current: v9\\.9\\.9\\+${sha}$`, 'm').test(adoptFrom(src, v1, '--allow-unreleased').stdout),
)
git(src, 'tag', 'v9.9.10', sha)
const vLater = makeRepo('v-later-docs', agentsOnly)
out = adoptFrom(src, vLater, '--apply')
check(
  'a commit to other files after a release keeps the source at that release',
  out.status === 0 && versionIn(vLater) === 'v9.9.10\n',
  out.stdout + out.stderr,
)
// A project that adds its own shapes keeps its ladder, and a starter change to it once reached no project, unannounced.
const srcSeeds = copyStarter('src-seeds')
git(srcSeeds, 'add', '-A')
git(srcSeeds, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'wip', '--allow-empty')
git(srcSeeds, 'tag', 'v9.9.9')
const ladderPath = '.claude/rules/review-severity.md'
commitIn(srcSeeds, ladderPath, '\n- A new CRITICAL shape.\n')
commitIn(srcSeeds, 'CLAUDE.md', '\nA new note.\n')
commitIn(srcSeeds, '.claude/settings.json', '\n')
git(srcSeeds, 'tag', 'v9.9.10')
const keptSeeds = makeRepo('v-kept-seeds', { ...agentsOnly, 'CLAUDE.md': custom, [ladderPath]: '# our ladder\n', [hunterPath]: '# our hunter\n', '.claude/settings.json': hookEntry(HOOK_CMD), '.claude/starter-version': 'v9.9.9\n' })
out = adoptFrom(srcSeeds, keptSeeds, '--apply')
check(
  'a kept seed the starter changed after the recorded release: the report gives the diff to read',
  out.stdout.includes(`customised, kept, though the starter changed it after v9.9.9: git diff v9.9.9 -- ${ladderPath}`) && read(join(keptSeeds, ladderPath)) === '# our ladder\n',
  out.stdout + out.stderr,
)
check(
  'a kept CLAUDE.md the starter changed after that release: the report gives the diff too',
  /^ {2}CLAUDE\.md +pointer, kept: it imports AGENTS\.md, though the starter changed it after v9\.9\.9: git diff v9\.9\.9 -- CLAUDE\.md$/m.test(out.stdout) && read(join(keptSeeds, 'CLAUDE.md')) === custom,
  out.stdout,
)
const settingsLine = (stdout) => /^ {2}\.claude\/settings\.json +(.*)$/m.exec(stdout)?.[1]
const settingsDiff = 'though the starter changed it after v9.9.9: git diff v9.9.9 -- .claude/settings.json'
check(
  'kept settings the starter changed after that release: the report gives the diff, not "current"',
  settingsLine(out.stdout) === `project-owned, kept, ${settingsDiff}` && read(join(keptSeeds, '.claude/settings.json')) === hookEntry(HOOK_CMD),
  out.stdout,
)
const settingsReport = (name, body) =>
  settingsLine(adoptFrom(srcSeeds, makeRepo(name, { ...agentsOnly, '.claude/settings.json': body, '.claude/starter-version': 'v9.9.9\n' })).stdout)
const oldHookReport = settingsReport('v-old-hook', hookEntry('node .claude/hooks/guard-slots.mjs'))
check('settings that only get the current hook command: the report gives the diff for the rest', oldHookReport === `hook updated (would), rest kept, ${settingsDiff}`, oldHookReport)
const sameReport = settingsReport('v-same-settings', read(join(srcSeeds, '.claude/settings.json')))
check("settings identical to the starter's: current, whatever release is recorded", sameReport === 'current', sameReport)
check('a kept seed the starter left alone since that release: kept, nothing more', /silent-failure-hunter\.md +customised, kept$/m.test(out.stdout), out.stdout)
const unknownRelease = makeRepo('v-unknown-release', { ...agentsOnly, [ladderPath]: '# our ladder\n', '.claude/starter-version': 'v8.8.8\n' })
out = adoptFrom(srcSeeds, unknownRelease)
check('a recorded release the starter does not have: kept, with no diff it cannot show', /review-severity\.md +customised, kept$/m.test(out.stdout), out.stdout)
// Up to 0.7.0 the templates lived at the root, so a release from then holds the changelog template there.
const srcMoved = copyStarter('src-moved')
const changelogTemplate = read(join(srcMoved, '_starter', 'templates', 'CHANGELOG.md'))
writeFileSync(join(srcMoved, 'CHANGELOG.md'), changelogTemplate)
rmSync(join(srcMoved, '_starter', 'templates', 'CHANGELOG.md'))
git(srcMoved, 'add', '-A')
git(srcMoved, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'the old layout')
git(srcMoved, 'tag', 'v9.8.0')
writeFileSync(join(srcMoved, '_starter', 'templates', 'CHANGELOG.md'), changelogTemplate)
writeFileSync(join(srcMoved, 'CHANGELOG.md'), "# The starter's own history\n")
git(srcMoved, 'add', '-A')
git(srcMoved, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'the templates move')
git(srcMoved, 'tag', 'v9.8.1')
const movedProject = makeRepo('v-moved-template', { ...agentsOnly, 'CHANGELOG.md': '# Changelog\n\n## [Unreleased]\n\n- our first entry\n', '.claude/starter-version': 'v9.8.0\n' })
out = adoptFrom(srcMoved, movedProject)
check('a changelog template that only moved since the recorded release: kept, with no notice', /CHANGELOG\.md +project-owned, kept$/m.test(out.stdout), out.stdout + out.stderr)
commitIn(srcMoved, '_starter/templates/CHANGELOG.md', '\nA new line in the template.\n')
git(srcMoved, 'tag', 'v9.8.2')
out = adoptFrom(srcMoved, movedProject)
check(
  'a changelog template changed after a release that held it at the root: the diff names both paths',
  out.stdout.includes('project-owned, kept, though the starter changed it after v9.8.0: git diff v9.8.0:CHANGELOG.md HEAD:_starter/templates/CHANGELOG.md'),
  out.stdout + out.stderr,
)

appendFileSync(join(src, '_starter', 'README.md'), '\nUncommitted.\n')
check('an uncommitted change outside what adopt copies does not block it', adoptFrom(src, makeRepo('v-elsewhere', agentsOnly), '--apply').status === 0)
appendFileSync(join(src, '.claude', 'tools', 'agent-check.mjs'), '// uncommitted\n')
const v3 = makeRepo('v-dirty', agentsOnly)
const v3Before = treeHash(v3)
out = adoptFrom(src, v3, '--apply')
check(
  'an uncommitted change to a file adopt copies: refused, nothing written',
  out.status === 1 && out.stderr.includes('agent-check.mjs') && treeHash(v3) === v3Before,
  out.stdout + out.stderr,
)
adoptFrom(src, v3, '--apply', '--allow-dirty')
check('--allow-dirty goes ahead, and the version says -dirty', /^v9\.9\.10\+[0-9a-f]+-dirty\n$/.test(versionIn(v3) ?? ''), versionIn(v3))

const noGit = copyStarter('src-nogit')
rmSync(join(noGit, '.git'), { recursive: true, force: true })
const v4 = makeRepo('v-nogit', agentsOnly)
out = adoptFrom(noGit, v4, '--apply')
check(
  'a source that is not a git checkout: adopted, no version recorded',
  out.status === 0 && versionIn(v4) === null && /starter-version +not written/.test(out.stdout),
  out.stdout + out.stderr,
)
// The version file is a path adopt writes, so the private-agents preflight must cover it.
const narrowIgnore = ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md', '.github/copilot-instructions.md', '.claude/tools/', '.claude/hooks/', '.claude/rules/', '.claude/commands/', '.claude/agents/', '.claude/settings.json', '.claude.backup-*/'].join('\n') + '\n'
out = adoptFrom(src, makeRepo('v-private', { '.gitignore': narrowIgnore, 'AGENTS.md': '# AGENTS.md\n\nrules\n' }), '--apply', '--allow-dirty')
check('private repo that does not ignore .claude/starter-version: refused', out.status === 1 && out.stderr.includes('.claude/starter-version'), out.stdout + out.stderr)

section('docs-drift (the checks a new project starts with)')
const driftRun = (name, files) => {
  const dir = join(tmp, name)
  mkdirSync(join(dir, 'tools'), { recursive: true })
  cpSync(join(root, 'tools', 'docs-drift.mjs'), join(dir, 'tools', 'docs-drift.mjs'))
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(join(dir, p, '..'), { recursive: true })
    writeFileSync(join(dir, p), body)
  }
  return node(dir, ['tools/docs-drift.mjs'])
}
const driftIn = (name, files) => {
  const r = driftRun(name, files)
  return r.stdout + r.stderr
}
const lineWith = (text, name) => text.split('\n').find((l) => l.includes(name)) ?? ''
const gateIs = (files, name) => lineWith(driftIn(name, files), 'runs commands that actually exist')
const todoIs = (files, name) => lineWith(driftIn(name, files), 'docs/TODO.md has')
const fence = (...cmds) => '```bash\n' + cmds.join('\n') + '\n```\n'
const scripts = (...names) => JSON.stringify({ scripts: Object.fromEntries(names.map((n) => [n, 'x'])) })

// pnpm install, yarn run and composer install are not scripts named install or run.
check(
  'package-manager subcommands are not scripts',
  gateIs({ 'package.json': scripts('build', 'lint', 'test'), 'AGENTS.md': fence('pnpm install', 'pnpm run build', 'yarn run lint', 'pnpm test', 'npm ci', 'composer install', 'pnpm licenses list', 'yarn dedupe --check', 'yarn node build.mjs', 'composer dumpautoload') }, 'd-builtins').startsWith('ok'),
)
check('a gate script the manifest lacks -> red', gateIs({ 'package.json': scripts('lint'), 'AGENTS.md': fence('npm run typecheck') }, 'd-missing').startsWith('FAIL'))
check('npm test with no test script -> red (it once passed)', gateIs({ 'package.json': scripts('lint'), 'AGENTS.md': fence('npm test') }, 'd-npmtest').startsWith('FAIL'))
check('a composer custom script is checked', gateIs({ 'composer.json': scripts('analyse'), 'AGENTS.md': fence('composer analyse', 'composer stan') }, 'd-composer').startsWith('FAIL'))
check('prose is not a command ("pnpm or yarn")', gateIs({ 'package.json': scripts('lint'), 'AGENTS.md': `We use pnpm or yarn workspaces.\n\n${fence('pnpm lint')}` }, 'd-prose').startsWith('ok'))
// The stack table once read as `pnpm vitest`, and a bare `yarn` above `yarn lint` as `yarn yarn`.
check(
  'a package manager alone in its code span or on its line does not take the next word as a script',
  gateIs({ 'package.json': scripts('lint'), 'AGENTS.md': `| Manager | \`pnpm\` |\n| Tests | \`vitest\` |\n\n${fence('yarn', 'yarn lint', 'npm run', 'npx eslint .')}` }, 'd-lines').startsWith('ok'),
)
check('an option between run and the script: run is not taken for the script', gateIs({ 'package.json': scripts('lint'), 'AGENTS.md': fence('pnpm run --if-present build', 'pnpm lint') }, 'd-run-option').startsWith('ok'))
const withTsc = (...cmds) => ({ 'package.json': scripts('lint'), 'node_modules/.bin/tsc': '', 'AGENTS.md': fence(...cmds) })
check("pnpm and yarn run an installed dependency's binary by its name: not a missing script", gateIs(withTsc('pnpm tsc --noEmit', 'yarn tsc', 'yarn run tsc'), 'd-binary').startsWith('ok'))
check(
  'npm run and pnpm run take scripts only, so the binary does not stand in for one',
  gateIs(withTsc('npm run tsc'), 'd-binary-npm').startsWith('FAIL') && gateIs(withTsc('pnpm run tsc'), 'd-binary-pnpm').startsWith('FAIL'),
)
// A gate of npx and node lines once passed as compared, although nothing was.
const nothing = driftRun('d-nothing', { 'package.json': scripts('lint'), 'AGENTS.md': fence('npm ci', 'npx eslint .', 'node --test', 'pnpm -r test', 'npm run -w web lint', 'make -C api test') })
check(
  'a gate with no script and no target the check can look up: SKIP, and red once setup is done',
  nothing.status === 1 && lineWith(nothing.stdout + nothing.stderr, 'runs commands that actually exist').startsWith('SKIP'),
  nothing.stdout + nothing.stderr,
)
// A Makefile alone is a manifest: Go, Python, Rust and C gates often run through make.
const makefile = 'VAR := 1\nCFLAGS ::= -O2\n.PHONY: test lint\ntest:\n\tgo test ./...\nlint: vet\n\tgolangci-lint run\nvet:\n\tgo vet ./...\n'
check(
  'make targets the Makefile defines -> green, past flags and VAR=value',
  gateIs({ Makefile: makefile, 'AGENTS.md': fence('make test', 'make -j4 lint', 'make GOFLAGS=-v vet') }, 'm-ok').startsWith('ok'),
)
check('a make target the Makefile lacks -> red', gateIs({ Makefile: makefile, 'AGENTS.md': fence('make build') }, 'm-missing').startsWith('FAIL'))
check('a make variable is not a target', gateIs({ Makefile: makefile, 'AGENTS.md': fence('make VAR', 'make CFLAGS') }, 'm-var').startsWith('FAIL'))
check(
  'make -C and -f point at another makefile, so they are not judged',
  gateIs({ Makefile: makefile, 'AGENTS.md': fence('make test', 'make -C sub build', 'make -f other.mk deploy') }, 'm-elsewhere').startsWith('ok'),
)
check('"make" alone on a line does not take the next line as its target', gateIs({ Makefile: makefile, 'AGENTS.md': fence('make', 'make test') }, 'm-bare').startsWith('ok'))
check(
  'make -j 4 test: the number belongs to -j, and test is the target',
  gateIs({ Makefile: makefile, 'AGENTS.md': fence('make -j 4', 'make -j 4 test') }, 'm-jobs').startsWith('ok') && gateIs({ Makefile: makefile, 'AGENTS.md': fence('make -j 4 build') }, 'm-jobs-missing').startsWith('FAIL'),
)
const including = `include mk/*.mk\n${makefile}`
check(
  'a Makefile that includes another: a target it lacks may be there, so it is not called missing',
  gateIs({ Makefile: including, 'AGENTS.md': fence('make test', 'make build') }, 'm-include').startsWith('ok') && gateIs({ Makefile: including, 'AGENTS.md': fence('make build') }, 'm-include-only').startsWith('SKIP'),
)

// `-include .env` is common, and once hid every missing target. The .env is a folder here, so a check that opened it would crash.
const mkFiles = { Makefile: `-include .env\ninclude mk/a.mk mk/gone.mk\n${makefile}`, 'mk/a.mk': 'include mk/b.mk mk/a.mk\n', 'mk/b.mk': 'build:\n\tgo build ./...\n', '.env/keep': '' }
check(
  'a target is looked up in the files the Makefile includes, and called missing where none of them defines it',
  gateIs({ ...mkFiles, 'AGENTS.md': fence('make build') }, 'm-included').startsWith('ok') && /does not define: deploy$/m.test(driftIn('m-included-missing', { ...mkFiles, 'AGENTS.md': fence('make build', 'make deploy') })),
)

// Private agents: people run the CONTRIBUTING.md gate, agents the AGENTS.md one.
const gates = (people, agents) => ({ 'CONTRIBUTING.md': '## The gate\n\n' + fence(people), 'AGENTS.md': '### The gate: all green\n\n' + fence(agents) })
const peopleGate = (files, name) => lineWith(driftIn(name, files), 'CONTRIBUTING.md gate is also in')
check("the people's gate inside the agents' gate -> green", peopleGate(gates('npm test', 'npm test && node .claude/tools/agent-check.mjs'), 'c-ok').startsWith('ok'))
const lacking = driftIn('c-lacks', gates('npm run lint && npm test', 'npm test'))
check("a people's gate command the agents' gate lacks -> red, and named", lineWith(lacking, 'CONTRIBUTING.md gate is also in').startsWith('FAIL') && lacking.includes('lacks npm run lint'))
check(
  "a later section's code block is not the people's gate -> SKIP, not a missing command",
  peopleGate({ ...gates('npm test', 'npm test'), 'CONTRIBUTING.md': `## The gate\n\nRun the tests.\n\n## Deploy\n\n${fence('./deploy.sh')}` }, 'c-later').startsWith('SKIP'),
)
check('no CONTRIBUTING.md -> SKIP', peopleGate({ 'AGENTS.md': '### The gate\n\n' + fence('npm test') }, 'c-none').startsWith('SKIP'))
check(
  "the templates' own gates -> SKIP while they are slots, not red during setup",
  peopleGate({ 'CONTRIBUTING.md': read(join(root, '_starter', 'templates', 'CONTRIBUTING.md')), 'AGENTS.md': read(join(root, 'AGENTS.md')) }, 'c-templates').startsWith('SKIP'),
)
check('setup done and only the two gates compared -> red: no document met code', driftRun('c-guard', gates('npm test', 'npm test')).status === 1)

section('the gate runs on this machine, and before every push')
const gateDoc = (heading, ...lines) => `${heading}\n\n${'```'}bash\n${lines.join('\n')}\n${'```'}\n`
const mark = (file) => `node -e "require('fs').writeFileSync('${file}','x')"`
const gateRun = (name, files, extra = {}) => {
  const dir = join(tmp, name)
  mkdirSync(join(dir, 'tools'), { recursive: true })
  cpSync(join(root, 'tools', 'gate.mjs'), join(dir, 'tools', 'gate.mjs'))
  for (const [p, body] of Object.entries(files)) writeFileSync(join(dir, p), body)
  return { dir, run: node(dir, ['tools/gate.mjs'], extra) }
}
let gr = gateRun('g-green', { 'AGENTS.md': gateDoc('### The gate: all green', mark('one'), mark('two')) })
check('every line of the gate runs, and a green gate exits 0', gr.run.status === 0 && existsSync(join(gr.dir, 'one')) && existsSync(join(gr.dir, 'two')), gr.run.stderr)
gr = gateRun('g-red', { 'AGENTS.md': gateDoc('### The gate: all green', 'node -e "process.exit(3)"', mark('after')) })
check('the first failing line ends the run with its exit code, and nothing after it runs', gr.run.status === 3 && !existsSync(join(gr.dir, 'after')))
gr = gateRun('g-people', { 'CONTRIBUTING.md': gateDoc('## The gate', mark('people')) })
check('with no AGENTS.md, the CONTRIBUTING.md gate runs, as a teammate without agent files has it', gr.run.status === 0 && existsSync(join(gr.dir, 'people')))
gr = gateRun('g-both', { 'AGENTS.md': gateDoc('### The gate: all green', mark('agents')), 'CONTRIBUTING.md': gateDoc('## The gate', mark('people')) })
check('with both, the AGENTS.md gate runs: on an agent machine it is the larger one', existsSync(join(gr.dir, 'agents')) && !existsSync(join(gr.dir, 'people')))
gr = gateRun('g-slot', { 'AGENTS.md': read(join(root, 'AGENTS.md')) })
check("the template's gate is still a slot: refused, exit 1", gr.run.status === 1 && gr.run.stderr.includes('still a slot'))
gr = gateRun('g-none', { 'AGENTS.md': '# AGENTS.md\n\nno gate here\n' })
check('no gate block: refused, exit 1', gr.run.status === 1)
// A gate section with no block of its own once ran the next block in the file, whatever it held.
gr = gateRun('g-later', { 'AGENTS.md': `## The gate\n\nRun the tests.\n\n${gateDoc('## Deploy', mark('deployed'))}` })
check("a later section's code block is not the gate: refused, and never run", gr.run.status === 1 && !existsSync(join(gr.dir, 'deployed')), gr.run.stdout)
gr = gateRun('g-second', { 'AGENTS.md': `## Who owns the gate\n\nThe team.\n\n${gateDoc('## The gate', '# lint first', mark('right'))}` })
check('a heading that names the gate but holds no block does not hide the one that does', gr.run.status === 0 && existsSync(join(gr.dir, 'right')), gr.run.stderr)
gr = gateRun('g-deeper', { 'AGENTS.md': `## The gate\n\n${gateDoc('### In this order', mark('deeper'))}` })
check('a block under a deeper heading is still in the gate section', gr.run.status === 0 && existsSync(join(gr.dir, 'deeper')), gr.run.stderr)
// git sets GIT_DIR for a hook in a linked worktree, and a test that made its own repository then committed into the project's.
gr = gateRun('g-git-dir', { 'AGENTS.md': gateDoc('### The gate: all green', 'node -e "process.exit(process.env.GIT_DIR ? 1 : 0)"') }, { env: { ...process.env, GIT_DIR: join(tmp, 'elsewhere') } })
check('the commands of the gate do not inherit the GIT_DIR git sets for a hook', gr.run.status === 0, gr.run.stderr)
// A container may pass safe.directory this way, and without it git refuses a repository of another owner.
gr = gateRun('g-git-config', { 'AGENTS.md': gateDoc('### The gate: all green', 'git config --get gate.demo') }, { env: { ...process.env, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'gate.demo', GIT_CONFIG_VALUE_0: 'kept' } })
check('git settings passed in the environment still reach the commands of the gate', gr.run.status === 0 && gr.run.stdout.includes('kept'), gr.run.stdout + gr.run.stderr)
// A shell that cannot start leaves no exit code; the gate once reported "exit 1" and hid why.
const noShellCase = 'a shell that cannot start: the gate says why, not only an exit code'
if (process.platform === 'win32') {
  gr = gateRun('g-no-shell', { 'AGENTS.md': gateDoc('### The gate: all green', 'node -e "process.exit(0)"') }, { env: { ...nodeOnly, MSYSTEM: 'MINGW64' } })
  check(noShellCase, gr.run.status === 1 && gr.run.stderr.includes('spawnSync sh ENOENT'), gr.run.stderr)
} else {
  skip(noShellCase, 'outside Windows the gate runs /bin/sh, which no PATH can hide')
}

// A real push through the hook bootstrap wires, to a local bare repository. It is named by path: a copy that
// bootstrap failed to reset still has the starter's own origin, and the fixture would go there.
const pushing = copyStarter('demo-push')
bootstrap(pushing, '--name', 'Demo App', '--apply')
const pushRemote = join(tmp, 'push-remote.git')
git(tmp, 'init', '-q', '--bare', pushRemote)
git(pushing, 'add', '-A')
git(pushing, '-c', 'commit.gpgsign=false', 'commit', '-qm', 'fixture')
const redPush = git(pushing, 'push', '-q', pushRemote, 'HEAD:refs/heads/main')
check('a push while the gate is red is refused, and nothing reaches the remote', redPush.status !== 0 && git(pushRemote, 'branch', '--list').stdout.trim() === '')
const agentsFile = join(pushing, 'AGENTS.md')
writeFileSync(agentsFile, read(agentsFile).replace('<the commands above, in the order they must run, as one block>', () => 'node -e "process.exit(0)"'))
git(pushing, '-c', 'commit.gpgsign=false', 'commit', '-qam', 'a green gate')
const greenPush = git(pushing, 'push', '-q', pushRemote, 'HEAD:refs/heads/main')
check('once the gate is green, the same push goes through', greenPush.status === 0 && git(pushRemote, 'branch', '--list').stdout.includes('main'), greenPush.stderr)

const story = (status, id) => `### [${status}] ${id} title\n`
check('two stories in WIP -> red', todoIs({ 'docs/TODO.md': story('DONE', 'S0.1') + story('WIP', 'S1.1') + story('WIP', 'S1.2') }, 't-two').startsWith('FAIL'))
check('a story past Epic 0 started before it is DONE -> red', todoIs({ 'docs/TODO.md': story('TODO', 'S0.1') + story('WIP', 'S1.1') }, 't-early').startsWith('FAIL'))
check('Epic 0 DONE and one story in WIP -> green', todoIs({ 'docs/TODO.md': story('DONE', 'S0.1') + story('WIP', 'S1.1') + story('TODO', 'S1.2') }, 't-ok').startsWith('ok'))
check("the template's own docs/TODO.md -> green", todoIs({ 'docs/TODO.md': read(join(root, 'docs', 'TODO.md')) }, 't-template').startsWith('ok'))
check('no story headings -> SKIP, not a pass', todoIs({ 'docs/TODO.md': '# TODO\n' }, 't-none').startsWith('SKIP'))
// Setup ends by deleting the Setup section of AGENTS.md; after that, a gate that compares no document with code is red.
check('setup done and no check ran -> red', driftRun('n-done', { 'AGENTS.md': '# AGENTS.md\n\nrules\n' }).status === 1)
// The template's TODO.md runs the story check from day one, and once that alone kept this guard quiet.
check(
  'setup done and only the story check ran -> red',
  driftRun('n-story', { 'AGENTS.md': '# AGENTS.md\n\nrules\n', 'docs/TODO.md': read(join(root, 'docs', 'TODO.md')) }).status === 1,
)
check(
  'setup done and a check against code ran -> exit 0',
  driftRun('n-code', { 'AGENTS.md': '# AGENTS.md\n\n' + fence('npm test'), 'package.json': scripts('test'), 'docs/TODO.md': read(join(root, 'docs', 'TODO.md')) })
    .status === 0,
)
check(
  'the Setup section still there and no check ran -> exit 0, a new project',
  driftRun('n-setup', { 'AGENTS.md': '# AGENTS.md\n\n## Setup, while this file still has slots\n' }).status === 0,
)
check('no AGENTS.md and no check ran -> exit 0', driftRun('n-none', { 'README.md': '# x\n' }).status === 0)

// AGENTS.md §6 Reliability: a reader given a source it cannot read must say so, not show an empty result.
const readerFiles = {
  'source.json': '[]',
  'hides.mjs': "import { readFileSync } from 'node:fs'\nlet alerts = []\ntry { alerts = JSON.parse(readFileSync(process.env.SOURCE ?? 'source.json', 'utf8')) } catch {}\nconsole.log(`${alerts.length} alerts`)\n",
  'reports.mjs': "import { readFileSync } from 'node:fs'\ntry { readFileSync(process.env.SOURCE ?? 'source.json'); console.log('0 alerts') } catch { console.error('cannot read the source'); process.exit(2) }\n",
  // Leaves its process id, and runs far past the timeout that should stop it.
  'waits.mjs': "import { writeFileSync } from 'node:fs'\nwriteFileSync('started', String(process.pid))\nsetTimeout(() => {}, 60_000)\n",
}
const withReader = (entry, timeout = 60_000) => ({
  ...readerFiles,
  [driftPath]: read(join(root, driftPath))
    .replace('const READERS = [', `const READERS = [\n  ${entry},`)
    .replace('const READ_TIMEOUT_MS = 60_000', `const READ_TIMEOUT_MS = ${timeout}`),
})
const readersIn = (name, entry, timeout) => driftIn(name, withReader(entry, timeout))
const readerIs = (text) => lineWith(text, 'every reader in READERS')
const broken = "env: { SOURCE: 'missing.json' }, reports: /cannot read the source/"
check('no reader listed -> SKIP, not a pass', readerIs(driftIn('r-none', {})).startsWith('SKIP'))
let ro = readersIn('r-hides', `{ run: 'node hides.mjs', ${broken} }`)
check('a reader that shows an empty result for a source it cannot read -> red, and named', readerIs(ro).startsWith('FAIL') && ro.includes('`node hides.mjs` exited 0'), ro)
ro = readersIn('r-reports', `{ run: 'node reports.mjs', ${broken} }`)
check('a reader that prints its failure line -> green', readerIs(ro).startsWith('ok'), ro)
ro = readersIn('r-crash', `{ run: 'node gone.mjs', ${broken} }`)
check('a reader that exits non-zero without its failure line -> red: the command may be wrong', readerIs(ro).startsWith('FAIL'), ro)
// The shell's own "not found" line names the command, so `reports` alone would pass it.
ro = readersIn('r-missing', "{ run: 'no-such-reader', reports: /no-such-reader/ }")
check('a reader that could not start -> red, even when the shell prints its failure line', readerIs(ro).startsWith('FAIL') && ro.includes('did not start'), ro)
// A compound command keeps the shell between docs-drift and the reader on every OS.
ro = readersIn('r-waits', `{ run: 'node waits.mjs && echo done', ${broken} }`, 3000)
check('a reader still running at the timeout -> red, and says so', readerIs(ro).startsWith('FAIL') && ro.includes('did not finish within 3 s'), ro)
// A reader not yet started when the timeout came would prove nothing about stopping it.
const readerPid = Number(read(join(tmp, 'r-waits', 'started')))
const readerRuns = () => {
  try {
    return readerPid > 0 && process.kill(readerPid, 0)
  } catch {
    return false
  }
}
// A stopped process may stay listed for a moment, longer on a busy machine.
for (let i = 0; i < 100 && readerRuns(); i += 1) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100)
const outlived = readerRuns()
check(
  'the timeout stops the reader itself, not only its shell',
  readerPid > 0 && !outlived,
  outlived ? 'the reader outlived the timeout' : 'the reader had not started within 3 s: the machine may be too busy',
)
if (outlived) process.kill(readerPid)
check(
  'setup done and only a reader ran -> red: a reader compares no document with code',
  driftRun('n-reader', { ...withReader(`{ run: 'node reports.mjs', ${broken} }`), 'AGENTS.md': '# AGENTS.md\n\nrules\n' }).status === 1,
)

try {
  rmSync(tmp, { recursive: true, force: true })
} catch {
  console.log(`\n(could not remove ${tmp}; delete it by hand)`)
}
console.log(`\n${passed} passed, ${failed} failed, ${skipped} skipped, of ${passed + failed + skipped}`)
process.exit(failed === 0 ? 0 : 1)
