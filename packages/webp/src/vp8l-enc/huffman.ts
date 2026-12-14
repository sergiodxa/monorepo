/**
 * Prefix codes for the VP8L encoder: length-limited Huffman code lengths from symbol counts,
 * canonical codes in the bit-reversed form a least-significant-first stream needs, and the
 * simple or run-length-coded form VP8L stores a code's lengths in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BitWriter } from "./bit-writer.js";

/** The longest code VP8L allows for an alphabet's symbols. */
export const MAX_LENGTH = 15;

/** The longest code the code-length code itself may use, as its lengths are stored in 3 bits. */
const MAX_CODE_LENGTH_LENGTH = 7;

/** The order the code-length code's own lengths are stored in. */
const CODE_LENGTH_ORDER = Uint8Array.of(
	17,
	18,
	0,
	1,
	2,
	3,
	4,
	5,
	16,
	6,
	7,
	8,
	9,
	10,
	11,
	12,
	13,
	14,
	15,
);

/** Symbols of the code-length alphabet: lengths 0–15 and the three repeat codes. */
const CODE_LENGTH_SYMBOLS = 19;

/**
 * A code ready to write: each symbol's entry is `bits << 16 | code`, the code already bit
 * reversed; `lengths` are the lengths the stream records. A code with one used symbol records
 * a length of 1 for it and writes it with 0 bits, as decoders read such a code without input.
 */
export interface PrefixCode {
	lengths: Uint8Array;
	entries: Int32Array;
	/** How many symbols have a non-zero length. */
	used: number;
}

/** Scratch for {@link huffmanLengths}: symbol indexes and the in-place tree, by symbol count. */
let SCRATCH_SYMBOLS = new Int32Array(0);
let SCRATCH_TREE = new Float64Array(0);

/**
 * Sets `lengths[0..size)` to Huffman code lengths for `counts`, none above `limit`, with a
 * complete tree whenever two or more symbols are used. One used symbol gets length 1, no used
 * symbol leaves every length 0. A tree too deep is rebuilt from counts raised to a growing
 * floor, which flattens it within a few rounds.
 */
export function huffmanLengths(
	counts: ArrayLike<number>,
	size: number,
	limit: number,
	lengths: Uint8Array,
): void {
	lengths.fill(0, 0, size);
	if (SCRATCH_SYMBOLS.length < size) {
		SCRATCH_SYMBOLS = new Int32Array(size);
		SCRATCH_TREE = new Float64Array(size);
	}
	let symbols = SCRATCH_SYMBOLS;
	let used = 0;
	for (let symbol = 0; symbol < size; symbol++) {
		if ((counts[symbol] as number) > 0) symbols[used++] = symbol;
	}
	if (used === 0) return;
	if (used === 1) {
		lengths[symbols[0] as number] = 1;
		return;
	}
	let order = Array.from(symbols.subarray(0, used));
	let floor = 1;
	for (;;) {
		order.sort((a, b) => {
			let difference = Math.max(floor, counts[a] as number) - Math.max(floor, counts[b] as number);
			return difference !== 0 ? difference : a - b;
		});
		let tree = SCRATCH_TREE;
		for (let index = 0; index < used; index++) {
			tree[index] = Math.max(floor, counts[order[index] as number] as number);
		}
		minimumRedundancy(tree, used);
		if ((tree[0] as number) <= limit) {
			for (let index = 0; index < used; index++) {
				lengths[order[index] as number] = tree[index] as number;
			}
			return;
		}
		floor *= 2;
	}
}

/**
 * Moffat and Katajainen's in-place Huffman construction: `weights[0..count)` sorted ascending
 * become their code lengths, the longest first. Runs in linear time without a heap.
 */
