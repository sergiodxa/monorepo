# @sdxc/font

Font reader: metrics, outlines, layout, shaping, variable fonts, color glyphs, subsetting, in plain JavaScript with no WebAssembly.

## Installation

```sh
npm add @sdxc/font @sdxc/result
```

Every parse answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).
It runs in Workers, Bun, Node and the browser.

## Usage

### Open a font and measure text

```typescript
import { parseFont } from "@sdxc/font";
import { isFailure } from "@sdxc/result";

let result = parseFont(await (await fetch(fontUrl)).arrayBuffer());
if (isFailure(result)) throw result.error;
let font = result.data;

font.measure("Hello, world", 32); // width in pixels
```

### Lay out a line and draw its glyphs

Each glyph turns into a pixel-space path a rasterizer fills, or SVG path data:

```typescript
import { toSVGPath } from "@sdxc/font";

let line = font.layout("Sign and verify JWTs", 76, { tracking: -3 });
for (let { glyph, x } of line.glyphs) {
	let commands = font.path(glyph, 76, left + x, baseline);
	// commands: { type: "move" | "line", x, y } | { type: "quad", cx, cy, x, y } | { type: "cubic", … } | { type: "close" }
	let d = toSVGPath(commands); // "M10 0L20 0Q30 0 30 10Z"
}
```

### Shape complex text

```typescript
import { shape } from "@sdxc/font/shaping";

let run = shape(font, "مرحبا بالعالم");
run.direction; // "rtl", glyphs in visual order
run.advanceWidth; // font units; multiply by size / font.unitsPerEm for pixels
```

### Open the other containers

```typescript
import { parseFontCollection } from "@sdxc/font";
import { instance } from "@sdxc/font/variations";
import { parseWoff2 } from "@sdxc/font/woff2";
import { unwrap } from "@sdxc/result";

let web = unwrap(parseWoff2(woff2Bytes));
let italic = unwrap(parseFontCollection(ttcBytes)).get("NotoSans-Italic");
let bold = unwrap(instance(variableFont, { wght: 700 }));
```

## API

### `parseFont(bytes: Uint8Array | ArrayBuffer): Result<Font, FontError>`

Reads a `.ttf`, `.otf` (TrueType, CFF or CFF2 outlines) or `.woff`. Opening a font reads only
the table directory; glyphs are decoded on first use and cached. A `.ttc`, `.dfont` or `.woff2`
fails with code `"unsupported"` and a message naming the function that opens it.

### `parseFontCollection(bytes: Uint8Array | ArrayBuffer): Result<FontCollection, FontError>`

Reads every font of a TrueType collection (`.ttc`) or Mac `dfont`; a single font file comes back
as a collection of one. The collection fails as a whole with the first font's error. For a WOFF2
collection, pass `decodeWoff2`'s output.

### `FontCollection`

- `fonts`: the fonts in file order, each sharing the file's bytes
- `get(postscriptName: string): Font | null`: the first font with that PostScript name, the name
  a PDF or CSS `src: local()` refers to it by

### `toSVGPath(commands: readonly Font.Command[]): string`

SVG path data for an outline, coordinates rounded to two decimals, `""` for no commands. The
outline keeps its own axes: `outline()` is in font units with y up, so flip it, or pass `path()`
output, which is already y down.

### `Font`

One opened face. Keep one per face and reuse it: it remembers every glyph, advance and kerning
pair it has looked up. Metrics are in font units unless the member takes a `size`, in pixels per
em.

#### Properties

- `unitsPerEm`: divide a pixel size by it to scale font units to pixels
- `ascender`, `descender` (negative) and `lineGap`: the line box, from `OS/2` when the font sets
  `USE_TYPO_METRICS` and `hhea` otherwise; line height is `ascender - descender + lineGap`
- `family`, `subfamily`, `postscriptName`, `fullName`, `copyright`, `version`: from `name`, `""`
  when the font records none
