# @sdxc/zip

Streaming ZIP archive writer with CRC-32, storing every entry uncompressed.

Every entry is stored (method 0) with its CRC-32 and sizes in the local header, so the archive
opens in every unarchiver and streaming reader. Images, fonts and other compressed files cost
nothing extra; text-heavy archives come out three to four times the size of a DEFLATE archive.

## Installation

```sh
npm add @sdxc/zip
```

Failures are values from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which
installs alongside and supplies `isFailure`. The writer needs only Web Streams and `TextEncoder`,
so it runs in Workers, Bun, Node and the browser.

## Usage

### Build an archive and stream it

```typescript
import { Zip } from "@sdxc/zip";

let zip = new Zip();
zip.add("README.txt", "Exported on 2026-10-08\n");
zip.add("images/avatar.png", avatarBytes, { modified: new Date("2026-10-01T00:00:00Z") });

return new Response(zip.stream(), { headers: { "content-type": "application/zip" } });
```

A string is written as UTF-8; a `Uint8Array` is written as is. Entries keep the order they were
added in.

### Add entries from streams

```typescript
import { Zip } from "@sdxc/zip";

let zip = new Zip();
zip.add("reports/summary.csv", summaryStream);
zip.add("reports/daily.csv", dailyStream);

return new Response(zip.stream(), { headers: { "content-type": "application/zip" } });
```

A stream source is read whole when the archive reaches it, so memory holds one entry at a time.
It is read once, so an archive holding a stream is written once.

### Check each entry

```typescript
import { isFailure } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

let zip = new Zip();
let added = zip.add("../outside.txt", "content");
if (isFailure(added)) added.error.code; // "invalid-entry"; the archive is unchanged
```

### Collect the archive as bytes

```typescript
import { isFailure } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

let zip = new Zip();
zip.add("notes.txt", "Hello");

let bytes = await zip.bytes();
if (isFailure(bytes)) throw bytes.error;
bytes.data; // Uint8Array<ArrayBuffer>, ready for a Response, a Blob or crypto.subtle
```

## API

### `Zip`

An archive being assembled. The same entries with the same timestamps always produce the same
bytes.

#### `new Zip()`

An empty archive. Entries are written in the order `add` receives them.

#### `zip.add(path: string, source: ZipSource, options?: ZipEntryOptions): Result<void, ZipError>`

Adds an entry under a `/`-separated relative path.

- `options.modified`: the entry's timestamp, recorded with two-second precision; defaults to
  1980-01-01
- `options.comment`: a comment written in the central directory

A refused entry leaves the archive unchanged and fails with:

- `invalid-entry`: an empty name, a leading `/`, a backslash, an empty, `.` or `..` segment, a
  control character, a duplicate, a `modified` outside 1980–2107, or a name or comment over
  65,535 bytes
- `too-large`: the 65,536th entry, or bytes over 4 GiB

#### `zip.stream(): ReadableStream<Uint8Array<ArrayBuffer>>`

