/**
 * scrypt (RFC 7914) over Web APIs, the variant browsers resolve: PBKDF2-HMAC-SHA256 comes
 * from Web Crypto and the memory-hard mixing runs in JavaScript, so a browser bundle of the
 * package needs no `node:crypto`. It derives the same bytes as the native variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Bytes } from "../lib/bytes.js";

import { CryptoError } from "../errors.js";

import type { ScryptPlatform } from "./types.js";

/** 32-bit words in one Salsa20/8 block. */
const BLOCK_WORDS = 16;

/**
 * PBKDF2-HMAC-SHA256 with one iteration, the step scrypt runs before and after its mixing.
 *
 * @param secret - The password.
 * @param salt - The salt.
 * @param length - Bytes to derive.
 */
async function pbkdf2(secret: Bytes, salt: Bytes, length: number): Promise<Uint8Array> {
	let key = await crypto.subtle.importKey("raw", secret, "PBKDF2", false, ["deriveBits"]);
	let params = { name: "PBKDF2", hash: "SHA-256", salt, iterations: 1 };
	return new Uint8Array(await crypto.subtle.deriveBits(params, key, length * 8));
}

/**
 * Rotates a 32-bit word left.
 *
 * @param value - The word, possibly the unreduced sum of two words.
 * @param bits - How far.
 */
function rotate(value: number, bits: number): number {
	return (value << bits) | (value >>> (32 - bits));
}

/**
 * Applies the Salsa20/8 core to `block` in place.
 *
 * @param block - Sixteen words.
 */
function salsa(block: Uint32Array): void {
	let x0 = block[0] as number;
	let x1 = block[1] as number;
	let x2 = block[2] as number;
	let x3 = block[3] as number;
	let x4 = block[4] as number;
	let x5 = block[5] as number;
	let x6 = block[6] as number;
	let x7 = block[7] as number;
	let x8 = block[8] as number;
	let x9 = block[9] as number;
	let x10 = block[10] as number;
	let x11 = block[11] as number;
	let x12 = block[12] as number;
	let x13 = block[13] as number;
	let x14 = block[14] as number;
	let x15 = block[15] as number;
	for (let round = 0; round < 8; round += 2) {
		x4 ^= rotate(x0 + x12, 7);
		x8 ^= rotate(x4 + x0, 9);
		x12 ^= rotate(x8 + x4, 13);
		x0 ^= rotate(x12 + x8, 18);
		x9 ^= rotate(x5 + x1, 7);
		x13 ^= rotate(x9 + x5, 9);
		x1 ^= rotate(x13 + x9, 13);
		x5 ^= rotate(x1 + x13, 18);
		x14 ^= rotate(x10 + x6, 7);
		x2 ^= rotate(x14 + x10, 9);
		x6 ^= rotate(x2 + x14, 13);
		x10 ^= rotate(x6 + x2, 18);
		x3 ^= rotate(x15 + x11, 7);
		x7 ^= rotate(x3 + x15, 9);
		x11 ^= rotate(x7 + x3, 13);
		x15 ^= rotate(x11 + x7, 18);
		x1 ^= rotate(x0 + x3, 7);
		x2 ^= rotate(x1 + x0, 9);
		x3 ^= rotate(x2 + x1, 13);
		x0 ^= rotate(x3 + x2, 18);
		x6 ^= rotate(x5 + x4, 7);
		x7 ^= rotate(x6 + x5, 9);
		x4 ^= rotate(x7 + x6, 13);
		x5 ^= rotate(x4 + x7, 18);
		x11 ^= rotate(x10 + x9, 7);
		x8 ^= rotate(x11 + x10, 9);
		x9 ^= rotate(x8 + x11, 13);
		x10 ^= rotate(x9 + x8, 18);
		x12 ^= rotate(x15 + x14, 7);
		x13 ^= rotate(x12 + x15, 9);
		x14 ^= rotate(x13 + x12, 13);
		x15 ^= rotate(x14 + x13, 18);
	}
	block[0] = (block[0] as number) + x0;
	block[1] = (block[1] as number) + x1;
	block[2] = (block[2] as number) + x2;
	block[3] = (block[3] as number) + x3;
	block[4] = (block[4] as number) + x4;
	block[5] = (block[5] as number) + x5;
	block[6] = (block[6] as number) + x6;
	block[7] = (block[7] as number) + x7;
	block[8] = (block[8] as number) + x8;
	block[9] = (block[9] as number) + x9;
	block[10] = (block[10] as number) + x10;
	block[11] = (block[11] as number) + x11;
	block[12] = (block[12] as number) + x12;
	block[13] = (block[13] as number) + x13;
	block[14] = (block[14] as number) + x14;
	block[15] = (block[15] as number) + x15;
}