- `bbox`: the box every glyph fits in, from `head`
- `italicAngle`: degrees counter-clockwise from vertical, negative when it leans right
- `capHeight` and `xHeight`: `null` when `OS/2` is older than version 2
- `weightClass`: `OS/2.usWeightClass`, `400` without `OS/2`
- `isFixedPitch`, `isItalic`, `isBold`, `isSerif`: from `post`, `OS/2` and `head`
- `underlinePosition` and `underlineThickness`: from `post`
- `embedding`: what the license (`OS/2.fsType`) allows a document that embeds it, as
  `{ allowed, subsetting, bitmapOnly }`; the font only reports it
- `glyphCount`: valid glyph indices run from `0` to `glyphCount - 1`
- `characterSet`: every code point mapped to a real glyph, ascending, built on first use
- `names`: every `name` record by name ID, then BCP 47 language tag
- `verticalMetrics`: `{ ascender, descender, lineGap }` from `vhea`, or `null`

#### Characters and glyphs

- `glyphIndex(codePoint: number, variationSelector?: number): number`: the glyph a character
  draws with, `0` (`.notdef`) when the font has none; with a variation selector, the variant the
  format 14 `cmap` lists
- `hasGlyph(codePoint: number): boolean`: whether the character has a glyph other than `.notdef`
- `stringsForGlyph(glyph: number): string[]`: the characters that map to a glyph, `[]` for none
- `glyphName(glyph: number): string | null`: the PostScript glyph name from CFF or `post`
- `name(nameId: number, language?: string): string | null`: one `name` record in the requested
  language, a regional variant of it, English, then the first language listed

#### Metrics

- `advance(glyph: number): number`: how far the pen moves after the glyph
- `kerning(left: number, right: number): number`: the adjustment between two glyphs, usually
  negative, from `kern` or else GPOS pair positioning
- `glyphBBox(glyph: number): Font.BBox`: the tightest box around the outline, curve extremes
  included
- `glyphCBox(glyph: number): Font.BBox`: the box around every point, control points included;
  TrueType answers it from the `glyf` header without decoding
- `verticalAdvance(glyph)`, `topSideBearing(glyph)` and `verticalOrigin(glyph)`: vertical text
  metrics from `vmtx` and `VORG`, derived from the horizontal metrics when the font has none
- `deviceAdvance(glyph: number, ppem: number): number | null`: the hinted whole-pixel advance
  from `hdmx`, `null` when the font has no record for the size

#### Outlines and layout

- `outline(glyph: number): Font.Command[]`: the contours in font units, y up, composites
  resolved; `quad` segments for TrueType, `cubic` for CFF
- `path(glyph: number, size: number, x: number, y: number): Font.Command[]`: the outline at
  `size`, y down, with `(x, y)` the glyph's origin on the baseline
- `svgPath(glyph: number): string`: the outline as SVG path data in font units, y up
- `layout(text: string, size: number, options?: Font.LayoutOptions): Font.Line`: one line placed
  one glyph per code point, with kerning and `tracking` between glyphs
- `measure(text: string, size: number, options?: Font.LayoutOptions): number`: the width
  `layout` would answer, without building the glyph list
- `table(tag: string): Uint8Array | null`: a table's raw bytes, a view of the font's buffer to
  read and never write

`layout` maps one code point to one glyph: no ligatures, no mark positioning, no bidirectional
text. Use `@sdxc/font/shaping` for complex scripts and OpenType features.

#### `font.subset(glyphs: Iterable<number>): Result<Font.Subset, FontError>`

A smaller TrueType font holding only `glyphs`, for embedding. Glyph 0 stays 0, the rest are
renumbered in the order given, and composite components follow them. Fails with
`"not-permitted"` when the license forbids subsetting, and `"unsupported"` for a CFF font or a
variable instance, which `subset` from `@sdxc/font/subset` writes.

### `FontError`

An `Error` whose `code` a caller branches on, and whose `table` names the four-character table
at fault, when one is.

