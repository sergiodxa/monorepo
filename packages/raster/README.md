# @sdxc/raster

2D canvas for Workers: antialiased paths, gradients, masks and text, out to RGBA pixels for any image codec.

## Installation

```sh
npm add @sdxc/raster
```

Text is set with fonts from [`@sdxc/font`](https://www.npmjs.com/package/@sdxc/font), which
installs alongside. `toImage()` returns an [`@sdxc/image`](https://www.npmjs.com/package/@sdxc/image)
`Image`, so the canvas encodes through whichever codec you install, such as
[`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png). The
canvas is TypeScript over typed arrays, with no WebAssembly, so it runs in Workers, Bun, Node and
the browser.

## Usage

### Draw shapes and encode them

```typescript
import { png } from "@sdxc/png";
import { Canvas, color, Path } from "@sdxc/raster";

let canvas = new Canvas(1200, 630);
canvas.fillRect(0, 0, 1200, 630, color("#0b0c10"));
canvas.fillPath(Path.roundedRect(100, 100, 400, 200, 24), color("oklch(0.52 0.17 275)"));

let encoded = png.encode(canvas.toImage());
return new Response(encoded.stream(), { headers: { "content-type": "image/png" } });
```

### Gradients and masks

```typescript
import { Canvas, color, radialGradient, TRANSPARENT } from "@sdxc/raster";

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

import { isFailure } from "@sdxc/result";

let font = parseFont(fontBytes);
if (isFailure(font)) return font;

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

## API

### `new Canvas(width, height)`

A transparent image. Pixels are premultiplied floats blended source-over in sRGB, as browsers
composite, and become bytes only on output.

- `fillRect(x, y, width, height, paint)` — fractional edges cover pixels partially.
- `fillPath(path, paint, { rule })` — `"nonzero"` (default) or `"evenodd"`, with exact-area
  antialiasing.
- `layer({ opacity }, draw)` — draws offscreen and composites the result once.
- `mask(paint, draw)` — composites what `draw` drew, scaled by the paint's alpha at each pixel.
- `text(content, options)` and `measureText(content, options)` — return
  `{ size, lines, width, height }`.
- `toImage()` — an `@sdxc/image` `Image`: straight RGBA bytes in the `ImageData` layout, ready for
  any codec's `encode`.

### `Path`

`moveTo`, `lineTo`, `quadTo`, `cubicTo` and `close`, plus `Path.rect`, `Path.roundedRect` and
`Path.from(commands)` for `@sdxc/font` glyph outlines. An open contour fills as if closed.

`Path.fromSVG(d, { transform })` parses an SVG `d` attribute, arcs included, and throws a
`RangeError` on malformed data. `transform` is an SVG `matrix(a b c d e f)` applied to every point:

```typescript
/* A logo drawn in a 1024 viewBox, scaled to 64 px and placed at (40, 40). */
canvas.fillPath(Path.fromSVG(d, { transform: [1 / 16, 0, 0, 1 / 16, 40, 40] }), color("#fff"));
```

### `color(input)` / `withAlpha(color, opacity)` / `TRANSPARENT`

Parses `#rgb[a]`, `#rrggbb[aa]`, `rgb()`/`rgba()` and `oklch()` into straight-alpha sRGB, clipping
out-of-gamut oklch. Throws a `RangeError` on anything else, since colours are written by hand.

### `linearGradient({ from, to, stops })` / `radialGradient({ center, radius, stops })`

Paints whose stops are `[offset, color]` pairs, interpolated in premultiplied sRGB and padded
with the end colours. A `[rx, ry]` radius makes an elliptical gradient.

### `imagePattern({ image, transform })`

A paint from an `@sdxc/image` `Image`, as any codec's `decode(bytes).image()` resolves to it, placed on the canvas
by a `matrix(a b c d e f)` transform; fill a `Path.roundedRect` with it to draw a screenshot with
rounded corners. An image drawn at its size or larger is sampled bilinearly. One drawn smaller,
such as a 1200 px photo in a 420 px slot, averages the area each canvas pixel covers, so fine
detail turns into its average tone instead of moiré.

The canvas reads an image's pixels once per `Image` object and reuses what it learned for later
fills of the same object. To draw pixels you changed in place, pass a new `Image` object.

## Performance

The steps of a 1200 × 630 social card, each drawn on a new canvas and read back with
`toImage()`, against [pureimage](https://www.npmjs.com/package/pureimage), the other canvas on npm
written in JavaScript, and two native renderers as a reference: @napi-rs/canvas (Skia) and
@resvg/resvg-js, which renders SVG, so its time includes parsing the document, loading the font and
decoding the photos embedded as PNG. The photos reach this package as new `Image` objects on every
call, as a card built from freshly decoded images draws them, so nothing carries over between calls.
The cases are in `bench/cases.ts`; time them under Vitest with
`vp test bench --run --project packages packages/raster/bench`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.2                                   | @sdxc/raster | pureimage 0.5.0 | @napi-rs/canvas 1.2.1 (native Skia) | @resvg/resvg-js 2.6.2 (native, from SVG) |
| ------------------------------------------- | -----------: | --------------: | ----------------------------------: | ---------------------------------------: |
| Linear gradient, full canvas                |    2.1 (3.0) |     49.6 (52.4) |                           1.9 (2.9) |                                2.6 (3.2) |
| Radial gradient to transparent, full canvas |    4.0 (4.9) |     54.6 (61.4) |                           2.6 (3.5) |                                3.6 (4.0) |
| Solid fill + 24 rounded rects + 4 hairlines |    3.7 (4.5) |     28.2 (31.1) |                          0.80 (2.0) |                                1.1 (1.9) |
| 10 photos minified into rounded slots       |    6.6 (7.4) |     48.4 (99.1) |                           2.2 (3.1) |                              61.6 (62.6) |
| Text: 3-line title, description, site       |   0.88 (2.0) |       6.6 (7.8) |                          0.48 (1.1) |                                3.5 (4.6) |
| Masked hairline grid + translucent layer    |    4.1 (5.4) |   186.4 (192.0) |                           3.7 (5.0) |                               9.9 (10.7) |
| Whole card                                  |  20.6 (22.5) |   448.9 (530.1) |                          9.1 (10.2) |                              79.8 (81.1) |

| Node 26.15.0                                | @sdxc/raster | pureimage 0.5.0 |
| ------------------------------------------- | -----------: | --------------: |
| Linear gradient, full canvas                |    3.4 (3.9) |     35.7 (37.2) |
| Radial gradient to transparent, full canvas |    5.5 (6.1) |     45.1 (46.9) |
| Solid fill + 24 rounded rects + 4 hairlines |    3.2 (3.9) |     18.9 (21.1) |
| 10 photos minified into rounded slots       |   9.3 (10.2) |     33.5 (35.8) |
| Text: 3-line title, description, site       |   0.89 (1.7) |       3.4 (4.0) |
| Masked hairline grid + translucent layer    |    3.6 (4.6) |   178.5 (189.3) |
| Whole card                                  |  20.3 (21.2) |   380.9 (431.7) |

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
