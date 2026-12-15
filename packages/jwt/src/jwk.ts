/**
 * Key material for the JWTs this monorepo issues and verifies.
 *
 * Covers the whole life of a signing key: generating a pair, serializing it so it
 * survives in a bucket or a database row, importing it back into `CryptoKey` objects,
 * publishing the public half as a JWKS, and turning someone else's JWKS — local or
 * remote — into the resolver a token is verified through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import * as jose from "jose";

import platform from "#platform/signature";

import type { KeyStorage } from "./key-storage.js";

import * as SignatureAlgorithm from "./algorithm.js";
import { createLocalKeySet } from "./lib/key-set.js";
import { thumbprint as jwkThumbprint } from "./thumbprint.js";

/**
 * The polymorphic name RFC 9864 deprecates in favour of `Ed25519`. Keys and tokens
 * written under it before the rename still import and verify as Ed25519.
 */
export const LEGACY_EDDSA = "EdDSA";

/** The algorithms keyed by a shared secret, which `JWT.verify` accepts only when listed. */
export const HMAC_ALGORITHMS: ReadonlySet<string> = new Set([
	SignatureAlgorithm.HS256,
	SignatureAlgorithm.HS384,
	SignatureAlgorithm.HS512,
]);

/**
 * Prefix every stored signing key is written under.
 *
 * Listing by prefix is the only index this package has over the bucket, so the
 * prefix is what separates key files from anything else sharing the bucket.
 */
const SIGNING_KEY_PREFIX = "signing:key";

/**
 * Page size used while walking the stored keys, well under the 1000-item cap
 * an object store typically enforces, so a page is rarely followed by a second.
 */
const SCAN_PAGE_SIZE = 100;

/**
 * The public parameters a JWKS entry carries, one key type at a time.
 * Rebuilding an entry only from the fields listed here keeps private components
 * — `d`, and an RSA key's `p`, `q`, `dp`, `dq`, `qi` — out of a published set.
 */
const PUBLISHED_JWK_FIELDS: Record<string, ((jwk: jose.JWK) => jose.JWK) | undefined> = {
	EC: ({ crv, x, y }) => ({ crv, x, y }),
	OKP: ({ crv, x }) => ({ crv, x }),
	RSA: ({ e, n }) => ({ e, n }),
};

/**
 * A key's public half as a header or a key set carries it: `kty` and the members its type
 * publishes, so `kid`, `use` and every private member stay out.
 *
 * @param jwk - A public or private JWK.
 * @returns The public members.
 * @throws When the key type has no published shape on record.
 */
export function publicJwk(jwk: jose.JWK): jose.JWK {
	let kty = jwk.kty;
	let publish = kty ? PUBLISHED_JWK_FIELDS[kty] : undefined;
	if (!kty || !publish) throw new Error(`Cannot publish a key of type ${String(kty)}`);
	return { kty, ...publish(jwk) };
}

/**
 * Everything about the keys a token is signed with or verified against.
 *
 * Modeled as a namespace rather than loose exports because the names only make
 * sense qualified: `JWK.KeyPair`, `JWK.generateKeyPair`, `JWK.toJSON`.
 */
export namespace JWK {
	/**
	 * Every supported algorithm: ECDSA (`ES*`), RSA (`RS*`, `PS*`), Ed25519 and HMAC
	 * (`HS*`). `JWT.verify` accepts all but HMAC unless told otherwise, so a secret-keyed
	 * token is only ever verified by a caller that expects one.
	 */
	export const Algorithm = SignatureAlgorithm;

	/** One of the supported signature algorithms. */
	export type Algorithm = (typeof SignatureAlgorithm)[keyof typeof SignatureAlgorithm];

	/** An algorithm keyed by a shared secret rather than a key pair. */
	export type HmacAlgorithm =
		| typeof Algorithm.HS256
		| typeof Algorithm.HS384
		| typeof Algorithm.HS512;

	/** An algorithm signed by a private key and verified by its public half. */
	export type AsymmetricAlgorithm = Exclude<Algorithm, HmacAlgorithm>;

