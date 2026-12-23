# @sdxc/pdf

PDF writer with an imperative API: pages, shapes, embedded TrueType text, images and links.

## Installation

```sh
npm add @sdxc/pdf
```

These install alongside it:

- [`@sdxc/font`](https://www.npmjs.com/package/@sdxc/font) reads the fonts.
- [`@sdxc/jpeg`](https://www.npmjs.com/package/@sdxc/jpeg),
  [`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png) and
  [`@sdxc/webp`](https://www.npmjs.com/package/@sdxc/webp) read the images, through
  [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image).
- [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) carries the failures.

It runs in Workers, Bun, Node and the browser. Compression uses `node:zlib` on Node and Bun and
`CompressionStream` elsewhere.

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

`y` is the top of the line box. Text is kerned, copies and searches as the original characters,
and embeds only the glyphs the document draws.

### Wrap a paragraph with links

```typescript
let paragraph = pdf.paragraph(
	[
		{ text: "Read the " },
		{ text: "full report", href: "https://example.com/report", font: bold },
		{ text: " for the details behind every number on this page." },
	],
	{ width: 532, font: regular, size: 10, lineHeight: 1.4, align: "justify" },
);
let y = page.paragraph(paragraph, { x: 40, y: 88 }); // the y below its last line
```

Lines break at spaces, after hyphens and at `"\n"`. A paragraph knows its `height` and `lines`
before it is drawn.

### Embed an image

```typescript
import { isFailure } from "@sdxc/result";

let logo = await pdf.image(jpegPngOrWebPBytes);
if (isFailure(logo)) return new Response(logo.error.message, { status: 422 });
page.image(logo.data, { x: 40, y: 40, width: 120 }); // height keeps the aspect ratio
page.link({ x: 40, y: 40, width: 120, height: 40 }, "https://example.com");
```

## API

### `new PDF(options?: PDF.Options)`

A document. Draw on it with explicit calls; it places nothing and adds no page on its own.

- `size`: `"letter"` (default), `"legal"`, `"a4"`, `"a5"` or `[width, height]` in points.
- `title`, `author`, `subject`, `keywords` (a `string[]`): the document's metadata.
- `lang`: a BCP 47 tag (`"en"`, `"es-AR"`) for screen readers.
- `createdAt`: the creation and modification date. Without it the file carries no date, and the
  same calls always write the same bytes.
- `thread`: where image work runs. Unset, an image of a quarter megapixel or more goes to the
  shared pool from `@sdxc/threads`; `false` keeps every image on the calling thread, in slices;
  `true` sends every image to the shared pool; a `Pool` sends it to that pool.

`thread` sits on the document because image work happens in two places: `pdf.image()`, and
`bytes()` or `stream()` when a `maxDpi` downscale runs. Cloudflare Workers have no threads, so
they run every image inline. The file holds the same bytes wherever the work ran.

### `pdf.font(bytes: Uint8Array): Result<PDF.Font, PDFError>`

Registers a TrueType font, written into the file only when a page draws with it. A font whose
license forbids embedding fails with `restricted-font`; one that forbids subsetting embeds whole.

### `pdf.image(source: PDF.ImageSource, options?: PDF.ImageReadOptions): Promise<Result<PDF.Image, PDFError>>`

Reads a JPEG, PNG or WebP file, or a `DecodedImage` from `@sdxc/image`. The work happens here,
on a thread for a large image and in slices otherwise, and the image is written once however
many pages draw it.

- A JPEG passes through unchanged.
- A PNG passes through its predictors without decoding where its layout allows.
- A lossy WebP is written as a JPEG at `quality` (default `90`), its alpha as a lossless mask.
- A `DecodedImage` is written without loss, or as a JPEG when `quality` is set.

A file is decoded, split and compressed on one thread, so its pixels never return to the
calling thread. A `DecodedImage` decodes wherever its codec chose, then its pixels are copied
to the thread.

- `quality`: 1 to 100; anything else fails with `invalid-option`.
- `maxDpi`: the most pixels per inch the file keeps at the largest box a page draws the image
  in. A denser image is scaled down with Lanczos-3 when the document is written.
- `signal`: stops the work; the result fails with `aborted`.

`maxDpi` suits images that arrive larger than the page shows them, such as uploads or camera
photos: 300 for print, 150 for the screen. A scaled JPEG or lossy WebP is written again as a
JPEG at `quality`. A downscale that fails keeps the full image, so writing never fails.

### `pdf.paragraph(runs: PDF.Run[], options: PDF.ParagraphOptions): PDF.Paragraph`

Wraps runs of text to a width without drawing them, so the caller can read the height and split
at a page break.

- `options.width`, `font` and `size` (points): the wrapping width and the style runs inherit.
- `options.lineHeight`: a multiple of each run's font size (default `1.2`).
- `options.color`: default `"#000000"`.
- `options.align`: `"left"` (default), `"center"`, `"right"` or `"justify"`. A justified
  paragraph leaves its last line, and lines ending in `"\n"`, at the left.
- Each run is `{ text, font?, size?, color?, href? }`; an `href` links every line fragment the
  run occupies.

### `pdf.page(options?: PDF.PageOptions): PDF.Page`

Appends a page, `options.size` overriding the document's.

### `pdf.stream(): ReadableStream<Uint8Array<ArrayBuffer>>`

The finished document for a `Response` body, each object a chunk of its own. Writing yields to
the event loop between pages whenever 8 ms of work have passed.

### `pdf.bytes(): Promise<Uint8Array<ArrayBuffer>>`

The finished document's bytes, reflecting every page as drawn when it is called.

### `PDF.Page`

A page from `pdf.page()`, with `width` and `height` in points. What is drawn later paints over
what was drawn before.

| Method                                                                 | Draws                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------- |
| `text(text, { x, y, font, size, color?, align? })`                     | One line; `align` says whether `x` is its left, center or right |
| `paragraph(paragraph, { x, y })`                                       | A wrapped paragraph; returns the y below its last line          |
| `line({ from, to, width?, color? })`                                   | A straight stroke, 1 point wide by default                      |
| `rect({ x, y, width, height, fill?, stroke?, strokeWidth?, radius? })` | A rectangle; `radius` rounds the corners                        |
| `image(image, { x, y, width, height? })`                               | An image; without `height` it keeps the aspect ratio            |
| `link({ x, y, width, height }, href)`                                  | A clickable area over whatever is drawn there                   |

`text` draws one line and ignores line breaks. A `rect` with neither `fill` nor `stroke` draws
nothing.

### `PDF.Paragraph`

A laid-out paragraph with `width`, `lines` and `height` (the sum of the line heights).

`paragraph.split(height: number): [PDF.Paragraph, PDF.Paragraph | null]` splits after the last
whole line that fits, `null` when everything fits. When not even the first line fits, the first
half is empty and the rest is the whole paragraph.

Each line has `y` (from the paragraph's top), `baseline`, `height`, `width` (before alignment)
and `fragments`: text in one style, with its `x`, `width` and `href`.

### `PDF.Font`

A font from `pdf.font()`, which measures text with the metrics it draws with.

- `font.measure(text, size)`: the kerned width of one line, in points.
- `font.ascent(size)` / `font.descent(size)`: above and below the baseline, in points.
- `font.font`: the parsed font from `@sdxc/font`, for measuring beyond these.
- `font.glyph(codePoint)`, `font.advance(glyph)`, `font.span(text)`: glyph ids and widths in
  font units, cached per font.

`resource`, `encode()` and `write()` serve the document's own writer.

### `PDF.Image`

An image from `pdf.image()`, with `width` and `height` in pixels as read; a `maxDpi` downscale
changes only what the file stores. `resource`, `samples()` and `write()` serve the document's own
writer.

### `PDFError`

An `Error` with a `code`, and the font or image reader's own error as `cause`. Drawing never
fails, so this is the only error the package produces.

| Code                | When                                                |
| ------------------- | --------------------------------------------------- |
| `invalid-font`      | `@sdxc/font` cannot read the file                   |
| `restricted-font`   | The font's license forbids embedding                |
| `invalid-image`     | A JPEG, PNG or WebP is corrupt or truncated         |
| `unsupported-image` | Any other bytes, or a variant PDF cannot embed      |
| `invalid-option`    | `quality` is not 1 to 100, or `maxDpi` not positive |
| `aborted`           | The `signal` fired, or the pool closed mid-image    |

### Types

The `PDF` namespace names every value the methods take and return:

- `PDF.Options`, `PDF.PageOptions`, `PDF.Size`: the document and its pages.
- `PDF.ImageSource` (`Uint8Array` or `DecodedImage`), `PDF.ImageReadOptions` (`{ quality?, maxDpi?, signal? }`).
- `PDF.Run`, `PDF.ParagraphOptions`: what `pdf.paragraph()` takes.
- `PDF.TextOptions`, `PDF.LineOptions`, `PDF.RectOptions`, `PDF.ImageOptions`, `PDF.LinkBox`:
  what the page methods take.
- `PDF.Color`: `#rrggbb`, or the short `#rgb`.
- `PDF.Font`, `PDF.Image`, `PDF.Page`, `PDF.Paragraph`: the objects above.
- `PDFError.Code`: the codes above.

## Pattern: A Multi-Page Invoice

An invoice is mostly text: a header, a table whose rows run onto as many pages as they need, and
a total. Each row is a paragraph, so a long description wraps and moves whole to the next page.

```typescript
import { createSlicer } from "@sdxc/image";
import { PDF } from "@sdxc/pdf";
import { isFailure, success } from "@sdxc/result";

interface Item {
	description: string;
	quantity: number;
	price: number;
}

let MARGIN = 40;

export async function invoice(items: Item[], regular: Uint8Array, bold: Uint8Array) {
	let pdf = new PDF({ size: "a4", title: "Invoice 2026-041", lang: "en" });
	let regularFont = pdf.font(regular);
	if (isFailure(regularFont)) return regularFont;
	let boldFont = pdf.font(bold);
	if (isFailure(boldFont)) return boldFont;
	let body = regularFont.data;
	let heading = boldFont.data;
	let money = new Intl.NumberFormat("en", { style: "currency", currency: "USD" });

	let page = pdf.page();
	let right = page.width - MARGIN;
	let y = MARGIN;

	function tableHeader() {
		page.text("Description", { x: MARGIN, y, font: heading, size: 10 });
		page.text("Amount", { x: right, y, font: heading, size: 10, align: "right" });
		y += 18;
		page.line({ from: [MARGIN, y], to: [right, y], width: 0.5, color: "#999" });
		y += 8;
	}

	page.text("Invoice", { x: MARGIN, y, font: heading, size: 24 });
	y += 48;
	tableHeader();

	let slicer = createSlicer("pdf", { budget: 4 });
	let total = 0;
	for (let item of items) {
		let amount = item.quantity * item.price;
		total += amount;
		let text = `${item.quantity} × ${item.description}`;
		let row = pdf.paragraph([{ text }], { width: right - MARGIN - 100, font: body, size: 10 });
		if (y + row.height > page.height - MARGIN) {
			page = pdf.page();
			y = MARGIN;
			tableHeader();
		}
		page.text(money.format(amount), { x: right, y, font: body, size: 10, align: "right" });
		y = page.paragraph(row, { x: MARGIN, y }) + 6;
		if (slicer.due(0)) await slicer.yield();
	}

	y += 12;
	let label = `Total ${money.format(total)}`;
	page.text(label, { x: right, y, font: heading, size: 14, align: "right" });
	return success(await pdf.bytes());
}
```

`createSlicer` from `@sdxc/image` gives other requests a turn while a long invoice lays out.

## Pattern: Headers and Footers With Page Numbers

Pages keep everything drawn on them until the file is written, so draw the footers last, once
the page count is known.

```typescript
import { PDF } from "@sdxc/pdf";

export function numberPages(pages: PDF.Page[], font: PDF.Font, title: string) {
	for (let [index, page] of pages.entries()) {
		let bottom = page.height - 30;
		page.text(title, { x: 40, y: 20, font, size: 8, color: "#666" });
		page.line({ from: [40, bottom - 6], to: [page.width - 40, bottom - 6], color: "#ccc" });
		let label = `Page ${index + 1} of ${pages.length}`;
		page.text(label, { x: page.width - 40, y: bottom, font, size: 8, align: "right" });
	}
}
```

Keep each page `pdf.page()` returns in an array, and call this before `pdf.stream()`.

## Pattern: Paragraphs Across Pages With Mixed Fonts

`split` breaks a paragraph at whole lines, so long text flows across pages without a line cut in
half. Runs mix fonts, sizes, colors and links inside one paragraph.

```typescript
import { PDF } from "@sdxc/pdf";

export function article(pdf: PDF, regular: PDF.Font, bold: PDF.Font, sections: string[]) {
	let margin = 50;
	let page = pdf.page();
	let y = margin;
	for (let [index, section] of sections.entries()) {
		let rest: PDF.Paragraph | null = pdf.paragraph(
			[
				{ text: `${index + 1}. `, font: bold, color: "#1d4ed8" },
				{ text: section },
				{ text: "\nSource", href: `https://example.com/sources/${index + 1}`, size: 8 },
			],
			{
				width: page.width - margin * 2,
				font: regular,
				size: 11,
				lineHeight: 1.5,
				align: "justify",
			},
		);
		while (rest) {
			let [fits, overflow] = rest.split(page.height - margin - y);
			y = page.paragraph(fits, { x: margin, y }) + 12;
			if (overflow) {
				page = pdf.page();
				y = margin;
			}
			rest = overflow;
		}
	}
}
```

## Pattern: A Poster of Large Photos

Image reading is the slow part of a poster, so read every image at once. Large images go to the
thread pool side by side, and the event loop stays free. A JPEG is copied into the file without
decoding.

```typescript
import { PDF } from "@sdxc/pdf";
import { isFailure, success } from "@sdxc/result";

