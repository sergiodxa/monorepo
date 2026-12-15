# @sdxc/jwt

JWT payload classes and the keys that sign them: ECDSA, RSA (PKCS#1 v1.5 and PSS), Ed25519 and
HMAC.

Each kind of token is a class: the registered claims arrive as typed accessors, a subclass adds
its own, and signing, verifying and decoding all hand back an instance of that class. The `JWK`
namespace covers a key's whole life: generating, storing, importing, publishing as a JWKS and
resolving someone else's JWKS for verification.

## Installation

```sh
npm add @sdxc/jwt
```

Signing and verification run on [`jose`](https://www.npmjs.com/package/jose). The core also uses
`@sdxc/duration` (duration strings for time claims), `@sdxc/result` (`JWK.thumbprint`) and
`@sdxc/uuid` (key ids and `jti`s); `@remix-run/data-schema` and `@sdxc/cli` are optional peers that only the `sdxc-jwt`
command line needs, so a library install leaves them out. Three entry points: `@sdxc/jwt` (`JWT`,
`SecurityEventToken`, `DPoPProof`, `JWK`, `tokenHash`, `MalformedJWTError`, `KeyStorage`),
`@sdxc/jwt/algorithm` (the algorithm names alone) and `@sdxc/jwt/r2` (key storage over a
Cloudflare R2 bucket).

## Usage

### Describe a kind of token

Subclass `JWT` and read each claim the token carries through `this.parser`, which type-checks it.

```typescript
import { JWT } from "@sdxc/jwt";

export class IdToken extends JWT {
	override get subject() {
		return this.parser.string("sub");
	}

	get email() {
		return this.parser.string("email");
	}
}
```

### Issue a token

`JWK.signingKeys` loads the keys from storage, minting an ES256 key the first time. Time claims
accept a duration measured from now.

```typescript
import { JWK } from "@sdxc/jwt";
import { createR2KeyStorage } from "@sdxc/jwt/r2";
import { env } from "cloudflare:workers";

import { IdToken } from "./id-token.js";

let keys = await JWK.signingKeys(createR2KeyStorage(env.KEYS));

let token = new IdToken({
	iss: "https://auth.example.com",
	sub: "user-123",
	aud: "client-abc",
	email: "ada@example.com",
	iat: "0s",
	exp: "1h",
});

let signed = await token.sign(JWK.Algorithm.ES256, keys);
```

### Publish the key set

```typescript
let jwks = JWK.toJSON(keys);

return Response.json(jwks); // served at /.well-known/jwks.json
```

### Verify a token

Point a resolver at the issuer's JWKS once and keep it; `verify` answers an instance of the class
it is called on.

```typescript
import { JWK } from "@sdxc/jwt";

import { IdToken } from "./id-token.js";

let keys = await JWK.importRemote(new URL("https://auth.example.com/.well-known/jwks.json"));

let idToken = await IdToken.verify(rawToken, keys, {
	issuer: "https://auth.example.com",
	audience: "client-abc",
	algorithms: [JWK.Algorithm.ES256],
});

idToken.subject; // "user-123"
idToken.email; // "ada@example.com"
```

### Sign with a key you already hold

`signWith` takes a client secret, a PKCS#8 PEM, a JWK or a `CryptoKey`, which is what
`client_secret_jwt`, `private_key_jwt` (RFC 7523) and JAR request objects (RFC 9101) sign with.

```typescript
import { JWT } from "@sdxc/jwt";

let claims = { iss: clientId, sub: clientId, aud: tokenEndpoint, jti, exp: "1m" } as const;

let secretJwt = await new JWT(claims).signWith(clientSecret, { alg: "HS256" });
let privateKeyJwt = await new JWT(claims).signWith(privateJwk, { alg: "PS256" }); // kid from the JWK
let requestObject = await new JWT({ client_id: clientId, ...params }).signWith(privateJwk, {
	alg: "ES256",
	header: { typ: "oauth-authz-req+jwt" },
});
```

### Verify an ID token as a relying party

```typescript
import { JWK, JWT, tokenHash } from "@sdxc/jwt";

let idToken = await JWT.verify(raw, keys, {
	issuer,
	audience: [clientId],
	algorithms: [JWK.Algorithm.RS256, JWK.Algorithm.ES256],
	clockTolerance: 30,
	maxAuthAge: 300, // the max_age you sent
	requiredClaims: ["nonce"],
});

let alg = idToken.protectedHeader?.alg ?? "";
if (idToken.payload.at_hash !== (await tokenHash(accessToken, alg))) throw new Error("at_hash");
```

A provider that signs ID tokens with the client secret (OpenID Connect Core §10.1) is verified with
the secret itself, and HMAC has to be listed:

```typescript
await JWT.verify(raw, clientSecret, { issuer, audience: clientId, algorithms: ["HS256"] });
```

### Send a DPoP proof

```typescript
import { DPoPProof, JWK } from "@sdxc/jwt";

let keyPair = await JWK.importKeyPair(await JWK.generateKeyPair(JWK.Algorithm.ES256));

let proof = await DPoPProof.issue(keyPair, { method: "GET", url, accessToken, nonce });
await fetch(url, { headers: { authorization: `DPoP ${accessToken}`, dpop: proof } });
```

### Issue a Security Event Token

`SecurityEventToken` is an RFC 8417 SET: typed `secevent+jwt`, with `iss`, `iat`, `jti`, `aud`
and a map of event URI to payload. `create` fills `jti` and `iat`; `verify` refuses a SET with no
events or with an `exp`.

```typescript
import { JWK, SecurityEventToken } from "@sdxc/jwt";

let set = await SecurityEventToken.create({
	issuer: "https://idp.example.com/",
	audience: "https://rp.example.com/",
	subjectId: { format: "email", email: "user@example.com" },
	events: {
		"https://schemas.openid.net/secevent/risc/event-type/account-disabled": { reason: "hijacking" },
	},
}).sign(JWK.Algorithm.ES256, keys);

let event = await SecurityEventToken.verify(set, issuerKeys, { issuer, audience });
event.events; // { "https://schemas.openid.net/…/account-disabled": { reason: "hijacking" } }
event.subjectId; // { format: "email", email: "user@example.com" }
```

## API

### `JWT`

A claim set with the registered claims as accessors. Use it directly, or subclass it per kind of
token.

#### `new JWT(payload?: JWT.PayloadInput)`

Wraps a claim set, `{}` by default. `exp`, `iat` and `nbf` take seconds since the epoch or a
duration string (`"1h"`) measured from construction; `payload` holds the resolved seconds. A
claim with no accessor still reads by name (`null` when absent), and assigning an unknown property
writes it into the payload.

#### `jwt.payload`

The resolved claim set the accessors read and `sign` signs.

#### `jwt.parser`

Protected, for subclass accessors: `has(key)`, `get(key)`, `string(key)`, `number(key)`,
`boolean(key)` and `object(key)` (a parser over a nested object). Every read but `has` throws when
the claim is absent or holds another JSON type, so guard an optional claim with `has`.

#### Registered claim accessors

| Accessor         | Claim | Type                         | Writable |
| ---------------- | ----- | ---------------------------- | -------- |
| `audience`       | `aud` | `string \| string[] \| null` | yes      |
| `expirationTime` | `exp` | `number \| null`             | yes      |
| `expiresIn`      | `exp` | `number \| null`             | no       |
| `expiresAt`      | `exp` | `Date \| null`               | no       |
| `expired`        | `exp` | `boolean`                    | no       |
| `issuedAt`       | `iat` | `Date \| null`               | yes      |
| `issuer`         | `iss` | `string \| null`             | yes      |
| `id`             | `jti` | `string \| null`             | yes      |
| `notBefore`      | `nbf` | `Date \| null`               | yes      |
| `subject`        | `sub` | `string \| null`             | yes      |

Absent claims read `null`, and setting `null` drops the claim. `expiresIn` is the seconds left
(negative once past), and `expired` is `true` once it reaches zero; `verify` is what enforces
expiry.

#### `jwt.sign(algorithm: JWK.Algorithm, jwks: JWK.SigningKey[]): Promise<string>`

Signs with the first key generated for `algorithm`, writes its id as the header `kid`, and answers
the compact token. Throws when no key matches. `JWT.sign(jwt, algorithm, jwks)` is the static form.

#### `jwt.signWith(key: JWT.SignWithKey, options: JWT.SignWithOptions): Promise<string>`

Signs with a key the caller holds. `key` is an HMAC secret (`string` keyed with its UTF-8 bytes, or
a `Uint8Array`) under an `HS*` algorithm, a PKCS#8 PEM string under any other, a JWK (private, or
`oct` for HMAC) or a `CryptoKey`. `options.alg` picks the algorithm; a JWK whose `alg` disagrees
is refused. The header is `alg`, the class's `typ`, the JWK's `kid` and anything in
`options.header`; set `typ` or `kid` to `null` to leave it out. `JWT.signWith(jwt, key, options)`
is the static form.

#### `jwt.signEmbedded(keyPair: JWT.EmbeddableKey): Promise<string>`

Signs with the pair's own algorithm and carries its public JWK in the header instead of a `kid`,
as an RFC 9449 DPoP proof does. `JWT.verifyEmbedded(token, options?)` verifies such a token
against that header key and answers `{ token, jwk }`; a header carrying a private key fails.

#### `jwt.protectedHeader`

The header (`alg`, `kid`, `typ`, …) of a token that came from `verify`, `verifyEmbedded` or
`decode`; `null` on one built in memory.

#### `jwt.toJSON(): Record<string, unknown>`

The getters declared on the instance's own class, as a plain object.

#### `JWT.verify(token: string, keys: JWT.VerificationInput, options?: JWT.VerifyOptions): Promise<JWT>`

Checks the signature, `exp`, `nbf` and any `issuer`/`audience` given, and answers an instance of
the calling class with `protectedHeader` set; any failure throws. `keys` is a `VerificationKey[]`,
a resolver from `importLocal`/`importRemote`, or an HMAC secret (text or bytes). The key is picked
per token by its `kid`, key type and algorithm, so a set can hold several keys.

Pass `algorithms` to accept only the ones you expect. Left out, it is every asymmetric
`JWK.Algorithm`: HMAC is accepted only when listed, and `none` is refused even when listed.
`Ed25519` also accepts tokens and key sets that use the deprecated `EdDSA` name (RFC 9864).

`options` takes jose's checks (`issuer`, `audience` as one value or a list, `clockTolerance`,
`maxTokenAge`, `requiredClaims`, `subject`, `typ`, `currentDate`) plus `maxAuthAge`, the OIDC
`max_age` check: `auth_time` must be present and no older than it (seconds or a duration string).
A failed claim check throws jose's `JWTClaimValidationFailed` naming the claim.

