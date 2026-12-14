# @sdxc/qr

QR Code Model 2 encoder with optimal segmentation, SVG path data and a remix/component renderer.

## Installation

```sh
npm add @sdxc/qr
```

The main entry point imports only [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) and runs anywhere `TextEncoder` does: Workers, Bun, Node and the browser. `@sdxc/qr/ui` renders through [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component), which installs alongside.

## Usage

### Encode text

```typescript
import { QR } from "@sdxc/qr";
import { isSuccess } from "@sdxc/result";

let encoded = QR.encode("https://example.com/device?user_code=WDJB-MJHT");

if (isSuccess(encoded)) {
	encoded.data.version; // 4, the smallest version that holds the text
	encoded.data.size; // 33 modules a side
	encoded.data.level; // "Q": raised from the default "M" because the version had room
}
```

A string is split into numeric, alphanumeric and UTF-8 byte segments with the fewest total bits, so a URI around an upper-case token takes fewer modules than it would as bytes alone.

### Render it with remix/component

```tsx
import { QrCode } from "@sdxc/qr/ui";

<QrCode path={encoded.data.toSVGPath()} label="Scan to open this page on your phone" />;
```

`QrCode` takes path data, which is plain JSON, so the code that encodes decides what to render on failure and the component also works as a prop of a hydrated island.

### Draw into your own markup

```typescript
let { d, viewBox } = encoded.data.toSVGPath({ margin: 2 });
// <svg viewBox={viewBox}><rect width="100%" height="100%" fill="#fff" /><path d={d} /></svg>
```

### Draw pixels

```typescript
import { encode } from "@sdxc/png/encode";

let png = encode(encoded.data.toImage({ scale: 10 })); // black on white, 10 px a module
return new Response(png.stream(), { headers: { "content-type": "image/png" } });
```

### Handle a failure

```typescript
import { QR } from "@sdxc/qr";
import { isFailure } from "@sdxc/result";

let encoded = QR.encode(payload, { maxVersion: 10 });

if (isFailure(encoded)) {
	if (encoded.error.code === "too-long")
		encoded.error.bits; // { needed, available }
	else encoded.error.message; // which option was out of range
}
```

## API

### `QR`

One encoded symbol, with `version` (1–40), `level` (the level applied, after any boost), `mask` (0–7) and `size` (`17 + 4 * version` modules a side, quiet zone excluded). `QR.encode` is the only way to get one, so every instance holds a valid symbol.

The symbol's fields are read-only: `qr.version`, `qr.level`, `qr.mask` and `qr.size`.

#### `QR.encode(data: string | Uint8Array, options?: QrOptions): Result<QR, QrTooLongError | QrOptionsError>`

Encodes text or bytes as the smallest symbol that holds them. Text goes into byte segments as UTF-8; a `Uint8Array` is encoded as bytes as given.

- `options.level`: the minimum error correction level. Default `"M"`.
- `options.minVersion`: the smallest version to try. Default `1`.
- `options.maxVersion`: the largest version to try; data that does not fit fails with `too-long`. Default `40`.
- `options.mask`: a fixed mask, 0–7. Omitted, every mask is scored and the lowest penalty wins.
- `options.boostLevel`: raises the level as far as the chosen version still holds the data, since the extra correction costs no modules. Default `true`.

#### `qr.isDark(x: number, y: number): boolean`

Whether a module is dark. Coordinates outside the symbol answer `false`, so a renderer draws the quiet zone by reading past the edge.

#### `qr.toSVGPath(options?: SvgPathOptions): SvgPath`