/** The scratch one `blockMix` needs, allocated once per lane. */
interface Scratch {
	/** The running Salsa20/8 block. */
	block: Uint32Array;
	/** The mixed blocks before they are reordered into place. */
	mixed: Uint32Array;
}

/**
 * scrypt's BlockMix over `2r` Salsa20/8 blocks in place: each block is mixed with the
 * previous result, and the even outputs are stored before the odd ones.
 *
 * @param words - `32r` words.
 * @param r - The block size parameter.
 * @param scratch - Working memory sized for `r`.
 */
function blockMix(words: Uint32Array, r: number, scratch: Scratch): void {
	let { block, mixed } = scratch;
	block.set(words.subarray((2 * r - 1) * BLOCK_WORDS, 2 * r * BLOCK_WORDS));
	for (let index = 0; index < 2 * r; index++) {
		let offset = index * BLOCK_WORDS;
		for (let word = 0; word < BLOCK_WORDS; word++) {
			block[word] = (block[word] as number) ^ (words[offset + word] as number);
		}
		salsa(block);
		let target = ((index >> 1) + (index & 1) * r) * BLOCK_WORDS;
		mixed.set(block, target);
	}
	words.set(mixed);
}

/**
 * scrypt's ROMix on one lane in place: fills `N` states, then mixes in states picked by the
 * running state's last block, which is what makes the derivation memory-hard.
 *
 * @param lane - `32r` words.
 * @param N - The CPU/memory cost.
 * @param r - The block size parameter.
 */
function roMix(lane: Uint32Array, N: number, r: number): void {
	let size = 32 * r;
	let states = new Uint32Array(size * N);
	let scratch: Scratch = {
		block: new Uint32Array(BLOCK_WORDS),
		mixed: new Uint32Array(size),
	};
	for (let index = 0; index < N; index++) {
		states.set(lane, index * size);
		blockMix(lane, r, scratch);
	}
	let last = (2 * r - 1) * BLOCK_WORDS;
	for (let index = 0; index < N; index++) {
		let offset = ((lane[last] as number) & (N - 1)) * size;
		for (let word = 0; word < size; word++) {
			lane[word] = (lane[word] as number) ^ (states[offset + word] as number);
		}
		blockMix(lane, r, scratch);
	}
}

/**
 * Derives scrypt bytes as RFC 7914 specifies, reading and writing words little-endian.
 *
 * @param secret - The password.
 * @param salt - The salt.
 * @param length - Bytes to derive.
 * @param N - The CPU/memory cost, a power of two.
 * @param r - The block size parameter.
 * @param p - The parallelization parameter.
 */
async function derive(
	secret: Bytes,
	salt: Bytes,
	length: number,
	N: number,
	r: number,
	p: number,
): Promise<Bytes> {
	let bytes = await pbkdf2(secret, salt, p * 128 * r);
	let view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let words = new Uint32Array(bytes.length / 4);
	for (let index = 0; index < words.length; index++) words[index] = view.getUint32(index * 4, true);
	for (let lane = 0; lane < p; lane++)
		roMix(words.subarray(lane * 32 * r, (lane + 1) * 32 * r), N, r);
	for (let index = 0; index < words.length; index++)
		view.setUint32(index * 4, words[index] as number, true);
	return new Uint8Array(await pbkdf2(secret, bytes as Bytes, length));
}

/** Portable scrypt; parameters it cannot run, or a Web Crypto refusal, are a `CryptoError`. */
export default {
	variant: "web",
	async scrypt(secret, salt, length, { N, r, p }) {
		let valid = N > 1 && (N & (N - 1)) === 0 && r >= 1 && p >= 1 && length >= 1;
		if (!valid) return failure(new CryptoError("Password derivation failed"));
		let derived = await wrap(() => derive(secret, salt, length, N, r, p));
		if (isFailure(derived)) return failure(new CryptoError("Password derivation failed"));
		return success(derived.data);
	},
} satisfies ScryptPlatform;
