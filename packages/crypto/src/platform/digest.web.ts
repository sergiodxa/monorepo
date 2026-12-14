/**
 * MD5, SHA-1 and SHA-256 and their HMACs in plain TypeScript, the variant browsers and unknown
 * runtimes resolve: it needs only standard JavaScript, so a browser bundle of
 * `@sdxc/crypto/sync` carries no `node:crypto`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Bytes } from "../lib/bytes.js";

import type { DigestAlgorithm, DigestPlatform } from "./types.js";

/** Bytes in one block of every digest here, which is also the block HMAC pads keys to. */
const BLOCK_BYTES = 64;

/**
 * One Merkle–Damgård digest: its starting state, the compression of one 64-byte block into
 * that state, and the byte order of its words and length field.
 */
interface Digest {
	initial: Int32Array;
	littleEndian: boolean;
	/** Mixes every 64-byte block from `start` to `end` of `view` into `state`, in order. */
	compress(state: Int32Array, view: DataView, start: number, end: number): void;
}

/** SHA-1's stage 3 constant, as the signed 32-bit word the compression adds. */
const SHA1_STAGE3 = 0x8f1bbcdc | 0;

/** SHA-1's stage 4 constant, as the signed 32-bit word the compression adds. */
const SHA1_STAGE4 = 0xca62c1d6 | 0;

/** Per-round additive constants of MD5, the integer parts of `abs(sin(i + 1)) * 2^32`. */
const MD5_CONSTANTS = Int32Array.from(
	{ length: 64 },
	(_, index) => Math.floor(Math.abs(Math.sin(index + 1)) * 2 ** 32) | 0,
);