Path data for one `<path>`: each horizontal run of dark modules is one rectangle, one unit per module. `viewBox` and `size` include the quiet zone, whose width `margin` sets in modules (default `4`, the standard's).

#### `qr.toImage(options?: ImageOptions): QrImage`

Pixels as 8-bit straight RGBA in the `ImageData` layout, ready for `@sdxc/png` or a canvas: black modules on a white quiet zone, `scale` pixels a module (default `8`), with a `margin` in modules (default `4`).

### `QrCode` from `@sdxc/qr/ui`

An inline `<svg role="img">` with a light background and one dark path. Its colors stay as given under dark and forced-color themes, since scanners need a dark code on a light margin; show the text the code carries beside it, because the payload stays out of the accessibility tree.

- `path`: path data from `qr.toSVGPath()`, quiet zone included.
- `label`: the accessible name, saying what the code is for.
- `size`: a CSS length for the rendered width and height. Default `"12rem"`.
- `dark`: module color. Default `"#000"`.
- `light`: background and quiet zone color. Default `"#fff"`. A brand pair needs the same strong contrast.
- `mix`: mixins applied to the `<svg>`, after the component's own.

### `QrError`

The `Error` every failure extends, with a `code`. Checking `code` narrows to the subclass. `new QrError(code, message)` builds one directly.

### `QrTooLongError`

Code `too-long`: the data does not fit `maxVersion` at `level`. `bits` holds `{ needed, available }`. Built with `new QrTooLongError(bits, message)`.

### `QrOptionsError`

Code `invalid-options`: a version outside 1–40, `minVersion` above `maxVersion`, a mask outside 0–7, or an unknown level. Built with `new QrOptionsError(message)`.

### Command line

```sh
sdxc pkg qr encode "https://example.com" > code.svg
```

`sdxc pkg qr` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli`, an optional peer a library install leaves out; without the kit, name it for npx: `npx -p @sdxc/qr -p @sdxc/cli sdxc-qr --help`.

`sdxc-qr encode [text]` encodes the text, or stdin when the text is `-` or absent, dropping one trailing newline. It writes an SVG document to stdout, and a summary of the symbol to stderr when the image goes to a file.

- `--output <file>`, `-o`: write the image to this file instead of stdout.
- `--png`: write a PNG instead of an SVG; needs `--output`.
- `--margin N`: light modules around the code. Default `4`.
- `--scale N`: pixels a module, in the PNG and as the SVG's width and height. Default `8`.
- `--level L|M|Q|H`: the minimum error correction level. Default `M`.
- `--no-boost-level`: keep the level as given instead of raising it while the version has room.
- `--min-version 1-40`, `--max-version 1-40`: the versions to try. Default `1` and `40`.
- `--mask 0-7`: a fixed mask instead of the one with the lowest penalty.

It exits 0 when the image is written, 1 when the text does not fit `--max-version` or the file cannot be written, and 2 on an invalid flag.

```sh
sdxc pkg qr encode --level H --margin 6 --png -o label.png PKG-000123
cat otpauth.txt | sdxc pkg qr encode --max-version 10 -o enrol.svg
```

### Types

- `QrLevel`: `"L" | "M" | "Q" | "H"`, recovering about 7%, 15%, 25% and 30% of codewords.
- `QrOptions`: the options of `QR.encode`.
- `SvgPathOptions`: `{ margin?: number }`.
- `SvgPath`: `{ d: string; viewBox: string; size: number }`.
- `ImageOptions`: `{ margin?: number; scale?: number }`.
- `QrImage`: `{ width: number; height: number; data: Uint8ClampedArray }`.
- `QrError.Code`: `"too-long" | "invalid-options"`.
- `QrError.Bits`: `{ needed: number; available: number }`.
- `QrCode.Props` from `@sdxc/qr/ui`: the props of `QrCode`.

## Pattern: A QR Code In A PNG Or SVG Response

Encode from the query string and answer an SVG by default or a PNG on request. A failure is the caller's input, so it answers 400.

```typescript
import { encode } from "@sdxc/png/encode";
import { QR } from "@sdxc/qr";
import { isFailure } from "@sdxc/result";

export function qrCode(request: Request): Response {
	let url = new URL(request.url);
	let encoded = QR.encode(url.searchParams.get("text") ?? "", { maxVersion: 10 });
	if (isFailure(encoded)) return new Response(encoded.error.message, { status: 400 });

	if (url.searchParams.get("format") === "png") {
		let png = encode(encoded.data.toImage({ scale: 8 }));
		return new Response(png.stream(), { headers: { "content-type": "image/png" } });
	}

	let { d, viewBox } = encoded.data.toSVGPath();
	let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}"/></svg>`;
	return new Response(svg, { headers: { "content-type": "image/svg+xml" } });
}
```

## Pattern: An Authenticator Enrolment Page

Encode where a failure can be logged, and render the code above the setup key, which stays as the text alternative.

```tsx
import { QR } from "@sdxc/qr";
import { QrCode } from "@sdxc/qr/ui";
import { isSuccess } from "@sdxc/result";
import type { Handle } from "remix/component";

function EnrolPage(handle: Handle<{ uri: string; setupKey: string; qr: QR | null }>) {
	return () => {
		let { uri, setupKey, qr } = handle.props;
		return (
			<main>
				<h1>Set up your authenticator app</h1>
				{qr && <QrCode path={qr.toSVGPath()} label="QR code for your authenticator app" />}
				<p>
					Or enter this key: <code>{setupKey}</code>
				</p>
				<a href={uri}>Open in an authenticator app on this device</a>
			</main>
		);
	};
}