let A2: PDF.Size = [1190.55, 1683.78];

export async function poster(photos: Uint8Array[]) {
	let pdf = new PDF({ size: A2, title: "Exhibition" });
	let page = pdf.page();
	let read = await Promise.all(photos.map((bytes) => pdf.image(bytes)));
	let width = (page.width - 60) / 2;
	let y = 20;
	for (let [index, image] of read.entries()) {
		if (isFailure(image)) return image;
		let height = (width * image.data.height) / image.data.width;
		let x = index % 2 === 0 ? 20 : 40 + width;
		page.image(image.data, { x, y, width, height });
		if (index % 2 === 1) y += height + 20;
	}
	return success(pdf.stream());
}
```

## Pattern: Print Uploads at 300 dpi

Uploaded photos are often far denser than a page shows them. With `maxDpi`, each image keeps
only the pixels its largest box needs, measured when the file is written, so a layout can draw
it at any size and the file stays small.

```typescript
import { PDF } from "@sdxc/pdf";
import { isFailure, success } from "@sdxc/result";

export async function catalog(products: Array<{ name: string; photo: Uint8Array }>) {
	let pdf = new PDF({ size: "a4", title: "Catalog" });
	for (let product of products) {
		let photo = await pdf.image(product.photo, { maxDpi: 300, quality: 88 });
		if (isFailure(photo)) return photo;
		let page = pdf.page();
		page.image(photo.data, { x: 40, y: 40, width: 360 }); // 5 inches: at most 1500 px across
	}
	return success(await pdf.bytes());
}
```

## Pattern: Downscale Photos Before Embedding

A 24-megapixel photo printed 8 cm wide wastes megabytes. Resize the decode with
`@sdxc/image/resize` and embed it as a JPEG; unlike `maxDpi`, the PDF never holds the
full-size pixels, which suits a sheet of many large photos.

```typescript
import { resize } from "@sdxc/image/resize";
import { decode } from "@sdxc/jpeg/decode";
import { PDF } from "@sdxc/pdf";
import { isFailure, success } from "@sdxc/result";

