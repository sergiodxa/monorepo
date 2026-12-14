# @sdxc/font

Font reader: metrics, outlines, layout, shaping, variable fonts, color glyphs, subsetting, in plain JavaScript with no WebAssembly.

## Installation

```sh
npm add @sdxc/font @sdxc/result
```

`parseFont` answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

```typescript
import { parseFont } from "@sdxc/font";
import { isFailure } from "@sdxc/result";

let result = parseFont(await (await fetch(fontUrl)).arrayBuffer());
if (isFailure(result)) throw result.error;
let font = result.data;

font.measure("Hello, world", 32); // width in pixels
```

Lay out a line and turn each glyph into a pixel-space path for a rasterizer to fill:

```typescript
let line = font.layout("Sign and verify JWTs", 76, { tracking: -3 });
for (let { glyph, x } of line.glyphs) {
	let commands = font.path(glyph, 76, left + x, baseline);
	// commands: { type: "move" | "line", x, y } | { type: "quad", cx, cy, x, y } | { type: "close" }
}
```

## API

### `parseFont(bytes: Uint8Array | ArrayBuffer): Result<Font, FontError>`

Reads a `.ttf`, `.otf` (TrueType, CFF or CFF2 outlines) or `.woff`. Opening a font reads only the table headers; glyphs are decoded on first use. Fails with `FontError` whose `code` is `"unsupported"` (a collection or `.woff2`, whose message names the function that opens it, or no usable `cmap`), `"missing-table"` or `"malformed"`, and whose `table` names the table at fault. `parseFontCollection(bytes)` opens `.ttc` and `.dfont` files.

### `Font`

- `unitsPerEm`, `ascender`, `descender` (negative), `lineGap` — font units, from `OS/2` when the font sets `USE_TYPO_METRICS`, `hhea` otherwise. `family` and `subfamily` come from `name`; `glyphCount` is the number of glyphs.
- `glyphIndex(codePoint)` — the glyph for a character, `0` (`.notdef`) when the font has none.
- `advance(glyph)` and `kerning(left, right)` — font units. Kerning reads the `kern` table, or GPOS pair positioning when the font has no `kern` table.
- `outline(glyph)` — `Font.Command[]` in font units, y up, composite glyphs resolved.
- `path(glyph, size, x, y)` — the outline at `size` pixels per em, y down, with `(x, y)` on the baseline.
- `layout(text, size, { tracking?, kerning? })` — `{ glyphs: { glyph, codePoint, x, advance }[], width }` in pixels. `tracking` adds pixels between glyphs; `kerning` defaults to `true`.
- `measure(text, size, options?)` — `layout(...).width` without the glyph list.

Layout maps one code point to one glyph: no ligatures, no GPOS mark positioning, no bidirectional text. Use `@sdxc/font/shaping` for complex scripts and OpenType features.

### Entry points

- `@sdxc/font/shaping` — `shape(font, text, { script, language, direction, features })`.
- `@sdxc/font/variations` — `axes(font)`, `namedInstances(font)`, `instance(font, { wght: 700 })`.
- `@sdxc/font/color` — `colorLayers(font, glyph)`, `palettes(font)`, `bitmap(font, glyph, ppem)`.
- `@sdxc/font/woff2` — `parseWoff2(bytes)`, `decodeWoff2(bytes)`.
- `@sdxc/font/subset` — `subset(font, glyphs)` for CFF fonts and variable font instances.

## Command line

```sh
sdxc pkg font --help
```

`sdxc pkg font` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli`, an optional peer a library install leaves out; without the kit, name it for npx: `npx -p @sdxc/font -p @sdxc/cli sdxc-font --help`.

`inspect` prints each font's names, metrics, glyph count, embedding permission, variable axes and color tables; `--json` prints them as data. It reads `.ttf`, `.otf`, `.woff`, `.woff2`, `.ttc` and `.dfont`, from a path or stdin.

```sh
sdxc pkg font inspect Inter.woff2 --json
```

`subset` writes a font holding only the glyphs a text draws, addressed by glyph id as a PDF embeds them (it maps no characters). `--instance` fixes a variable font first, `--name` picks a collection's font, and `--json` prints the glyph id each character landed on.

```sh
sdxc pkg font subset Mada-VF.ttf --text "Invoice 42" --instance wght=700 -o invoice.ttf --json
```

## Pattern: Wrap a paragraph to a width

```typescript
import type { Font } from "@sdxc/font";