A subclass that sets `static override type = "at+jwt"` signs with that `typ` header, and its
`verify` refuses a token of any other type (explicit typing, RFC 8725).

#### `JWT.decode(token: string): JWT`

Reads the claims and header without verifying them, as an instance of the calling class with
`protectedHeader` set. Use it to decide how to verify (reading `iss` or `kid` to pick a key set),
then `verify`. Input that is not a JWT (wrong segment count, bad base64url, a header or claim set
that is not a JSON object) throws `MalformedJWTError`, with the parse failure as its `cause`.

### `DPoPProof`

A `JWT` subclass for RFC 9449 proofs, typed `dpop+jwt`, with `method` (`htm`), `uri` (`htu`),
`accessTokenHash` (`ath`) and `nonce` accessors.

- `DPoPProof.issue(keyPair, { method, url, nonce?, accessToken? })`: signs a proof with the pair's
  own algorithm (any asymmetric one) and its public JWK in the header. Fills `jti` and `iat`,
  upper-cases `htm`, strips the query and fragment from `htu`, and sets `ath` to the base64url
  SHA-256 of `accessToken` when given.
- `DPoPProof.verifyEmbedded(proof, options?)`: verifies against the header key and answers
  `{ token, jwk }`, so the server can compare `JWK.thumbprintOrThrow(jwk)` with `cnf.jkt`.