	/**
	 * A key's RFC 7638 SHA-256 thumbprint, base64url: the `keyid` Web Bot Auth signs under
	 * and the `kid` its key directory publishes. A key pair's halves share one thumbprint.
	 *
	 * @example let keyid = await JWK.thumbprint(keyPair.jwk);
	 */
	export const thumbprint = jwkThumbprint;

	/**
	 * The same RFC 7638 thumbprint as {@link thumbprint}, answered as a plain promise for
	 * callers that handle failure by catching: it rejects where `thumbprint` fails.
	 *
	 * @param jwk - A JWK of type `EC`, `RSA`, `OKP` or `oct`, public or private.
	 * @returns The base64url SHA-256 thumbprint.
	 * @throws When the key lacks a member its type requires, or its type is unsupported.
	 * @example let jkt = await JWK.thumbprintOrThrow(proofKey);
	 */
	export function thumbprintOrThrow(jwk: jose.JWK): Promise<string> {
		return unwrap(jwkThumbprint(jwk));
	}

	/** A key pair imported into a usable form, with the public half in JWK format. */
	export interface KeyPair {
		/** Identifier published as the `kid`, and written into every token header. */
		id: string;
		/** Algorithm the pair was generated for. */
		alg: Algorithm;
		/** Public half, used to verify. */
		public: jose.CryptoKey;
		/** Private half, used to sign. */
		private: jose.CryptoKey;
		/** When the pair was generated, used to prefer the newest key. */
		created: Date;
		/** When the pair stopped being usable for signing, if it has. */
		expired?: Date;
		/** Public half in JWK form, carrying `kid` and `use`, ready to publish. */
		jwk: jose.JWK;
	}

	/**
	 * A key pair in the form it is stored and transported in.
	 *
	 * PEM strings and a millisecond timestamp, so the whole pair survives
	 * `JSON.stringify` into a bucket or a text column with nothing lost.
	 */
	export interface SerializedKeyPair {
		/** Identifier that becomes the `kid`. */
		id: `${string}-${string}-${string}-${string}-${string}`;
		/**
		 * Algorithm the pair was generated for. A pair stored as `EdDSA`, the name RFC
		 * 9864 deprecates, imports as `Ed25519`, so stored Edwards keys keep working.
		 */
		alg: Algorithm | typeof LEGACY_EDDSA;
		/** Public key in SPKI PEM form. */
		publicKey: string;
		/** Private key in PKCS#8 PEM form. */
		privateKey: string;
		/** Generation time in milliseconds since the epoch. */
		created: number;
		/** Expiry, when the pair has been retired from signing. */
		expired?: Date;
	}

	/**
	 * The half of a key pair `JWT.sign` needs.
	 *
	 * A structural subset of `KeyPair`, so a full pair is accepted wherever this is
	 * expected, and a caller holding only a private key already has enough to sign.
	 */
	export interface SigningKey {
		/** Identifier written into the token header as `kid`. */
		id: string;
		/** Algorithm the key was generated for, matched against the requested one. */
		alg: string;
		/** The private half. */
		private: jose.CryptoKey;
	}

	/**
	 * The half of a key pair `JWT.verify` needs when the keys are already in hand.
	 *
	 * A single `jwk` field carries both the key material and the `kid` a token's
	 * header is matched against — everything selecting a key from a set takes.
	 */
	export interface VerificationKey {
		jwk: jose.JWK;
	}

	/**
	 * Answers with the key a given token's header calls for.
	 *
	 * What `importLocal` and `importRemote` hand back: the key set is only consulted
	 * once there is a token to consult it about.
	 */
	export type KeyResolver = jose.JWTVerifyGetKey;

	/** Where `JWT.verify` can find a token's key: the keys themselves, or a resolver. */
	export type VerificationKeys = KeyResolver | VerificationKey[];