/** Round constants of SHA-256. */
const SHA256_CONSTANTS = Int32Array.from([
	0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
	0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
	0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
	0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
	0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
	0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
	0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
	0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/**
 * The rolling sixteen-word message schedule each compression fills and reads before returning,
 * shared because the digests run to completion synchronously and never interleave. It is built
 * over its own `ArrayBuffer`, which keeps engines from storing so small an array inline.
 */
const SCHEDULE = new Int32Array(new ArrayBuffer(64));

/** The chaining state of the digest in progress, shared for the same reason as {@link SCHEDULE}. */
const STATE = new Int32Array(8);

/** The last partial block and its padding, one or two blocks, shared like {@link SCHEDULE}. */
const TAIL = new Uint8Array(BLOCK_BYTES * 2);

/** {@link TAIL} read as words. */
const TAIL_VIEW = new DataView(TAIL.buffer);

/** Writes a 32-bit word at `offset` in the given byte order. */
function putWord(bytes: Uint8Array, offset: number, word: number, littleEndian: boolean): void {
	if (littleEndian) {
		bytes[offset] = word;
		bytes[offset + 1] = word >>> 8;
		bytes[offset + 2] = word >>> 16;
		bytes[offset + 3] = word >>> 24;
	} else {
		bytes[offset] = word >>> 24;
		bytes[offset + 1] = word >>> 16;
		bytes[offset + 2] = word >>> 8;
		bytes[offset + 3] = word;
	}
}

/**
 * Adds two 32-bit words modulo 2^32. Every sum in the compressions below goes through it, two
 * terms at a time, so each intermediate stays a small integer the engine keeps in a register;
 * each step adds the terms known early first, leaving the word the last step produced for last.
 */
function add(left: number, right: number): number {
	return (left + right) | 0;
}

/** One MD5 step of round 1: `a` plus the round function, the input and a rotation, onto `b`. */
function md5F(a: number, b: number, c: number, d: number, input: number, shift: number): number {
	let sum = add(add(a, input), d ^ (b & (c ^ d)));
	return add(b, (sum << shift) | (sum >>> (32 - shift)));
}

/** One MD5 step of round 2. */
function md5G(a: number, b: number, c: number, d: number, input: number, shift: number): number {
	let sum = add(add(a, input), c ^ (d & (b ^ c)));
	return add(b, (sum << shift) | (sum >>> (32 - shift)));
}

/** One MD5 step of round 3. */
function md5H(a: number, b: number, c: number, d: number, input: number, shift: number): number {
	let sum = add(add(a, input), b ^ c ^ d);
	return add(b, (sum << shift) | (sum >>> (32 - shift)));
}

/** One MD5 step of round 4. */
function md5I(a: number, b: number, c: number, d: number, input: number, shift: number): number {
	let sum = add(add(a, input), c ^ (b | ~d));
	return add(b, (sum << shift) | (sum >>> (32 - shift)));
}

/**
 * MD5's compression (RFC 1321), four steps per iteration with the words trading roles, so no
 * step moves a value between variables.
 */
function md5Compress(state: Int32Array, view: DataView, start: number, end: number): void {
	let x = SCHEDULE;
	let k = MD5_CONSTANTS;
	let a = state[0]!;
	let b = state[1]!;
	let c = state[2]!;
	let d = state[3]!;
	for (let offset = start; offset < end; offset += BLOCK_BYTES) {
		for (let index = 0; index < 16; index++) x[index] = view.getInt32(offset + index * 4, true);
		let aa = a;
		let bb = b;
		let cc = c;
		let dd = d;
		for (let i = 0; i < 16; i += 4) {
			a = md5F(a, b, c, d, add(k[i]!, x[i]!), 7);
			d = md5F(d, a, b, c, add(k[i + 1]!, x[i + 1]!), 12);
			c = md5F(c, d, a, b, add(k[i + 2]!, x[i + 2]!), 17);
			b = md5F(b, c, d, a, add(k[i + 3]!, x[i + 3]!), 22);
		}
		for (let i = 16; i < 32; i += 4) {
			a = md5G(a, b, c, d, add(k[i]!, x[(5 * i + 1) & 15]!), 5);
			d = md5G(d, a, b, c, add(k[i + 1]!, x[(5 * i + 6) & 15]!), 9);
			c = md5G(c, d, a, b, add(k[i + 2]!, x[(5 * i + 11) & 15]!), 14);
			b = md5G(b, c, d, a, add(k[i + 3]!, x[(5 * i + 16) & 15]!), 20);
		}
		for (let i = 32; i < 48; i += 4) {
			a = md5H(a, b, c, d, add(k[i]!, x[(3 * i + 5) & 15]!), 4);
			d = md5H(d, a, b, c, add(k[i + 1]!, x[(3 * i + 8) & 15]!), 11);
			c = md5H(c, d, a, b, add(k[i + 2]!, x[(3 * i + 11) & 15]!), 16);
			b = md5H(b, c, d, a, add(k[i + 3]!, x[(3 * i + 14) & 15]!), 23);
		}
		for (let i = 48; i < 64; i += 4) {
			a = md5I(a, b, c, d, add(k[i]!, x[(7 * i) & 15]!), 6);
			d = md5I(d, a, b, c, add(k[i + 1]!, x[(7 * i + 7) & 15]!), 10);
			c = md5I(c, d, a, b, add(k[i + 2]!, x[(7 * i + 14) & 15]!), 15);
			b = md5I(b, c, d, a, add(k[i + 3]!, x[(7 * i + 21) & 15]!), 21);
		}
		a = add(a, aa);
		b = add(b, bb);
		c = add(c, cc);
		d = add(d, dd);
	}
	state[0] = a;
	state[1] = b;
	state[2] = c;
	state[3] = d;
}

/**
 * Expands SHA-1's schedule word in `slot` of a rolling window of sixteen, for round 16 or
 * later, in place the round it is first read.
 */
function sha1Word(w: Int32Array, slot: number): number {
	let mixed = w[(slot + 13) & 15]! ^ w[(slot + 8) & 15]! ^ w[(slot + 2) & 15]! ^ w[slot]!;
	return (w[slot] = (mixed << 1) | (mixed >>> 31));
}

/** One SHA-1 round of stage 1: the next working word, from `e`, the input and `rotl(a, 5)`. */
function sha1Ch(a: number, b: number, c: number, d: number, e: number, input: number): number {
	return add(add(add(e, input), d ^ (b & (c ^ d))), (a << 5) | (a >>> 27));
}

/** One SHA-1 round of stages 2 and 4. */
function sha1Parity(a: number, b: number, c: number, d: number, e: number, input: number): number {
	return add(add(add(e, input), b ^ c ^ d), (a << 5) | (a >>> 27));
}

/** One SHA-1 round of stage 3. */
function sha1Maj(a: number, b: number, c: number, d: number, e: number, input: number): number {
	return add(add(add(e, input), (b & c) | (d & (b | c))), (a << 5) | (a >>> 27));
}

/**
 * SHA-1's compression (FIPS 180-4), five rounds per iteration with the words trading roles, so
 * each round rotates one word in place and moves none.
 */
function sha1Compress(state: Int32Array, view: DataView, start: number, end: number): void {
	let w = SCHEDULE;
	let a = state[0]!;
	let b = state[1]!;
	let c = state[2]!;
	let d = state[3]!;
	let e = state[4]!;
	for (let offset = start; offset < end; offset += BLOCK_BYTES) {
		for (let index = 0; index < 16; index++) w[index] = view.getInt32(offset + index * 4);
		let aa = a;
		let bb = b;
		let cc = c;
		let dd = d;
		let ee = e;
		for (let i = 0; i < 15; i += 5) {
			e = sha1Ch(a, b, c, d, e, add(0x5a827999, w[i]!));
			b = (b << 30) | (b >>> 2);
			d = sha1Ch(e, a, b, c, d, add(0x5a827999, w[i + 1]!));
			a = (a << 30) | (a >>> 2);
			c = sha1Ch(d, e, a, b, c, add(0x5a827999, w[i + 2]!));
			e = (e << 30) | (e >>> 2);
			b = sha1Ch(c, d, e, a, b, add(0x5a827999, w[i + 3]!));
			d = (d << 30) | (d >>> 2);
			a = sha1Ch(b, c, d, e, a, add(0x5a827999, w[i + 4]!));
			c = (c << 30) | (c >>> 2);
		}
		e = sha1Ch(a, b, c, d, e, add(0x5a827999, w[15]!));
		b = (b << 30) | (b >>> 2);
		d = sha1Ch(e, a, b, c, d, add(0x5a827999, sha1Word(w, 0)));
		a = (a << 30) | (a >>> 2);
		c = sha1Ch(d, e, a, b, c, add(0x5a827999, sha1Word(w, 1)));
		e = (e << 30) | (e >>> 2);
		b = sha1Ch(c, d, e, a, b, add(0x5a827999, sha1Word(w, 2)));
		d = (d << 30) | (d >>> 2);
		a = sha1Ch(b, c, d, e, a, add(0x5a827999, sha1Word(w, 3)));
		c = (c << 30) | (c >>> 2);
		for (let i = 20; i < 40; i += 5) {
			e = sha1Parity(a, b, c, d, e, add(0x6ed9eba1, sha1Word(w, i & 15)));
			b = (b << 30) | (b >>> 2);
			d = sha1Parity(e, a, b, c, d, add(0x6ed9eba1, sha1Word(w, (i + 1) & 15)));
			a = (a << 30) | (a >>> 2);
			c = sha1Parity(d, e, a, b, c, add(0x6ed9eba1, sha1Word(w, (i + 2) & 15)));
			e = (e << 30) | (e >>> 2);
			b = sha1Parity(c, d, e, a, b, add(0x6ed9eba1, sha1Word(w, (i + 3) & 15)));
			d = (d << 30) | (d >>> 2);
			a = sha1Parity(b, c, d, e, a, add(0x6ed9eba1, sha1Word(w, (i + 4) & 15)));
			c = (c << 30) | (c >>> 2);
		}
		for (let i = 40; i < 60; i += 5) {
			e = sha1Maj(a, b, c, d, e, add(SHA1_STAGE3, sha1Word(w, i & 15)));
			b = (b << 30) | (b >>> 2);
			d = sha1Maj(e, a, b, c, d, add(SHA1_STAGE3, sha1Word(w, (i + 1) & 15)));
			a = (a << 30) | (a >>> 2);
			c = sha1Maj(d, e, a, b, c, add(SHA1_STAGE3, sha1Word(w, (i + 2) & 15)));
			e = (e << 30) | (e >>> 2);
			b = sha1Maj(c, d, e, a, b, add(SHA1_STAGE3, sha1Word(w, (i + 3) & 15)));
			d = (d << 30) | (d >>> 2);
			a = sha1Maj(b, c, d, e, a, add(SHA1_STAGE3, sha1Word(w, (i + 4) & 15)));
			c = (c << 30) | (c >>> 2);
		}
		for (let i = 60; i < 80; i += 5) {
			e = sha1Parity(a, b, c, d, e, add(SHA1_STAGE4, sha1Word(w, i & 15)));
			b = (b << 30) | (b >>> 2);
			d = sha1Parity(e, a, b, c, d, add(SHA1_STAGE4, sha1Word(w, (i + 1) & 15)));
			a = (a << 30) | (a >>> 2);
			c = sha1Parity(d, e, a, b, c, add(SHA1_STAGE4, sha1Word(w, (i + 2) & 15)));
			e = (e << 30) | (e >>> 2);
			b = sha1Parity(c, d, e, a, b, add(SHA1_STAGE4, sha1Word(w, (i + 3) & 15)));
			d = (d << 30) | (d >>> 2);
			a = sha1Parity(b, c, d, e, a, add(SHA1_STAGE4, sha1Word(w, (i + 4) & 15)));
			c = (c << 30) | (c >>> 2);
		}
		a = add(a, aa);
		b = add(b, bb);
		c = add(c, cc);
		d = add(d, dd);
		e = add(e, ee);
	}
	state[0] = a;
	state[1] = b;
	state[2] = c;
	state[3] = d;
	state[4] = e;
}

/**
 * SHA-256's compression (FIPS 180-4). The schedule is a rolling window of sixteen words, each
 * expanded the round it is first read.
 */
function sha256Compress(state: Int32Array, view: DataView, start: number, end: number): void {
	let w = SCHEDULE;
	let a = state[0]!;
	let b = state[1]!;
	let c = state[2]!;
	let d = state[3]!;
	let e = state[4]!;
	let f = state[5]!;
	let g = state[6]!;
	let h = state[7]!;
	for (let offset = start; offset < end; offset += BLOCK_BYTES) {
		for (let index = 0; index < 16; index++) w[index] = view.getInt32(offset + index * 4);
		let aa = a;
		let bb = b;
		let cc = c;
		let dd = d;
		let ee = e;
		let ff = f;
		let gg = g;
		let hh = h;
		for (let index = 0; index < 64; index++) {
			let slot = index & 15;
			let word = w[slot]!;
			if (index >= 16) {
				let low = w[(slot + 1) & 15]!;
				let high = w[(slot + 14) & 15]!;
				let s0 = ((low >>> 7) | (low << 25)) ^ ((low >>> 18) | (low << 14)) ^ (low >>> 3);
				let s1 = ((high >>> 17) | (high << 15)) ^ ((high >>> 19) | (high << 13)) ^ (high >>> 10);
				word = add(add(word, s0), add(w[(slot + 9) & 15]!, s1));
				w[slot] = word;
			}
			let sigma1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
			let first = add(add(add(h, SHA256_CONSTANTS[index]!), add(word, g ^ (e & (f ^ g)))), sigma1);
			let sigma0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
			let second = add(sigma0, (a & b) ^ (c & (a ^ b)));
			h = g;
			g = f;
			f = e;
			e = add(d, first);
			d = c;
			c = b;
			b = a;
			a = add(first, second);
		}
		a = add(a, aa);
		b = add(b, bb);
		c = add(c, cc);
		d = add(d, dd);
		e = add(e, ee);
		f = add(f, ff);
		g = add(g, gg);
		h = add(h, hh);
	}
	state[0] = a;
	state[1] = b;
	state[2] = c;
	state[3] = d;
	state[4] = e;
	state[5] = f;
	state[6] = g;
	state[7] = h;
}

/** The digests this variant computes, by algorithm. */
const DIGESTS: Record<DigestAlgorithm, Digest> = {
	md5: {
		initial: Int32Array.from([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]),
		littleEndian: true,
		compress: md5Compress,
	},
	sha1: {
		initial: Int32Array.from([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]),
		littleEndian: false,
		compress: sha1Compress,
	},
	sha256: {
		initial: Int32Array.from([
			0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab,
			0x5be0cd19,
		]),
		littleEndian: false,
		compress: sha256Compress,
	},
};

/**
 * Digests `message`, after `prefix` when one is given. The prefix is exactly one block, which
 * is how HMAC feeds its padded key, so the message is read in place and never copied; only its
 * last partial block and the padding go through a scratch buffer, and only the output is new.
 */
function hash(digest: Digest, message: Uint8Array, prefix?: Uint8Array): Bytes {
	let state = STATE;
	state.set(digest.initial);
	let length = message.length + (prefix ? BLOCK_BYTES : 0);
	if (prefix)
		digest.compress(
			state,
			new DataView(prefix.buffer, prefix.byteOffset, BLOCK_BYTES),
			0,
			BLOCK_BYTES,
		);
	let whole = message.length - (message.length % BLOCK_BYTES);
	if (whole > 0) {
		digest.compress(state, new DataView(message.buffer, message.byteOffset, whole), 0, whole);
	}
	let rest = message.length - whole;
	let tailLength = rest < 56 ? BLOCK_BYTES : BLOCK_BYTES * 2;
	let tail = TAIL;
	tail.fill(0, 0, tailLength);
	for (let index = 0; index < rest; index++) tail[index] = message[whole + index]!;
	tail[rest] = 0x80;
	let low = (length % 2 ** 29) * 8;
	let high = Math.floor(length / 2 ** 29);
	if (digest.littleEndian) {
		putWord(tail, tailLength - 8, low, true);
		putWord(tail, tailLength - 4, high, true);
	} else {
		putWord(tail, tailLength - 8, high, false);
		putWord(tail, tailLength - 4, low, false);
	}
	digest.compress(state, TAIL_VIEW, 0, tailLength);
	let words = digest.initial.length;
	let output = new Uint8Array(words * 4);
	for (let index = 0; index < words; index++) {
		putWord(output, index * 4, state[index]!, digest.littleEndian);
	}
	return output;
}

/** RFC 2104 HMAC over {@link DIGESTS}; a key longer than the block is hashed first. */
function hmac(algorithm: DigestAlgorithm, key: Uint8Array, message: Uint8Array): Bytes {
	let digest = DIGESTS[algorithm];
	let block = new Uint8Array(BLOCK_BYTES);
	block.set(key.length > BLOCK_BYTES ? hash(digest, key) : key);
	let inner = new Uint8Array(BLOCK_BYTES);
	let outer = new Uint8Array(BLOCK_BYTES);
	for (let index = 0; index < BLOCK_BYTES; index++) {
		inner[index] = block[index]! ^ 0x36;
		outer[index] = block[index]! ^ 0x5c;
	}
	return hash(digest, hash(digest, message, inner), outer);
}

/** The portable digests; every call returns a fresh buffer the caller owns. */
export default {
	variant: "web",
	digest: (algorithm, message) => hash(DIGESTS[algorithm], message),
	hmac,
} satisfies DigestPlatform;