export async function thumbnailSheet(pdf: PDF, photos: Blob[]) {
	let page = pdf.page({ size: "a4" });
	for (let [index, photo] of photos.entries()) {
		let small = resize(decode(photo), { width: 600 }); // 300 dpi at 2 inches
		let image = await pdf.image(small, { quality: 85 });
		if (isFailure(image)) return image;
		let x = 40 + (index % 3) * 180;
		let y = 40 + Math.floor(index / 3) * 180;
		page.image(image.data, { x, y, width: 144 });
	}
	return success(page);
}
```

## Pattern: Reuse One Decode for the PDF and a Preview

`pdf.image` takes a `DecodedImage` as well as a file, so pixels decoded once feed both the PDF
and a WebP preview. PNG and WebP files work the same way as bytes.

```typescript
import { Images } from "@sdxc/image";
import { PDF } from "@sdxc/pdf";
import { png } from "@sdxc/png";
import { isFailure, success } from "@sdxc/result";
import { webp } from "@sdxc/webp";
import { encode } from "@sdxc/webp/encode";

let images = new Images([png, webp]);

export async function diagramWithPreview(file: Uint8Array) {
	let decoding = images.decode(file);
	let pdf = new PDF({ title: "Diagram" });
	let image = await pdf.image(decoding); // lossless
	if (isFailure(image)) return image;
	pdf.page().image(image.data, { x: 40, y: 40, width: 532 });
	let preview = await encode(decoding, { quality: 80 }).blob();
	if (isFailure(preview)) return preview;
	return success({ pdf: await pdf.bytes(), preview: preview.data });
}
```

## Pattern: Stream the PDF as a Response

`stream()` hands the file out object by object, so a large document starts downloading without
being joined into one buffer.

```typescript
import { PDF } from "@sdxc/pdf";

