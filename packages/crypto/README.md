# @sdxc/crypto

Web Crypto primitives — encoding, hashing, HMAC, tokens, TOTP, AES-GCM — plus scrypt passwords, with `Result`-based errors.

## Installation

```sh
npm add @sdxc/crypto
```

Operations that can fail answer a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result), which installs with this package and supplies `unwrap`, `isSuccess` and `isFailure`.

Everything runs on the [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API) except password hashing. That uses scrypt from `node:crypto` in Node, Bun and Cloudflare Workers, and a Web Crypto implementation that derives the same hashes in a browser.

## Usage

### Hash and encode

```typescript
import { Base64Url, Hex, sha256 } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let digest = unwrap(await sha256("hello")); // 32 bytes
Hex.encode(digest); // "2cf24dba..."
Base64Url.encode(digest); // unpadded, URL-safe
Hex.decode("zz"); // failure(InvalidEncodingError)
```

Inputs accept a string (read as UTF-8), a `Uint8Array` or an `ArrayBuffer`. For a smaller browser bundle, the codecs alone ship as `@sdxc/crypto/encoding`:

```typescript
import { Base64Url } from "@sdxc/crypto/encoding";
```

### Sign and verify a payload

```typescript
import { Hex, hmac, randomToken } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let secret = randomToken({ prefix: "whsec" }); // "whsec_..."
let signature = Hex.encode(unwrap(await hmac.sign(secret, body)));
let valid = unwrap(await hmac.verify(secret, body, signature)); // true
```

### Hash a password

```typescript
import { password } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let stored = unwrap(await password.hash(form.password));
// "$scrypt$ln=15,r=8,p=3$<salt>$<key>"
let valid = unwrap(await password.verify(stored, form.password));
```

### Encrypt a value at rest

```typescript
import { importKey, open, randomToken, seal } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let material = randomToken({ bytes: 32 }); // keep this in a secret store
let key = unwrap(await importKey(material));
let sealed = unwrap(await seal(key, "refresh-token")); // "v1.<iv>.<ciphertext>"
let plaintext = unwrap(await open(key, sealed));
```

## API

### Encoding

Each codec has one output shape and a decoder that answers `Result<Bytes, InvalidEncodingError>` for malformed input. All four also ship from `@sdxc/crypto/encoding`.

#### `Hex.encode(data: BinaryLike): string` / `Hex.decode(text: string)`

Lowercase hex, two characters per byte. Decoding accepts either case and fails on an odd length or a non-hex character.

#### `Base64Url.encode(data: BinaryLike): string` / `Base64Url.decode(text: string)`

Unpadded base64url over `A-Z a-z 0-9 - _`, safe in URLs, headers and file names. Decoding accepts the text with or without trailing `=`.

```typescript
let text = Base64Url.encode(bytes);
// same as
let text = btoa(String.fromCharCode(...bytes))
	.replaceAll("+", "-")
	.replaceAll("/", "_")
	.replaceAll("=", "");
```

#### `Base64.encode(data: BinaryLike): string` / `Base64.decode(text: string)`