The archive as a stream, ready for a `Response` body. It errors with a `ZipError` when a source
stream fails (`source-failed`, the source's error as `cause`) or the archive passes 4 GiB
(`too-large`). Cancelling it, or a failure, cancels every stream source it has not reached.

#### `zip.bytes(): Promise<Result<Uint8Array<ArrayBuffer>, ZipError>>`

The whole archive in one buffer, or the `ZipError` the stream failed with.

### `crc32(bytes: Uint8Array, previous?: number): number`

The unsigned CRC-32 that ZIP, PNG and gzip use. Pass the previous value to continue across
chunks; the result equals one call over the whole buffer. Node and Bun compute it with
`node:zlib`'s native checksum; Workers and browsers use slicing-by-8 tables in JavaScript, and
both answer the same number.

```typescript
let checksum = crc32(bytes);
// same as, on Node and Bun
let checksum = zlib.crc32(bytes);
```

### `ZipError`

An `Error` with a `code`, the `entry` name it concerns when there is one, and the source's error
as `cause` for `source-failed`. `new ZipError(code, message, entry?, options?)` builds one, for a
caller that reports its own entry problems the same way.

| Code            | When                                                                       |
| --------------- | -------------------------------------------------------------------------- |
| `invalid-entry` | A name, timestamp or comment ZIP cannot record, or a duplicate name        |
| `too-large`     | An entry or the archive past 4 GiB, or more than 65,535 entries (no ZIP64) |
| `source-failed` | A stream source errored or yielded something other than a `Uint8Array`     |

### Types

- `ZipSource`: `string | Uint8Array | ReadableStream<Uint8Array>`
- `ZipEntryOptions`: `{ modified?: Date; comment?: string }`
- `ZipError.Code`: `"invalid-entry" | "too-large" | "source-failed"`

## Pattern: Stream A Zip Download As A Response

Each entry's stream produces its rows as the archive reaches it, and the response starts before
the last entry is generated.

```typescript
import { Zip } from "@sdxc/zip";

type Pages = () => AsyncIterable<string[][]>;

function csvStream(pages: Pages): ReadableStream<Uint8Array> {
	let encoder = new TextEncoder();
	let iterator = pages()[Symbol.asyncIterator]();
	return new ReadableStream({
		async pull(controller) {
			let next = await iterator.next();
			if (next.done) return controller.close();
			let text = next.value.map((row) => row.join(",")).join("\n") + "\n";
			controller.enqueue(encoder.encode(text));
		},
	});
}

export function exportResponse(orders: Pages, customers: Pages): Response {
	let zip = new Zip();
	zip.add("orders.csv", csvStream(orders));
	zip.add("customers.csv", csvStream(customers));
	zip.add("README.txt", `Exported on ${new Date().toISOString()}\n`);

	return new Response(zip.stream(), {
		headers: {
			"content-type": "application/zip",
			"content-disposition": `attachment; filename="export.zip"`,
		},
	});
}
```

## Pattern: Accepting User-Supplied File Names

Names that would escape the extraction folder are refused, so an upload bundle can take paths
from user input and answer a 400 for the bad ones.

```typescript
import { isFailure } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

interface Upload {
	path: string;
	bytes: Uint8Array;
}

export function bundle(uploads: Upload[]): Response {
	let zip = new Zip();
	for (let upload of uploads) {
		let added = zip.add(upload.path, upload.bytes);
		if (isFailure(added)) {
			return Response.json(
				{ code: added.error.code, entry: added.error.entry, message: added.error.message },
				{ status: 400 },
			);
		}
	}
	return new Response(zip.stream(), { headers: { "content-type": "application/zip" } });
}
```

## Pattern: Reproducible Archives

With fixed timestamps the same entries give the same bytes, so the archive's hash identifies its
content and a cache can skip re-uploading it. Stored entries also satisfy formats that require an
uncompressed first entry, such as EPUB's `mimetype`.

```typescript
import { Hex, sha256 } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

const MODIFIED = new Date("2026-01-01T00:00:00Z");

export async function epub(files: Record<string, string>) {
	let zip = new Zip();
	zip.add("mimetype", "application/epub+zip", { modified: MODIFIED });
	for (let [path, content] of Object.entries(files)) zip.add(path, content, { modified: MODIFIED });

	let archive = await zip.bytes();
	if (isFailure(archive)) return archive;

	let digest = await sha256(archive.data);
	if (isFailure(digest)) return digest;
	return { bytes: archive.data, etag: Hex.encode(digest.data) };
}
```

## Pattern: A Source That Fails Partway

A failing stream source surfaces as `source-failed` with the original error as `cause`. With
`bytes()` it comes back as a value; while streaming a response, the response body errors.

```typescript
import { isFailure } from "@sdxc/result";
import { Zip } from "@sdxc/zip";

export async function bundleReports(
	report: ReadableStream<Uint8Array>,
	raw: ReadableStream<Uint8Array>,
): Promise<Response> {
	let zip = new Zip();
	zip.add("report.csv", report);
	zip.add("raw.json", raw);

	let result = await zip.bytes();
	if (isFailure(result)) {
		if (result.error.code === "source-failed") {
			return Response.json(
				{ entry: result.error.entry, reason: String(result.error.cause) },
				{ status: 502 },
			);
		}
		return Response.json({ message: result.error.message }, { status: 413 });
	}
	return new Response(result.data, { headers: { "content-type": "application/zip" } });
}
```

## Pattern: Checksumming A Stream In Chunks

`crc32` continues from a previous value, so a stream is checksummed without buffering it.

```typescript
import { crc32 } from "@sdxc/zip";

export async function checksum(stream: ReadableStream<Uint8Array>): Promise<string> {
	let crc = 0;
	for await (let chunk of stream) crc = crc32(chunk, crc);
	return crc.toString(16).padStart(8, "0");
}

crc32(new TextEncoder().encode("123456789")); // 0xcbf43926
```

## Performance

Writing stored (uncompressed) archives against fflate's `zipSync` at level 0 and JSZip's
`generateAsync` with `STORE`, from the same entries, plus CRC-32 against the crc-32 package. The
`@sdxc/zip on Workers and browsers` column is the JavaScript checksum those runtimes resolve.
The cases are in `bench/cases.ts`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                |   @sdxc/zip | fflate 0.8.3 | JSZip 3.10.2 | @sdxc/zip on Workers and browsers | crc-32 1.2.2 |
| ------------------------ | ----------: | -----------: | -----------: | --------------------------------: | -----------: |
| 100 text files of 1 KB   | 0.06 (0.29) |  0.19 (0.20) |  0.45 (0.78) |                                   |              |
| 1,000 text files of 1 KB |  0.64 (1.4) |    1.9 (2.2) |    5.2 (5.8) |                                   |              |
| 20 images of 250 KB      | 0.56 (0.89) |    8.7 (9.3) |    9.0 (9.6) |                                   |              |
| CRC-32 of 1 KB           | 0.00 (0.00) |              |              |                       0.00 (0.00) |  0.00 (0.00) |
| CRC-32 of 1 MB           | 0.09 (0.09) |              |              |                       0.44 (0.46) |  0.32 (0.34) |

| Node 26.15.0             |   @sdxc/zip | fflate 0.8.3 | JSZip 3.10.2 | @sdxc/zip on Workers and browsers | crc-32 1.2.2 |
| ------------------------ | ----------: | -----------: | -----------: | --------------------------------: | -----------: |
| 100 text files of 1 KB   | 0.08 (0.11) |  0.20 (0.22) |    3.0 (3.3) |                                   |              |
| 1,000 text files of 1 KB |  0.86 (1.2) |    2.1 (2.2) |  31.7 (33.3) |                                   |              |
| 20 images of 250 KB      | 0.26 (0.73) |  15.7 (16.1) |  17.4 (18.2) |                                   |              |
| CRC-32 of 1 KB           | 0.00 (0.00) |              |              |                       0.00 (0.00) |  0.00 (0.00) |
| CRC-32 of 1 MB           | 0.03 (0.03) |              |              |                       0.45 (0.47) |  0.34 (0.36) |

| File size                | @sdxc/zip | fflate 0.8.3 | JSZip 3.10.2 |
| ------------------------ | --------: | -----------: | -----------: |
| 100 text files of 1 KB   |    110 KB |       110 KB |       110 KB |
| 1,000 text files of 1 KB |   1.11 MB |      1.11 MB |      1.11 MB |
| 20 images of 250 KB      |   5.00 MB |      5.00 MB |      5.00 MB |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/zip": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