let uri =
	"otpauth://totp/Acme:ada%40example.com?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=Acme";
let encoded = QR.encode(uri);

let page = (
	<EnrolPage
		uri={uri}
		setupKey="JBSW Y3DP EHPK 3PXP"
		qr={isSuccess(encoded) ? encoded.data : null}
	/>
);
```

## Pattern: Keeping A Code Small On Screen

Cap the version, and fall back to the link when the data needs more modules than the layout has room for.

```typescript
import { QR } from "@sdxc/qr";
import { isFailure } from "@sdxc/result";

export function shareCode(url: string) {
	let encoded = QR.encode(url, { level: "L", maxVersion: 6 });
	if (!isFailure(encoded)) return { qr: encoded.data, link: url };
	if (encoded.error.code !== "too-long") return { qr: null, link: url };

	let { needed, available } = encoded.error.bits;
	let overBy = Math.ceil((needed - available) / 8); // bytes to cut for a version 6 code
	return { qr: null, link: url, overBy };
}
```

## Pattern: A Printed Label That Survives Damage

A label on a box gets scuffed, so ask for level `H` and give it a wider quiet zone. Encode an identifier as bytes when it is not text.

```typescript
import { QR } from "@sdxc/qr";
import { isSuccess } from "@sdxc/result";

let encoded = QR.encode(new TextEncoder().encode("PKG-000123"), { level: "H" });

if (isSuccess(encoded)) {
	let { d, viewBox } = encoded.data.toSVGPath({ margin: 6 });
	// <svg viewBox={viewBox} width="30mm" height="30mm"><path d={d} /></svg>
}
```

## Pattern: Rendering In A Terminal

`isDark` answers `false` past the edge, so a loop that starts one module outside the symbol draws a quiet zone without bounds checks.

```typescript
import { QR } from "@sdxc/qr";
import { isSuccess } from "@sdxc/result";

let encoded = QR.encode("https://example.com/pair?code=7F3K");

if (isSuccess(encoded)) {
	let qr = encoded.data;
	let lines: string[] = [];
	for (let y = -2; y < qr.size + 2; y++) {
		let line = "";
		for (let x = -2; x < qr.size + 2; x++) line += qr.isDark(x, y) ? "██" : "  ";
		lines.push(line);
	}
	process.stdout.write(lines.join("\n") + "\n");
}
```

## Performance

Encoding at level M against qrcode and qrcode-generator, with this package's level boost off so every library builds the same symbol size:

- a URL and an authenticator URI to a module matrix
- a URL to an SVG document
- a URL to a PNG file at 8 pixels a module, through [`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png) (qrcode-generator writes GIF only)

qrcode-generator encodes text as one byte segment, while this package and qrcode split it into the segments with the fewest bits. All three score the eight masks with the standard's penalty rules, and on both inputs this package and qrcode choose the same version and mask.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                 |    @sdxc/qr | qrcode 1.5.4 | qrcode-generator 2.0.4 |
| ------------------------- | ----------: | -----------: | ---------------------: |
| URL to matrix             | 0.04 (0.05) |  0.07 (0.11) |            0.46 (0.52) |
| otpauth URI to matrix     | 0.09 (0.09) |  0.23 (0.24) |              1.2 (1.5) |
| URL to SVG                | 0.05 (0.05) |  0.08 (0.11) |            0.48 (0.60) |
| URL to PNG, 8 px a module | 0.56 (0.87) |    3.1 (3.4) |                        |

| Node 26.15.0              |    @sdxc/qr | qrcode 1.5.4 | qrcode-generator 2.0.4 |
| ------------------------- | ----------: | -----------: | ---------------------: |
| URL to matrix             | 0.05 (0.06) |  0.10 (0.11) |            0.60 (0.68) |
| otpauth URI to matrix     | 0.12 (0.14) |  0.25 (0.30) |              1.3 (1.6) |
| URL to SVG                | 0.06 (0.07) |  0.11 (0.12) |            0.56 (0.76) |
| URL to PNG, 8 px a module |  0.92 (1.1) |    3.3 (3.6) |                        |

| File size                 | @sdxc/qr | qrcode 1.5.4 |
| ------------------------- | -------: | -----------: |
| URL to PNG, 8 px a module |     1 KB |         2 KB |

<!-- bench:end -->

## Credits

The encoder follows the structure of Project Nayuki's MIT-licensed QR Code generator, itself written from ISO/IEC 18004, and its segmentation follows Nayuki's optimal segmentation algorithm.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/qr": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