### `tokenHash(value: string, alg: string): Promise<string>`

The OIDC `at_hash`/`c_hash` value: base64url of the left half of `value`'s hash, SHA-256, -384 or
-512 by the `alg`'s size (SHA-512 for `Ed25519`/`EdDSA`). Throws a `TypeError` for an unknown
`alg`.

### `SecurityEventToken`

A `JWT` subclass for RFC 8417 Security Event Tokens; subclass it for a SET profile.

- `SecurityEventToken.create(input)`: `issuer`, `audience` and `events`, plus optional `id`
  (`jti`), `issuedAt`, `subject`, `subjectId`, `transaction` (`txn`) and `timeOfEvent` (`toe`)
- `SecurityEventToken.verify(...)`: `JWT.verify` plus RFC 8417's claim rules; a failure throws
  jose's `JWTClaimValidationFailed` naming the claim
- `events`, `transaction`, `timeOfEvent` and `subjectId` accessors; `subjectId` types RFC 9493's
  `email`, `iss_sub` and `opaque` formats and reads any other format as given

### `JWK`

#### `JWK.Algorithm`

The supported algorithms, each signing and verifying:

| Algorithm                 | Key                | Notes                                     |
| ------------------------- | ------------------ | ----------------------------------------- |
| `ES256`, `ES384`, `ES512` | `EC` P-256/384/521 | `ES256` is what `signingKeys` mints       |
| `RS256`, `RS384`, `RS512` | `RSA`              | PKCS#1 v1.5; generated pairs are 2048-bit |
| `PS256`, `PS384`, `PS512` | `RSA`              | PSS, salt as long as the hash             |
| `Ed25519`                 | `OKP`              | also accepts the deprecated `EdDSA` name  |
| `HS256`, `HS384`, `HS512` | secret or `oct`    | verified only when listed in `algorithms` |