function minimumRedundancy(weights: Float64Array, count: number): void {
	let root = 0;
	let leaf = 0;
	for (let next = 0; next < count - 1; next++) {
		if (leaf >= count || (root < next && (weights[root] as number) < (weights[leaf] as number))) {
			weights[next] = weights[root] as number;
			weights[root++] = next;
		} else {
			weights[next] = weights[leaf++] as number;
		}
		if (leaf >= count || (root < next && (weights[root] as number) < (weights[leaf] as number))) {
			weights[next] = (weights[next] as number) + (weights[root] as number);
			weights[root++] = next;
		} else {
			weights[next] = (weights[next] as number) + (weights[leaf++] as number);
		}
	}
	weights[count - 2] = 0;
	for (let next = count - 3; next >= 0; next--) {
		weights[next] = (weights[weights[next] as number] as number) + 1;
	}
	let available = 1;
	let taken = 0;
	let depth = 0;
	root = count - 2;
	let next = count - 1;
	while (available > 0) {
		while (root >= 0 && weights[root] === depth) {
			taken++;
			root--;
		}
		while (available > taken) {
			weights[next--] = depth;
			available--;
		}
		available = 2 * taken;
		depth++;
		taken = 0;
	}
}

/** `code` read backwards over `length` bits, since VP8L reads a code's first bit lowest. */
function reverse(code: number, length: number): number {
	let reversed = 0;
	for (let bit = 0; bit < length; bit++) {
		reversed = (reversed << 1) | ((code >> bit) & 1);
	}
	return reversed;
}

/** Canonical codes for `lengths`, as {@link PrefixCode} entries. */
export function canonicalCode(lengths: Uint8Array, size: number): PrefixCode {
	let entries = new Int32Array(size);
	let count = new Int32Array(MAX_LENGTH + 1);
	let used = 0;
	for (let symbol = 0; symbol < size; symbol++) {
		let length = lengths[symbol] as number;
		if (length > 0) {
			count[length] = (count[length] as number) + 1;
			used++;
		}
	}
	if (used <= 1) return { lengths, entries, used };
	let next = new Int32Array(MAX_LENGTH + 2);
	let code = 0;
	for (let length = 1; length <= MAX_LENGTH; length++) {
		code = (code + (count[length - 1] as number)) << 1;
		next[length] = code;
	}
	for (let symbol = 0; symbol < size; symbol++) {
		let length = lengths[symbol] as number;
		if (length === 0) continue;
		let value = next[length] as number;
		next[length] = value + 1;
		entries[symbol] = (length << 16) | reverse(value, length);
	}
	return { lengths, entries, used };
}

/** A length-limited Huffman code for `counts[0..size)`, ready to store and to write with. */
export function buildCode(counts: ArrayLike<number>, size: number): PrefixCode {
	let lengths = new Uint8Array(size);
	huffmanLengths(counts, size, MAX_LENGTH, lengths);
	return canonicalCode(lengths, size);
}

/** Writes one symbol of `code`. */
export function writeSymbol(writer: BitWriter, code: PrefixCode, symbol: number): void {
	let entry = code.entries[symbol] as number;
	if (entry !== 0) writer.write(entry & 0xffff, entry >>> 16);
}

/**
 * Stores `code` the way VP8L reads it: the simple form for one or two symbols below 256, else
 * its lengths run-length coded with the code-length code, trailing zeros trimmed when that
 * saves bits. No used symbol is stored as a simple code for symbol 0, which reads no bits.
 */
export function writeCode(writer: BitWriter, code: PrefixCode, size: number): void {
	let { lengths, used } = code;
	let first = -1;
	let second = -1;
	if (used <= 2) {
		for (let symbol = 0; symbol < size; symbol++) {
			if (lengths[symbol] === 0) continue;
			if (first < 0) first = symbol;
			else second = symbol;
		}
	}
	if (used === 0) {
		writer.write(1, 1);
		writer.write(0, 1);
		writer.write(0, 1);
		writer.write(0, 1);
		return;
	}
	if (used <= 2 && first < 256 && second < 256) {
		writer.write(1, 1);
		writer.write(used - 1, 1);
		if (first < 2) {
			writer.write(0, 1);
			writer.write(first, 1);
		} else {
			writer.write(1, 1);
			writer.write(first, 8);
		}
		if (used === 2) writer.write(second, 8);
		return;
	}
	writeNormalCode(writer, lengths, size);
}

