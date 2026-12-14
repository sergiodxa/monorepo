/**
 * Every case the crypto benchmarks time: hashing a password with scrypt at this package's
 * policy against `node:crypto`, scrypt-js and `@noble/hashes`, and SHA-256, SHA-1, MD5 and
 * HMAC-SHA256 against `node:crypto` and `@noble/hashes`. `bun run bench:images` reads this
 * list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { createHash, createHmac, scrypt as nodeScrypt } from "node:crypto";

import { hmac as nobleHmac } from "@noble/hashes/hmac.js";
import { md5 as nobleMd5, sha1 as nobleSha1 } from "@noble/hashes/legacy.js";
import { scryptAsync } from "@noble/hashes/scrypt.js";
import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { isFailure } from "@sdxc/result";
import { scrypt as scryptJS } from "scrypt-js";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { hmac, password, sha256 } from "../src/index.js";
import portableDigest from "../src/platform/digest.web.js";
import portable from "../src/platform/scrypt.web.js";
import { hmac as syncHmac, md5, sha1, sha256 as syncSha256 } from "../src/sync.js";

/** The cost `password.hash` applies to a new hash, given to every library. */
const COST = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };

/** Bytes of the derived key and of the salt `password.hash` writes. */
const KEY_BYTES = 32;

/** A fixed salt for the libraries that take one; `password.hash` draws its own. */
const SALT = new Uint8Array(16).fill(7);

/** The password every library hashes. */
const SECRET = new TextEncoder().encode("correct horse battery staple");

/** Bytes that vary, filled the same way on every run. */
function noise(length: number): Uint8Array<ArrayBuffer> {
	let bytes = new Uint8Array(length);
	let state = 0x2545f491;
	for (let index = 0; index < length; index++) {
		state ^= state << 13;
		state ^= state >>> 17;
		state ^= state << 5;
		bytes[index] = state & 0xff;
	}
	return bytes;
}

/** One scrypt derivation at the package's policy with each library. */
const PASSWORD_CASE = defineCase({
	name: "hash a password (scrypt)",
	input: () => SECRET,
	libraries: [
		{
			name: "@sdxc/crypto",
			run: async (secret) => {
				let result = await password.hash(new TextDecoder().decode(secret));
				if (isFailure(result)) throw result.error;
				return result.data;
			},
		},
		{
			name: "@sdxc/crypto portable",
			title: "@sdxc/crypto in browsers",
			run: async (secret) => {
				let result = await portable.scrypt(new Uint8Array(secret), SALT, KEY_BYTES, COST);
				if (isFailure(result)) throw result.error;
				return result.data;
			},
		},
		{
			name: "node:crypto",
			run: (secret) =>
				new Promise((resolve, reject) => {
					nodeScrypt(secret, SALT, KEY_BYTES, COST, (error, key) =>
						error ? reject(error) : resolve(key),
					);
				}),
		},
		{
			name: "scrypt-js",
			package: "scrypt-js",
			run: (secret) => scryptJS(secret, SALT, COST.N, COST.r, COST.p, KEY_BYTES),
		},
		{
			name: "@noble/hashes",
			package: "@noble/hashes",
			run: (secret) =>
				scryptAsync(secret, SALT, { N: COST.N, r: COST.r, p: COST.p, dkLen: KEY_BYTES }),
		},
	],
});

/** The HMAC key every library signs with. */
const HMAC_KEY = noise(32);

/** The `@noble/hashes` digest each algorithm runs. */
const NOBLE = { md5: nobleMd5, sha1: nobleSha1, sha256: nobleSha256 };

/** The column of the digest the sync entry computes in browsers and Workers. */
const PORTABLE_SYNC = {
	name: "@sdxc/crypto/sync portable",
	title: "@sdxc/crypto/sync in browsers and Workers",
};

/**
 * Calls `work` `times` times on one input, so a row of tiny inputs reads in whole
 * hundredths of a millisecond.
 */