`JWK.AsymmetricAlgorithm` and `JWK.HmacAlgorithm` name the two groups. The names also ship alone
from `@sdxc/jwt/algorithm`:

```typescript
import * as Algorithm from "@sdxc/jwt/algorithm";
import { PS256 } from "@sdxc/jwt/algorithm";
```

#### `JWK.generateKeyPair(alg: JWK.Algorithm): Promise<JWK.SerializedKeyPair>`

Generates an extractable key pair as PEM strings, a UUID `id` and a millisecond timestamp, ready
for `JSON.stringify` into a bucket or columns. Throws for an `HS*` algorithm, which has no pair.

#### `JWK.importKeyPair(value: JWK.SerializedKeyPair): Promise<JWK.KeyPair>`

Imports a stored pair into `CryptoKey` objects, attaching the public half as a JWK with `kid` and
`use: "sig"`. The private key stays non-extractable. Each call imports two keys, so cache the
result.

#### `JWK.signingKeys(storage: KeyStorage): Promise<JWK.KeyPair[]>`

Loads every key stored under `signing:key:<id>`, newest first, which is the order `sign` picks
from. When none is unexpired, it mints and stores an ES256 key first.

#### `JWK.importLocal(jwks: jose.JSONWebKeySet): Promise<JWK.KeyResolver>`

A resolver over a key set already in hand.

#### `JWK.importRemote(url: URL, options?: JWK.RemoteOptions): Promise<JWK.KeyResolver>`

A resolver over a JWKS endpoint. It fetches on first use, holds the result, and refetches (at most
once per cooldown) when a token names an unknown `kid`, which carries verifiers through a key
rotation. Create it once per process. Options, in milliseconds:

- `timeoutDuration` (default 5000): how long one request may take
- `cooldownDuration` (default 30000): the least time between two fetches, so a flood of tokens
  naming unknown `kid`s cannot hammer the endpoint