/** Tokens of the code-length alphabet with their extra bits, as two parallel lists. */
interface LengthTokens {
	symbols: Uint8Array;
	extras: Uint8Array;
	count: number;
}

/**
 * Run-length codes `lengths`: 16 repeats the last non-zero length 3–6 times, 17 and 18 write
 * runs of 3–10 and 11–138 zeros, anything shorter goes literally.
 */
function tokenize(lengths: Uint8Array, size: number): LengthTokens {
	let symbols = new Uint8Array(size);
	let extras = new Uint8Array(size);
	let count = 0;
	let previous = 8;
	let index = 0;
	while (index < size) {
		let value = lengths[index] as number;
		let end = index + 1;
		while (end < size && lengths[end] === value) end++;
		let run = end - index;
		index = end;
		if (value === 0) {
			while (run >= 11) {
				let take = Math.min(run, 138);
				symbols[count] = 18;
				extras[count++] = take - 11;
				run -= take;
			}
			if (run >= 3) {
				symbols[count] = 17;
				extras[count++] = run - 3;
				run = 0;
			}
			while (run-- > 0) symbols[count++] = 0;
			continue;
		}
		if (value !== previous) {
			symbols[count++] = value;
			run--;
		}
		previous = value;
		while (run >= 3) {
			let take = Math.min(run, 6);
			symbols[count] = 16;
			extras[count++] = take - 3;
			run -= take;
		}
		while (run-- > 0) symbols[count++] = value;
	}
	return { symbols, extras, count };
}

/** Extra bits after each code-length symbol: 2 for 16, 3 for 17, 7 for 18. */
function extraBits(symbol: number): number {
	if (symbol < 16) return 0;
	if (symbol === 16) return 2;
	return symbol === 17 ? 3 : 7;
}

/** Stores lengths in the normal form: the code-length code, then the lengths through it. */
function writeNormalCode(writer: BitWriter, lengths: Uint8Array, size: number): void {
	let tokens = tokenize(lengths, size);
	let histogram = new Uint32Array(CODE_LENGTH_SYMBOLS);
	for (let index = 0; index < tokens.count; index++) {
		let symbol = tokens.symbols[index] as number;
		histogram[symbol] = (histogram[symbol] as number) + 1;
	}
	let codeLengths = new Uint8Array(CODE_LENGTH_SYMBOLS);
	huffmanLengths(histogram, CODE_LENGTH_SYMBOLS, MAX_CODE_LENGTH_LENGTH, codeLengths);
	let lengthCode = canonicalCode(codeLengths, CODE_LENGTH_SYMBOLS);
	let stored = CODE_LENGTH_SYMBOLS;
	while (stored > 4 && codeLengths[CODE_LENGTH_ORDER[stored - 1] as number] === 0) stored--;
	writer.write(0, 1);
	writer.write(stored - 4, 4);
	for (let index = 0; index < stored; index++) {
		writer.write(codeLengths[CODE_LENGTH_ORDER[index] as number] as number, 3);
	}
	let trimmed = tokens.count;
	let trailingBits = 0;
	while (trimmed > 0) {
		let symbol = tokens.symbols[trimmed - 1] as number;
		if (symbol !== 0 && symbol !== 17 && symbol !== 18) break;
		let entry = lengthCode.entries[symbol] as number;
		trailingBits += (entry >>> 16) + extraBits(symbol);
		trimmed--;
	}
	let trim = trimmed > 1 && trailingBits > 12;
	let count = trim ? trimmed : tokens.count;
	writer.write(trim ? 1 : 0, 1);
	if (trim) {
		if (trimmed === 2) {
			writer.write(0, 5);
		} else {
			let bits = 31 - Math.clz32(trimmed - 2);
			let pairs = (bits >> 1) + 1;
			writer.write(pairs - 1, 3);
			writer.write(trimmed - 2, pairs * 2);
		}
	}
	for (let index = 0; index < count; index++) {
		let symbol = tokens.symbols[index] as number;
		writeSymbol(writer, lengthCode, symbol);
		let extra = extraBits(symbol);
		if (extra > 0) writer.write(tokens.extras[index] as number, extra);
	}
}
