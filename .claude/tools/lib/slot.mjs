// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Wahyu Rahmadani. https://github.com/jaegerama/agent-project-starter

/**
 * The one definition of "an unfilled slot", shared by the gate
 * (.claude/tools/agent-check.mjs), the hook, bootstrap and adopt. A second copy
 * would let the gate and the hook disagree about whether code may start.
 *
 * A named slot is `<...>` around three characters or more, unless it is glued to
 * an identifier, as in `Map<string, Item>`, or starts as one of these:
 */
const NOT_A_SLOT = [
  String.raw`[\s=]|-+[\s>]`, // a comparison or an arrow: p95 < 200 ms, <= 5 MB, <- here, app <-> server
  String.raw`!|\?(?:php|xml|=)`, // <!-- a comment -->, <!DOCTYPE html>, <?php ... ?>
  String.raw`[A-Za-z_][A-Za-z0-9_.]*>`, // a bare identifier, an HTML tag: <div>
  String.raw`[a-z][a-z0-9]*(?:-[a-z0-9]+)+>`, // a custom element: <my-widget>
  String.raw`\/[A-Za-z][\w.:-]*\s*>|[A-Za-z][\w.:-]*\s*\/>`, // </main>, <br/>, <br />
  String.raw`[A-Za-z][\w.:-]*(?<!\.)\s(?:[^<>]*?[\w:-]=["']|[\w\s:.{}-]*=\{)`, // a tag with a value: <img alt="">, <Link href={route}>
  String.raw`[^<>\s]+@[^<>\s]+>`, // an email address, as git writes an identity
  String.raw`[A-Za-z][A-Za-z0-9+.-]*:[^<>\s]*>`, // an autolink: <https://...>, <mailto:...>
]
// A > that ends no slot, but compares, redirects or points: after a space, (, - or =, or before a number.
const SIGN = String.raw`(?=(?<=[\s(=-])>|>&?\d)>`
const END = String.raw`(?!${SIGN})>`
// A slot wraps like the prose around it, so a blank line, a list item, a table row, a quote, a heading or a code block ends it.
const NEXT_BLOCK = String.raw`[ \t]*(?:\r?\n|(?:[-*+]|#+|\d+[.)])[ \t]|[|>]|\`{3}|~{3})`
// Any other > ends a slot within 120 characters on one line. Further from its <, one glued to what follows is an operator: Settings>Alerts, >$25.
const NEAR_OR_FREE = String.raw`(?:(?<=<[^<\n]{3,120}>)|(?![\w$=/]))`
export const SLOT = new RegExp(String.raw`(?<![A-Za-z0-9_])<(?!${NOT_A_SLOT.join('|')})(?:[^<>\n]|${SIGN}|\n(?!${NEXT_BLOCK})){3,}${END}${NEAR_OR_FREE}`, 'g')

/**
 * An empty slot: `<>`, or a placeholder word in a slot's place (TBD, TBC, TODO,
 * `?`, `...`, `<TBD>`), with or without a full stop. `<>` is also a JSX fragment, so
 * these count only as a whole table cell, a whole unindented line or list item,
 * or the end of a line after a colon, each reported with its line number.
 */
const WORD = String.raw`(?:TBD|TBC|TODO|\?+|\.\.\.|…)`
const EMPTY = String.raw`(<>|<${WORD}>|${WORD})\.?`
const EMPTY_SLOT = [
  String.raw`\|\s*${EMPTY}\s*(?=\|)`,
  String.raw`^${EMPTY}\s*$`,
  // As a list item, TODO may be a status, and `...` means "and so on".
  String.raw`^(?:[-*+]|\d+[.)])\s+(?:\[[ x]\]\s+)?(?!TODO|\.\.\.|…)${EMPTY}\s*$`,
  String.raw`:[*_]*\s*${EMPTY}\s*$`,
].map((source) => new RegExp(source, 'i'))

// In code a slot ends on its line. Any other < or > there compares, redirects or points.
const CODE = /^(?:[ \t>]|(?:[-*+]|\d+[.)])[ \t])*(`{3,}|~{3,})[\s\S]*?^[ \t>]*\1|`[^`\n]+`/gm
const SLOT_OR_SIGN = new RegExp(String.raw`<(?:[^<>\n]|${SIGN})+${END}|[<>]`, 'g')

/** Unfilled slots in a piece of text: named ones once each, empty ones per line. */
export const slotsOf = (text) => {
  const prose = text.replace(CODE, (code) => code.replace(SLOT_OR_SIGN, (m) => (m.length > 1 ? m : ' ')))
  const named = [...new Set((prose.match(SLOT) ?? []).map((s) => s.replace(/\s+/g, ' ')))]
  const empty = text
    .split('\n')
    .map((line, i) => [line.replace(/\r$/, ''), i + 1])
    .map(([line, n]) => [EMPTY_SLOT.map((re) => re.exec(line)?.[1]).find(Boolean), n])
    .filter(([value]) => value)
    .map(([value, n]) => `${value} at line ${n}`)
  return [...named, ...empty]
}
