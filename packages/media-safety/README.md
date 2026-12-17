# @sdxc/media-safety

Check uploaded images and videos against databases of known child abuse material.

Every database is a provider behind one `MediaSafety` contract, so an app writes its check once.
The package ships [Arachnid Shield](https://projectarachnid.com/), run by the Canadian Centre for
Child Protection, and an in-memory provider for tests.

## Installation

```sh
npm add @sdxc/media-safety
```

Every scan answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result).
Arachnid Shield is free and needs an account: apply on
[its website](https://projectarachnid.com/en/api/accounts/register/).

## Usage

### Scan a file

```ts
import { ArachnidShield } from "@sdxc/media-safety/providers/arachnid-shield";
import { isFailure } from "@sdxc/result";

let safety = new ArachnidShield({ username: SHIELD_USERNAME, password: SHIELD_PASSWORD });

let scan = await safety.scan({ data: bytes, type: "image/jpeg" });
if (isFailure(scan)) return "not checked";
if (scan.data.match) return "refused";
```

Scan the bytes as they were received. Resizing or encoding a picture again changes it, and an
exact copy of a known file no longer matches exactly.

### Scan a file at an address

```ts
let scan = await safety.scan({ url: "https://example.com/photo.jpg" });
```

The provider downloads the file, so the address has to be public.

### Know what a scan says

A scan finds material that is already known:

- A `match` means the file is, or looks like, one in the database.
- `match: null` means it is not there. It says nothing about what the file shows.
- A failure means the file was not checked. Treat it as neither.

## API

### `MediaSafety`

The contract: a `name` for logs and `scan(media, options?)`, which answers
`Result<MediaScan, MediaSafetyError>`. `media` is a `MediaFile` (`{ data, type }`) or a
`MediaAddress` (`{ url }`), and `options.signal` gives up on the scan.

### `MediaScan`

`match` is a `MediaMatch` or `null`. `sha256` is the file's digest in lowercase hex, which names
the file in a report without keeping it.

### `MediaMatch`

- `category`: `"csam"`, `"harmful-abusive-material"`, or `"other"` for a category newer than this
  package. All three are matches.
- `providerCategory`: the category in the provider's own words.
- `kind`: `"exact"` for the same file, `"near"` for one that looks like it, or `null`.

### `MediaSafetyError`

Why a file was not checked. `retryable` says whether the same scan can succeed later, and
`status` and `retryAfter` carry what the provider answered.

| `code`             | Meaning                                          | `retryable` |
| ------------------ | ------------------------------------------------ | ----------- |
| `unauthenticated`  | The credentials are wrong or missing             | `false`     |
| `invalid_media`    | The provider cannot read the file or the address | `false`     |
| `rate_limited`     | Too many scans                                   | `true`      |
| `unavailable`      | The provider is down or did not answer in time   | `true`      |
| `invalid_response` | The provider answered something else than a scan | `false`     |
| `aborted`          | `options.signal` gave up                         | `false`     |

### `new ArachnidShield(options)`

From `@sdxc/media-safety/providers/arachnid-shield`. Takes the account's `username` and
`password`, a `timeout` (`"30 seconds"` by default) and a `baseURL`.

### `new MemoryMediaSafety()`

From `@sdxc/media-safety/providers/memory`. Finds nothing until a test says otherwise with
`matchNext(match?)` or `failNext(code?)`, which queue answers in order. `scans` lists everything
it was asked about.

## Pattern: Refuse an upload that matches

Scan before anything is stored. Keep the digest and the category for a report, and tell the
person only that the file cannot be used.

```ts
import type { MediaSafety } from "@sdxc/media-safety";

import { isFailure } from "@sdxc/result";

export async function acceptUpload(safety: MediaSafety, file: File) {
	let data = new Uint8Array(await file.arrayBuffer());
	let scan = await safety.scan({ data, type: file.type });

	if (isFailure(scan)) return { status: "try-again" };
	if (scan.data.match) {
		console.warn("upload.matched", {
			provider: safety.name,
			sha256: scan.data.sha256,
			...scan.data.match,
		});
		return { status: "refused" };
	}
	return { status: "accepted", data };
}
```

Many countries require a report when known material is found. Read the rules of yours before you
turn the check on.

## Pattern: Hold an upload while the provider is down

A failed scan is not a pass. When people cannot wait, keep the file where nobody else can open
it and check it again later.

```ts
import type { MediaFile, MediaSafety } from "@sdxc/media-safety";

import { isFailure } from "@sdxc/result";

export async function checkHeldUpload(safety: MediaSafety, file: MediaFile, attempt: number) {
	let scan = await safety.scan(file);
	if (isFailure(scan)) {
		let { retryable, retryAfter } = scan.error;
		if (!retryable || attempt >= 5) return { next: "delete" };
		return { next: "retry", inSeconds: retryAfter ?? 60 * attempt };
	}
	return { next: scan.data.match ? "delete" : "publish" };
}
```

## Pattern: Start before the account is approved

Make the provider optional. The check turns on when both values are set, with no other change.

```ts
import type { MediaSafety } from "@sdxc/media-safety";

import { ArachnidShield } from "@sdxc/media-safety/providers/arachnid-shield";

export function createMediaSafety(env: {
	SHIELD_USERNAME?: string;
	SHIELD_PASSWORD?: string;
}): MediaSafety | null {
	let { SHIELD_USERNAME: username, SHIELD_PASSWORD: password } = env;
	if (!username || !password) return null;
	return new ArachnidShield({ username, password });
}
```

## Pattern: Test what happens on a match

The memory provider reports a match for any bytes, so a test never needs a harmful file.

```ts
import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { expect, test } from "vitest";

import { acceptUpload } from "./accept-upload";

test("refuses a known file, and asks for another try when nobody could check", async () => {
	let safety = new MemoryMediaSafety().matchNext().failNext("unavailable");
	let file = new File(["photo"], "photo.png", { type: "image/png" });

	expect(await acceptUpload(safety, file)).toEqual({ status: "refused" });
	expect(await acceptUpload(safety, file)).toEqual({ status: "try-again" });
	expect(safety.scans).toHaveLength(2);
});
```

## Pattern: Add another database

Implement `MediaSafety` for a database this package does not include. Answer every failure with a
`MediaSafetyError`, so callers keep branching on the same codes.

```ts
import type { MediaAddress, MediaFile, MediaSafety } from "@sdxc/media-safety";

import { MediaSafetyError } from "@sdxc/media-safety";
import { failure, success } from "@sdxc/result";

export class DigestList implements MediaSafety {
	readonly name = "digest-list";

	constructor(readonly digests: ReadonlySet<string>) {}

	async scan(media: MediaFile | MediaAddress) {
		if ("url" in media) {
			return failure(new MediaSafetyError("Send the file itself", { code: "invalid_media" }));
		}
		let digest = await crypto.subtle.digest("SHA-256", new Uint8Array(media.data));
		let sha256 = Array.from(new Uint8Array(digest), (byte) =>
			byte.toString(16).padStart(2, "0"),
		).join("");
		let known = this.digests.has(sha256);
		return success({
			sha256,
			match: known
				? { category: "csam" as const, providerCategory: "listed", kind: "exact" as const }
				: null,
		});
	}
}
```

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published,
written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one
release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no
compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/media-safety": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
