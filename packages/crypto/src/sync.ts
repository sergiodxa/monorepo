/**
 * MD5, SHA-1 and SHA-256 and their HMACs, computed synchronously in plain TypeScript,
 * for code that cannot await, such as a template filter, and for the legacy digests
 * Web Crypto leaves out. Every runtime runs them, browsers and Workers included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BinaryLike, Bytes } from "./lib/bytes.js";

import { toBytes } from "./lib/bytes.js";

/** A digest over bytes, with the block size its HMAC pads keys to. */
interface Digest {
	(message: Uint8Array): Uint8Array;
	blockSize: number;
}

/** Per-round left rotations of MD5. */
const MD5_SHIFTS = [
	7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14,
	20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6,
	10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];

/** Per-round additive constants of MD5, the integer parts of `abs(sin(i + 1)) * 2^32`. */
const MD5_CONSTANTS = Array.from(
	{ length: 64 },
	(_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 2 ** 32) >>> 0,
);

/** Round constants of SHA-256. */
const SHA256_CONSTANTS = [
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
	0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
	0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
	0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
	0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

/** Rotates a 32-bit word left. */
function rotateLeft(word: number, bits: number): number {
	return ((word << bits) | (word >>> (32 - bits))) >>> 0;
}

/** Rotates a 32-bit word right. */
function rotateRight(word: number, bits: number): number {
	return ((word >>> bits) | (word << (32 - bits))) >>> 0;
}

/**
 * Pads a message to a multiple of 64 bytes with the 0x80 marker and its length in
 * bits as a 64-bit integer, little-endian for MD5 and big-endian for the SHA family.
 */
function pad(message: Uint8Array, littleEndian: boolean): DataView {
	let length = Math.ceil((message.length + 9) / 64) * 64;
	let padded = new Uint8Array(length);
	padded.set(message);
	padded[message.length] = 0x80;
	let view = new DataView(padded.buffer);
	let low = (message.length * 8) >>> 0;
	let high = Math.floor(message.length / 2 ** 29) >>> 0;
	if (littleEndian) {
		view.setUint32(length - 8, low, true);
		view.setUint32(length - 4, high, true);
	} else {
		view.setUint32(length - 8, high);
		view.setUint32(length - 4, low);
	}
	return view;
}

/** Writes 32-bit words as bytes in the digest's byte order. */
function wordsToBytes(words: number[], littleEndian: boolean): Uint8Array {
	let view = new DataView(new ArrayBuffer(words.length * 4));
	for (let [index, word] of words.entries()) view.setUint32(index * 4, word, littleEndian);
	return new Uint8Array(view.buffer);
}

/** MD5's mixing function and message index for one of its 64 rounds. */
function md5Round(index: number, b: number, c: number, d: number): [number, number] {
	if (index < 16) return [(b & c) | (~b & d), index];
	if (index < 32) return [(d & b) | (~d & c), (5 * index + 1) % 16];
	if (index < 48) return [b ^ c ^ d, (3 * index + 5) % 16];
	return [c ^ (b | ~d), (7 * index) % 16];
}

/** MD5 of a message. */
function md5Digest(message: Uint8Array): Uint8Array {
	let view = pad(message, true);
	let state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
	for (let offset = 0; offset < view.byteLength; offset += 64) {
		let block = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4, true));
		let [a, b, c, d] = state as [number, number, number, number];
		for (let index = 0; index < 64; index++) {
			let [mix, word] = md5Round(index, b, c, d);
			let sum = (mix + a + MD5_CONSTANTS[index]! + block[word]!) >>> 0;
			a = d;
			d = c;
			c = b;
			b = (b + rotateLeft(sum, MD5_SHIFTS[index]!)) >>> 0;
		}
		state = [state[0]! + a, state[1]! + b, state[2]! + c, state[3]! + d].map((word) => word >>> 0);
	}
	return wordsToBytes(state, true);
}
md5Digest.blockSize = 64;

/** SHA-1's mixing function and constant for one of its 80 rounds. */
function sha1Round(index: number, b: number, c: number, d: number): [number, number] {
	if (index < 20) return [(b & c) | (~b & d), 0x5a827999];
	if (index < 40) return [b ^ c ^ d, 0x6ed9eba1];
	if (index < 60) return [(b & c) | (b & d) | (c & d), 0x8f1bbcdc];
	return [b ^ c ^ d, 0xca62c1d6];
}

