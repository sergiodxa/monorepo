# @sdxc/openpgp

OpenPGP (RFC 9580) signing and verification on Web Crypto: ASCII armor, version 4 and 6 keys, cleartext signed messages and detached signatures.

## Installation

```sh
npm add @sdxc/openpgp
```

Every function answers a `Result` from [`@sdxc/result`](https://www.npmjs.com/package/@sdxc/result); failures are an `OpenPgpError` whose `code` names the step that failed. It runs on [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto) in Workers and browsers, and on `node:crypto` in Node and Bun, whose synchronous calls sign and verify faster; the answers are the same everywhere.

**Out of scope:** encryption and decryption, the web of trust (third-party certifications, trust signatures, ownertrust) and keyservers. Use GnuPG or Sequoia for those.

## Usage

### Generate a signing key

```typescript
import { generateKey } from "@sdxc/openpgp";
import { unwrap } from "@sdxc/result";

let key = unwrap(await generateKey({ userId: "Security <security@example.com>" }));
key.fingerprint; // 64 hex characters for a version 6 key
key.armor(); // -----BEGIN PGP PRIVATE KEY BLOCK-----
key.publicKey.armor(); // -----BEGIN PGP PUBLIC KEY BLOCK-----
```

The default is a version 6 Ed25519 key. GnuPG 2.2 and other RFC 4880 tools read only version 4 keys, so pass `version: 4` (Ed25519Legacy) when they must verify your signatures.

### Sign and verify a cleartext message

```typescript
import { readPrivateKey, readPublicKey, signCleartext, verifyCleartext } from "@sdxc/openpgp";
import { isSuccess, unwrap } from "@sdxc/result";

let key = unwrap(await readPrivateKey(armoredPrivateKey));
let signed = unwrap(await signCleartext("Contact: mailto:security@example.com\n", key));

let certificate = unwrap(await readPublicKey(armoredPublicKey));
let verified = await verifyCleartext(signed, certificate);
if (isSuccess(verified)) verified.data.text; // the signed text
```

### Detached signatures

```typescript
import { signDetached, verifyDetached } from "@sdxc/openpgp";

let signature = await signDetached(fileBytes, key); // { binary, armored }
let verified = await verifyDetached(fileBytes, armoredSignature, certificate);
```

### Passphrase-protected keys

```typescript
let locked = unwrap(await key.lock("correct horse battery staple"));
let unlocked = await readPrivateKey(locked.armor(), { passphrase: "correct horse battery staple" });
```

## API

### `generateKey(options?): Promise<Result<PrivateKey>>`

Generates an Ed25519 signing key with its self-signatures. The options are `userId`, `version` (`6` or `4`), `algorithm` (`"ed25519"`, or `"ed25519-legacy"` for version 4) and `date`.

### `readPrivateKey(input, options?)` / `readPublicKey(input)`

Reads the first key in armored text or binary packets. `readPublicKey` also accepts a private key block and drops its secrets. A protected private key reads `locked` unless `passphrase` is given. Unlocking supports AEAD with GCM, CFB and version 4 MalleableCFB keys under Simple, Salted or Iterated-and-Salted S2K, which covers every key GnuPG exports. Argon2, OCB and EAX keys answer `unsupported`, because Web Crypto cannot compute them.

### `PrivateKey` / `PublicKey`

`fingerprint`, `keyId`, `version`, `userIds`, `toBytes()` and `armor()`. `PrivateKey` adds `publicKey`, `locked`, `unlock(passphrase)` and `lock(passphrase)`. `lock()` uses Iterated-and-Salted SHA-256 (16 MiB), HKDF and AES-256-GCM. `parts` exposes the packets.

### `signCleartext(text, key, options?)` / `verifyCleartext(message, keys)`

A cleartext signed message (RFC 9580 §7). Trailing whitespace is removed from each line, lines starting with `-` or `From ` are dash-escaped, and a version 4 key adds the `Hash` header. Verification accepts one certificate or a list. It answers the signed text and a `VerifiedSignature` with `signingKey`, `primaryKey`, `created`, `hash` and `text`.

### `signDetached(data, key, options?)` / `verifyDetached(data, signature, keys)`

A detached signature: binary (type 0x00) by default, or a text signature with `text: true`. Signing answers `{ binary, armored }`.

### `readCleartext(message)`

Splits a cleartext signed message into `text`, `hashes` and binary `signature` without verifying it. It fails on any armor header other than `Hash`.

### `verifyKey(certificate)`

Checks every self-signature and answers the primary key's status (`revoked`, `expires`, `canSign`, `bound`), each User ID's certification and each subkey's binding.

### `inspectKey(key)` / `readSignatures(input)`

`inspectKey` reports a key's algorithm, creation, expiry and status for the primary key and each subkey, each User ID's certification, and whether it holds secret material. `readSignatures` reads the issuer, algorithm, hash and creation time of each signature in a cleartext message or a detached signature without verifying them, so a failed check can name the key it needed.

### `armor(type, data, options?)` / `dearmor(text)` / `crc24(data)`

ASCII armor for `"message"`, `"public-key"`, `"private-key"` and `"signature"`. The CRC24 footer is written only with `checksum: true`, and is reported but never refused when read.

### `readPackets(bytes)` / `writePacket(type, body)`

Packet framing in both header formats, including partial body lengths.

### Algorithms

Signing and verification support Ed25519 (v6 ID 27, and v4), Ed25519Legacy (v4), ECDSA on P-256, P-384 and P-521, and RSA PKCS#1 v1.5. The hash is SHA-256, SHA-384 or SHA-512, and signatures default to SHA-512. Signatures over MD5, SHA-1 or RIPEMD-160 are refused.

## Pattern: Sign a security.txt

RFC 9116 recommends serving security.txt as an OpenPGP cleartext signed message:

```typescript
import { readPrivateKey, signCleartext } from "@sdxc/openpgp";
import { isSuccess } from "@sdxc/result";

let key = await readPrivateKey(env.SECURITY_TXT_SIGNING_KEY);
let body = "Contact: mailto:security@example.com\nExpires: 2027-01-01T00:00:00Z\n";
let signed = isSuccess(key) ? await signCleartext(body, key.data) : null;
return new Response(signed && isSuccess(signed) ? signed.data : body, {
	headers: { "Content-Type": "text/plain; charset=utf-8" },
});
```

A key made with GnuPG works as is: `gpg --armor --export-secret-keys <fingerprint>`.

## Command line

```sh
sdxc pkg openpgp --help
```

`sdxc pkg openpgp` runs through [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit), which uses the version your project installs or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/openpgp -p @sdxc/cli -p @remix-run/data-schema sdxc-openpgp --help`.

```sh
sdxc-openpgp keygen --user-id "Security <security@example.com>" --public-out public.asc > private.asc
sdxc-openpgp sign security.txt --key-file private.asc > security.txt.signed   # cleartext signed message
sdxc-openpgp sign release.tar.gz --detach --key-env PGP_KEY > release.tar.gz.asc
sdxc-openpgp verify security.txt.signed --key-file public.asc
sdxc-openpgp verify release.tar.gz --signature release.tar.gz.asc --key-file public.asc --json
sdxc-openpgp inspect public.asc                                                 # fingerprint, User IDs, algorithms, expiry
```

Files come from a path or stdin, private keys from `--key-file` or `--key-env`, and passphrases from `--passphrase-file` or `--passphrase-env`. `verify` and `inspect` take `--json`. `verify` exits 1 on a bad, missing or unknown signature, naming the issuer's Key ID and fingerprint, and 2 when its input or key cannot be read.

## Performance

Each row times this package against [OpenPGP.js](https://www.npmjs.com/package/openpgp), the
OpenPGP library most installed from npm, on keys OpenPGP.js generates in each process: version 4
Ed25519 (with its Curve25519 encryption subkey, as GnuPG makes them), version 6 Ed25519, and
RSA-4096. Before timing, every process checks that a signature from either library verifies
with the other and that both sign with SHA-512. Each library reads a key once and reuses it,
and the rows marked ×100 make 100 calls in sequence, as checking a run of signed commits does.

- **read**: an armored public key, or an unprotected private key, to its fingerprint.
- **verify**: an armored detached signature over a Git commit object, a cleartext signed
  security.txt (RFC 9116), and a detached signature over a 4 MB download.
- **sign**: the same commit, security.txt and download, armored.
- **armor** and **dearmor**: a 4 MB `PGP MESSAGE` block.

OpenPGP.js caches a key's self-signature checks after the first one, and so does this package;
both check the data signature, and the signing key's expiry and revocation, on every call.
OpenPGP.js reads the CRC24 footer without checking it, while this package checks it and
reports the result.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                      | @sdxc/openpgp | openpgp 6.3.3 |
| ---------------------------------------------- | ------------: | ------------: |
| read an Ed25519 public key ×100                |    0.75 (1.2) |     2.2 (2.5) |
| read an RSA-4096 public key ×100               |     1.3 (1.8) |     2.6 (2.7) |
| read an Ed25519 private key ×100               |    0.79 (1.2) |     2.3 (2.6) |
| verify a Git commit signature (Ed25519) ×100   |     2.7 (3.4) |     5.2 (6.2) |
| verify a signed security.txt (v6 Ed25519) ×100 |     2.9 (3.5) |     5.1 (7.6) |
| verify a 4 MB download signature (RSA-4096)    |     4.6 (4.9) |   30.7 (33.9) |
| verify a 4 MB download signature (Ed25519)     |     2.3 (2.3) |   28.7 (30.4) |
| sign a Git commit (Ed25519) ×100               |     1.8 (2.7) |     4.3 (4.7) |
| sign a security.txt (v6 Ed25519) ×100          |     1.8 (2.5) |     3.4 (3.9) |
| sign a 4 MB download (Ed25519)                 |     2.3 (2.3) |     2.7 (3.5) |
| armor a 4 MB message                           |    0.80 (1.5) |     2.1 (2.9) |
| dearmor a 4 MB message                         |     1.3 (1.7) |     6.5 (7.2) |

| Node 26.15.0                                   | @sdxc/openpgp | openpgp 6.3.3 |
| ---------------------------------------------- | ------------: | ------------: |
| read an Ed25519 public key ×100                |     1.2 (1.2) |     2.5 (2.7) |
| read an RSA-4096 public key ×100               |     1.7 (1.9) |     3.0 (3.4) |
| read an Ed25519 private key ×100               |     1.3 (1.4) |     2.7 (3.0) |
| verify a Git commit signature (Ed25519) ×100   |     5.0 (5.3) |     7.9 (8.7) |
| verify a signed security.txt (v6 Ed25519) ×100 |     5.0 (5.2) |     7.8 (8.7) |
| verify a 4 MB download signature (RSA-4096)    |     4.6 (4.8) |   44.6 (45.4) |
| verify a 4 MB download signature (Ed25519)     |     2.3 (2.4) |   42.9 (44.6) |
| sign a Git commit (Ed25519) ×100               |     3.7 (3.9) |     6.9 (7.5) |
| sign a security.txt (v6 Ed25519) ×100          |     3.6 (3.7) |     5.7 (6.3) |
| sign a 4 MB download (Ed25519)                 |     2.3 (2.3) |     2.7 (3.2) |
| armor a 4 MB message                           |     2.1 (2.6) |     3.6 (4.1) |
| dearmor a 4 MB message                         |     1.4 (1.5) |     4.4 (5.7) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/openpgp": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
