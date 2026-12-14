# @sdxc/diff

Line and word diffs with git's histogram alignment, and unified diffs parsed and written as plain data.

Everything here is computing, not rendering: functions take strings and return JSON-serializable
hunks, so the same code runs in a build script, a Worker request or a test, and a renderer of
your choice draws the result.

## Installation

```sh
npm add @sdxc/diff
```

## Usage

### Diff two texts

```typescript
import { diffLines } from "@sdxc/diff";

let diff = diffLines("let a = 1;\nlet b = 2;\n", "let a = 1;\nlet b = 3;\n");
// {
//   hunks: [{
//     oldStart: 1, oldLines: 2, newStart: 1, newLines: 2,
//     lines: [
//       { kind: "context", text: "let a = 1;", old: 1, new: 1 },
//       { kind: "del", text: "let b = 2;", old: 2, words: [[8, 9]] },
//       { kind: "add", text: "let b = 3;", new: 2, words: [[8, 9]] },
//     ],
//   }],
//   additions: 1,
//   deletions: 1,
//   approximate: false,
// }
```

Lines align the way `git diff --histogram` aligns them: on lines that are rare in the file,
such as a function signature, rather than on braces and blank lines. The output matches git's,
hunk for hunk, including the section heading after `@@` and where an ambiguous block of
changes is placed.

`words` holds the changed spans of a deleted line and the added line it pairs with, as
`[start, end)` offsets into `text`.

### Read a patch from git

```typescript
import { parseHunks, parsePatch } from "@sdxc/diff";

let text = await gitShow(sha); // the output of `git show --format= -M --patch <sha>`
let files = parsePatch(text);
// [{ oldPath: "src/old.ts", newPath: "src/new.ts", status: "renamed", similarity: 94,
//    additions: 3, deletions: 1, binary: false, … }]

let hunks = parseHunks(text, files[0]);
```

`parsePatch` reads every file's header in one pass and leaves the hunks as offsets into the
text, so listing the files of a large commit costs one scan. Call `parseHunks` for the files you
show.

### Write a patch

```typescript
import { diffLines, stringifyPatch } from "@sdxc/diff";

let { hunks } = diffLines(before, after);
let patch = stringifyPatch([
	{ oldPath: "notes.txt", newPath: "notes.txt", status: "modified", binary: false, hunks },
]);
// diff --git a/notes.txt b/notes.txt
// --- a/notes.txt
// +++ b/notes.txt
// @@ -1,2 +1,2 @@
// …
```

What `parsePatch` and `parseHunks` read from git comes back byte for byte.

## API

### `diffLines(oldText: string, newText: string, options?: DiffOptions): LineDiff`

Diffs two texts line by line into hunks with context. Lines end at `\n`; a `\r` stays part of
the line, and a side that ends without a newline marks its last line `noNewline`.

- `options.algorithm`: `"histogram"` (default) or `"myers"`, a minimal edit script.
- `options.context`: unchanged lines around each change (default `3`); changes up to twice
  this far apart share a hunk.
- `options.words`: compute word ranges for paired lines (default `true`).
- `options.maxCost`: comparison steps the alignment may spend (default `20_000_000`). Past it,
  the rest of the input becomes one replace block and the result has `approximate: true`, so
  pathological input degrades the diff, never the request. The hunks still turn `oldText` into
  `newText`.

### `diffWords(oldLine: string, newLine: string): WordDiff | undefined`

Diffs two paired lines by tokens: identifiers and numbers, whitespace runs, and single
punctuation characters. Answers `{ old, new }` ranges, or `undefined` when either line is over
1,000 characters or the two share less than half their tokens, where marking spans would not
help a reader and the whole line is the change.

### `parsePatch(text: string): FilePatch[]`

Reads every file of a unified diff: paths, status, modes, blob ids, similarity, whether it is
binary, and its counts of added and deleted lines. Text before the first file, such as a
commit message, is skipped. Paths are unquoted and lose their `a/` and `b/` prefixes.

### `parseHunks(text: string, file: FilePatch, options?: ParseHunksOptions): Hunk[]`

Reads the hunks of one file `parsePatch` returned for the same `text`, numbering each line on
its sides. `options.words` (default `true`) adds word ranges to paired lines.

### `stringifyPatch(entries: PatchEntry[]): string`

Writes files and hunks as a git-style unified diff. A binary entry gets git's
`Binary files … differ` line; an entry without hunks gets its headers only.

### Types

#### `Line`

`{ kind: "context" | "add" | "del", text, old?, new?, words?, noNewline? }`. `old` and `new` are
1-based line numbers on the sides the line belongs to.

#### `Hunk`

`{ oldStart, oldLines, newStart, newLines, section?, lines }`, numbered as in a `@@` header.

#### `FileHeader`, `FilePatch` and `PatchEntry`