- `cacheMaxAge` (default 600000): how long a fetched set is trusted before the next token refetches
- `headers`: sent on every request
- `signal`: an `AbortSignal` that cancels every fetch the resolver makes once aborted
- `[customFetch]`: jose's hook (`import { customFetch } from "jose"`) for a fetch of your own, such
  as one going through a proxy; it receives the combined timeout and `signal`

#### `JWK.toJSON(keys: JWK.KeyPair[]): JWK.PublishedKeySet`

The JWKS document for `/.well-known/jwks.json`: each entry carries `kty`, `kid`, `alg` and only the
public parameters (`crv`/`x`/`y` for `EC`, `crv`/`x` for `OKP`, `e`/`n` for `RSA`). Throws on any
other key type.

#### `JWK.thumbprint(jwk: jose.JWK): Promise<Result<string, Error>>`

The key's RFC 7638 SHA-256 thumbprint, base64url, which Web Bot Auth uses as `keyid`. A private
JWK and its public half share one thumbprint; a key missing a required member is a failure.
`JWK.thumbprintOrThrow(jwk)` answers the same value as a plain `Promise<string>` that rejects
instead, for callers that don't use `@sdxc/result` (or `unwrap(await JWK.thumbprint(jwk))`).

#### Types

```typescript
interface KeyPair {
	id: string; // the `kid`
	alg: Algorithm;
	public: jose.CryptoKey;
	private: jose.CryptoKey;
	created: Date;
	expired?: Date; // set once retired from signing
	jwk: jose.JWK; // public half, ready to publish
}

interface SerializedKeyPair {
	id: `${string}-${string}-${string}-${string}-${string}`;
	alg: Algorithm;
	publicKey: string; // SPKI PEM
	privateKey: string; // PKCS#8 PEM
	created: number; // epoch milliseconds
	expired?: Date;
}

interface SigningKey {
	id: string;
	alg: string;
	private: jose.CryptoKey;
}

interface VerificationKey {
	jwk: jose.JWK;
}
```

A `KeyPair` satisfies both `SigningKey` and `VerificationKey`. `JWK.KeyResolver` is
`jose.JWTVerifyGetKey`; `JWK.VerificationKeys` is `KeyResolver | VerificationKey[]`;
`JWK.RemoteOptions` is `jose.RemoteJWKSetOptions` plus `signal`. `JWK.PublishedKeySet` is `{ keys:
PublishedKey[] }`, where `JWK.PublishedKey` is a JWKS entry with a required `kty`.

### `KeyStorage`

The store `JWK.signingKeys` reads and writes: `File` values under string keys, listed by prefix.
Each method may be synchronous or return a promise.

```typescript
interface KeyStorage {
	get(key: string): File | null | Promise<File | null>;
	list(options?: KeyStorageListOptions): KeyStorageListResult | Promise<KeyStorageListResult>;
	set(key: string, file: File): void | Promise<void>;
}

interface KeyStorageListOptions {
	cursor?: string;
	limit?: number;
	prefix?: string;
}

interface KeyStorageListResult {
	cursor?: string; // present only while more pages remain
	files: { key: string }[];
}
```

`get` answers `null` for an unknown key, `list` pages entries whose key starts with `prefix`, and
`set` replaces what is stored. Keep every key ever written so every token it signed stays
verifiable.

### `createR2KeyStorage(bucket: R2KeyBucket): KeyStorage`

From `@sdxc/jwt/r2`. A `KeyStorage` over a Cloudflare R2 bucket, so every Worker issuing for one
issuer shares the same keys. Files read back with the name, type and upload time they were stored
with. `R2KeyBucket` is the `get`/`list`/`put` part of a bucket binding, which an `R2Bucket`
satisfies; `R2KeyObject` is what its `get` answers.

## Pattern: An Issuer In A Worker

Sign tokens and serve the matching JWKS from the same R2-backed key set.

