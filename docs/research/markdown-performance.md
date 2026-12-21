# @sdxc/markdown performance review

Measured 2026-12-03 on Node 26 (V8, the engine Workers run) with the comparison bench in
`packages/markdown/bench/`:

```sh
vp test bench --run --project "packages (bench)" packages/markdown/bench
```

The bench reads generated articles at four sizes (1.5 KB, 12 KB, 130 KB, 1 MB) and the
CommonMark specification's examples, through @sdxc/markdown, unified (remark + rehype, alone
and with the plugins that match our features), Markdoc, markdown-it, marked, micromark and
commonmark.js.

## Where we stand

How many times faster @sdxc/markdown is than each library (below 1 means it is slower):

| Source to HTML           | 1.5 KB | 12 KB | 130 KB | 1 MB  | Spec examples |
| ------------------------ | ------ | ----- | ------ | ----- | ------------- |
| marked                   | 1.39×  | 1.40× | 1.26×  | 1.13× | 0.61×         |
| markdown-it              | 1.78×  | 1.90× | 1.60×  | 1.38× | 0.96×         |
| Markdoc                  | 3.8×   | 4.1×  | 3.9×   | 3.4×  | 2.2×          |
| unified, matched plugins | 33×    | 33×   | 30×    | 25×   | 16×           |
| commonmark.js (no GFM)   | 0.58×  | 0.58× | 0.55×  | 0.80× | 0.49×         |

| Source to tree | 1.5 KB | 12 KB | 130 KB | 1 MB  | Spec examples |
| -------------- | ------ | ----- | ------ | ----- | ------------- |
| marked         | 1.63×  | 1.69× | 1.54×  | 1.19× | 0.60×         |
| markdown-it    | 2.0×   | 2.2×  | 2.0×   | 1.6×  | 1.02×         |
| Markdoc        | 2.5×   | 2.9×  | 2.9×   | 2.4×  | 1.6×          |

Writing a document back to Markdown is 2–2.6× faster than `Markdoc.format` and 16–25× faster
than `remark-stringify`.

So on prose we now lead every parser that reads GFM. marked still wins on the specification's
examples, which are almost all edge cases (deep delimiter runs, odd indentation, entity soup)
rather than the shape of a real document. commonmark.js stays about 1.8× ahead, and it reads
CommonMark alone: no tables, task lists, footnotes, positions past line and column, or
extensions.

## What changed in this review

| Change                                                                                                                    | Effect                                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Trailing-blank regexes (`/[ \t]+$/` and three siblings) replaced by backward scans; annotation check runs before trimming | Parse 3.8× faster on a 133 KB real document; a 50 KB line with one long gap went from 1.7–3.7 s to milliseconds (a ReDoS) |
| `SPECIAL.test(char)` per character replaced by a charCode table                                                           | Parse about 1.5× faster on short posts                                                                                    |
| HTML renderer collects footnote definitions once (was twice) and skips paragraphs, headings and tables while looking      | Render 1.8× faster                                                                                                        |
| `escapeText` returns text with no `&`, `<` or `>` as it came, instead of three `replaceAll` passes                        | Part of the render gain above                                                                                             |

Regression cases for the quadratic inputs are in `src/conformance/pathological.test.ts`.

One idea did not pay: skipping the literal-autolink matcher for `f`, `h` and `w` inside a word
or before the wrong second letter. A seven-run A/B showed no difference, so it was reverted.

## Against MDX

`bench/mdx.bench.ts` renders the same component-rich documents two ways: MDX with React
components, and registered tags drawn by `toHTML` tag renderers or by Remix components.
Times are relative to MDX on the same document (1.5 KB post and 12 KB guide):

| Step                                         | `toHTML`      | Remix components |
| -------------------------------------------- | ------------- | ---------------- |
| Source to HTML (MDX `evaluate` + React)      | 39× faster    | 23–25× faster    |
| Parse vs MDX `compile`                       | 39–46× faster | 39–46× faster    |
| Render a compiled document vs a React render | 7× faster     | 1.1–1.3× faster  |

So MDX-like content with registered tags renders from source about 40 times faster through
`toHTML`, and over 20 times faster through Remix components. MDX narrows the gap only when it
compiles ahead of time, and still renders 7 times slower than `toHTML`.