`FileHeader` is `{ oldPath, newPath, status, binary, oldMode?, newMode?, oldHash?, newHash?,
similarity?, dissimilarity? }`, with `status` one of `"added"`, `"modified"`, `"deleted"`,
`"renamed"` or `"copied"`. `FilePatch` adds `additions`, `deletions` and the `bodyStart` /
`bodyEnd` offsets of its hunks; `PatchEntry` adds `hunks`.

#### `LineDiff` and `WordDiff`

`LineDiff` is `{ hunks, additions, deletions, approximate }`. `WordDiff` is
`{ old: WordRange[], new: WordRange[] }`, each range a `[start, end]` pair.

## Patterns

### Render a commit's files, parsing only what the page shows

```typescript
import { parseHunks, parsePatch } from "@sdxc/diff";

const LOAD_DIFF_THRESHOLD = 400;

export function filesOf(patch: string) {
	return parsePatch(patch).map((file) => ({
		path: file.newPath,
		status: file.status,
		additions: file.additions,
		deletions: file.deletions,
		hunks:
			file.binary || file.additions + file.deletions > LOAD_DIFF_THRESHOLD
				? undefined
				: parseHunks(patch, file),
	}));
}
```

Large files keep their counts for the file list and load their hunks on demand.

## Performance

Diffing, reading and writing patches against diff (jsdiff) and diff-match-patch, the diff
packages people install:

- **Line diffs**: two texts into hunks with three lines of context, on a 10,000-line source file
  with a few edits, with every 50th line edited and with a 500-line block moved, on a 3,000-line
  full rewrite, and on a 200 kB minified file that is one line. diff runs `structuredPatch`;
  diff-match-patch runs its line mode (`diff_linesToChars_`, `diff_main`,
  `diff_charsToLines_`), which answers the edits without hunks or context.
- **Word ranges**: 1,000 pairs of source lines that differ in one identifier, as the paired
  lines of a hunk do. diff runs `diffWordsWithSpace` and diff-match-patch runs `diff_main` with
  `diff_cleanupSemantic`; each answers the same change in its own shape.
- **Patches**: a 1.3 MB patch of 150 files, as `git show` prints it, read with every hunk line
  numbered (`parsePatch` then `parseHunks`, against diff's `parsePatch`), and written back
  (`stringifyPatch`, against diff's `formatPatch`).

Word ranges are off on the line diffs and the patch reading, since neither rival computes them.
This package aligns lines the way `git diff --histogram` does and diff runs Myers, so on the
moved block and the rewrite the two choose different, equally valid hunks. diff drops the
section heading after `@@` when it reads a patch, so the write row hands both writers hunks
without one; they then write the same lines, apart from the `index` line this package keeps.
diff stores each parsed line with its `+`, `-` or space already in front, while this package
keeps the marker apart as `kind` and adds it back while writing, so diff writes as fast or faster.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                            |  @sdxc/diff |    diff 9.0.0 | diff-match-patch 1.0.5 |
| ------------------------------------ | ----------: | ------------: | ---------------------: |
| 10,000 lines, a few edits            | 0.48 (0.70) |     1.0 (1.5) |              1.9 (2.8) |
| 10,000 lines, every 50th line edited |   1.5 (1.8) |     7.7 (8.8) |              7.6 (8.6) |
| 10,000 lines, a 500-line block moved | 0.46 (0.72) |   39.4 (41.9) |              1.5 (2.3) |
| 3,000 lines, full rewrite            | 0.40 (0.72) | 638.2 (666.0) |          374.1 (398.2) |
| 200 kB minified one-line file        | 0.01 (0.01) |   0.02 (0.02) |            0.01 (0.01) |
| word ranges of 1,000 edited lines    | 0.41 (0.70) |    0.91 (1.4) |              2.8 (3.4) |
| parse a 1.3 MB, 150-file patch       |   1.5 (2.4) |     2.2 (3.0) |                        |
| write a 1.3 MB, 150-file patch       |  0.67 (1.1) |   0.52 (0.77) |                        |

| Node 26.15.0                         |  @sdxc/diff |    diff 9.0.0 | diff-match-patch 1.0.5 |
| ------------------------------------ | ----------: | ------------: | ---------------------: |
| 10,000 lines, a few edits            | 0.64 (0.73) |     1.0 (1.3) |              1.6 (1.8) |
| 10,000 lines, every 50th line edited |   1.8 (1.9) |     6.4 (7.1) |              2.5 (2.8) |
| 10,000 lines, a 500-line block moved | 0.62 (0.68) |   30.4 (32.5) |              1.4 (1.7) |
| 3,000 lines, full rewrite            | 0.43 (0.50) | 417.3 (430.3) |            62.7 (64.5) |
| 200 kB minified one-line file        | 0.01 (0.01) |   0.04 (0.09) |            0.01 (0.01) |
| word ranges of 1,000 edited lines    | 0.57 (0.78) |     1.7 (2.1) |              1.3 (1.6) |
| parse a 1.3 MB, 150-file patch       |   1.4 (2.3) |     1.9 (3.8) |                        |
| write a 1.3 MB, 150-file patch       |  0.83 (1.4) |   0.82 (0.96) |                        |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/diff": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