function wrap(font: Font, text: string, size: number, maxWidth: number): string[] {
	let lines: string[] = [];
	let line = "";
	for (let word of text.split(/\s+/)) {
		let candidate = line === "" ? word : `${line} ${word}`;
		if (line !== "" && font.measure(candidate, size) > maxWidth) {
			lines.push(line);
			line = word;
		} else line = candidate;
	}
	if (line !== "") lines.push(line);
	return lines;
}

let lineHeight = ((font.ascender - font.descender + font.lineGap) / font.unitsPerEm) * 48;
```

## Performance

Times against opentype.js and fontkit, the pure-JavaScript font libraries, on three faces: Inter (format 12 `cmap`, GPOS class kerning), Open Sans (format 4 `cmap`, `kern` table) and Source Sans Pro (CFF). The text is an invoice's: prose, digits and punctuation, and accented and CJK characters.

- **glyph ids**: the glyph of each of about 5,600 code points.
- **measure lines**: the width of 170 short lines at 12 px with pair kerning and no ligatures. fontkit has no path lighter than `layout`, which shapes each line.
- **shape paragraph**: `shape` against fontkit's `layout`, with the font's default features.
- **open and measure a line**: open the font from its bytes, then measure one line.

`Font` reads tables only when they are first needed and remembers every glyph, advance and kerning pair it has looked up. Keep one `Font` per face and reuse it.

The cases are in `bench/cases.ts`. Run them with `vp test bench --run --project packages packages/font/bench`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0 on 2026-12-13, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.2                      |  @sdxc/font | opentype.js 2.0.2 | fontkit 3.0.0 |
| ------------------------------ | ----------: | ----------------: | ------------: |
| glyph ids, Inter               | 0.02 (0.02) |       0.04 (0.04) |   0.51 (0.76) |
| measure lines, Inter           | 0.11 (0.12) |       17.0 (18.2) |   73.7 (76.8) |
| shape paragraph, Inter         |   2.5 (3.2) |                   |     3.5 (4.1) |
| open and measure a line, Inter | 0.02 (0.03) |         1.6 (3.3) |     3.2 (4.2) |
| glyph ids, Open Sans           | 0.04 (0.04) |       0.04 (0.04) |   0.41 (0.63) |
| measure lines, Open Sans       | 0.11 (0.11) |         2.9 (3.2) |     4.1 (4.4) |
| glyph ids, Source Sans Pro     | 0.03 (0.04) |       0.04 (0.04) |   0.43 (0.59) |
| measure lines, Source Sans Pro | 0.11 (0.12) |       27.6 (28.8) |   19.1 (20.0) |

| Node 26.15.0                   |  @sdxc/font | opentype.js 2.0.2 | fontkit 3.0.0 |
| ------------------------------ | ----------: | ----------------: | ------------: |
| glyph ids, Inter               | 0.03 (0.03) |       0.12 (0.13) |   0.47 (0.57) |
| measure lines, Inter           | 0.14 (0.18) |       20.3 (21.1) |   69.7 (72.7) |
| shape paragraph, Inter         |   2.0 (2.2) |                   |     3.1 (3.2) |
| open and measure a line, Inter | 0.02 (0.02) |         5.6 (8.0) |     7.2 (8.5) |
| glyph ids, Open Sans           | 0.03 (0.03) |       0.12 (0.17) |   0.55 (0.71) |
| measure lines, Open Sans       | 0.12 (0.14) |         3.7 (4.3) |     6.2 (6.8) |
| glyph ids, Source Sans Pro     | 0.03 (0.03) |       0.13 (0.14) |   0.43 (0.47) |
| measure lines, Source Sans Pro | 0.13 (0.14) |       28.7 (29.3) |   34.4 (38.3) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/font": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