| Code            | When                                                                                    |
| --------------- | --------------------------------------------------------------------------------------- |
| `unsupported`   | A valid file this call does not read: another container, no usable `cmap`, not variable |
| `missing-table` | A required table is absent                                                              |
| `malformed`     | A header or table whose sizes or values cannot be right                                 |
| `not-permitted` | The license (`OS/2.fsType`) forbids what was asked                                      |

### `@sdxc/font/shaping`

OpenType layout for complex text, in its own entry so code that only measures Latin text never
loads the layout processors or the Unicode data.

#### `shape(font: Font, text: string, options?: ShapeOptions): ShapedText`

Shapes one run of a single script and direction: ligatures, contextual forms, mark positioning
and kerning from the font's GSUB, GPOS, `morx` and `kern` tables, at a variable instance's own
location. Split mixed-direction text into runs first; right-to-left runs come back in visual
order.

- `options.script`: an OpenType tag (`"arab"`, `"dev2"`) or ISO 15924 code (`"Arab"`), detected
  from the text when left out
- `options.language`: an OpenType language system tag (`"URD"`), the script's default when left
  out
- `options.direction`: `"ltr"` or `"rtl"`, the script's own when left out
- `options.features`: `["smcp"]`, `{ liga: false, ss01: true }`, or a number to pick an
  alternate (`{ aalt: 2 }`), on top of the shaper's own

#### `availableFeatures(font: Font, options?: { script?, language? }): string[]`

The feature tags the font offers under a script and language, the ones `features` can turn on.

#### `featureParams(font: Font, tag: string): FeatureParams | null`

The names a font records for a stylistic set (`ss01`–`ss20`) or character variant
(`cv01`–`cv99`), or the design size of `size`; resolve the IDs with `font.name()`.

#### `UNICODE_VERSION`

The Unicode version of the script and property data the shaper uses, such as `"18.0.0"`.

#### Types

- `ShapedText`: `{ glyphs, script, language, direction, features, advanceWidth }`, the glyphs in
  visual order and the script, language and features the plan used
- `ShapedGlyph`: `{ glyph, codePoints, cluster, xAdvance, yAdvance, xOffset, yOffset }` in font
  units; `cluster` is the UTF-16 offset of the glyph's first character
- `ShapeOptions`, `UserFeatures`: the options above
- `FeatureParams`: `StylisticSetParams`, `CharacterVariantParams` or `SizeParams`, told apart by
  `kind`

### `@sdxc/font/variations`

- `axes(font: Font): Axis[]`: the design axes in `fvar` order, `[]` for a font that is not
  variable; each `{ tag, name, min, default, max, hidden }`
- `namedInstances(font: Font): NamedInstance[]`: the named instances ("Bold", "Condensed Light"),
  each `{ name, postscriptName, coordinates }`
- `instance(font: Font, settings: Record<string, number> | string): Result<Font, FontError>`: the
  font fixed at one location, whose outlines, advances and metrics are that instance's

`instance` leaves axes it is not given at their default and clamps values to each axis; a string
picks a named instance. It fails with `"unsupported"` for a font with no axes or no instance by
that name.

### `@sdxc/font/color`

Color glyphs, read on request so a font that draws plain text pays nothing for them.

- `colorLayers(font: Font, glyph: number, options?: { palette?: number }): ColorLayer[] | null`:
  a `COLR` glyph's layers bottom to top, each `{ glyph, color }` where `color` is a palette
  `Color` or `"foreground"`; `null` when the glyph has no layers
- `palettes(font: Font): Palette[]`: every `CPAL` palette, each
  `{ colors, lightBackground, darkBackground, labelNameId }`; palette 0 is the default
- `paletteEntryLabels(font: Font): (number | null)[]`: the `name` IDs labelling each palette
  entry, shared by every palette
