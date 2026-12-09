/**
 * The synchronous digests against published vectors and Node's own digests, across
 * the block boundaries where padding is easy to get wrong, and with keys on both
 * sides of the block size, where HMAC switches to hashing the key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createHash, createHmac } from "node:crypto";

import { describe, expect, test } from "vitest";

import type { SyncAlgorithm } from "./sync.js";

import { Hex } from "./encoding.js";
import { hmac, md5, sha1, sha256 } from "./sync.js";

/** Inputs of every length around one and two 64-byte blocks, plus multi-byte text. */
const SAMPLES = [
	"",
	"abc",
	"The quick brown fox jumps over the lazy dog",
	"ñandú 🦆 日本語",
	...[55, 56, 63, 64, 65, 119, 120, 128, 1000].map((length) => "x".repeat(length)),
];

/** Each digest under test, by algorithm. */
const DIGESTS = { md5, sha1, sha256 };

/** The algorithms under test. */
const ALGORITHMS: SyncAlgorithm[] = ["md5", "sha1", "sha256"];

describe("synchronous digests", () => {
	test("match the published vectors for the empty string", () => {
		expect(Hex.encode(md5(""))).toBe("d41d8cd98f00b204e9800998ecf8427e");
		expect(Hex.encode(sha1(""))).toBe("da39a3ee5e6b4b0d3255bfef95601890afd80709");
		expect(Hex.encode(sha256(""))).toBe(
			"e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
		);
	});

	test.each(ALGORITHMS)("%s matches node:crypto for text and bytes", (algorithm) => {
		for (let sample of SAMPLES) {
			let expected = createHash(algorithm).update(sample).digest("hex");
			expect(Hex.encode(DIGESTS[algorithm](sample))).toBe(expected);
			expect(Hex.encode(DIGESTS[algorithm](new TextEncoder().encode(sample)))).toBe(expected);
		}
	});
});

describe("hmac", () => {
	test.each(ALGORITHMS)("matches node:crypto for %s, short and long keys", (algorithm) => {
		for (let key of ["", "secret", "k".repeat(64), "k".repeat(100)]) {
			for (let sample of SAMPLES) {
				expect(Hex.encode(hmac(algorithm, key, sample))).toBe(
					createHmac(algorithm, key).update(sample).digest("hex"),
				);
			}
		}
	});
});
