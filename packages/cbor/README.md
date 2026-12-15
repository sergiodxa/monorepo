# @sdxc/cbor

CBOR (RFC 8949) decoding and deterministic encoding, bounded for untrusted input, with COSE keys and COSE_Sign1.

## Installation

```sh
npm add @sdxc/cbor
```

Decoding and encoding answer a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs alongside this package.

## Usage

### Decode and encode

```typescript
import * as CBOR from "@sdxc/cbor";
import { isFailure } from "@sdxc/result";

let decoded = CBOR.decode(Uint8Array.of(0xa1, 0x61, 0x61, 0x83, 0x01, 0x02, 0x03));
if (isFailure(decoded)) throw decoded.error; // decoded.error.code, decoded.error.offset
decoded.data; // Map { "a" => [1, 2, 3] }

let bytes = CBOR.encode(new Map([["a", [1, 2, 3]]])); // success(Uint8Array [0xa1, 0x61, …])
```

[CBOR](https://www.rfc-editor.org/rfc/rfc8949) items map to JavaScript values one way only:

| CBOR                         | JavaScript                                             |
| ---------------------------- | ------------------------------------------------------ |
| unsigned, negative integer   | `number`, or `bigint` beyond `Number.MAX_SAFE_INTEGER` |
| bignum (tags 2 and 3)        | `bigint`                                               |
| byte string                  | `Uint8Array`, copied out of the input                  |
| text string                  | `string`, refused unless valid UTF-8                   |
| array                        | `Array`                                                |
| map                          | `Map`, so integer and byte-string keys keep their type |
| any other tag                | `Tagged`, with `tag` and `value`                       |
| false, true, null, undefined | `false`, `true`, `null`, `undefined`                   |
| other simple values          | `Simple`, with `value`                                 |
| float                        | `number`                                               |

### Read untrusted input within limits

```typescript
import * as CBOR from "@sdxc/cbor";

let result = CBOR.decode(body, { maxDepth: 8, maxItems: 1_000 });
```

Every item costs at least one byte, so a document can only claim lengths its own bytes hold; `maxDepth` (default 64) and `maxItems` (default 100,000) bound the nesting and the number of values one input allocates. A failure is `limit-exceeded`.

### Require deterministic encoding

```typescript
import * as CBOR from "@sdxc/cbor";

let result = CBOR.decode(signedPayload, { deterministic: true });
```

The [core deterministic encoding requirements](https://www.rfc-editor.org/rfc/rfc8949#section-4.2.1): shortest arguments, definite lengths, the shortest float that holds a value, map keys in bytewise order of their encodings, and bignums only beyond 64 bits. Anything else fails `not-deterministic`. `encode` always writes this form.

### Sign and verify COSE_Sign1

```typescript
import * as COSE from "@sdxc/cbor/cose";
import { unwrap } from "@sdxc/result";

let message = unwrap(
	await COSE.sign1({
		protected: new Map([[COSE.HeaderParameter.ALG, COSE.Algorithm.ES256]]),
		payload: new TextEncoder().encode("statement"),
		key: keyPair.privateKey,
	}),
);

let verified = await COSE.verifySign1(message, keyPair.publicKey); // success({ protected, payload, … })
```

The `@sdxc/cbor/cose` entry signs and verifies [COSE_Sign1](https://www.rfc-editor.org/rfc/rfc9052#section-4.2) messages with WebCrypto keys, under ES256, ES384, ES512, Ed25519 (and the older EdDSA identifier), PS256, PS384 and PS512. Verification takes the algorithm from the protected header and refuses a key imported for any other, so a message cannot pick a weaker algorithm than its key. Pass `detached: true` to `sign1` to leave the payload out of the message, and `{ payload }` to `verifySign1` to check it.

## API

### `decode(bytes: Uint8Array, options?: DecodeOptions): Result<CBORValue, CBORError>`

The one data item `bytes` holds. Bytes after it fail `trailing-bytes`; a map key equal to an earlier one fails `duplicate-key`, including keys JavaScript cannot tell apart, such as `1` and `1.0`.

- `options.maxDepth`: Deepest nesting of arrays, maps and tags. Default 64.
- `options.maxItems`: Most data items, nested ones included. Default 100,000.
- `options.deterministic`: Refuse any encoding deterministic CBOR rules out. Default `false`.

### `decodeFirst(bytes: Uint8Array, options?: DecodeOptions): Result<DecodedPrefix, CBORError>`

The first data item of `bytes` and the number of bytes it took, for formats that place an item before other data with no length in front of it.

```typescript
let { value, length } = unwrap(CBOR.decodeFirst(bytes));
let rest = bytes.subarray(length);
```

### `encode(value: CBORValue): Result<Uint8Array, CBORError>`

`value` as deterministic CBOR, so equal values always produce identical bytes. A safe integer becomes a CBOR integer and any other number the shortest float holding it exactly, so `1.0` encodes as `1` and `-0` as a half-precision float. A cycle, a lone surrogate, a plain object or a function fails `unencodable`; two map keys with the same encoding fail `duplicate-key`.

### `Tagged`

`new Tagged(tag, value)`: a tag number up to 2^64 − 1 and the item it encloses. The tag's meaning is yours to apply.

### `Simple`

`new Simple(value)`: a simple value with no JavaScript equivalent, 0 to 19 or 32 to 255.

### `CBORError`

The failure every function reports.

- `code`: `"truncated"`, `"malformed"`, `"trailing-bytes"`, `"duplicate-key"`, `"limit-exceeded"`, `"not-deterministic"` or `"unencodable"`.
- `offset`: the byte where the failing item starts, for a decoding failure; `undefined` for an encoding one.

### `@sdxc/cbor/cose`

- `sign1({ protected, unprotected?, payload, detached?, externalAad?, key })`: a tagged COSE_Sign1 message. The protected header must name the algorithm.
- `verifySign1(message, key, { payload?, externalAad?, algorithms?, understood? })`: the decoded message once its signature verifies. `understood` lists the `crit` labels the caller processes.
- `decodeSign1(bytes)` / `fromValue(value)` / `encodeSign1(message)`: read and write a message without checking it; `encodeSign1` keeps the signed protected header bytes, so a new unprotected header (an attached receipt) leaves the signature valid.
- `importKey(key, algorithm?)`: a COSE key as a `CryptoKey` for one algorithm, for signing when the key holds `d`.
- `toJWK(key)` / `fromJWK(jwk)`: convert between COSE keys and JWKs.
- `thumbprint(key)`: the [RFC 9679](https://www.rfc-editor.org/rfc/rfc9679) SHA-256 COSE Key Thumbprint.
- `Algorithm`, `HeaderParameter`: the registered numbers, such as `Algorithm.ES256` (-7) and `HeaderParameter.KID` (4).
- `COSEError`: every failure, with `code` `"malformed"`, `"unsupported-algorithm"`, `"unsupported-key"`, `"unknown-critical"` or `"invalid-signature"`.

### Types

#### `CBORValue`

Every value `decode` returns and `encode` accepts, as the table above lists.

#### `DecodeOptions`

`{ maxDepth?, maxItems?, deterministic? }`, as `decode` describes.

#### `DecodedPrefix`

`{ value, length }`: the decoded item and the bytes its encoding took.

## Patterns

### Pattern: Hash a value the same way every time

Deterministic encoding gives a structured value one byte form, so its digest identifies it.

```typescript
import * as CBOR from "@sdxc/cbor";
import { isFailure, success } from "@sdxc/result";

async function fingerprint(value: CBOR.CBORValue) {
	let bytes = CBOR.encode(value);
	if (isFailure(bytes)) return bytes;
	let digest = await crypto.subtle.digest("SHA-256", bytes.data);
	return success(new Uint8Array(digest));
}
```

`new Map([["b", 1], ["a", 2]])` and `new Map([["a", 2], ["b", 1]])` produce the same digest, because map keys are written in sorted order.

### Pattern: Read a COSE key out of a binary record

A WebAuthn authenticator data record carries a CBOR public key after fixed-length fields, with nothing saying where the key ends.

```typescript
import * as CBOR from "@sdxc/cbor";
import { isFailure } from "@sdxc/result";

function readCredentialKey(authenticatorData: Uint8Array, keyOffset: number) {
	let key = CBOR.decodeFirst(authenticatorData.subarray(keyOffset), { maxDepth: 4 });
	if (isFailure(key)) return key;
	if (!(key.data.value instanceof Map)) return null;
	return {
		algorithm: key.data.value.get(3), // COSE "alg" label
		bytes: authenticatorData.subarray(keyOffset, keyOffset + key.data.length),
	};
}
```

## Performance

`decode` and `encode` against the CBOR libraries on npm:
[cbor-x](https://www.npmjs.com/package/cbor-x), [cbor2](https://www.npmjs.com/package/cbor2),
[cborg](https://www.npmjs.com/package/cborg) and
[tiny-cbor](https://www.npmjs.com/package/@levischuck/tiny-cbor). Every row checks each library's
output against this package's, byte for byte when encoding and value for value when decoding:

- **1,000 attestation objects ×10**: packed WebAuthn attestations with an ES256 signature and
  164 bytes of authenticator data, each read 10 times.
- **1,000 COSE keys ×10**: EC2 P-256 public keys.
- **1,000 CWTs ×10**: a COSE_Sign1 (tag 18) envelope, then the claims set inside it.
- **1,000 records**: an API response of user records with text, integers, a double, a boolean and
  a list of tags.
- **1,000 posts**: an API response whose titles and 400-character bodies carry accents and emoji.
- **50,000 integers** of every width up to 32 bits, and **50,000 doubles** that need all 64 bits.
- **10,000 byte strings of 1 KiB**, as a batch of signatures or chunks carries.
- **10,000 dates and bignums**: epoch dates (tag 1) and 128-bit bignums (tag 2), each library in
  its own tag model.
- **1,000 records deterministically**: maps whose keys arrive in reverse order, written in the
  bytewise key order RFC 8949 §4.2.1 requires.

Each library runs in the mode that reads and writes the same data model as this package:

- cbor-x in its spec-compliant mode (`useRecords: false`, `mapsAsObjects: false`,
  `tagUint8Array: false`, `variableMapSize: true`, and `copyBuffers: true` when decoding), loaded
  from `node_modules` so it uses its native `cbor-extract` addon where it has one. That mode
  writes no record extension and so generates no code from the input.
- cbor2 with `preferMap`, and in its core deterministic encoding mode (`cde: true`) for the
  deterministic row. It decodes byte strings as views into the input rather than copies, so it
  sits out the byte-string decode row, where that is the whole of the work.
- cborg with `useMaps`, its tag library's date and bignum decoders, and `rfc8949EncodeOptions`
  for the deterministic row.
- tiny-cbor has no tags or bignums, so it sits out the tag rows; it and cbor-x cannot sort keys,
  so the deterministic row compares cbor2 and cborg.

This package also does work the others skip in their default modes: it refuses duplicate map
keys, invalid UTF-8 and lone surrogates, writes every map in deterministic key order, and holds
each document to the nesting and item limits in `DecodeOptions`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                              |  @sdxc/cbor | cbor-x 1.6.9 | cborg 7.0.1 | cbor2 2.4.2 | tiny-cbor 0.4.2 |
| -------------------------------------- | ----------: | -----------: | ----------: | ----------: | --------------: |
| decode 1,000 attestation objects ×10   |   2.2 (2.4) |    3.7 (4.2) |   5.4 (6.2) | 14.1 (14.5) |     14.7 (17.1) |
| decode 1,000 COSE keys ×10             |   1.9 (2.3) |    1.8 (2.2) |   2.5 (3.0) | 10.8 (11.6) |       6.2 (8.0) |
| decode 1,000 CWTs ×10                  |   5.0 (5.5) |    5.8 (6.4) |  9.0 (10.0) | 27.5 (34.9) |     20.2 (24.0) |
| decode 1,000 records                   | 0.35 (0.71) |  0.28 (0.63) |  0.65 (1.3) |   4.2 (4.5) |       1.9 (2.3) |
| decode 1,000 posts                     | 0.44 (0.74) |  0.61 (0.90) | 0.54 (0.90) |  0.88 (1.2) |      0.95 (1.7) |
| decode 50,000 integers                 | 0.24 (0.36) |  0.33 (0.42) | 0.64 (0.81) |   2.3 (2.4) |       2.3 (2.3) |
| decode 50,000 doubles                  | 0.14 (0.23) |  0.18 (0.22) |   1.4 (1.5) |   2.2 (2.7) |       1.8 (2.0) |
| decode 10,000 byte strings of 1 KiB    |  0.86 (1.4) |    1.0 (1.6) |  1.00 (1.6) |             |       1.2 (7.3) |
| decode 10,000 dates and bignums        | 0.67 (0.94) |    2.3 (2.7) |  0.92 (1.3) |   1.7 (2.1) |                 |
| encode 1,000 attestation objects ×10   |   1.9 (2.6) |  10.1 (11.4) |   3.9 (4.3) | 56.8 (58.2) |     15.8 (16.3) |
| encode 1,000 COSE keys ×10             |   1.4 (1.7) |    7.6 (8.0) |   2.6 (2.9) | 56.3 (58.3) |     13.8 (16.0) |
| encode 1,000 records                   | 0.20 (0.22) |  0.15 (0.27) | 0.71 (0.83) |   7.2 (7.5) |       3.0 (3.6) |
| encode 1,000 posts                     | 0.34 (0.48) |  0.25 (0.38) | 0.49 (0.75) |   3.5 (3.9) |       1.4 (2.1) |
| encode 50,000 integers                 | 0.38 (0.45) |  0.38 (0.40) | 0.80 (0.98) | 0.67 (0.86) |       8.8 (9.0) |
| encode 50,000 doubles                  | 0.34 (0.41) |  0.40 (0.51) |   4.1 (4.4) | 0.62 (0.84) |      7.2 (13.7) |
| encode 10,000 byte strings of 1 KiB    |  0.55 (1.0) |    1.6 (2.2) |  0.61 (1.1) |   1.3 (3.0) |       1.9 (3.2) |
| encode 10,000 dates and bignums        | 0.47 (0.68) |    5.9 (6.3) |   1.4 (1.5) | 0.54 (0.79) |                 |
| encode 1,000 records deterministically | 0.55 (0.87) |              |   1.4 (1.5) |   8.2 (8.7) |                 |

| Node 26.15.0                           |  @sdxc/cbor | cbor-x 1.6.9 | cborg 7.0.1 | cbor2 2.4.2 | tiny-cbor 0.4.2 |
| -------------------------------------- | ----------: | -----------: | ----------: | ----------: | --------------: |
| decode 1,000 attestation objects ×10   |   3.4 (5.0) |    5.4 (6.2) |   6.1 (6.3) | 18.0 (18.7) |     19.5 (20.3) |
| decode 1,000 COSE keys ×10             |   1.6 (1.8) |    1.6 (1.8) |   2.3 (2.5) | 12.0 (12.1) |       7.2 (7.4) |
| decode 1,000 CWTs ×10                  |   6.4 (6.7) |    5.2 (5.3) | 13.9 (15.7) | 32.1 (33.6) |     25.2 (29.3) |
| decode 1,000 records                   | 0.39 (0.44) |  0.32 (0.37) | 0.67 (0.80) |   2.6 (2.8) |       2.9 (3.2) |
| decode 1,000 posts                     | 0.54 (0.58) |    1.0 (1.1) | 0.64 (0.68) |   1.3 (1.4) |       1.6 (2.0) |
| decode 50,000 integers                 | 0.38 (0.42) |  0.37 (0.41) | 0.85 (0.94) |   2.9 (3.0) |       2.6 (2.7) |
| decode 50,000 doubles                  | 0.25 (0.31) |  0.21 (0.27) |   2.1 (2.2) |   4.1 (4.3) |     0.44 (0.51) |
| decode 10,000 byte strings of 1 KiB    |   1.2 (4.5) |    1.2 (3.8) |   1.4 (4.1) |             |       2.1 (5.7) |
| decode 10,000 dates and bignums        | 0.61 (0.74) |    1.1 (1.3) |   1.2 (1.4) |   2.2 (2.5) |                 |
| encode 1,000 attestation objects ×10   |   3.4 (4.1) |    3.7 (3.9) |   6.7 (6.9) | 65.8 (67.8) |     21.4 (22.3) |
| encode 1,000 COSE keys ×10             |   2.7 (3.7) |    3.0 (3.5) |   4.8 (4.9) | 62.4 (63.3) |     19.4 (20.1) |
| encode 1,000 records                   | 0.23 (0.26) |  0.25 (0.29) | 0.88 (0.93) |   7.2 (7.6) |       2.8 (4.3) |
| encode 1,000 posts                     | 0.45 (0.49) |  0.39 (0.43) | 0.67 (0.81) |   4.0 (5.5) |       1.8 (2.8) |
| encode 50,000 integers                 | 0.58 (0.61) |  0.62 (0.67) |  0.98 (1.0) | 0.87 (0.92) |       9.2 (9.6) |
| encode 50,000 doubles                  | 0.24 (0.28) |  0.64 (0.68) |   6.3 (6.5) | 0.51 (0.67) |      8.3 (13.0) |
| encode 10,000 byte strings of 1 KiB    |  0.64 (1.1) |    1.1 (1.5) |  0.81 (1.5) |   2.1 (3.0) |       2.0 (3.2) |
| encode 10,000 dates and bignums        | 0.53 (0.57) |    2.3 (2.5) |   1.6 (1.7) |  0.92 (1.6) |                 |
| encode 1,000 records deterministically | 0.81 (0.95) |              |   1.7 (1.9) |  9.9 (12.3) |                 |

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
		"@sdxc/cbor": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every
later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
