# @sdxc/raster

2D canvas for Workers: antialiased paths, gradients, masks and text, out to RGBA pixels for any image codec.

## Installation

```sh
npm add @sdxc/raster
```

The canvas is TypeScript over typed arrays, with no WebAssembly, so it runs in Workers, Bun, Node
and the browser. Two companions complete it:

- [`@sdxc/font`](https://www.npmjs.com/package/@sdxc/font), which installs alongside, supplies
  the fonts text is set in.
- `render()` resolves to an [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image) `Image`, which
  [`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png),
  [`@sdxc/jpeg`](https://www.npmjs.com/package/@sdxc/jpeg) or
  [`@sdxc/webp`](https://www.npmjs.com/package/@sdxc/webp) encodes, whichever you install.

## Usage

### Draw shapes and encode them

```typescript
import { encode } from "@sdxc/png/encode";
import { Canvas, color, Path } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

let canvas = new Canvas(1200, 630);
canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"));
canvas.fillPath(Path.roundedRect(100, 100, 400, 200, 24), color("oklch(0.52 0.17 275)"));

let image = await canvas.render();
if (isFailure(image)) return new Response(image.error.message, { status: 500 });
return new Response(encode(image.data).stream(), { headers: { "content-type": "image/png" } });
```

Drawing calls record what to draw and return at once. `render()` draws the recording into
pixels and can be called again after more drawing.

### Render off the request thread

A full card is 10–30 ms of drawing. On Node, Bun and browsers, `render()` sends a recording that
large to a worker thread from [`@sdxc/threads`](https://www.npmjs.com/package/@sdxc/threads), so
the calling thread stays free for other requests. A small one is drawn where it is called.

```typescript
import { Pool } from "@sdxc/threads";

await canvas.render({ thread: false }); // always here, yielding between drawing calls
await canvas.render({ thread: true }); // always on the shared pool
await canvas.render({ thread: new Pool({ size: 2 }), signal: request.signal });
```

Cloudflare Workers have no threads, so there every render is drawn in place, yielding to other
requests between drawing calls. A bundle must split dynamic imports into chunks (`bun build
--splitting`, Vite) for a thread to load the renderer; a single-file bundle draws in place.

### Gradients and masks

```typescript
import { Canvas, color, radialGradient, TRANSPARENT } from "@sdxc/raster";

let canvas = new Canvas(1200, 630);
let glow = radialGradient({
	center: [1020, 0],
	radius: [720, 440],
	stops: [
		[0, color("#6366f140")],
		[0.7, TRANSPARENT],
	],
});
canvas.fillRect(0, 0, 1200, 630, glow);

/* Everything drawn inside fades out from the centre. */
canvas.mask(
	radialGradient({
		center: [600, 315],
		radius: 700,
		stops: [
			[0, color("#fff")],
			[0.75, TRANSPARENT],
		],
	}),
	() => {
		for (let x = 0; x < 1200; x += 48) canvas.fillRect(x, 0, 1, 630, color("#2b2d38"));
	},
);
```

### Fit text to a box

```typescript
import { parseFont } from "@sdxc/font";
import { Canvas, color } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

let font = parseFont(await (await fetch(fontUrl)).arrayBuffer());
if (isFailure(font)) throw font.error;

let canvas = new Canvas(1200, 630);
let metrics = canvas.text("A title that may need two lines", {
	font: font.data,
	size: 76,
	minSize: 52,
	maxLines: 2,
	maxWidth: 880,
	tracking: -3,
	x: 600,
	y: 280,
	align: "center",
	paint: color("#f4f4f6"),
});
metrics.height; // where the next block starts
```

The text wraps at spaces, shrinks in 2 px steps down to `minSize` until it fits `maxLines`, and
ends with `…` when it still does not.

### Draw an image into a shape

```typescript
import { Canvas, imagePattern, Path } from "@sdxc/raster";

let canvas = new Canvas(1200, 630);
let photo = { width: 420, height: 280, data: pixels }; // an @sdxc/image Image
canvas.fillPath(
	Path.roundedRect(60, 60, 420, 280, 20),
	imagePattern({ image: photo, transform: [1, 0, 0, 1, 60, 60] }), // its corner at (60, 60)
);
```

## API

### `Canvas`

A fixed-size image to draw on. Every method records onto the innermost open layer, so any group
of calls can be wrapped in `layer()` or `mask()` without changing them. Pixels are premultiplied
floats blended source-over in sRGB, as browsers composite, and become bytes only on output.

#### `new Canvas(width: number, height: number)`

A fully transparent canvas; paint a background first for an opaque image. Sizes are floored, with
a minimum of 1. `width` and `height` are readable afterwards.

#### `canvas.fillRect(x: number, y: number, width: number, height: number, paint: Raster.Paint): void`

Fills an axis-aligned rectangle. Fractional edges cover their pixels partially, so a 1 px line
placed between two pixels renders as two half-strength ones, as in a browser.

#### `canvas.fillPath(path: Path, paint: Raster.Paint, options?: Raster.FillOptions): void`

Fills a path with exact-area antialiasing; `options.rule` is `"nonzero"` (default) or
`"evenodd"` for overlapping contours. The path is copied, so changing it afterwards leaves this
fill as recorded.

#### `canvas.layer(options: Raster.LayerOptions, draw: () => void): void`

Runs `draw` offscreen and composites the result once at `options.opacity` (0–1, default 1), so
shapes that overlap inside the layer fade as one image instead of showing through each other.

#### `canvas.mask(paint: Raster.Paint, draw: () => void): void`

Runs `draw` offscreen and composites each pixel scaled by the paint's alpha there; a radial
gradient to transparent fades the group out from its centre.

#### `canvas.text(content: string, options: Raster.TextOptions): Raster.TextMetrics`

Lays out text and records its fill, wrapping at spaces to `maxWidth`, shrinking toward `minSize`
and then truncating with `…` to stay within `maxLines`. Each line fills as one path, so
overlapping glyphs never double their ink. Returns the fitted size, lines and extent at once,
for placing what follows.

#### `canvas.measureText(content: string, options: Raster.TextOptions): Raster.TextMetrics`

The metrics `text` would return for the same options, without drawing; `paint` is ignored.

#### `canvas.render(options?: Raster.RenderOptions): Promise<Result<Image, ImageError>>`

Draws everything recorded so far into straight RGBA bytes, the `ImageData` layout every
`@sdxc/image` codec encodes, in an ordinary `ArrayBuffer` of its own. Layers still open are left
out.

- `options.thread`: unset, a render estimated at about 2 ms or more runs on the shared pool and a
  smaller one here; `false` keeps it here, `true` uses the shared pool, a `Pool` uses that pool.
- `options.signal`: stops the render, queued, running on a thread or drawing here.

A failure is an `ImageError` with code `"aborted"` when the signal fired or the pool closed, or
`"corrupt"` when the thread rendering it crashed.

### `Path`

Outlines to fill. An open contour fills as if closed, so `close()` is optional.

- `new Path()`: an empty path.
- `moveTo(x, y)`, `lineTo(x, y)`, `quadTo(cx, cy, x, y)`, `cubicTo(c1x, c1y, c2x, c2y, x, y)`
  and `close()`: build contours, each returning the path for chaining. `moveTo` closes the
  contour before it.
- `segments`: the flattened edges, four numbers per segment, for a caller that rasterizes
  elsewhere.

#### `Path.rect(x: number, y: number, width: number, height: number): Path`

A rectangle as one clockwise contour.

#### `Path.roundedRect(x: number, y: number, width: number, height: number, radius: number): Path`

A rectangle with quarter-circle corners. The radius is capped at half the shorter side, so a
large radius gives a pill, and a square with radius half its side gives a circle.

#### `Path.from(commands: Iterable<Font.Command>, into?: Path): Path`

Adopts an outline as `@sdxc/font`'s `font.path()` returns it; pass `into` to append many glyphs
to one path and fill them in one call.

#### `Path.fromSVG(d: string, options?: Raster.PathDataOptions): Path`

Parses an SVG `d` attribute, arcs included, and throws a `RangeError` naming the position on
malformed data. `options.transform` is an SVG `matrix(a b c d e f)` applied to every point:

```typescript
/* A logo drawn in a 1024 viewBox, scaled to 64 px and placed at (40, 40). */
canvas.fillPath(Path.fromSVG(d, { transform: [1 / 16, 0, 0, 1 / 16, 40, 40] }), color("#fff"));
```

### `color(input: string): Raster.Color`

Parses `#rgb[a]`, `#rrggbb[aa]`, `rgb()`/`rgba()` and `oklch()`, comma or space separated with an
optional `/ alpha`, into straight-alpha sRGB, clipping out-of-gamut oklch. Throws a `RangeError`
naming the value on anything else, since colours are written by hand.

### `withAlpha(color: Raster.Color, opacity: number): Raster.Color`

The same colour with its alpha multiplied by `opacity`, for a translucent variant of a token.

### `TRANSPARENT: Raster.Color`

Fully transparent black, the end stop of a gradient that fades out.

### `linearGradient(options: { from, to, stops }): Raster.LinearGradient`

A gradient along the line from `from` to `to`, both `[x, y]`. Stops are `[offset, color]` pairs,
interpolated in premultiplied sRGB and padded with the end colours past both ends.

### `radialGradient(options: { center, radius, stops }): Raster.RadialGradient`

A gradient outward from `center`, reaching offset 1 at `radius`; a `[rx, ry]` radius makes it
elliptical, as CSS `radial-gradient(rx ry at x y)` does.

### `imagePattern(options: { image, transform?, sampling? }): Raster.ImagePattern`

A paint from an `@sdxc/image` `Image`, as any codec's `decode(bytes).image()` resolves to it,
placed on the canvas by a `matrix(a b c d e f)` transform (default identity).

- Drawn at its size or larger, the image is sampled bilinearly.
- Drawn smaller, such as a 1200 px photo in a 420 px slot, each canvas pixel averages the area it
  covers, so fine detail turns into its average tone instead of moiré.
- `sampling: "nearest"` takes whole image pixels at any size, which keeps enlarged pixel art sharp.
- Edges clamp, so a slightly larger shape shows no seam.

The canvas reads an image's pixels when it renders, once per `Image` object however many fills
use it, so keep the pixels unchanged until the render settles. A render on a thread copies them
there and leaves yours as they are.

### Types

All in the `Raster` namespace:

- `Raster.Color`: `{ r, g, b, a }`, straight-alpha sRGB, every channel 0–1
- `Raster.Point`: `[x, y]` in canvas pixels, y down
- `Raster.Matrix`: `[a, b, c, d, e, f]` in SVG `matrix()` order, mapping `(x, y)` to
  `(a·x + c·y + e, b·x + d·y + f)`
- `Raster.Stop`: `[offset, color]`, the offset 0–1
- `Raster.LinearGradient`, `Raster.RadialGradient` and `Raster.ImagePattern`: the paints the
  functions above build, told apart by `kind`
- `Raster.Paint`: a `Color` or any of those three
- `Raster.FillOptions`: `{ rule?: "nonzero" | "evenodd" }`
- `Raster.LayerOptions`: `{ opacity?: number }`
- `Raster.PathDataOptions`: `{ transform?: Matrix }`
- `Raster.RenderOptions`: `{ signal?: AbortSignal; thread?: boolean | Pool }`
- `Raster.TextMetrics`: `{ size, lines, width, height }`: the size after fitting, the lines as
  wrapped, the widest line and line count times line height, in pixels

#### `Raster.TextOptions`

- `font`: a `Font` from `@sdxc/font`
- `size`: pixels per em before any shrinking
- `x`: the anchor `align` positions each line against
- `y`: the first line's baseline
- `align`: `"start"` (default), `"center"` or `"end"`
- `tracking`: extra pixels after every glyph at `size`, scaled down with the text when it shrinks
- `lineHeight`: baseline distance as a multiple of the fitted size, default `1.15`
- `maxWidth`: wraps at spaces to this width; without it the text stays on one line
- `maxLines`: shrinks, then truncates with an ellipsis, to stay within this many lines
- `minSize`: the smallest size shrinking may reach, default `size`
- `kerning`: applies the font's pair kerning, default `true`
- `paint`: what `text` fills with; without it `text` only measures

## Pattern: A Social Card From Fetched Images

A link-preview card for an article: a cover photo and an avatar fetched and decoded whatever
their format, resized to their slots, then a title and byline in a fetched font. A photo fills
the card, so it encodes as JPEG.

```typescript
import type { Image } from "@sdxc/image";

import { parseFont } from "@sdxc/font";
import { Images } from "@sdxc/image";
import { resize } from "@sdxc/image/resize";
import { jpeg } from "@sdxc/jpeg";
import { encode } from "@sdxc/jpeg/encode";
import { png } from "@sdxc/png";
import { Canvas, color, imagePattern, linearGradient, Path, withAlpha } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";
import { webp } from "@sdxc/webp";

let images = new Images([png, jpeg, webp]);

/** Decodes a remote image of any registered format and scales it to cover `width` × `height`. */
async function fetchImage(url: string, width: number, height: number): Promise<Image | null> {
	let response = await fetch(url);
	if (!response.ok || !response.body) return null;
	let image = await resize(images.decode(response.body), { width, height }).image();
	return isFailure(image) ? null : image.data;
}

export async function socialCard(post: {
	title: string;
	author: string;
	coverUrl: string;
	avatarUrl: string;
	fontUrl: string;
}): Promise<Response> {
	let [cover, avatar, fontBytes] = await Promise.all([
		fetchImage(post.coverUrl, 1200, 630),
		fetchImage(post.avatarUrl, 96, 96),
		fetch(post.fontUrl).then((response) => response.arrayBuffer()),
	]);
	let font = parseFont(fontBytes);
	if (isFailure(font)) return new Response(font.error.message, { status: 500 });

	let canvas = new Canvas(1200, 630);
	let ink = color("#0b0c10");
	canvas.fillRect(0, 0, 1200, 630, ink);
	if (cover) canvas.fillRect(0, 0, 1200, 630, imagePattern({ image: cover }));
	canvas.fillRect(
		0,
		0,
		1200,
		630,
		linearGradient({
			from: [0, 120],
			to: [0, 630],
			stops: [
				[0, withAlpha(ink, 0)],
				[1, withAlpha(ink, 0.9)],
			],
		}),
	);

	let title = canvas.text(post.title, {
		font: font.data,
		size: 72,
		minSize: 48,
		maxLines: 3,
		maxWidth: 1040,
		x: 80,
		y: 220,
		tracking: -2,
		paint: color("#f4f4f6"),
	});

	let top = 220 + title.height; // the title's lines, then the byline
	if (avatar) {
		canvas.fillPath(
			Path.roundedRect(80, top, 96, 96, 48),
			imagePattern({ image: avatar, transform: [1, 0, 0, 1, 80, top] }),
		);
	}
	canvas.text(post.author, {
		font: font.data,
		size: 32,
		x: 200,
		y: top + 60,
		paint: color("#c8c9d1"),
	});

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	let card = encode(image.data, { quality: 86, subsampling: "4:4:4" });
	return new Response(card.stream(), {
		headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" },
	});
}
```

## Pattern: Stack Text Blocks

`measureText` answers the size and height a block will take before drawing it, so a layout can
choose a position from the blocks above it, or center a group vertically.

```typescript
import type { Font } from "@sdxc/font";
import type { Raster } from "@sdxc/raster";

import { Canvas, color } from "@sdxc/raster";

function drawCentered(canvas: Canvas, font: Font, title: string, subtitle: string) {
	let gap = 24;
	let heading: Raster.TextOptions = {
		font,
		size: 64,
		minSize: 40,
		maxLines: 2,
		maxWidth: 960,
		x: canvas.width / 2,
		y: 0,
		align: "center",
	};
	let byline: Raster.TextOptions = { ...heading, size: 28, minSize: 28, maxWidth: 840 };

	let headingBox = canvas.measureText(title, heading);
	let bylineBox = canvas.measureText(subtitle, byline);
	let top = (canvas.height - (headingBox.height + gap + bylineBox.height)) / 2;

	canvas.text(title, { ...heading, y: top + headingBox.size, paint: color("#fff") });
	canvas.text(subtitle, {
		...byline,
		y: top + headingBox.height + gap + bylineBox.size,
		paint: color("#a1a1aa"),
	});
}
```

## Pattern: Fill Glyphs Yourself

`canvas.text` covers wrapped, aligned runs. For a single glyph or a line laid out by
`@sdxc/font/shaping`, turn each glyph outline into a `Path` and fill the run as one shape.

```typescript
import type { Font } from "@sdxc/font";

import { Canvas, color, Path } from "@sdxc/raster";

export function wordmark(font: Font, word: string): Canvas {
	let canvas = new Canvas(400, 120);
	let line = font.layout(word, 64);
	let path = new Path();
	for (let glyph of line.glyphs) Path.from(font.path(glyph.glyph, 64, 20 + glyph.x, 90), path);
	canvas.fillPath(path, color("#111"));
	return canvas;
}
```

## Pattern: A Quote Card With Wrapped Text

A square card for sharing a quote: a gradient background, a quotation mark drawn from SVG path
data, and the quote wrapped and shrunk to fit seven lines, with the attribution below its last
line.

```typescript
import type { Font } from "@sdxc/font";

import { encode } from "@sdxc/png/encode";
import { Canvas, color, linearGradient, Path } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

const QUOTE_MARK =
	"M0 64V36C0 16 10 4 30 0l4 8C22 12 17 20 17 32h15v32H0ZM40 64V36C40 16 50 4 70 0l4 8C62 12 57 20 57 32h15v32H40Z";

export async function quoteCard(font: Font, quote: string, author: string): Promise<Response> {
	let canvas = new Canvas(1080, 1080);
	let background = linearGradient({
		from: [0, 0],
		to: [1080, 1080],
		stops: [
			[0, color("#1e1b4b")],
			[1, color("#4c1d95")],
		],
	});
	canvas.fillRect(0, 0, 1080, 1080, background);
	canvas.fillPath(
		Path.fromSVG(QUOTE_MARK, { transform: [2, 0, 0, 2, 120, 160] }),
		color("#a78bfa"),
	);

	let body = canvas.text(quote, {
		font,
		size: 64,
		minSize: 36,
		maxLines: 7,
		maxWidth: 840,
		lineHeight: 1.25,
		x: 120,
		y: 400,
		paint: color("#f5f3ff"),
	});
	canvas.text(`— ${author}`, {
		font,
		size: 32,
		x: 120,
		y: 400 + body.height + 24,
		paint: color("#c4b5fd"),
	});

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	return new Response(encode(image.data).stream(), {
		headers: { "content-type": "image/png" },
	});
}
```

## Pattern: A Sparkline From Data

Values become points, the area under them fills with a gradient that fades out, and a dot marks
the latest value. The canvas fills shapes, so the line itself is a thin band traced along the
points and back.

```typescript
import { encode } from "@sdxc/png/encode";
import { Canvas, color, linearGradient, Path, withAlpha } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

export async function sparkline(values: number[], width = 240, height = 64): Promise<Response> {
	let min = Math.min(...values);
	let range = Math.max(...values) - min || 1;
	let step = width / Math.max(values.length - 1, 1);
	let points = values.map((value, index): [number, number] => [
		index * step,
		height - 4 - ((value - min) / range) * (height - 8),
	]);
	let line = color("#22c55e");
	let canvas = new Canvas(width, height);

	let area = new Path().moveTo(0, height);
	for (let [x, y] of points) area.lineTo(x, y);
	canvas.fillPath(
		area.lineTo(width, height),
		linearGradient({
			from: [0, 0],
			to: [0, height],
			stops: [
				[0, withAlpha(line, 0.35)],
				[1, withAlpha(line, 0)],
			],
		}),
	);

	let stroke = new Path();
	for (let [x, y] of points) stroke.lineTo(x, y - 1);
	for (let [x, y] of points.toReversed()) stroke.lineTo(x, y + 1);
	canvas.fillPath(stroke, line);

	let [lastX, lastY] = points.at(-1) ?? [0, height];
	canvas.fillPath(Path.roundedRect(lastX - 4, lastY - 4, 8, 8, 4), line);

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	return new Response(encode(image.data).stream(), {
		headers: { "content-type": "image/png" },
	});
}
```

## Pattern: A Round Avatar With A Gradient Ring

Two circles filled with the `evenodd` rule leave a ring between them, and a third circle filled
with the resized photo crops it round. Circles come from SVG arcs, which `Path.fromSVG` reads.

```typescript
import { resize } from "@sdxc/image/resize";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/png/encode";
import { Canvas, color, imagePattern, linearGradient, Path } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

/** SVG path data for a circle, as two half-circle arcs. */
function circle(cx: number, cy: number, r: number): string {
	return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

export async function avatar(photo: ReadableStream<Uint8Array>, size = 256): Promise<Response> {
	let ring = 8;
	let inset = ring + 6;
	let inner = size - 2 * inset;
	let face = await resize(decode(photo), { width: inner, height: inner }).image();
	if (isFailure(face)) return new Response(face.error.message, { status: 415 });

	let canvas = new Canvas(size, size);
	let center = size / 2;
	canvas.fillPath(
		Path.fromSVG(circle(center, center, center) + circle(center, center, center - ring)),
		linearGradient({
			from: [0, 0],
			to: [size, size],
			stops: [
				[0, color("#f59e0b")],
				[1, color("#db2777")],
			],
		}),
		{ rule: "evenodd" },
	);
	canvas.fillPath(
		Path.fromSVG(circle(center, center, inner / 2)),
		imagePattern({ image: face.data, transform: [1, 0, 0, 1, inset, inset] }),
	);

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	return new Response(encode(image.data).stream(), {
		headers: { "content-type": "image/png" },
	});
}
```

## Pattern: A Poster With A Soft Shadow

Two gradients light the background. The canvas has no shadow paint, so the card's shape is
drawn on its own canvas, blurred with `@sdxc/image/transform`, and drawn back as an image under
the card.

```typescript
import type { Font } from "@sdxc/font";

import { blur } from "@sdxc/image/transform";
import { encode } from "@sdxc/png/encode";
import {
	Canvas,
	color,
	imagePattern,
	linearGradient,
	Path,
	radialGradient,
	TRANSPARENT,
} from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

export async function poster(font: Font, title: string): Promise<Response> {
	let width = 1080;
	let height = 1350;
	let card = { x: 140, y: 420, width: 800, height: 520, radius: 40 };

	let shadowCanvas = new Canvas(width, height);
	shadowCanvas.fillPath(
		Path.roundedRect(card.x, card.y + 32, card.width, card.height, card.radius),
		color("#00000099"),
	);
	let shape = await shadowCanvas.render();
	if (isFailure(shape)) return new Response(shape.error.message, { status: 500 });
	let shadow = await blur(shape.data, { sigma: 28 }).image();
	if (isFailure(shadow)) return new Response(shadow.error.message, { status: 500 });

	let canvas = new Canvas(width, height);
	canvas.fillRect(
		0,
		0,
		width,
		height,
		linearGradient({
			from: [0, 0],
			to: [0, height],
			stops: [
				[0, color("oklch(0.35 0.12 260)")],
				[1, color("oklch(0.18 0.05 260)")],
			],
		}),
	);
	canvas.fillRect(
		0,
		0,
		width,
		height,
		radialGradient({
			center: [width * 0.8, 200],
			radius: [700, 500],
			stops: [
				[0, color("#38bdf866")],
				[1, TRANSPARENT],
			],
		}),
	);
	canvas.fillRect(0, 0, width, height, imagePattern({ image: shadow.data }));
	canvas.fillPath(
		Path.roundedRect(card.x, card.y, card.width, card.height, card.radius),
		color("#f8fafc"),
	);
	canvas.text(title, {
		font,
		size: 88,
		minSize: 56,
		maxLines: 3,
		maxWidth: card.width - 120,
		x: width / 2,
		y: card.y + 180,
		align: "center",
		paint: color("#0f172a"),
	});

	let image = await canvas.render();
	if (isFailure(image)) return new Response(image.error.message, { status: 500 });
	return new Response(encode(image.data).stream(), {
		headers: { "content-type": "image/png" },
	});
}
```

## Pattern: Watermark A Photo

The photo is decoded, turned upright from its Exif orientation, and drawn as the canvas
background. The label and its plate sit in one translucent layer, so they fade together without
the plate showing through the text.

```typescript
import type { Font } from "@sdxc/font";

import { orient } from "@sdxc/image/transform";
import { decode } from "@sdxc/jpeg/decode";
import { encode } from "@sdxc/jpeg/encode";
import { Canvas, color, imagePattern, Path } from "@sdxc/raster";
import { isFailure } from "@sdxc/result";

export async function watermark(
	photo: ReadableStream<Uint8Array>,
	font: Font,
	label: string,
): Promise<Response> {
	let image = await orient(decode(photo)).image();
	if (isFailure(image)) return new Response(image.error.message, { status: 415 });

	let { width, height } = image.data;
	let canvas = new Canvas(width, height);
	canvas.fillRect(0, 0, width, height, imagePattern({ image: image.data }));

	let size = Math.round(width / 32);
	let text = { font, size, x: width - size, y: height - size, align: "end" as const };
	let box = canvas.measureText(label, text);
	canvas.layer({ opacity: 0.7 }, () => {
		let left = width - size - box.width - size / 2;
		let top = height - size * 2.25;
		canvas.fillPath(
			Path.roundedRect(left, top, box.width + size, size * 1.75, size / 3),
			color("#000000b0"),
		);
		canvas.text(label, { ...text, paint: color("#fff") });
	});

	let marked = await canvas.render();
	if (isFailure(marked)) return new Response(marked.error.message, { status: 500 });
	return new Response(encode(marked.data, { quality: 88 }).stream(), {
		headers: { "content-type": "image/jpeg" },
	});
}
```

## Pattern: Answer PNG, JPEG Or WebP From One Canvas

`render()` hands every encoder the same pixels, so the format is a choice made per request:
WebP for clients that accept it, otherwise JPEG for photographic cards and PNG for flat ones.

```typescript
import type { Image } from "@sdxc/image";

import { encode as encodeJpeg } from "@sdxc/jpeg/encode";
import { encode as encodePng } from "@sdxc/png/encode";
import { encode as encodeWebp } from "@sdxc/webp/encode";

/** Encodes a drawn canvas in the best format the client accepts: WebP, then PNG or JPEG. */
export function imageResponse(request: Request, image: Image, photographic: boolean): Response {
	let accept = request.headers.get("accept") ?? "";
	let headers = { vary: "accept", "cache-control": "public, max-age=86400" };

	if (accept.includes("image/webp")) {
		let file = encodeWebp(image, photographic ? { quality: 80 } : { lossless: true });
		return new Response(file.stream(), { headers: { ...headers, "content-type": "image/webp" } });
	}
	if (photographic) {
		let file = encodeJpeg(image, { quality: 86 });
		return new Response(file.stream(), { headers: { ...headers, "content-type": "image/jpeg" } });
	}
	return new Response(encodePng(image).stream(), {
		headers: { ...headers, "content-type": "image/png" },
	});
}
```

## Performance

The steps of a 1200 × 630 social card, each drawn on a new canvas and rendered on the calling
thread with `render({ thread: false })`, against:

- [pureimage](https://www.npmjs.com/package/pureimage), the other canvas on npm written in
  JavaScript
- [@napi-rs/canvas](https://www.npmjs.com/package/@napi-rs/canvas), native Skia, as a reference
- [@resvg/resvg-js](https://www.npmjs.com/package/@resvg/resvg-js), a native SVG renderer, whose
  time includes parsing the document, loading the font and decoding the photos embedded as PNG

The photos reach this package as new `Image` objects on every call, as freshly decoded images
do, so nothing carries over between calls.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                   | @sdxc/raster | pureimage 0.5.0 | @napi-rs/canvas 1.2.1 (native Skia) | @resvg/resvg-js 2.6.2 (native, from SVG) |
| ------------------------------------------- | -----------: | --------------: | ----------------------------------: | ---------------------------------------: |
| Linear gradient, full canvas                |    2.0 (2.7) |     49.6 (54.9) |                           1.9 (2.4) |                                2.5 (3.0) |
| Radial gradient to transparent, full canvas |    4.1 (5.3) |     55.6 (57.5) |                           2.7 (3.4) |                                3.5 (3.8) |
| Solid fill + 24 rounded rects + 4 hairlines |    3.7 (4.8) |     27.1 (29.0) |                          0.79 (1.6) |                                1.1 (1.7) |
| 10 photos minified into rounded slots       |    6.5 (7.3) |     43.4 (96.1) |                           2.2 (2.7) |                              60.8 (63.0) |
| Text: 3-line title, description, site       |   0.85 (1.3) |       5.7 (6.8) |                          0.48 (1.0) |                                3.5 (4.1) |
| Masked hairline grid + translucent layer    |    3.8 (4.9) |   177.8 (201.5) |                           3.5 (4.8) |                               9.5 (10.0) |
| Whole card                                  |  20.6 (21.8) |   441.7 (475.7) |                           9.0 (9.9) |                              80.9 (84.6) |

| Node 26.15.0                                | @sdxc/raster | pureimage 0.5.0 |
| ------------------------------------------- | -----------: | --------------: |
| Linear gradient, full canvas                |    3.3 (3.8) |     35.0 (36.9) |
| Radial gradient to transparent, full canvas |    5.5 (6.3) |     42.9 (45.8) |
| Solid fill + 24 rounded rects + 4 hairlines |    3.2 (3.8) |     18.4 (20.8) |
| 10 photos minified into rounded slots       |   9.4 (10.3) |     31.9 (34.2) |
| Text: 3-line title, description, site       |   0.85 (1.5) |       3.4 (4.1) |
| Masked hairline grid + translucent layer    |    3.3 (4.3) |   175.3 (181.4) |
| Whole card                                  |  20.3 (21.7) |   360.1 (372.8) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/raster": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