/** SHA-1 of a message. */
function sha1Digest(message: Uint8Array): Uint8Array {
	let view = pad(message, false);
	let state = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0];
	for (let offset = 0; offset < view.byteLength; offset += 64) {
		let words = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4));
		for (let index = 16; index < 80; index++) {
			words[index] = rotateLeft(
				words[index - 3]! ^ words[index - 8]! ^ words[index - 14]! ^ words[index - 16]!,
				1,
			);
		}
		let [a, b, c, d, e] = state as [number, number, number, number, number];
		for (let index = 0; index < 80; index++) {
			let [mix, constant] = sha1Round(index, b, c, d);
			let next = (rotateLeft(a, 5) + mix + e + constant + words[index]!) >>> 0;
			e = d;
			d = c;
			c = rotateLeft(b, 30);
			b = a;
			a = next;
		}
		state = [state[0]! + a, state[1]! + b, state[2]! + c, state[3]! + d, state[4]! + e].map(
			(word) => word >>> 0,
		);
	}
	return wordsToBytes(state, false);
}
sha1Digest.blockSize = 64;

/** SHA-256 of a message. */
function sha256Digest(message: Uint8Array): Uint8Array {
	let view = pad(message, false);
	let state = [
		0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
	];
	for (let offset = 0; offset < view.byteLength; offset += 64) {
		let words = Array.from({ length: 16 }, (_, index) => view.getUint32(offset + index * 4));
		for (let index = 16; index < 64; index++) {
			let low = words[index - 15]!;
			let high = words[index - 2]!;
			let s0 = rotateRight(low, 7) ^ rotateRight(low, 18) ^ (low >>> 3);
			let s1 = rotateRight(high, 17) ^ rotateRight(high, 19) ^ (high >>> 10);
			words[index] = (words[index - 16]! + s0 + words[index - 7]! + s1) >>> 0;
		}
		let [a, b, c, d, e, f, g, h] = state as [
			number,
			number,
			number,
			number,
			number,
			number,
			number,
			number,
		];
		for (let index = 0; index < 64; index++) {
			let s1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
			let choice = (e & f) ^ (~e & g);
			let first = (h + s1 + choice + SHA256_CONSTANTS[index]! + words[index]!) >>> 0;
			let s0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
			let majority = (a & b) ^ (a & c) ^ (b & c);
			let second = (s0 + majority) >>> 0;
			h = g;
			g = f;
			f = e;
			e = (d + first) >>> 0;
			d = c;
			c = b;
			b = a;
			a = (first + second) >>> 0;
		}
		state = [a, b, c, d, e, f, g, h].map((word, index) => (state[index]! + word) >>> 0);
	}
	return wordsToBytes(state, false);
}
sha256Digest.blockSize = 64;

/** The digests {@link hmac} signs with, by algorithm. */
const DIGESTS: Record<SyncAlgorithm, Digest> = {
	md5: md5Digest,
	sha1: sha1Digest,
	sha256: sha256Digest,
};

/** A digest this module computes synchronously. */
export type SyncAlgorithm = "md5" | "sha1" | "sha256";

/**
 * Hashes a payload with MD5. It is broken for security; use it only where a format
 * names it, such as a checksum or a cache key another system computes the same way.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 16 digest bytes
 * @example Hex.encode(md5("")) // "d41d8cd98f00b204e9800998ecf8427e"
 */
export function md5(data: BinaryLike): Bytes {
	return new Uint8Array(md5Digest(toBytes(data)));
}

/**
 * Hashes a payload with SHA-1, which is broken for signatures and still named by
 * formats such as Git object ids and older webhooks.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 20 digest bytes
 */
export function sha1(data: BinaryLike): Bytes {
	return new Uint8Array(sha1Digest(toBytes(data)));
}

/**
 * Hashes a payload with SHA-256 and returns the bytes at once; the root entry's
 * `sha256` gives the same digest through Web Crypto.
 *
 * @param data - Text (read as UTF-8) or bytes to digest
 * @returns The 32 digest bytes
 */
export function sha256(data: BinaryLike): Bytes {
	return new Uint8Array(sha256Digest(toBytes(data)));
}

/**
 * Signs a payload with HMAC over one of the synchronous digests, as RFC 2104 defines
 * it; a key longer than the digest's block is hashed first.
 *
 * @param algorithm - The digest the HMAC runs over
 * @param key - Text (read as UTF-8) or bytes
 * @param data - Text (read as UTF-8) or bytes to sign
 * @returns The signature bytes
 * @example Hex.encode(hmac("sha256", secret, body))
 */
export function hmac(algorithm: SyncAlgorithm, key: BinaryLike, data: BinaryLike): Bytes {
	let digest = DIGESTS[algorithm];
	let keyBytes = toBytes(key);
	let message = toBytes(data);
	let block = new Uint8Array(digest.blockSize);
	block.set(keyBytes.length > digest.blockSize ? digest(keyBytes) : keyBytes);
	let inner = new Uint8Array(digest.blockSize + message.length);
	for (let index = 0; index < digest.blockSize; index++) inner[index] = block[index]! ^ 0x36;
	inner.set(message, digest.blockSize);
	let innerDigest = digest(inner);
	let outer = new Uint8Array(digest.blockSize + innerDigest.length);
	for (let index = 0; index < digest.blockSize; index++) outer[index] = block[index]! ^ 0x5c;
	outer.set(innerDigest, digest.blockSize);
	return new Uint8Array(digest(outer));
}
