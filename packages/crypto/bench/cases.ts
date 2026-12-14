/**
 * Every case the crypto benchmarks time: hashing a password with scrypt at this package's
 * policy (`N = 2^15, r = 8, p = 3`, a 32-byte key) against `node:crypto`, scrypt-js and
 * `@noble/hashes`, and SHA-256 against `node:crypto` and `@noble/hashes`. `bun run bench:images`
 * reads this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/// <reference types="bun" />
import { createHash, scrypt as nodeScrypt } from "node:crypto";

import { scryptAsync } from "@noble/hashes/scrypt.js";
import { sha256 as nobleSha256 } from "@noble/hashes/sha2.js";
import { isFailure } from "@sdxc/result";
import { scrypt as scryptJS } from "scrypt-js";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { password, sha256 } from "../src/index.js";
import portable from "../src/platform/scrypt.web.js";
import { sha256 as syncSha256 } from "../src/sync.js";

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

/** SHA-256 of `size` bytes with each library. */
function sha256Case(name: string, size: number): BenchCase {
	return defineCase({
		name,
		input: () => noise(size),
		libraries: [
			{
				name: "@sdxc/crypto",
				run: async (bytes) => {
					let result = await sha256(bytes);
					if (isFailure(result)) throw result.error;
					return result.data;
				},
			},
			{ name: "@sdxc/crypto/sync", run: (bytes) => syncSha256(bytes) },
			{ name: "node:crypto", run: (bytes) => createHash("sha256").update(bytes).digest() },
			{ name: "@noble/hashes", package: "@noble/hashes", run: (bytes) => nobleSha256(bytes) },
		],
	});
}

/** The password and digest cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [
		PASSWORD_CASE,
		sha256Case("SHA-256 of 64 B", 64),
		sha256Case("SHA-256 of 1 MB", 1_000_000),
	],
};