- `strikes(font: Font): Strike[]`: the `sbix` bitmap strikes, each `{ ppem, ppi }`
- `bitmap(font: Font, glyph: number, ppem: number): Bitmap | null`: a glyph's image from the
  smallest strike at least `ppem`, else the largest, as
  `{ type, ppem, originX, originY, bytes }` with the bytes still encoded (`type` is `"png"`,
  `"jpg"`, `"tiff"`, `"pdf"`, `"mask"` or the font's own tag)

`Color` is `{ red, green, blue, alpha }`, 0–255 each, straight alpha. `ColorLayersOptions` and
`BitmapType` type the options and `type` above.

### `@sdxc/font/woff2`

The Brotli decoder WOFF2 needs ships only in this entry.

- `parseWoff2(bytes: Uint8Array | ArrayBuffer): Result<Font, FontError>`: reads a `.woff2`; a
  WOFF2 collection fails with `"unsupported"`
- `decodeWoff2(bytes: Uint8Array | ArrayBuffer): Result<Uint8Array<ArrayBuffer>, FontError>`: the
  plain sfnt bytes, for `parseFont`, `parseFontCollection` or a file to save

### `@sdxc/font/subset`

#### `subset(font: Font, glyphs: Iterable<number>): Result<Font.Subset, FontError>`

A smaller font holding only `glyphs`, which keeps no character map, so address glyphs by id.
Fails with `"not-permitted"` when the license forbids subsetting.

- A TrueType source answers a `.ttf`, and a CFF or CFF2 one an `.otf`.
- A variable font `instance()` is written with its fixed outlines and advances.

### Types

All on the `Font` namespace:

- `Font.Command`: `Font.PointCommand` (`move` or `line` to `x, y`), `Font.QuadCommand`
  (`cx, cy, x, y`), `Font.CubicCommand` (`c1x, c1y, c2x, c2y, x, y`) or `Font.CloseCommand`
- `Font.LayoutOptions`: `{ tracking?: number; kerning?: boolean }`; `tracking` adds pixels after
  every glyph but the last (negative tightens), `kerning` defaults to `true`
- `Font.Line`: `{ glyphs: Font.PlacedGlyph[]; width: number }` in pixels
- `Font.PlacedGlyph`: `{ glyph, codePoint, x, advance }`; `x` is the glyph's origin relative to
  the line start, `advance` its own advance before kerning and tracking
- `Font.BBox`: `{ xMin, yMin, xMax, yMax }` in font units, y up
- `Font.Names`: `name` records by ID, then language tag
- `Font.VerticalMetrics`: `{ ascender, descender, lineGap }` from `vhea`
- `Font.Embedding`: `{ allowed: Font.EmbeddingLevel; subsetting: boolean; bitmapOnly: boolean }`
- `Font.EmbeddingLevel`: `"installable"`, `"editable"`, `"preview-and-print"` or `"restricted"`
- `Font.Subset`: `{ bytes, glyphs, glyphId(original) }`: a complete font file as a
  `Uint8Array<ArrayBuffer>`, the original id of each subset glyph, and the subset id of an
  original glyph (`0` when left out)
- `FontError.Code`: the codes in the table above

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

## Pattern: Measure and Wrap a Paragraph

Breaks a paragraph at spaces so no line is wider than the column, then places each baseline from
the font's own line metrics. `measure` reuses the font's cached advances and kerning pairs, so
measuring every candidate line stays cheap.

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

function paragraph(font: Font, text: string, size: number, maxWidth: number, top: number) {
	let scale = size / font.unitsPerEm;
	let lineHeight = (font.ascender - font.descender + font.lineGap) * scale;
	let firstBaseline = top + font.ascender * scale;
	return wrap(font, text, size, maxWidth).map((line, index) => ({
		text: line,
		baseline: firstBaseline + index * lineHeight,
		width: font.measure(line, size),
	}));
}
```

## Pattern: Load a Font Whatever Its Format

Web fonts are usually WOFF2, which `parseFont` refuses with a message pointing at
`@sdxc/font/woff2`. Check the signature and route the bytes to the reader that opens them.

```typescript
import type { Font, FontError } from "@sdxc/font";
import type { Result } from "@sdxc/result";

import { parseFont } from "@sdxc/font";
import { parseWoff2 } from "@sdxc/font/woff2";

async function loadFont(url: string): Promise<Result<Font, FontError>> {
	let bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
	let signature = String.fromCharCode(...bytes.subarray(0, 4));
	return signature === "wOF2" ? parseWoff2(bytes) : parseFont(bytes);
}
```

## Pattern: Embed Only the Glyphs a Document Uses

A PDF or a canvas export needs only the glyphs it draws. Collect them from the laid-out lines,
subset once, and draw with the new ids through `glyphId`.

```typescript
import type { Font } from "@sdxc/font";

import { subset } from "@sdxc/font/subset";
import { instance } from "@sdxc/font/variations";
import { isFailure } from "@sdxc/result";

function embed(variable: Font, lines: string[], size: number) {
	let bold = instance(variable, { wght: 700 });
	if (isFailure(bold)) return bold;
	let placed = lines.map((line) => bold.data.layout(line, size));
	let glyphs = new Set(placed.flatMap((line) => line.glyphs.map(({ glyph }) => glyph)));

	let embedded = subset(bold.data, glyphs);
	if (isFailure(embedded)) return embedded; // "not-permitted" when the license forbids it
	let { bytes, glyphId } = embedded.data;
	let runs = placed.map((line) => line.glyphs.map(({ glyph, x }) => ({ id: glyphId(glyph), x })));
	return { bytes, runs };
}
```

## Pattern: Draw a Color Emoji as SVG

`colorLayers` answers a `COLR` glyph as stacked outline glyphs with their palette colors, which
become one SVG path each. Fonts that store emoji as images answer `bitmap(font, glyph, ppem)`
from `@sdxc/font/color` instead, with the PNG bytes to draw.

```typescript
import type { Font } from "@sdxc/font";

import { toSVGPath } from "@sdxc/font";
import { colorLayers } from "@sdxc/font/color";

function emojiSVG(font: Font, codePoint: number, size: number): string | null {
	let layers = colorLayers(font, font.glyphIndex(codePoint));
	if (!layers) return null;
	let baseline = (font.ascender / font.unitsPerEm) * size;
	let paths = layers.map(({ glyph, color }) => {
		let fill =
			color === "foreground"
				? "currentColor"
				: `rgb(${color.red} ${color.green} ${color.blue} / ${color.alpha / 255})`;
		return `<path fill="${fill}" d="${toSVGPath(font.path(glyph, size, 0, baseline))}"/>`;
	});
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">${paths.join("")}</svg>`;
}
```

## Pattern: Shape a Line With Ligatures and Kerning

`layout` sets one glyph per character, which suits measuring. `shape` applies the font's
ligatures, contextual forms and kerning, so a font with an `ffi` ligature draws "office" with
it. Its advances and offsets are in font units, scaled to pixels here.

```typescript
import type { Font } from "@sdxc/font";

import { toSVGPath } from "@sdxc/font";
import { shape } from "@sdxc/font/shaping";

export function shapedLineSVG(font: Font, text: string, size: number): string {
	let run = shape(font, text, { features: { liga: true, dlig: true } });
	let scale = size / font.unitsPerEm;
	let baseline = font.ascender * scale;
	let x = 0;
	let paths: string[] = [];
	for (let glyph of run.glyphs) {
		let left = (x + glyph.xOffset) * scale;
		let top = baseline - glyph.yOffset * scale;
		paths.push(`<path d="${toSVGPath(font.path(glyph.glyph, size, left, top))}"/>`);
		x += glyph.xAdvance;
	}
	let width = Math.ceil(run.advanceWidth * scale);
	let height = Math.ceil((font.ascender - font.descender) * scale);
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${paths.join("")}</svg>`;
}
```

## Pattern: Set Every Text Role From One Variable Font

A variable font ships every weight in one file. Fix it once per role with `instance`, by axis
values or by the name of one of its named instances, and keep each face for reuse.

```typescript
import type { Font } from "@sdxc/font";

import { axes, instance, namedInstances } from "@sdxc/font/variations";
import { isFailure } from "@sdxc/result";

/** One face per text role, each fixed at its own weight from the same variable font. */
export function weightedFaces(variable: Font, weights: Record<string, number>) {
	if (!axes(variable).some((axis) => axis.tag === "wght")) return null;
	let faces = new Map<string, Font>();
	for (let [role, wght] of Object.entries(weights)) {
		let face = instance(variable, { wght });
		if (isFailure(face)) return null;
		faces.set(role, face.data);
	}
	return faces;
}

export function namedFace(variable: Font, style: string): Font | null {
	let match = namedInstances(variable).find(({ name }) => name === style);
	if (!match) return null;
	let face = instance(variable, match.name);
	return isFailure(face) ? null : face.data;
}
```

## Pattern: Fall Back Across Fonts for Missing Characters

No one font covers every script. Walk the text, pick the first font that has a glyph for each
character, and group neighbours that share a font into runs to measure and draw. A collection
joins the chain as `parseFontCollection(bytes)`'s `fonts`.

```typescript
import type { Font } from "@sdxc/font";

interface Run {
	font: Font;
	text: string;
	width: number;
}

/** Splits `text` into runs, each set in the first font of `fonts` that draws its characters. */
export function fallbackRuns(fonts: Font[], text: string, size: number): Run[] {
	let runs: Run[] = [];
	for (let character of text) {
		let codePoint = character.codePointAt(0) ?? 0;
		let font = fonts.find((candidate) => candidate.hasGlyph(codePoint)) ?? fonts[0];
		if (!font) break;
		let last = runs.at(-1);
		if (last?.font === font) last.text += character;
		else runs.push({ font, text: character, width: 0 });
	}
	for (let run of runs) run.width = run.font.measure(run.text, size);
	return runs;
}
```

## Pattern: Offer a Font's Stylistic Sets by Name

Fonts name their stylistic sets ("Open digits", "Square quotes") in the `name` table. List the
sets a font offers, read each name in the reader's language, and pass the chosen tag to `shape`
as `features: { ss02: true }`.

```typescript
import type { Font } from "@sdxc/font";

import { availableFeatures, featureParams } from "@sdxc/font/shaping";

/** The font's stylistic sets with the names its designer gave them, for a settings menu. */
export function stylisticSets(font: Font, language = "en") {
	return availableFeatures(font, { script: "latn" })
		.filter((tag) => /^ss\d\d$/.test(tag))
		.map((tag) => {
			let params = featureParams(font, tag);
			let name = params?.kind === "stylistic-set" ? font.name(params.nameId, language) : null;
			return { tag, name: name ?? `Set ${Number(tag.slice(2))}` };
		});
}
```

## Performance

Times against [opentype.js](https://www.npmjs.com/package/opentype.js) and
[fontkit](https://www.npmjs.com/package/fontkit), the pure-JavaScript font libraries, on three
faces: Inter (format 12 `cmap`, GPOS class kerning), Open Sans (format 4 `cmap`, `kern` table) and
Source Sans Pro (CFF). The text is an invoice's: prose, digits and punctuation, and accented and
CJK characters.

- **glyph ids**: the glyph of each of about 5,600 code points.
- **measure lines**: the width of 170 short lines at 12 px with pair kerning and no ligatures.
  fontkit has no path lighter than `layout`, which shapes each line.
- **shape paragraph**: `shape` against fontkit's `layout`, with the font's default features.
- **open and measure a line**: open the font from its bytes, then measure one line.

`Font` reads tables only when they are first needed and remembers every glyph, advance and
kerning pair it has looked up. Keep one `Font` per face and reuse it.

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