function repeat(times: number, work: (bytes: Uint8Array<ArrayBuffer>) => unknown) {
	return (bytes: Uint8Array<ArrayBuffer>) => {
		let last: unknown;
		for (let index = 0; index < times; index++) last = work(bytes);
		return last;
	};
}

/** `@sdxc/crypto`'s Web Crypto `sha256`, unwrapped so a failure stops the run. */
async function webCryptoSha256(bytes: Uint8Array<ArrayBuffer>): Promise<unknown> {
	let result = await sha256(bytes);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** Calls an asynchronous `work` `times` times in sequence on one input. */
function repeatAsync(times: number, work: (bytes: Uint8Array<ArrayBuffer>) => Promise<unknown>) {
	return async (bytes: Uint8Array<ArrayBuffer>) => {
		let last: unknown;
		for (let index = 0; index < times; index++) last = await work(bytes);
		return last;
	};
}

/** SHA-256 of `size` bytes, `times` times, with each library. */
function sha256Case(name: string, size: number, times: number): BenchCase {
	return defineCase({
		name,
		input: () => noise(size),
		libraries: [
			{ name: "@sdxc/crypto", run: repeatAsync(times, webCryptoSha256) },
			{ name: "@sdxc/crypto/sync", run: repeat(times, syncSha256) },
			{ ...PORTABLE_SYNC, run: repeat(times, (bytes) => portableDigest.digest("sha256", bytes)) },
			{
				name: "node:crypto",
				run: repeat(times, (bytes) => createHash("sha256").update(bytes).digest()),
			},
			{ name: "@noble/hashes", package: "@noble/hashes", run: repeat(times, nobleSha256) },
		],
	});
}

/** A legacy digest of `size` bytes with each library that computes it. */
function legacyCase(name: string, algorithm: "md5" | "sha1", size: number): BenchCase {
	return defineCase({
		name,
		input: () => noise(size),
		libraries: [
			{ name: "@sdxc/crypto/sync", run: (bytes) => (algorithm === "md5" ? md5 : sha1)(bytes) },
			{ ...PORTABLE_SYNC, run: (bytes) => portableDigest.digest(algorithm, bytes) },
			{ name: "node:crypto", run: (bytes) => createHash(algorithm).update(bytes).digest() },
			{ name: "@noble/hashes", package: "@noble/hashes", run: (bytes) => NOBLE[algorithm](bytes) },
		],
	});
}

/** HMAC-SHA256 of `size` bytes, `times` times, with each library. */
function hmacCase(name: string, size: number, times: number): BenchCase {
	return defineCase({
		name,
		input: () => noise(size),
		libraries: [
			{
				name: "@sdxc/crypto",
				run: repeatAsync(times, async (bytes) => {
					let result = await hmac.sign(HMAC_KEY, bytes);
					if (isFailure(result)) throw result.error;
					return result.data;
				}),
			},
			{
				name: "@sdxc/crypto/sync",
				run: repeat(times, (bytes) => syncHmac("sha256", HMAC_KEY, bytes)),
			},
			{
				...PORTABLE_SYNC,
				run: repeat(times, (bytes) => portableDigest.hmac("sha256", HMAC_KEY, bytes)),
			},
			{
				name: "node:crypto",
				run: repeat(times, (bytes) => createHmac("sha256", HMAC_KEY).update(bytes).digest()),
			},
			{
				name: "@noble/hashes",
				package: "@noble/hashes",
				run: repeat(times, (bytes) => nobleHmac(nobleSha256, HMAC_KEY, bytes)),
			},
		],
	});
}

/** The password and digest cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		PASSWORD_CASE,
		sha256Case("SHA-256 of 32 B, 1,000 times", 32, 1000),
		sha256Case("SHA-256 of 4 KB, 100 times", 4096, 100),
		sha256Case("SHA-256 of 1 MB", 1_000_000, 1),
		hmacCase("HMAC-SHA256 of 4 KB, 100 times", 4096, 100),
		legacyCase("SHA-1 of 1 MB", "sha1", 1_000_000),
		legacyCase("MD5 of 1 MB", "md5", 1_000_000),
	],
};
