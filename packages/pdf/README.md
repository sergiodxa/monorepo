# @sdxc/pdf

PDF writer with an imperative API: pages, shapes, embedded TrueType text, images and links.

## Installation

```sh
npm add @sdxc/pdf
```

Fonts are read with [`@sdxc/font`](https://www.npmjs.com/package/@sdxc/font); images with
[`@sdxc/jpeg`](https://www.npmjs.com/package/@sdxc/jpeg),
[`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png) and
[`@sdxc/webp`](https://www.npmjs.com/package/@sdxc/webp) through
[`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image); failures are values from
[`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result). All of them install alongside.
Compression goes through `node:zlib` streams on Node and Bun and `CompressionStream` in Workers
and the browser, off the main thread where the runtime offers one.

## Usage

### Draw a page

```typescript
import { PDF } from "@sdxc/pdf";

let pdf = new PDF({ size: "a4", title: "Report" });
let page = pdf.page();
page.rect({ x: 40, y: 40, width: 515, height: 4, fill: "#1d4ed8" });
page.line({ from: [40, 60], to: [555, 60], width: 0.5, color: "#999999" });

return new Response(pdf.stream(), { headers: { "content-type": "application/pdf" } });
```

Lengths are points (1/72 inch), the origin is the page's top-left corner, y grows downward, and
colors are `#rrggbb`.

### Write text with an embedded font

```typescript
import { PDF } from "@sdxc/pdf";
import { isFailure } from "@sdxc/result";

let pdf = new PDF({ title: "Invoice", lang: "en" });
let font = pdf.font(fontBytes); // a .ttf file as a Uint8Array
if (isFailure(font)) return new Response(font.error.message, { status: 500 });

let page = pdf.page();
page.text("Invoice", { x: 40, y: 40, font: font.data, size: 24 });
page.text("$1,200.00", { x: 572, y: 40, font: font.data, size: 24, align: "right" });
```

`y` is the top of the line box. Text is kerned the way `@sdxc/font` measures it, copies and
searches as the original characters, and embeds only the glyphs the document draws.

### Wrap a paragraph with links

```typescript
let paragraph = pdf.paragraph(
	[
		{ text: "Read the " },
		{ text: "full report", href: "https://example.com/report", font: bold.data },
		{ text: " for the details behind every number on this page." },
	],
	{ width: 532, font: regular.data, size: 10, lineHeight: 1.4, align: "justify" },
);
let y = page.paragraph(paragraph, { x: 40, y: 88 }); // the y below its last line
```

Lines break at spaces and after hyphens. A paragraph knows its `height` and `lines` before it is
drawn.

### Embed an image

```typescript
let logo = await pdf.image(jpegPngOrWebPBytes);
if (isFailure(logo)) return new Response(logo.error.message, { status: 422 });
page.image(logo.data, { x: 40, y: 40, width: 120 }); // height keeps the aspect ratio
page.link({ x: 40, y: 40, width: 120, height: 40 }, "https://example.com");
```

## API

### `new PDF(options?: PDF.Options)`

A document. `size` is `"letter"` (default), `"legal"`, `"a4"`, `"a5"` or `[width, height]`;
`title`, `author`, `subject`, `keywords` and `lang` fill the document's metadata, and `createdAt`
sets its date. Without `createdAt` the file carries no date, and the same calls always write the
same bytes.

### `pdf.font(bytes: Uint8Array): Result<PDF.Font, PDFError>`

Registers a TrueType font. A font whose license forbids embedding fails with `restricted-font`;
one whose license forbids subsetting embeds whole. `font.measure(text, size)`,
`font.ascent(size)` and `font.descent(size)` answer in points.

### `pdf.image(source: PDF.ImageSource, options?: PDF.ImageReadOptions): Promise<Result<PDF.Image, PDFError>>`

Reads a JPEG, PNG or WebP file, or a `DecodedImage` from `@sdxc/image` to reuse pixels decoded
once; `image.width` and `image.height` are in pixels. The work happens here, in slices, so
`bytes()` only copies the result. A JPEG passes through unchanged and a PNG through PNG
predictors without decoding where its layout allows; other images are written without loss.

A lossy WebP is written as a JPEG at `options.quality` (default `90`), its alpha as a lossless
soft mask: PDF has no WebP filter, and a JPEG keeps already-lossy pixels close at a fraction of
the size and compression time of lossless samples. Pass the `DecodedImage` instead to keep every
pixel, or set `quality` on a `DecodedImage` to write it as a JPEG.

### `pdf.paragraph(runs: PDF.Run[], options: PDF.ParagraphOptions): PDF.Paragraph`

Wraps runs to `options.width`. Each run may set its own `font`, `size`, `color` and `href`, and
inherits the rest from `options`, which also takes `lineHeight` (a multiple of the font size,
default `1.2`) and `align` (`"left"`, `"center"`, `"right"` or `"justify"`).
`paragraph.split(height)` answers `[fits, rest]` in whole lines, `rest` being `null` when
everything fits.

### `pdf.page(options?: { size?: PDF.Size }): PDF.Page`

Appends a page. The package never adds a page on its own.

### `pdf.stream(): ReadableStream<Uint8Array>` and `pdf.bytes(): Promise<Uint8Array>`

The finished document. Writing yields to the event loop between pages whenever 8 ms of work
have passed, and `stream()` hands out each object as its own chunk.

### Page methods

| Method                                                                 | Draws                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------- |
| `text(text, { x, y, font, size, color?, align? })`                     | One line; `align` says whether `x` is its left, center or right |
| `paragraph(paragraph, { x, y })`                                       | A wrapped paragraph; returns the y below its last line          |
| `line({ from, to, width?, color? })`                                   | A straight stroke                                               |
| `rect({ x, y, width, height, fill?, stroke?, strokeWidth?, radius? })` | A rectangle, optionally rounded                                 |
| `image(image, { x, y, width, height? })`                               | An image                                                        |
| `link({ x, y, width, height }, href)`                                  | A clickable area over whatever is drawn there                   |

### `PDFError`

An `Error` with a `code`:

| Code                | When                                           |
| ------------------- | ---------------------------------------------- |
| `invalid-font`      | `@sdxc/font` cannot read the file              |
| `restricted-font`   | The font's license forbids embedding           |
| `invalid-image`     | A JPEG, PNG or WebP is corrupt or truncated    |
| `unsupported-image` | Any other bytes, or a variant PDF cannot embed |
| `invalid-option`    | `quality` is not a number from 1 to 100        |

## Pattern: Flow Paragraphs Across Pages

Layout runs in your loop, so yield from it too: with `createSlicer` from `@sdxc/image`, a long
document gives other requests a turn every few milliseconds rather than holding the thread for
all of its pages.

```typescript
import { createSlicer } from "@sdxc/image";
import { PDF } from "@sdxc/pdf";

let slicer = createSlicer("pdf", { budget: 4 });
let margin = 40;
let page = pdf.page();
let y = margin;
for (let paragraph of paragraphs) {
	let rest: PDF.Paragraph | null = paragraph;
	while (rest) {
		let [fits, overflow] = rest.split(page.height - margin - y);
		y = page.paragraph(fits, { x: margin, y }) + 8;
		if (overflow) {
			page = pdf.page();
			y = margin;
		}
		rest = overflow;
	}
	if (slicer.due(0)) await slicer.yield();
}
```

## Performance

Each library draws the same documents the way its own documentation shows: a text invoice
with a logo, wrapped descriptions and page breaks, and an A2 poster of large images. This
package's invoice lays out and draws row by row and yields to the event loop whenever 4 ms of
work have passed, and its poster reads every image at once; the others have no point to yield
at. PDFKit, pdf-lib and react-pdf cannot draw WebP.

<!-- bench:start -->

Median milliseconds per document / longest event-loop block during it, measured by a 1 ms interval, on Apple M5 (10 cores), 2026-12-14. Bold is the best in its row; "unsupported" means the library cannot draw that image. Run `bun run bench:images --only pdf` to refresh.

| Bun 1.4.2                        |           @sdxc/pdf | PDFKit 0.21.0 | pdf-lib 1.17.1 | react-pdf 4.9.2 |
| -------------------------------- | ------------------: | ------------: | -------------: | --------------: |
| invoice, 3 pages                 |   **2.7** / **2.7** |   12.5 / 12.5 |    74.9 / 66.1 |     26.9 / 26.9 |
| invoice, 10 pages                |   **5.9** / **5.8** |   26.9 / 26.9 |      240 / 225 |       128 / 128 |
| invoice, 30 pages                |  **16.5** / **8.3** |   85.6 / 85.6 |     1001 / 961 |       828 / 828 |
| poster, 4000×3000 JPEG           |   **0.6** / **0.6** |     4.0 / 4.0 |     15.1 / 9.7 |     45.6 / 45.6 |
| poster, 3000×2000 PNG with alpha |   **185** / **2.9** |     280 / 280 |      626 / 521 |       387 / 387 |
| poster, 2400×1029 lossy WebP     | **72.9** / **11.0** |   unsupported |    unsupported |     unsupported |
| poster, JPEG + PNG + WebP        |  **244** / **13.3** |   unsupported |    unsupported |     unsupported |

| Node v26.15.0                    |          @sdxc/pdf | PDFKit 0.21.0 | pdf-lib 1.17.1 | react-pdf 4.9.2 |
| -------------------------------- | -----------------: | ------------: | -------------: | --------------: |
| invoice, 3 pages                 |  **4.0** / **2.2** |   20.7 / 20.7 |    77.4 / 68.7 |     41.8 / 41.8 |
| invoice, 10 pages                |  **7.1** / **4.4** |   44.3 / 44.3 |      229 / 214 |       161 / 161 |
| invoice, 30 pages                | **16.5** / **7.6** |   98.4 / 98.4 |      640 / 613 |     1042 / 1042 |
| poster, 4000×3000 JPEG           |  **1.1** / **1.0** |     7.5 / 7.5 |    17.8 / 11.8 |     59.1 / 59.1 |
| poster, 3000×2000 PNG with alpha |  **331** / **2.8** |     412 / 412 |      788 / 650 |       555 / 555 |
| poster, 2400×1029 lossy WebP     | **91.6** / **9.3** |   unsupported |    unsupported |     unsupported |
| poster, JPEG + PNG + WebP        | **431** / **17.7** |   unsupported |    unsupported |     unsupported |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/pdf": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
