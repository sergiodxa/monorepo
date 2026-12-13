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

let image = await images.decode(bytes).image();
if (isFailure(image)) return new Response(image.error.message, { status: 422 });
image.data.data; // Uint8ClampedArray, straight RGBA, 8 bits per channel
```

The codec is picked by the file's signature, never by its name or `Content-Type`. `decode`
returns a `DecodedImage` at once, like a `Response` body, and you await the reader you want.

### Decode a stream as it arrives

```typescript
let decoding = images.decode(request.body, { signal: request.signal });
let info = await decoding.info(); // as soon as the header arrives
for await (let band of decoding.bands()) draw(band); // rows from the top as they decode
let image = await decoding.image(); // every pixel
```

Readers can be called any number of times, in any order; the work runs once. A decode read only
through `info()` pauses after the header, so `images.decode(response.body).info()` sizes a remote
image from its first bytes. A later `image()` or `bands()` resumes it from there, and aborting
the signal cancels the stream.

### Read the size of bytes in memory

```typescript
let info = images.probe(bytes); // Result<{ format: "png", width, height, alpha }, ImageError>
```

### Encode through the codec

```typescript
import { png } from "@sdxc/png";

let bytes = await png.encode(image, { alpha: "keep" }).bytes();
return new Response(png.encode(image).stream(), { headers: { "Content-Type": "image/png" } });
```

Each codec types its own options, so they are checked against the format. `encode` also takes a
`DecodedImage`, so a transcode encodes rows while the source is still decoding.

### Share the thread and cancel

`decode` and `encode` take `{ signal, budget }`. The work yields to the event loop every `budget`
milliseconds (default 8; `Infinity` runs to the end). Aborting fails every reader with code
`"aborted"` and the signal's reason as `cause`, and cancels the input stream, or the decode
feeding an encode.

## API

### `Images`

The codecs an app reads, tried in the order given. Build one and share it.

- `new Images(codecs)`
- `find(bytes)`: the codec whose `sniff` claims the bytes, or `undefined`
- `byMimeType(type)`: the codec for a MIME type, ignoring case and parameters
- `probe(bytes)`: `Result<ImageInfo, ImageError>` from the header alone
- `decode(input, { signal?, budget? })`: a `DecodedImage` from a `Uint8Array` or a
  `ReadableStream<Uint8Array>`; a stream is sniffed from its first 32 bytes, which the codec
  then reads again

Input no codec claims fails every reader with code `"format"` and format `"unknown"`.

### `DecodedImage` and `EncodedImage`

Both are classes, so `result instanceof DecodedImage` tells a decode from pixels in memory.

- `DecodedImage`: `info()`, `bands()` (a `ReadableStream<ImageBand>` replayed from the first row
  on every call) and `image()`. Errors reach every reader: the promises resolve to the
  `ImageError`, `bands()` errors with it.
- `EncodedImage`: `stream()` (replayed from the first byte on every call) and `bytes()`. Errors
  reach every reader the same way, including a source that breaks the `Image` contract (a width
  or height that is not a positive integer, or `data` that is not a `Uint8ClampedArray` of
  `width * height * 4` bytes), which fails with code `"corrupt"` and a message naming the field.
- `decoded(image, { format?, alpha? })`: an `Image` already in memory as a `DecodedImage`.

### `ImageError`

An `Error` with the `format` of the codec that failed and a `code`:

| Code          | When                                                              |
| ------------- | ----------------------------------------------------------------- |
| `format`      | The bytes are not this format, or no registered codec claims them |
| `truncated`   | The file ends before the format says it should                    |
| `corrupt`     | A checksum, header, coded stream or `Image` to encode is invalid  |
| `unsupported` | A file or an encode option asks for what the codec cannot do      |
| `aborted`     | The caller's `signal` aborted; its reason is the `cause`          |

The message, and `cause` where there is one, carry the format's own detail.

### Types

- `Image`: `{ width; height; data: Uint8ClampedArray }`, straight RGBA, top row first: the layout
  of the web's [`ImageData`](https://developer.mozilla.org/en-US/docs/Web/API/ImageData)
- `ImageInfo`: `{ format; width; height; alpha }`, as the header declares
- `ImageBand`: `{ y; width; height; data }`, rows from `y` laid out like `Image.data`
- `ImageCodec<EncodeOptions, Decoded>`: `format`, `mimeType`, `extensions`, `sniff`, `probe`,
  `decode`, and `encode` on formats that write
- `ImageCodec.RunOptions`: `{ signal?; budget? }`
- `AnyImageCodec`: a codec of any format, as `Images` holds it

### For codec authors

A codec's `decode` and `encode` return the package's readers around the codec's own work, which
gives every format the same replay, pause after the header, abort and error behavior:

```typescript
decode(input, options) {
	return new DecodedImage("toy", input, options, async (job) => {
		let slicer = createSlicer("toy", { signal: job.signal, budget: job.budget });
		// read job.input (or await job.bytes()), then:
		let resumed = await job.header(info, image); // pauses until a reader wants pixels
		if (isFailure(resumed)) return resumed; // aborted while paused
		job.rows(finishedRows); // after each unit; when slicer.due(pixels), await slicer.yield()
		return success(undefined); // or failure(new ImageError("toy", "corrupt", …))
	});
}
```

- `new DecodedImage(format, input, options, decoder)`: the decoder reads `job.input` or
  `job.bytes()`, awaits `job.header(info, image)`, publishes finished rows with
  `job.rows(count)` and resolves to a `Result`. `job.header` resolves once a reader wants pixels,
  or to the failure that ended the decode, which the decoder returns. `job.signal` aborts on the
  caller's abort.
- `new EncodedImage(format, source, options, encoder)`: the encoder reads `job.info()`,
  `job.bands()` or `job.image()` from the source and writes the file with `job.write(chunk)`. It
  runs only for a valid source: an `Image` is checked at once, a decode once its header arrives.
  A source with an `image()` method is read as a decode, so a `DecodedImage` from another
  installed copy of this package encodes too.
- `createSlicer(format, { signal?, budget?, pixelsPerMs? })`: after each unit of work call
  `due(pixels)`, and when it is true `await yield()`, returning its failure. A slice ends by the
  clock or, where the clock stands still as in workerd, by `budget * pixelsPerMs` pixels
  (default 20 000 per ms).

## Pattern: Accept an Upload in Any Registered Format

```typescript
import { Images, ImageError } from "@sdxc/image";
import { png } from "@sdxc/png";
import { failure, isFailure } from "@sdxc/result";

let images = new Images([png]);

export async function readUpload(file: File) {
	let controller = new AbortController();
	let decoding = images.decode(file.stream(), { signal: controller.signal });
	let info = await decoding.info(); // the decode pauses here until pixels are read
	if (isFailure(info)) return info;
	if (info.data.width * info.data.height > 4096 * 4096) {
		controller.abort();
		return failure(new ImageError(info.data.format, "unsupported", "The image is too large"));
	}
	return await decoding.image();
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