	/**
	 * How a remote key set is fetched and cached, in milliseconds: `timeoutDuration`
	 * (default 5 s) bounds one request, `cooldownDuration` (default 30 s) is the least
	 * time between two fetches, and `cacheMaxAge` (default 10 min) is how long a fetched
	 * set is trusted before the next token refetches it. `headers` go on every request.
	 */
	export interface RemoteOptions extends jose.RemoteJWKSetOptions {
		/**
		 * Cancels every fetch the resolver makes once aborted, alongside the per-request
		 * timeout, so a resolver tied to a shutting-down process stops reaching the network.
		 */
		signal?: AbortSignal;
	}

	/**
	 * Generates a new key pair in serialized form.
	 *
	 * Generated extractable, so the pair survives being written to storage and
	 * every isolate can import it to verify tokens any other isolate signed. RSA
	 * pairs (`RS*`, `PS*`) are 2048-bit.
	 *
	 * @param alg - Algorithm to generate for.
	 * @returns The pair as PEM strings, ready to store.
	 * @throws For an HMAC algorithm, which is keyed by a secret and has no pair.
	 * @example
	 * let serialized = await JWK.generateKeyPair(JWK.Algorithm.ES256);
	 * await db.create(table, { id: serialized.id, private_key: serialized.privateKey });
	 */
	export async function generateKeyPair(alg: Algorithm): Promise<SerializedKeyPair> {
		if (HMAC_ALGORITHMS.has(alg)) {
			throw new Error(`${alg} signs with a shared secret, which has no key pair to generate`);
		}

		let key = await jose.generateKeyPair(alg, { extractable: true });

		return {
			id: generateUUID(),
			publicKey: await jose.exportSPKI(key.publicKey),
			privateKey: await jose.exportPKCS8(key.privateKey),
			created: Date.now(),
			alg,
		};
	}

	/**
	 * Imports a stored key pair back into usable `CryptoKey` objects.
	 *
	 * The public half imports extractable, ready to re-export as a JWK; the
	 * private half imports non-extractable, keeping it confined to the runtime.
	 *
	 * @param value - A pair previously produced by `generateKeyPair`.
	 * @returns The pair with both halves imported and the public JWK attached.
	 * @example
	 * let keyPair = await JWK.importKeyPair({ id, alg, publicKey, privateKey, created });
	 */
	export async function importKeyPair(value: SerializedKeyPair): Promise<KeyPair> {
		let alg: Algorithm = value.alg === LEGACY_EDDSA ? Algorithm.Ed25519 : value.alg;
		let publicKey = await jose.importSPKI(value.publicKey, alg, { extractable: true });
		let privateKey = await jose.importPKCS8(value.privateKey, alg);
		platform.remember(privateKey, value.privateKey);

		let jwk = await jose.exportJWK(publicKey);
		jwk.kid = value.id;
		jwk.use = "sig";

		return {
			id: value.id,
			alg,
			created: new Date(value.created),
			expired: value.expired,
			public: publicKey,
			private: privateKey,
			jwk,
		};
	}

	/**
	 * Loads the signing keys out of storage, generating one on first use.
	 *
	 * Every stored key comes back newest first; finding none usable mints an ES256
	 * key and re-reads storage, so every isolate converges on the same result.
	 *
	 * @param storage - Where key files live.
	 * @returns The usable key pairs, newest first.
	 * @example
	 * let keys = await JWK.signingKeys(storage);
	 * let jwks = JWK.toJSON(keys);
	 */
	export async function signingKeys(storage: KeyStorage): Promise<KeyPair[]> {
		let results: KeyPair[] = [];

		for await (let entry of scan(storage, SIGNING_KEY_PREFIX)) {
			let file = await storage.get(entry.key);
			if (!file) continue;
			results.push(await importKeyPair(JSON.parse(await file.text()) as SerializedKeyPair));
		}

		results.sort((a, b) => b.created.getTime() - a.created.getTime());

		if (results.some((item) => !item.expired)) return results;

		await storeKeyPair(storage, SIGNING_KEY_PREFIX, await generateKeyPair(Algorithm.ES256));

		return await signingKeys(storage);
	}