## Cross-references

`bench/cross-references.bench.ts` parses articles with a GitHub, GitLab or Linear reference
ending every sentence, the density of a changelog. With all three syntaxes registered, a parse
takes 1.6–1.8× as long as one without; on an article with no references the cost is about 16%,
and a parse without the option is unchanged. Each syntax carries a `hint`, a cheap test that
skips its full pattern on text that cannot hold a reference.

Linking GitHub references from source to HTML runs 20–27× faster than unified with
`remark-github`, both linking the same references.

## Where the time goes now

Parsing a 130 KB article (3.3 ms):

| Share | Where                                                                            |
| ----- | -------------------------------------------------------------------------------- |
| 25%   | Garbage collection: node, position and point objects, delimiter and cell records |
| 11%   | `#handleString`, the loop over ordinary text                                     |
| 7%    | `SourceText.point`, turning an index into line, column and offset                |
| 8%    | Emphasis: `scanDelimiterRun` and `#processEmphasis`                              |
| rest  | Spread thin across block building, line splitting and small regexes              |

Rendering the same tree to HTML (0.64 ms): 22% `renderInline`, 17% the escape check, 10% the
`map` callbacks, 9% `renderNode`, 7% `joinBlocks`. That is string assembly through
`.map().join()` and `.filter().join()`.

## Should features become plugins?

Mostly no. The extensions cost close to nothing on a document that does not use them:

- Tags, annotations, variables and comments are found by one table lookup on `{` and `<`
  in the text loop. A document without them never pays for their parsing.
- Allowlisted HTML only runs where the source writes `<`.
- Footnotes and alerts are a handful of checks at block starts.
- Frontmatter is one look at the first line.

Moving them out would cut the package's surface, not its time. The plugins that already exist
(headings, typography, links, embeds) run as separate walks, which is the right shape: a
caller who does not ask for them pays nothing.

The one feature with a measurable price is **source positions on inline nodes: about 14% of
parse time** (median 3.30 ms with them, 2.87 ms with a shared stub point). They are what make
parse errors, lint problems and editor tooling name a line and column, so dropping them by
default would trade a core guarantee for 14%. If a caller ever needs that 14% (rendering
trusted content in a hot path), an opt-out option is the shape, not a plugin.

## Faster without dropping features

Ranked by expected gain over effort, each with what came of it:

- **Done:** 1, as a two-entry point cache in `SourceText` (the adjacent case plus the one
  before it), and 4, as a `charCodeAt` loop with no regex.
- **Skipped:** 2. Once points are shared, the rebuilt text nodes cost little, and the change
  touches every line-break path.
- **Reverted:** 3. Appending to one string measured slower (0.63 ms to 0.67 ms on the 130 KB
  render) than `.map().join()`, which V8 already builds efficiently.
- **Open:** 5.

1. **Allocate fewer position objects (M, about 5–10% of parse).** Each node allocates a
   position and two points, and the end of one inline node is the start of the next.
   `SourceText` can hand back the same point object for the same index (a one-entry cache
   covers the adjacent case), and the text-merging pass can extend a position in place
   instead of rebuilding it. Shared points are safe as long as nodes stay treated as
   immutable, which `Markdown.walk` already assumes.
2. **Stop rebuilding text nodes (S–M).** A line break trims trailing spaces by slicing the
   previous text node and recomputing its position; `mergeAdjacentText` builds new nodes
   for runs the scanner split. Scanning the trailing blanks before the text node is created,
   and merging into the existing node, removes two allocations per line.
3. **Build HTML into one string (S, about 20–30% of render).** `renderInline` and
   `renderBlocks` map children to strings, then `join`, then filter empties. Appending to
   one accumulator per block avoids the intermediate arrays.
4. **Split lines with `indexOf` (S, about 2–3% of parse).** `splitLines` runs
   `/\r\n|\n|\r/` over the whole document; a loop on `indexOf("\n")` with a `\r` check does
   the same work without the regex engine.
5. **Delimiter and cell records in flat arrays (M–L).** The emphasis algorithm allocates an
   object per delimiter run and the cell list is a linked list of objects. Parallel arrays
   indexed by position would cut allocation further, at the cost of readability.