```typescript
import { JWK, JWT } from "@sdxc/jwt";
import { createR2KeyStorage } from "@sdxc/jwt/r2";
import { generateUUID } from "@sdxc/uuid/v4";
import { env } from "cloudflare:workers";

let ISSUER = "https://auth.example.com";

export default {
	async fetch(request: Request) {
		let url = new URL(request.url);
		let keys = await JWK.signingKeys(createR2KeyStorage(env.KEYS));

		if (url.pathname === "/.well-known/jwks.json") {
			return Response.json(JWK.toJSON(keys));
		}

		let token = new JWT({ iss: ISSUER, sub: "user-123", aud: "api", iat: "0s", exp: "15m" });
		token.id = generateUUID();

		return Response.json({ access_token: await token.sign(JWK.Algorithm.ES256, keys) });
	},
};
```

## Pattern: Verifying An Upstream ID Token

Hold one resolver per provider, pin `algorithms` to what the provider's discovery document lists,
and treat every failure as "not authenticated". Subclass getters throw on a missing or mistyped
claim, so read them inside the same `try`.

```typescript
import { JWK, JWT } from "@sdxc/jwt";

class ProviderIdToken extends JWT {
	get email() {
		return this.parser.string("email");
	}

	get emailVerified() {
		return this.parser.has("email_verified") && this.parser.boolean("email_verified");
	}
}

let KEYS = JWK.importRemote(new URL("https://accounts.example.com/.well-known/jwks.json"));

export async function verifyIdToken(raw: string, clientId: string) {
	try {
		let token = await ProviderIdToken.verify(raw, await KEYS, {
			issuer: "https://accounts.example.com",
			audience: clientId,
			algorithms: [JWK.Algorithm.RS256],
			clockTolerance: 60,
		});
		if (!token.emailVerified) return null;
		return { subject: token.subject, email: token.email };
	} catch {
		return null;
	}
}
```

## Pattern: Several Issuers, One Verifier

`decode` reads `iss` before anything is trusted, to pick which key set verifies the token.

```typescript
import { JWK, JWT } from "@sdxc/jwt";

let ISSUERS = new Map([
	[
		"https://auth.example.com",
		JWK.importRemote(new URL("https://auth.example.com/.well-known/jwks.json")),
	],
	["https://login.example.org", JWK.importRemote(new URL("https://login.example.org/keys"))],
]);

export async function verify(raw: string) {
	let issuer = JWT.decode(raw).issuer;
	let keys = issuer ? ISSUERS.get(issuer) : undefined;
	if (!issuer || !keys) return null;

	return JWT.verify(raw, await keys, { issuer, audience: "api" });
}
```

## Pattern: Rotating Signing Keys

A rotation adds a key. Store a new pair under `signing:key:<id>`; `signingKeys` returns it first,
so it signs from then on, while the older keys stay in the JWKS and keep verifying what they signed.
Keep a retired key stored for at least as long as its tokens live.

```typescript
import { JWK } from "@sdxc/jwt";
import { createR2KeyStorage } from "@sdxc/jwt/r2";
import { env } from "cloudflare:workers";

let storage = createR2KeyStorage(env.KEYS);
let pair = await JWK.generateKeyPair(JWK.Algorithm.ES256);

await storage.set(
	`signing:key:${pair.id}`,
	new File([JSON.stringify(pair)], "jwks.json", { type: "application/json" }),
);

let keys = await JWK.signingKeys(storage); // keys[0].id === pair.id
```

Deploy verifiers that resolve keys by `kid` before the issuer publishes a second key; a verifier
built on `JWK.importRemote` picks the new key up the first time a token names it.

## Pattern: Keys In A Database

When keys live in rows, `generateKeyPair` and `importKeyPair` are all you need; the imported
pairs work with `sign` and `JWK.toJSON` exactly like `signingKeys` output.

```typescript
import { JWK } from "@sdxc/jwt";

let serialized = await JWK.generateKeyPair(JWK.Algorithm.ES256);

await db.insert("signing_keys", {
	id: serialized.id,
	alg: serialized.alg,
	public_key: serialized.publicKey,
	private_key: serialized.privateKey,
	created_at: serialized.created,
});

let rows = await db.select("signing_keys", { orderBy: "created_at desc" });

let keys = await Promise.all(
	rows.map((row) =>
		JWK.importKeyPair({
			id: row.id as JWK.SerializedKeyPair["id"],
			alg: row.alg as JWK.Algorithm,
			publicKey: row.public_key,
			privateKey: row.private_key,
			created: row.created_at,
		}),
	),
);
```