	/**
	 * Resolves a token's key by matching its header's `kid`, key type, curve,
	 * algorithm, and use against the set; anything but exactly one match is an
	 * error. Kept async so callers await it the same way as `importRemote`.
	 *
	 * @param jwks - The key set, as served by a JWKS endpoint.
	 * @returns A resolver that answers with the key a given token names.
	 * @example
	 * let keys = await JWK.importLocal(jwks);
	 * let token = await IdToken.verify(raw, keys, { issuer, audience, algorithms });
	 */
	// biome-ignore lint/suspicious/useAwait: symmetry with `importRemote`, see above.
	export async function importLocal(jwks: jose.JSONWebKeySet): Promise<KeyResolver> {
		return createLocalKeySet(jwks);
	}

	/**
	 * Points a resolver at a JWKS endpoint, fetched on first use and re-fetched
	 * at most once per cooldown window when a token names an unseen `kid` —
	 * carrying a relying party across a key rotation between deploys.
	 *
	 * @param url - The JWKS endpoint.
	 * @param options - Request headers, timeouts, cache windows and an abort signal.
	 * @returns A resolver that answers with the key a given token names.
	 * @example
	 * let keys = JWK.importRemote(new URL(jwksUrl), { timeoutDuration: 2000, cooldownDuration: 60_000 });
	 */
	// biome-ignore lint/suspicious/useAwait: async for the reason given on `importLocal`.
	export async function importRemote(url: URL, options?: RemoteOptions): Promise<KeyResolver> {
		if (!options?.signal) return jose.createRemoteJWKSet(url, options);

		let { signal, ...rest } = options;
		let inner = rest[jose.customFetch];
		return jose.createRemoteJWKSet(url, {
			...rest,
			[jose.customFetch]: (input, init) => {
				let request = { ...init, signal: AbortSignal.any([init.signal, signal]) };
				return inner ? inner(input, request) : fetch(input, request);
			},
		});
	}

	/**
	 * Renders key pairs as the JSON a `/.well-known/jwks.json` endpoint serves.
	 *
	 * Each entry keeps only the public parameters its key type publishes here,
	 * plus `kid` and `alg`, keeping unvetted private material out of the set.
	 *
	 * @param keys - The key pairs to publish.
	 * @returns The JWKS document, every entry carrying the `kty` RFC 7517 requires.
	 * @throws When a pair's key type has no published shape on record.
	 * @example
	 * return Response.json(JWK.toJSON(await JWK.signingKeys(storage)));
	 */
	export function toJSON(keys: KeyPair[]): PublishedKeySet {
		return {
			keys: keys.map(({ alg, id, jwk }) => {
				let { kty, ...members } = publicJwk(jwk);
				return { ...members, kty: kty as string, kid: id, alg };
			}),
		};
	}

	/** The members jose allows on a key inside a JWKS document. */
	type PublishedKeyMembers = jose.JSONWebKeySet["keys"][number];

	/** A published key: RFC 7517 makes `kty` the one member every JWK carries. */
	export interface PublishedKey extends PublishedKeyMembers {
		kty: string;
	}

	/** The JWKS document {@link toJSON} writes, accepted anywhere a JWKS is read. */
	export interface PublishedKeySet {
		keys: PublishedKey[];
	}

	/**
	 * Walks every stored key under a prefix, page by page.
	 *
	 * Every page's entries are yielded, including the first, so the earliest key
	 * file stays included, and any returned cursor is followed to the next page.
	 *
	 * @param storage - Where key files live.
	 * @param prefix - Key prefix to walk.
	 * @yields Every listed entry, in the order the store returns them.
	 */
	async function* scan(storage: KeyStorage, prefix: string) {
		let cursor: string | undefined;

		do {
			let result = await storage.list({ prefix, cursor, limit: SCAN_PAGE_SIZE });
			yield* result.files;
			cursor = result.cursor;
		} while (cursor);
	}

	/**
	 * @param storage - Where key files live.
	 * @param prefix - Key prefix to write under.
	 * @param serialized - The pair to store.
	 */
	async function storeKeyPair(
		storage: KeyStorage,
		prefix: string,
		serialized: SerializedKeyPair,
	): Promise<void> {
		let file = new File([JSON.stringify(serialized)], "jwks.json", { type: "application/json" });
		await storage.set(`${prefix}:${serialized.id}`, file);
	}
}
