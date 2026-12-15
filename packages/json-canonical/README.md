# @sdxc/json-canonical

RFC 8785 JSON Canonicalization Scheme: one byte-exact serialization for hashing and signing JSON.

`JSON.stringify` writes members in insertion order, so two equal objects can produce different
text and different hashes. The [JSON Canonicalization Scheme](https://www.rfc-editor.org/rfc/rfc8785)
(JCS) fixes every choice: no whitespace, object members sorted by the UTF-16 code units of their
names at every depth, and numbers and strings written exactly as ECMAScript writes them. Input
must be [I-JSON](https://www.rfc-editor.org/rfc/rfc7493): no `NaN`, `Infinity` or lone surrogates.

## Installation

```sh
npm add @sdxc/json-canonical
```

Fallible calls return [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result) values.

## Usage

```typescript
import { canonicalize } from "@sdxc/json-canonical";

canonicalize({ b: [4.5, "€"], a: { d: true, c: null } });
// success('{"a":{"c":null,"d":true},"b":[4.5,"€"]}')

canonicalize(JSON.parse('{"n": 1E30, "x": 0.000001}'));
// success('{"n":1e+30,"x":0.000001}')
```

### Refused input

```typescript
import { canonicalize } from "@sdxc/json-canonical";
import { isFailure } from "@sdxc/result";

let result = canonicalize({ price: NaN });
if (isFailure(result)) result.error.pointer; // "/price"
```

## API

### `canonicalize(value: unknown): Result<string, CanonicalJsonError>`

The canonical JSON text of `value`. Encode it with `TextEncoder` before hashing or signing, as
RFC 8785 specifies UTF-8. Plain objects (including `Object.create(null)`), arrays, strings, finite
numbers, booleans and `null` are accepted; `-0` is written `0`.

### `CanonicalJsonError`

The failure for `NaN`, `Infinity`, a lone surrogate in a string or member name, `undefined`, a
sparse array hole, a cycle, or any value other than the JSON types above. `pointer` is the RFC 6901
JSON Pointer to the offending value.

## Pattern: Hash A JSON Document

```typescript
import { canonicalize } from "@sdxc/json-canonical";
import { unwrap } from "@sdxc/result";

async function digest(value: unknown): Promise<string> {
	let bytes = new TextEncoder().encode(unwrap(canonicalize(value)));
	let hash = await crypto.subtle.digest("SHA-256", bytes);
	return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

(await digest({ a: 1, b: 2 })) === (await digest({ b: 2, a: 1 })); // true
```

## Pattern: Sign A Payload Both Sides Can Re-Serialize

The sender signs the canonical bytes and sends the JSON in any form; the receiver parses it,
canonicalizes again and verifies against the same bytes.

```typescript
import { canonicalize } from "@sdxc/json-canonical";
import { isFailure } from "@sdxc/result";

async function verify(body: string, signature: ArrayBuffer, key: CryptoKey): Promise<boolean> {
	let canonical = canonicalize(JSON.parse(body));
	if (isFailure(canonical)) return false;
	let bytes = new TextEncoder().encode(canonical.data);
	return crypto.subtle.verify("Ed25519", key, signature, bytes);
}
```

## Command line

```sh
sdxc pkg json-canonical --help
```

`sdxc pkg json-canonical` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/json-canonical -p @sdxc/cli -p @remix-run/data-schema sdxc-json-canonical --help`.

`canonicalize` prints a JSON file's canonical bytes (or stdin's, when the file is `-` or absent) with no trailing newline; `--newline` adds one.

```sh
sdxc pkg json-canonical canonicalize payload.json
```

`hash` prints the digest of those bytes in hex, or unpadded base64url with `--base64url`; `--alg` takes `sha-256` (the default), `sha-384` or `sha-512`.

```sh
sdxc pkg json-canonical hash payload.json --alg sha-512 --base64url
```

Text that is not JSON exits 2, and JSON outside I-JSON exits 1 naming its JSON Pointer.

## Performance

`canonicalize` against the two RFC 8785 libraries on npm,
[canonicalize](https://www.npmjs.com/package/canonicalize) and
[json-canonicalize](https://www.npmjs.com/package/json-canonicalize), and the three most installed
sorted-key serializers, [fast-json-stable-stringify](https://www.npmjs.com/package/fast-json-stable-stringify),
[safe-stable-stringify](https://www.npmjs.com/package/safe-stable-stringify) and
[json-stable-stringify](https://www.npmjs.com/package/json-stable-stringify). Every input is parsed
JSON, and each library's output is checked byte for byte against this package's:

- **10,000 JWKs**: 1,000 P-256 public keys, canonicalized 10 times each, as a JWK thumbprint does.
- **10,000 webhook bodies**: 1,000 payment events of about a kilobyte, three levels deep, 10 times each.
- **API response of 250 KB, 4 times**: 500 user records mixing escapes, accents, CJK and emoji.
- **GeoJSON of 1 MB, 3 times**: 400 polygons, nearly all of it full-precision doubles.
- **100 documents 500 levels deep**: alternating objects and one-element arrays.

The sorted-key serializers are not RFC 8785 implementations: they write `NaN` as `null`, skip
`undefined` members and call `toJSON`, where this package refuses the input. On I-JSON input,
which is all these cases hold, their sort and their number and string spelling match RFC 8785,
so their output is byte-identical and the rows compare the same work.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                       | @sdxc/json-canonical | canonicalize 5.1.0 | json-canonicalize 3.0.1 | fast-json-stable-stringify 2.1.0 | safe-stable-stringify 3.0.1 | json-stable-stringify 1.3.0 |
| ------------------------------- | -------------------: | -----------------: | ----------------------: | -------------------------------: | --------------------------: | --------------------------: |
| 10,000 JWKs                     |            1.9 (2.0) |          4.5 (4.7) |               5.0 (5.1) |                        4.3 (4.5) |                   3.1 (3.2) |                   5.9 (6.1) |
| 10,000 webhook bodies           |          14.0 (14.5) |        29.5 (30.7) |             32.5 (33.2) |                      32.4 (34.3) |                 21.5 (21.9) |                 41.4 (42.0) |
| API response of 250 KB, 4 times |            2.1 (2.4) |          4.0 (5.5) |               4.9 (6.8) |                        3.5 (4.0) |                   2.7 (3.3) |                   4.9 (5.2) |
| GeoJSON of 1 MB, 3 times        |            8.1 (8.7) |        19.3 (25.2) |             26.0 (34.7) |                      13.6 (14.1) |                 10.8 (12.3) |                 18.2 (18.7) |
| 100 documents 500 levels deep   |            2.4 (2.5) |          6.5 (6.7) |               7.9 (8.5) |                        5.8 (7.7) |                   4.1 (4.5) |                 16.8 (17.5) |

| Node 26.15.0                    | @sdxc/json-canonical | canonicalize 5.1.0 | json-canonicalize 3.0.1 | fast-json-stable-stringify 2.1.0 | safe-stable-stringify 3.0.1 | json-stable-stringify 1.3.0 |
| ------------------------------- | -------------------: | -----------------: | ----------------------: | -------------------------------: | --------------------------: | --------------------------: |
| 10,000 JWKs                     |            3.0 (3.1) |          7.0 (7.1) |               7.4 (7.5) |                        6.2 (6.4) |                   4.7 (5.0) |                   6.8 (6.9) |
| 10,000 webhook bodies           |          27.5 (27.7) |        48.3 (48.5) |             51.9 (52.2) |                      43.0 (47.8) |                 40.6 (41.7) |                 44.4 (44.6) |
| API response of 250 KB, 4 times |            2.7 (3.1) |          5.0 (5.4) |               5.7 (6.0) |                        4.5 (4.9) |                   3.9 (4.3) |                   4.3 (4.4) |
| GeoJSON of 1 MB, 3 times        |           7.2 (10.2) |        17.0 (17.2) |             23.7 (29.5) |                      12.1 (13.5) |                 13.3 (13.8) |                 16.1 (18.5) |
| 100 documents 500 levels deep   |            2.5 (2.5) |          8.4 (8.5) |               9.0 (9.1) |                        6.6 (6.7) |                   6.3 (6.4) |                 11.6 (11.9) |

<!-- bench:end -->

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
		"@sdxc/json-canonical": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