## Pattern: In-Memory Key Storage For Tests

A `Map` satisfies `KeyStorage` synchronously, so a test signs and verifies with no bucket.

```typescript
import type { KeyStorage } from "@sdxc/jwt";

import { JWK, JWT } from "@sdxc/jwt";
import { expect, test } from "vitest";

function memoryStorage(): KeyStorage {
	let files = new Map<string, File>();
	return {
		get: (key) => files.get(key) ?? null,
		list: ({ prefix = "" } = {}) => ({
			files: [...files.keys()].filter((key) => key.startsWith(prefix)).map((key) => ({ key })),
		}),
		set: (key, file) => void files.set(key, file),
	};
}

test("a signed token verifies against the published set", async () => {
	let keys = await JWK.signingKeys(memoryStorage());
	let signed = await new JWT({ sub: "user-123", exp: "5m" }).sign(JWK.Algorithm.ES256, keys);

	let verified = await JWT.verify(signed, await JWK.importLocal(JWK.toJSON(keys)));

	expect(verified.subject).toBe("user-123");
});
```

## Command line

```sh
sdxc pkg jwt --help
```

[`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit)'s `sdxc pkg jwt …` runs the version your project installs, or caches the published one. The command line runs on `@sdxc/cli` and `@remix-run/data-schema`, optional peers a library install leaves out; without the kit, name them for npx: `npx -p @sdxc/jwt -p @sdxc/cli -p @remix-run/data-schema sdxc-jwt --help`.

```sh
sdxc-jwt keygen --alg ES256 > key.json                    # a key pair as JSON (--format pem for PEM)
sdxc-jwt jwks --key-file key.json > jwks.json             # its public key set
echo '{"sub":"user-123","exp":"15m"}' | sdxc-jwt sign --key-env JWT_KEY
sdxc-jwt decode "$TOKEN"                                  # header and claims, unverified
sdxc-jwt verify "$TOKEN" --jwks https://auth.example.com/.well-known/jwks.json --iss https://auth.example.com
```

Tokens and claims come from an argument, a path or stdin, and keys from `--key-file` or `--key-env`.
`decode` and `verify` take `--json`. `verify` exits 1 on an invalid token and 2 when its input or
keys cannot be read.

## Performance

Verifying, signing and reading tokens against jose, jsonwebtoken and fast-jwt:

- **Verify**: an HS256 access token with a shared secret, as an API checks every request, and RS256, ES256 and EdDSA ID tokens against a JWKS, holding each to its issuer, audience and expiry.
- **Sign**: an HS256 access token, an RS256 ID token and an ES256 access token.
- **Decode**: a token's header and claims without verifying, to pick its issuer's keys.
- **Reject**: an expired token, a token signed with another secret, and a token whose payload is not base64url.

Each row repeats the call so it reads above a hundredth of a millisecond, and every library's tokens verify with jose and with this package first. Signing rows leave out `iat`, which jsonwebtoken and fast-jwt drop when told not to stamp the time. jsonwebtoken has no EdDSA column, since it does not sign or verify Ed25519.

For ID tokens, this package verifies with `JWK.importLocal`'s resolver and jose with `createLocalJWKSet`, while jsonwebtoken gets the key object and fast-jwt the PEM, with its verifier built on the first call. This package answers exactly what jose answers, error for error, so a token whose payload is not base64url is checked against its signature first, as jose does; fast-jwt and jsonwebtoken refuse it before verifying. Asymmetric rows mostly time the runtime's own RSA, ECDSA and Ed25519 primitives, which every library calls.

<!-- bench:start -->

Median milliseconds per call, with the 95th percentile in parentheses; lower is better. Measured on Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.5 and Node 26.15.0 on 2026-12-15, each library timed in its own process on the benchmark bundled by `bun build`, as an application ships it.

| Bun 1.4.5                                        |   @sdxc/jwt | jose 6.2.13 | jsonwebtoken 9.0.3 | fast-jwt 6.3.8 |
| ------------------------------------------------ | ----------: | ----------: | -----------------: | -------------: |
| verify an HS256 access token ×1000               | 0.77 (1.00) |   8.5 (8.8) |          3.5 (3.9) |      1.2 (1.3) |
| verify an RS256 ID token with a JWKS ×100        | 0.76 (0.80) |   1.6 (1.7) |         0.89 (1.2) |     0.83 (1.1) |
| verify an ES256 ID token with a JWKS ×100        |   2.6 (2.7) |   3.8 (3.9) |          2.7 (3.1) |      2.6 (3.0) |
| verify an EdDSA ID token with a JWKS ×100        |   2.0 (2.1) |   3.2 (3.4) |                    |      2.0 (2.1) |
| sign an HS256 access token ×1000                 | 0.50 (0.72) |   8.7 (9.0) |          2.6 (2.8) |     0.76 (1.2) |
| sign an RS256 ID token ×10                       |   2.9 (3.1) |   3.0 (3.1) |          2.9 (3.0) |      2.8 (2.9) |
| sign an ES256 access token ×100                  |   1.1 (1.1) |   2.0 (2.2) |          1.2 (1.5) |      1.1 (1.1) |
| decode a token without verifying ×10000          |   3.5 (3.6) |   3.7 (3.8) |          7.7 (8.0) |      4.7 (5.1) |
| reject an expired HS256 token ×1000              |   1.6 (1.8) |  9.8 (10.3) |          4.6 (4.8) |      1.9 (2.2) |
| reject an HS256 token with a bad signature ×1000 |   1.3 (1.5) |  9.5 (10.3) |          4.7 (5.3) |      1.8 (2.3) |
| reject a malformed token ×1000                   |   1.3 (1.6) |   9.1 (9.7) |          1.1 (1.3) |    0.65 (0.82) |

| Node 26.15.0                                     | @sdxc/jwt | jose 6.2.13 | jsonwebtoken 9.0.3 | fast-jwt 6.3.8 |
| ------------------------------------------------ | --------: | ----------: | -----------------: | -------------: |
| verify an HS256 access token ×1000               | 1.7 (1.7) | 14.3 (15.8) |        10.8 (11.0) |      2.1 (2.1) |
| verify an RS256 ID token with a JWKS ×100        | 1.1 (1.2) |   2.6 (2.6) |          1.2 (1.3) |      1.1 (1.2) |
| verify an ES256 ID token with a JWKS ×100        | 3.5 (3.9) |   5.1 (5.2) |          3.5 (3.7) |      3.4 (3.6) |
| verify an EdDSA ID token with a JWKS ×100        | 3.6 (3.7) |   5.2 (5.3) |                    |      3.6 (3.8) |
| sign an HS256 access token ×1000                 | 1.1 (1.2) | 14.6 (16.4) |          8.3 (8.6) |      1.2 (1.3) |
| sign an RS256 ID token ×10                       | 3.1 (3.2) |   3.3 (3.4) |          3.1 (3.3) |      3.1 (3.2) |
| sign an ES256 access token ×100                  | 1.4 (1.5) |   2.7 (2.9) |          1.5 (1.6) |      1.3 (1.4) |
| decode a token without verifying ×10000          | 6.4 (6.6) | 10.6 (13.3) |        11.9 (12.1) |      8.3 (8.9) |
| reject an expired HS256 token ×1000              | 7.4 (8.3) | 20.9 (22.5) |        14.8 (15.6) |      7.4 (7.7) |
| reject an HS256 token with a bad signature ×1000 | 5.6 (6.5) | 17.5 (18.9) |        14.6 (16.1) |      6.5 (7.0) |
| reject a malformed token ×1000                   | 6.1 (8.7) | 16.9 (19.7) |          2.5 (2.8) |      2.7 (2.9) |

<!-- bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/jwt": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
