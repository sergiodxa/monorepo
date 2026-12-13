# @sdxc/image

The image type and codec contract PNG, JPEG and WebP implement, with content-sniffing decode.

## Installation

```sh
npm add @sdxc/image
```

Install the format packages you read alongside it, such as
[`@sdxc/png`](https://www.npmjs.com/package/@sdxc/png). Failures are values from
[`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).

## Usage

### Decode whatever format the bytes are

```typescript
import { Images } from "@sdxc/image";
import { png } from "@sdxc/png";
import { isFailure } from "@sdxc/result";

let images = new Images([png]);

let image = await images.decode(bytes);
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, straight RGBA, 8 bits per channel
```

The codec is picked by the file's signature, never by its name or `Content-Type`.

### Read the size without decoding

```typescript
let info = images.probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
```

### Encode through the codec

```typescript
import { png } from "@sdxc/png";

let bytes = await png.encode(image, { alpha: "keep" });
```

Each codec types its own options, so they are checked against the format.

### Decode a stream as it arrives

```typescript
import { collect } from "@sdxc/image";

let info = await images.probeStream(response.body); // reads the header, then cancels
let stream = await images.decodeStream(request.body, { signal: request.signal });
if (isFailure(stream)) return new Response(stream.error.message, { status: 422 });
let image = await collect(stream.data); // or read stream.data.bands as they decode
```

`decode`, `encode` and the stream methods yield to the event loop every `budget` milliseconds
(default 8; `Infinity` runs to the end), and an aborted `signal` fails with code `"aborted"`.

## API

### `Images`

The codecs an app reads, tried in the order given. Build one and share it.

- `new Images(codecs)`
- `find(bytes)`: the codec whose `sniff` claims the bytes, or `undefined`
- `byMimeType(type)`: the codec for a MIME type, ignoring case and parameters
- `probe(bytes)`: `Result<ImageInfo, ImageError>` from the header alone
- `decode(bytes)`: `Promise<Result<Image, ImageError>>`
- `probeStream(input)`: the header's facts from a `ReadableStream`'s first bytes
- `decodeStream(input, { signal?, budget? })`: `Promise<Result<ImageStream, ImageError>>`; a
  codec without stream methods decodes the whole stream and emits one band

Bytes no codec claims fail with code `"format"` and format `"unknown"`.

### `ImageError`

An `Error` with the `format` of the codec that failed and a `code`:

| Code          | When                                                              |
| ------------- | ----------------------------------------------------------------- |
| `format`      | The bytes are not this format, or no registered codec claims them |
| `truncated`   | The file ends before the format says it should                    |
| `corrupt`     | A checksum, header or coded stream is invalid                     |
| `unsupported` | A valid file uses a feature the codec does not implement          |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`          |

The message, and `cause` where there is one, carry the format's own detail.

### Types

- `Image`: `{ width; height; data: Uint8ClampedArray }`, straight RGBA, top row first: the layout
  of the web's [`ImageData`](https://developer.mozilla.org/en-US/docs/Web/API/ImageData)
- `ImageInfo`: `{ format; width; height; alpha }`, as the header declares
- `ImageCodec<EncodeOptions>`: `format`, `mimeType`, `extensions`, `sniff`, `probe`, `decode`,
  `encode` on formats that write, and optional `probeStream`, `decodeStream` and `encodeStream`
- `AnyImageCodec`: a codec of any format, as `Images` holds it
- `ImageBand`: `{ y; width; height; data }`, rows from `y` laid out like `Image.data`
- `ImageStream`: `{ info; bands: ReadableStream<ImageBand> }`, bands from the top row down
- `ImageCodec.RunOptions`: `{ signal?; budget? }`

### For codec authors

- `createSlicer(format, { signal?, budget?, pixelsPerMs? })`: after each unit of work call
  `due(pixels)`, and when it is true `await yield()`, returning its failure. A slice ends by the
  clock or, where the clock stands still as in workerd, by `budget * pixelsPerMs` pixels
  (default 20 000 per ms).
- `collect(stream)`: an `ImageStream`'s bands as one `Image`

## Pattern: Accept an Upload in Any Registered Format

```typescript
import { Images, ImageError } from "@sdxc/image";
import { png } from "@sdxc/png";
import { failure, isFailure } from "@sdxc/result";

let images = new Images([png]);

export async function readUpload(file: File) {
	let bytes = new Uint8Array(await file.arrayBuffer());
	let info = images.probe(bytes);
	if (isFailure(info)) return info;
	if (info.data.width * info.data.height > 4096 * 4096) {
		return failure(new ImageError(info.data.format, "unsupported", "The image is too large"));
	}
	return await images.decode(bytes);
}
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/image": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