export function download(pdf: PDF, filename: string): Response {
	return new Response(pdf.stream(), {
		headers: {
			"content-type": "application/pdf",
			"content-disposition": `attachment; filename="${filename}"`,
		},
	});
}
```

Use `inline` instead of `attachment` to open it in the browser's viewer.

## Performance

PDFKit, pdf-lib and react-pdf each draw the same documents the way their own documentation
shows:

- A text invoice of 3, 10 and 30 pages, with a logo, wrapped descriptions and page breaks.
- An A2 poster of a large JPEG, a PNG with alpha and a lossy WebP. A call draws the JPEG poster ten
  times, letting the event loop turn between two, so its block and size are one poster's.

This package yields to the event loop every 4 ms while laying out the invoice; the others have no
point to yield at. PDFKit, pdf-lib and react-pdf cannot draw WebP.

<!-- bench:start -->

Median milliseconds per call / the longest event-loop block during it, watched by a 1 ms interval (median over calls); lower is better. A dash marks a library that cannot do the case. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.5.0 and Node 26.15.1 on 2026-12-23, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.5.0                        |    @sdxc/pdf | PDFKit 0.21.0 | pdf-lib 1.17.1 | react-pdf 4.9.2 |
| -------------------------------- | -----------: | ------------: | -------------: | --------------: |
| invoice, 3 pages                 |    2.6 / 1.7 |     9.7 / 9.7 |    65.3 / 56.9 |     23.7 / 23.7 |
| invoice, 10 pages                |    5.2 / 3.5 |   20.6 / 20.6 |  207.7 / 190.7 |   119.4 / 119.4 |
| invoice, 30 pages                |   13.2 / 7.8 |   52.7 / 52.7 |  570.9 / 545.7 |   690.6 / 690.6 |
| poster, 4000×3000 JPEG ×10       |    4.5 / 1.1 |    32.9 / 4.3 |    129.5 / 8.4 |    447.1 / 46.8 |
| poster, 3000×2000 PNG with alpha |   74.0 / 1.6 |   77.4 / 77.4 |  653.6 / 539.2 |   208.6 / 208.6 |
| poster, 2400×1029 lossy WebP     |  73.6 / 10.8 |             – |              – |               – |
| poster, JPEG + PNG + WebP        | 138.8 / 11.1 |             – |              – |               – |

| Node 26.15.1                     |    @sdxc/pdf | PDFKit 0.21.0 | pdf-lib 1.17.1 | react-pdf 4.9.2 |
| -------------------------------- | -----------: | ------------: | -------------: | --------------: |
| invoice, 3 pages                 |    4.0 / 2.0 |   19.9 / 19.9 |    74.0 / 65.2 |     39.2 / 39.2 |
| invoice, 10 pages                |    8.5 / 4.8 |   39.0 / 39.0 |  213.5 / 198.9 |   168.9 / 168.9 |
| invoice, 30 pages                |   16.5 / 7.0 |   97.1 / 97.1 |  620.0 / 592.8 |   926.8 / 926.8 |
| poster, 4000×3000 JPEG ×10       |    9.0 / 1.6 |    74.8 / 8.0 |   182.0 / 15.4 |    587.2 / 61.2 |
| poster, 3000×2000 PNG with alpha |  306.6 / 2.2 | 381.6 / 381.6 |  775.5 / 616.2 |   552.3 / 552.3 |
| poster, 2400×1029 lossy WebP     |   84.2 / 6.3 |             – |              – |               – |
| poster, JPEG + PNG + WebP        | 382.2 / 10.1 |             – |              – |               – |

| File size                        | @sdxc/pdf | PDFKit 0.21.0 | pdf-lib 1.17.1 | react-pdf 4.9.2 |
| -------------------------------- | --------: | ------------: | -------------: | --------------: |
| invoice, 3 pages                 |     68 KB |        258 KB |          92 KB |           93 KB |
| invoice, 10 pages                |     89 KB |        733 KB |         129 KB |          128 KB |
| invoice, 30 pages                |    149 KB |       2.15 MB |         231 KB |          222 KB |
| poster, 4000×3000 JPEG ×10       |   3.42 MB |       3.42 MB |        3.42 MB |         3.42 MB |
| poster, 3000×2000 PNG with alpha |   9.51 MB |      16.83 MB |       16.26 MB |        16.83 MB |
| poster, 2400×1029 lossy WebP     |    726 KB |               |                |                 |
| poster, JPEG + PNG + WebP        |  13.62 MB |               |                |                 |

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