Standard padded base64 ([RFC 4648 §4](https://www.rfc-editor.org/rfc/rfc4648#section-4)). Strings encode as UTF-8, as HTTP Basic credentials require. Decoding requires the full padding.

#### `Base32.encode(data: BinaryLike): string` / `Base32.decode(text: string)`

Unpadded uppercase base32 over `A-Z 2-7`, for values typed by hand or scanned from a QR code. Decoding ignores case, padding, whitespace and dashes.

#### `Pem.encode(der: BinaryLike, label: string): Result<string, InvalidEncodingError>`

Armors DER bytes as PEM ([RFC 7468](https://www.rfc-editor.org/rfc/rfc7468)) under a label such as `PUBLIC KEY` (SPKI) or `PRIVATE KEY` (PKCS#8). Fails for a label RFC 7468 does not allow.

#### `Pem.decode(text: string, label: string): Result<Bytes, InvalidEncodingError>`

Answers the DER bytes of the first PEM block in `text`, ready for `crypto.subtle.importKey`. Fails when the block carries a different label, so a private key pasted where a public key belongs never imports.

### Bytes

#### `concatBytes(...parts: BinaryLike[]): Bytes`

Joins payloads end to end, reading strings as UTF-8, so a text label and its binary terminator combine in one call: `concatBytes("Content-Encoding: aes128gcm", new Uint8Array([0]))`.

### Hashing and HMAC

#### `sha256(data: BinaryLike): Promise<Result<Bytes, CryptoError>>`

SHA-256 digest (32 bytes). Deterministic and unsalted: right for lookups and fingerprints, wrong for passwords.

```typescript
let digest = unwrap(await sha256(apiKey));
// same as
let digest = new Uint8Array(
	await crypto.subtle.digest("SHA-256", new TextEncoder().encode(apiKey)),
);
```

#### `sha384(data: BinaryLike)` / `sha512(data: BinaryLike)`

The same call for SHA-384 (48 bytes) and SHA-512 (64 bytes).

#### `hmac.sign(secret: BinaryLike, payload: BinaryLike, options?: hmac.Options): Promise<Result<Bytes, CryptoError>>`

Answers the raw MAC bytes. `options.hash` is `"SHA-1"`, `"SHA-256"` (default), `"SHA-384"` or `"SHA-512"`; any other value fails with `UnsupportedAlgorithmError`.

#### `hmac.verify(secret: BinaryLike, payload: BinaryLike, signature: BinaryLike, options?: hmac.Options): Promise<Result<boolean, CryptoError>>`

Recomputes the MAC and compares it in constant time. A string `signature` is read as hex, and a string that is not hex answers `success(false)`, so a malformed header fails closed.

#### `@sdxc/crypto/sync`: `md5(data)`, `sha1(data)`, `sha256(data)`, `hmac(algorithm: SyncAlgorithm, key, data)`

The same digests returned as `Bytes` at once, for code that cannot await, such as a template filter, plus MD5 and SHA-1 for formats that still name them. `SyncAlgorithm` is `"md5"`, `"sha1"` or `"sha256"`.

Node and Bun compute them with `node:crypto`. Workers and browsers compute them in JavaScript, so the entry needs no `nodejs_compat` flag; every runtime returns the same bytes.

```typescript
import { Hex } from "@sdxc/crypto/encoding";
import { hmac } from "@sdxc/crypto/sync";

let signature = Hex.encode(hmac("sha256", secret, body));
```

#### `timingSafeEqual(left: BinaryLike, right: BinaryLike): boolean`

Compares byte for byte with no early exit, so the running time depends only on the input lengths. Strings compare as their UTF-8 bytes.

### Random values

#### `randomBytes(size: number): Bytes`

Cryptographically strong random bytes, the same as `crypto.getRandomValues(new Uint8Array(size))`. Throws a `RangeError` unless `size` is an integer from 0 to 65536.

#### `randomToken(options?: randomToken.Options): string`

A base64url token from `options.bytes` of entropy (default `32`). `options.prefix` is joined with `_`, so a leaked token is recognizable by kind: `randomToken({ prefix: "sk" })` is `"sk_..."`. Use this for URL-safe secrets; use `randomString` when you need a custom alphabet.

#### `randomString(options?: randomString.Options): string`

A string drawn uniformly from an alphabet: rejection sampling over `crypto.getRandomValues` makes every alphabet index equally likely.

- `options.length`: characters to draw, an integer from 0 to 65536. Default `32`.
- `options.alphabet`: the characters to draw from, 1 to 256 of them. Default `A-Z a-z 0-9`, no punctuation.

Either option out of range throws a `RangeError`.

```typescript
import { randomString } from "@sdxc/crypto";

let csrf = randomString({
	length: 32,
	alphabet: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+",
});
```

### Passwords

New hashes use scrypt at `ln=15, r=8, p=3` with a 16-byte salt and a 32-byte key, stored as `$scrypt$ln=15,r=8,p=3$<salt>$<key>`. Each hash records its own parameters, so a policy change needs no schema change.

#### `password.hash(secret: string): Promise<Result<string, CryptoError>>`

Hashes with the current policy and a fresh salt; the same password hashes differently every time.

#### `password.verify(stored: string, secret: string): Promise<Result<boolean, CryptoError>>`

A wrong password is `success(false)`. A stored value in another format fails with `MalformedHashError`, and a well-formed one tagged with another algorithm with `UnsupportedAlgorithmError`.

#### `password.needsRehash(stored: string): boolean`

`true` when the stored hash uses weaker parameters than current policy, or is not in this package's format.

#### `password.recognizes(stored: string): boolean`

`true` when the value is this package's scrypt format under any parameters; `false` for a foreign hash such as bcrypt.

### TOTP

[RFC 6238](https://www.rfc-editor.org/rfc/rfc6238) one-time passwords, defaulting to what authenticator apps assume: SHA-1, 6 digits, a 30-second step.

#### `totp.generateSecret(options?: totp.SecretOptions): string`

A random base32 secret from `options.bytes` of entropy (default `20`).

#### `totp.code(secret: string, options?: totp.CodeOptions): Promise<Result<string, CryptoError>>`

The code for a secret at `options.at` (a `Date` or epoch milliseconds, default now), with `options.step` (seconds), `options.digits` (at most `10`) and `options.algorithm` (`"SHA-1"`, `"SHA-256"` or `"SHA-512"`).

#### `totp.verify(secret: string, code: string, options?: totp.VerifyOptions): Promise<Result<boolean, CryptoError>>`

Accepts a code from the current step or `options.window` steps either side (default `1`), plus every `totp.code` option, which must match how the code was generated. Runs in constant time, and a code that is not all digits is a mismatch.

#### `totp.uri(secret: string, options: totp.UriOptions): string`

The `otpauth://` enrollment URI for a QR code. `options.issuer` and `options.account` name the entry; `digits`, `step` and `algorithm` are carried along so the app generates matching codes.

### Symmetric encryption

AES-GCM with a random IV per call, in a versioned `v1.<iv>.<ciphertext>` envelope that carries the authentication tag.

#### `importKey(raw: string): Promise<Result<CryptoKey, CryptoError>>`

Imports base64url key material of 16, 24 or 32 bytes as a non-extractable AES-GCM key. Fails with `InvalidEncodingError` for text that is not base64url and `InvalidKeyError` for the wrong size.

#### `seal(key: CryptoKey, plaintext: string): Promise<Result<string, CryptoError>>`

Encrypts a string into an envelope. Sealing the same value twice gives different envelopes, so pair it with `sha256` when the value must also be looked up.

#### `open(key: CryptoKey, sealed: string): Promise<Result<string, CryptoError>>`

Decrypts an envelope. Fails with `InvalidEnvelopeError` for a malformed or unknown-version envelope, and `DecryptionError` for a wrong key or tampered ciphertext alike.

### Command line

`sdxc-crypto` runs from a terminal or a script through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one:

```sh
sdxc pkg crypto --help
```

The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/crypto -p @sdxc/cli -p @remix-run/data-schema sdxc-crypto --help`.

Input is a file path, or stdin when the path is `-` or absent. Keys, TOTP secrets and passwords come from a file, stdin or a named environment variable, never the command line; a key or secret file drops one trailing newline.

Every command exits 0 when it succeeds, 1 when `hmac --verify` or `scrypt verify` finds a mismatch, and 2 on bad usage or unreadable input.

- `token`: prints a random base64url secret. `--bytes N` of entropy (default `32`), `--prefix` joined with `_`, and `--no-newline` to print the token alone.
- `hash [input]`: prints a digest. `--alg sha256|sha384|sha512` (default `sha256`), `--encoding hex|base64|base64url` (default `hex`), `--json`.
- `hmac [input]`: prints an HMAC under a key from `--key-file <path>` or `--key-env <NAME>`. `--alg SHA-1|SHA-256|SHA-384|SHA-512` (default `SHA-256`), `--verify <hex>` to check a signature instead, `--encoding`, `--json`.
- `totp`: prints the current code for a base32 secret from `--secret-file <path>` or `--secret-env <NAME>`. `--digits N` (default `6`), `--step <seconds>` (default `30`), `--algorithm SHA-1|SHA-256|SHA-512` (default `SHA-1`), `--at <date-time>` for another moment, `--json`.
- `scrypt hash`: hashes a password piped on stdin, or typed at a terminal, into a `$scrypt$` string.
- `scrypt verify <stored>`: checks a password from stdin against a stored hash, quoted in single quotes; `--json`.

```sh
sdxc pkg crypto token --no-newline | cf workers secrets update API_KEY
sdxc pkg crypto hash release.tar.gz --alg sha512
sdxc pkg crypto hmac body.json --key-env WEBHOOK_SECRET --verify "$SIGNATURE"
sdxc pkg crypto totp --secret-file totp.txt
sdxc pkg crypto scrypt hash < password.txt
sdxc pkg crypto scrypt verify '$scrypt$ln=15,r=8,p=3$…$…' < password.txt
```

### Errors

Every failure extends `CryptoError`, so one `instanceof` check covers the package. Messages never carry the input, key or ciphertext, so an error is safe to log. Each subclass takes the fixed description it reports: `new InvalidEncodingError(encoding)`, `new MalformedHashError(reason)`, `new UnsupportedAlgorithmError(algorithm)`, `new InvalidKeyError(reason)`, `new InvalidEnvelopeError(reason)` and `new DecryptionError()`.

| Error                       | When                                                       |
| --------------------------- | ---------------------------------------------------------- |
| `CryptoError`               | Base class, and runtime Web Crypto failures                |
| `InvalidEncodingError`      | Text is not valid hex, base64, base64url, base32 or PEM    |
| `MalformedHashError`        | A stored password hash is in another format                |
| `UnsupportedAlgorithmError` | An algorithm name is well-formed but unsupported           |
| `InvalidKeyError`           | Key material is the wrong size or rejected by the runtime  |
| `InvalidEnvelopeError`      | A sealed value is not a `v1.<iv>.<ciphertext>` envelope    |
| `DecryptionError`           | Authenticated decryption failed for a well-formed envelope |

### Types

#### `BinaryLike`

`string | Uint8Array | ArrayBuffer`, accepted wherever the package takes bytes. Strings are read as UTF-8.

#### `Bytes`

`Uint8Array<ArrayBuffer>`, returned wherever the package produces bytes, and accepted directly by `crypto.subtle`.

#### `hmac.Options`, `hmac.Hash`

The `hash` option and its allowed names.

#### `randomToken.Options`

`bytes` and `prefix`.

#### `randomString.Options`

`length` and `alphabet`.

#### `totp.SecretOptions`, `totp.CodeOptions`, `totp.VerifyOptions`, `totp.UriOptions`, `totp.Algorithm`

The option objects of each `totp` function, and the allowed hash names.

## Pattern: Hash And Verify A Password

Hash at signup and store the string as is; at login, compare against it. A wrong password is a plain `false`, and only a stored value in another format is an error.

```typescript
import { password } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";

async function signUp(email: string, secret: string) {
	let hashed = await password.hash(secret);
	if (isFailure(hashed)) return new Response(null, { status: 500 });
	await createUser({ email, passwordHash: hashed.data });
	return new Response(null, { status: 201 });
}

async function logIn(email: string, secret: string) {
	let user = await findUserByEmail(email);
	if (!user) return new Response(null, { status: 401 });
	let valid = await password.verify(user.passwordHash, secret);
	if (isFailure(valid) || !valid.data) return new Response(null, { status: 401 });
	return new Response(null, { status: 204 });
}
```

## Pattern: Sign And Verify A Token

An HMAC over a base64url payload makes a compact token a server can hand out and check later without storing it. `hmac.verify` compares in constant time.

```typescript
import { Base64Url, hmac } from "@sdxc/crypto";
import { isFailure, unwrap } from "@sdxc/result";

interface Claims {
	sub: string;
	exp: number;
}

async function signToken(secret: string, claims: Claims): Promise<string> {
	let payload = Base64Url.encode(JSON.stringify(claims));
	let signature = unwrap(await hmac.sign(secret, payload));
	return `${payload}.${Base64Url.encode(signature)}`;
}

async function verifyToken(secret: string, token: string): Promise<Claims | null> {
	let [payload = "", signature = ""] = token.split(".");
	let mac = Base64Url.decode(signature);
	if (isFailure(mac)) return null;
	let valid = await hmac.verify(secret, payload, mac.data);
	if (isFailure(valid) || !valid.data) return null;
	let json = Base64Url.decode(payload);
	if (isFailure(json)) return null;
	let claims = JSON.parse(new TextDecoder().decode(json.data)) as Claims;
	return claims.exp > Date.now() / 1000 ? claims : null;
}
```

## Pattern: Upgrade Password Hashes On Login

Verify with the parameters the stored hash records, then re-hash under current policy while the plaintext is at hand. Accounts migrate on their next login.

```typescript
import { password } from "@sdxc/crypto";
import { isFailure, isSuccess } from "@sdxc/result";

async function login(user: { id: string; passwordHash: string }, secret: string) {
	if (!password.recognizes(user.passwordHash)) return verifyLegacy(user, secret);

	let valid = await password.verify(user.passwordHash, secret);
	if (isFailure(valid) || !valid.data) return false;

	if (password.needsRehash(user.passwordHash)) {
		let rehashed = await password.hash(secret);
		if (isSuccess(rehashed)) await savePasswordHash(user.id, rehashed.data);
	}
	return true;
}
```

## Pattern: API Keys With Hashed Lookup And Sealed Storage

A sealed value can be read back but never searched, because its IV changes every time. Store the digest to find the key and the envelope to show it again.

```typescript
import { Hex, importKey, open, randomToken, seal, sha256 } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let key = unwrap(await importKey(sealKeyMaterial));

let apiKey = randomToken({ prefix: "sk" });
await saveApiKey({
	lookupHash: Hex.encode(unwrap(await sha256(apiKey))),
	sealedKey: unwrap(await seal(key, apiKey)),
});

let presented = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
let record = await findApiKey(Hex.encode(unwrap(await sha256(presented))));
let revealed = record ? unwrap(await open(key, record.sealedKey)) : null;
```

## Pattern: Verify An Inbound Webhook Signature

Fail closed when the signing secret is missing; a malformed signature header is already a plain mismatch.

```typescript
import { hmac } from "@sdxc/crypto";
import { isFailure } from "@sdxc/result";

async function handleWebhook(request: Request, secret: string | undefined) {
	if (!secret) return new Response(null, { status: 500 });

	let body = await request.text();
	let signature = request.headers.get("x-signature") ?? "";

	let valid = await hmac.verify(secret, body, signature, { hash: "SHA-256" });
	if (isFailure(valid) || !valid.data) return new Response(null, { status: 401 });

	return new Response(null, { status: 204 });
}
```

## Pattern: Enroll A Second Factor With Recovery Codes

Show the URI as a QR code, confirm the factor once the user proves possession, and hand out base32 recovery codes stored as digests.

```typescript
import { Base32, Hex, randomBytes, sha256, totp } from "@sdxc/crypto";
import { isSuccess, unwrap } from "@sdxc/result";

let secret = totp.generateSecret();
let uri = totp.uri(secret, { issuer: "Acme", account: "ada@example.com" });

let confirmed = await totp.verify(secret, form.code, { window: 1 });
if (isSuccess(confirmed) && confirmed.data) {
	let recoveryCodes = Array.from({ length: 8 }, () => Base32.encode(randomBytes(10)));
	let hashes = await Promise.all(
		recoveryCodes.map(async (code) => Hex.encode(unwrap(await sha256(code)))),
	);
	await enableSecondFactor({ secret, recoveryCodeHashes: hashes });
}
```

## Pattern: Publish And Import A Public Key As PEM

Export a Web Crypto key as SPKI, armor it for a profile or a config file, and turn the PEM back into a verification key on the other side.

```typescript
import { Pem } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";

let algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

let spki = await crypto.subtle.exportKey("spki", keyPair.publicKey);
let publicKeyPem = unwrap(Pem.encode(spki, "PUBLIC KEY"));

let der = unwrap(Pem.decode(publicKeyPem, "PUBLIC KEY"));
let publicKey = await crypto.subtle.importKey("spki", der, algorithm, false, ["verify"]);
```

## Performance

Password hashing and digests against the libraries that do the same work:

- **scrypt**: one password at this package's policy (`N = 2^15, r = 8, p = 3`, a 32-byte key), against `node:crypto`'s `scrypt`, scrypt-js and `@noble/hashes`.
- **Digests**: SHA-256, HMAC-SHA256, SHA-1 and MD5, against `node:crypto`'s `createHash` and `createHmac` and `@noble/hashes`. Rows of small inputs time many calls, so they read above a hundredth of a millisecond.

The `@sdxc/crypto in browsers` column is the Web Crypto scrypt a browser resolves; Node, Bun and Workers run the native one. The `@sdxc/crypto/sync in browsers and Workers` column is the JavaScript digest those runtimes run; Node and Bun run `node:crypto`.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-14, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                      | @sdxc/crypto | @sdxc/crypto in browsers |  node:crypto | scrypt-js 3.0.1 | @noble/hashes 2.5.0 | @sdxc/crypto/sync | @sdxc/crypto/sync in browsers and Workers |
| ------------------------------ | -----------: | -----------------------: | -----------: | --------------: | ------------------: | ----------------: | ----------------------------------------: |
| hash a password (scrypt)       |  89.8 (91.9) |            207.9 (257.5) | 99.5 (124.0) |   295.7 (395.7) |       107.4 (120.3) |                   |                                           |
| SHA-256 of 32 B, 1,000 times   |   0.68 (1.0) |                          |  0.12 (0.34) |                 |         0.16 (0.17) |       0.13 (0.34) |                                 1.4 (1.8) |
| SHA-256 of 4 KB, 100 times     |   0.97 (1.3) |                          |  0.13 (0.14) |                 |         0.80 (0.84) |       0.13 (0.14) |                                 7.6 (7.8) |
| SHA-256 of 1 MB                |  0.32 (0.33) |                          |  0.29 (0.31) |                 |           1.9 (1.9) |       0.29 (0.31) |                               31.4 (32.6) |
| HMAC-SHA256 of 4 KB, 100 times |    1.0 (1.1) |                          |  0.14 (0.16) |                 |          0.89 (1.2) |       0.14 (0.15) |                                 7.9 (8.3) |
| SHA-1 of 1 MB                  |              |                          |  0.31 (0.40) |                 |           1.2 (1.3) |       0.28 (0.31) |                               53.5 (62.5) |
| MD5 of 1 MB                    |              |                          |    1.2 (1.3) |                 |           1.2 (1.2) |         1.1 (1.4) |                               19.9 (23.0) |

| Node 26.15.0                   |  @sdxc/crypto | @sdxc/crypto in browsers |   node:crypto | scrypt-js 3.0.1 | @noble/hashes 2.5.0 | @sdxc/crypto/sync | @sdxc/crypto/sync in browsers and Workers |
| ------------------------------ | ------------: | -----------------------: | ------------: | --------------: | ------------------: | ----------------: | ----------------------------------------: |
| hash a password (scrypt)       | 121.2 (123.6) |            233.9 (263.7) | 121.1 (122.3) |   425.3 (493.7) |       124.1 (125.5) |                   |                                           |
| SHA-256 of 32 B, 1,000 times   |     6.8 (7.1) |                          |   0.31 (0.61) |                 |         0.19 (0.22) |       0.33 (0.53) |                                 1.2 (1.3) |
| SHA-256 of 4 KB, 100 times     |    0.86 (1.0) |                          |   0.16 (0.26) |                 |          0.90 (1.2) |       0.15 (0.17) |                                 6.7 (7.2) |
| SHA-256 of 1 MB                |   0.34 (0.45) |                          |   0.31 (0.40) |                 |           2.1 (2.2) |       0.32 (0.46) |                               22.0 (28.1) |
| HMAC-SHA256 of 4 KB, 100 times |    0.96 (1.3) |                          |   0.19 (0.24) |                 |          0.96 (1.2) |       0.20 (0.25) |                                 7.6 (8.2) |
| SHA-1 of 1 MB                  |               |                          |   0.31 (0.34) |                 |           1.1 (1.3) |       0.31 (0.33) |                               37.4 (38.4) |
| MD5 of 1 MB                    |               |                          |     1.1 (1.1) |                 |           1.2 (1.3) |         1.1 (1.3) |                               19.7 (21.0) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/crypto": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
