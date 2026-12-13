import type { ImageError } from "@sdxc/image";
/**
 * Canonical prefix codes as VP8L stores them: code lengths read in the simple or the normal
 * form, built into a two-level lookup table (an 8-bit root plus second-level tables for longer
 * codes) so each symbol costs one or two table reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import { corrupt, truncated } from "../errors.js";

import type { BitReader } from "./bit-reader.js";

/** Bits the root table resolves; longer codes continue in a second-level table. */
export const ROOT_BITS = 8;

/** The longest code length VP8L allows. */
const MAX_LENGTH = 15;

/** The order the code-length code's own lengths are stored in. */
const CODE_LENGTH_ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

/**
 * A built prefix code: entries packed as `bits << 16 | value`, the first 256 indexed by the
 * next 8 bits. A code with a single symbol fills the root with entries of 0 bits.
 */
export type PrefixCode = Int32Array;

/**
 * The next code in bit-reversed order after `key` among codes of `length` bits, which is how
 * canonical codes map onto a table indexed by the bits as they arrive.
 */
function nextKey(key: number, length: number): number {
	let step = 1 << (length - 1);
	while (key & step) step >>= 1;
	return step ? (key & (step - 1)) + step : key;
}

/** Writes `entry` at every `step`-th slot of `table` from `start` up to `end`. */
function replicate(table: number[], start: number, step: number, end: number, entry: number) {
	for (let index = start; index < end; index += step) table[index] = entry;
}

/** Second-level table width for the codes still unplaced at `length` and beyond. */
function secondLevelBits(count: Int32Array, length: number): number {
	let left = 1 << (length - ROOT_BITS);
	let current = length;
	while (current < MAX_LENGTH) {
		left -= count[current] ?? 0;
		if (left <= 0) break;
		current += 1;
		left <<= 1;
	}
	return current - ROOT_BITS;
}

/**
 * Whether code lengths describe a complete prefix tree: every leaf used exactly, neither over
 * nor under the Kraft sum.
 */
function isComplete(count: Int32Array): boolean {
	let open = 1;
	for (let length = 1; length <= MAX_LENGTH; length++) {
		open = open * 2 - (count[length] ?? 0);
		if (open < 0) return false;
	}
	return open === 0;
}

/** Symbols with a non-zero length, sorted by length and then by symbol. */
function sortSymbols(lengths: Uint8Array, count: Int32Array): Int32Array {
	let offsets = new Int32Array(MAX_LENGTH + 1);
	for (let length = 1; length < MAX_LENGTH; length++) {
		offsets[length + 1] = (offsets[length] ?? 0) + (count[length] ?? 0);
	}
	let sorted = new Int32Array(lengths.length - (count[0] ?? 0));
	for (let symbol = 0; symbol < lengths.length; symbol++) {
		let length = lengths[symbol] ?? 0;
		if (length === 0) continue;
		let slot = offsets[length] as number;
		sorted[slot] = symbol;
		offsets[length] = slot + 1;
	}
	return sorted;
}

/**
 * Builds the lookup table for `lengths`. A single used symbol is valid and reads no bits; any
 * other set of lengths must form a complete tree.
 *
 * @returns The table, or `undefined` when no symbol is used or the tree is incomplete
 */
export function buildPrefixCode(lengths: Uint8Array): PrefixCode | undefined {
	let count = new Int32Array(MAX_LENGTH + 1);
	for (let length of lengths) count[length] = (count[length] as number) + 1;
	let used = lengths.length - (count[0] ?? 0);
	if (used === 0) return undefined;
	let sorted = sortSymbols(lengths, count);
	if (used === 1) return new Int32Array(1 << ROOT_BITS).fill(sorted[0] ?? 0);
	if (!isComplete(count)) return undefined;
	return Int32Array.from(fillTable(count, sorted));
}

/** Lays the sorted symbols out as the root table followed by its second-level tables. */
function fillTable(count: Int32Array, sorted: Int32Array): number[] {
	let rootSize = 1 << ROOT_BITS;
	let table: number[] = Array.from({ length: rootSize }, () => 0);
	let key = 0;
	let index = 0;
	for (let length = 1; length <= ROOT_BITS; length++) {
		for (; (count[length] ?? 0) > 0; count[length] = (count[length] as number) - 1) {
			replicate(table, key, 1 << length, rootSize, (length << 16) | (sorted[index++] ?? 0));
			key = nextKey(key, length);
		}
	}
	let low = -1;
	let start = 0;
	let size = rootSize;
	for (let length = ROOT_BITS + 1; length <= MAX_LENGTH; length++) {
		for (; (count[length] ?? 0) > 0; count[length] = (count[length] as number) - 1) {
			if ((key & (rootSize - 1)) !== low) {
				start += size;
				let bits = secondLevelBits(count, length);
				size = 1 << bits;
				for (let fill = table.length; fill < start + size; fill++) table.push(0);
				low = key & (rootSize - 1);
				table[low] = ((bits + ROOT_BITS) << 16) | (start - low);
			}
			let entry = ((length - ROOT_BITS) << 16) | (sorted[index++] ?? 0);
			replicate(table, start + (key >>> ROOT_BITS), 1 << (length - ROOT_BITS), start + size, entry);
			key = nextKey(key, length);
		}
	}
	return table;
}

/** Reads one symbol of `code` from `reader`. */
export function readSymbol(code: PrefixCode, reader: BitReader): number {
	let bits = reader.peek(MAX_LENGTH);
	let entry = code[bits & 0xff] ?? 0;
	let length = entry >>> 16;
	if (length > ROOT_BITS) {
		reader.skip(ROOT_BITS);
		let extra = (bits >>> ROOT_BITS) & ((1 << (length - ROOT_BITS)) - 1);
		entry = code[(bits & 0xff) + (entry & 0xffff) + extra] ?? 0;
		length = entry >>> 16;
	}
	reader.skip(length);
	return entry & 0xffff;
}

/** The simple form: one or two symbols of length 1, the first in 1 or 8 bits. */
function readSimpleLengths(reader: BitReader, lengths: Uint8Array) {
	let symbols = reader.read(1) + 1;
	let first = reader.read(reader.read(1) === 0 ? 1 : 8);
	if (first < lengths.length) lengths[first] = 1;
	if (symbols === 2) {
		let second = reader.read(8);
		if (second < lengths.length) lengths[second] = 1;
	}
}

/**
 * The normal form: lengths coded by a code-length code, with 16 repeating the previous non-zero
 * length (8 before any) and 17 and 18 writing runs of zeros.
 */
function readNormalLengths(reader: BitReader, lengths: Uint8Array): ImageError | undefined {
	let codeLengths = new Uint8Array(CODE_LENGTH_ORDER.length);
	let stored = reader.read(4) + 4;
	for (let index = 0; index < stored; index++) {
		codeLengths[CODE_LENGTH_ORDER[index] ?? 0] = reader.read(3);
	}
	let lengthCode = buildPrefixCode(codeLengths);
	if (!lengthCode) return corrupt("VP8L code-length code is not a valid prefix code");
	let limit = lengths.length;
	if (reader.read(1)) {
		limit = 2 + reader.read(2 + 2 * reader.read(3));
		if (limit > lengths.length)
			return corrupt("VP8L prefix code declares more symbols than its alphabet");
	}
	return readLengthSymbols(reader, lengthCode, lengths, limit);
}

/** Decodes up to `limit` code-length symbols into `lengths`. */
function readLengthSymbols(
	reader: BitReader,
	lengthCode: PrefixCode,
	lengths: Uint8Array,
	limit: number,
): ImageError | undefined {
	let symbol = 0;
	let previous = 8;
	let remaining = limit;
	while (symbol < lengths.length && remaining > 0) {
		remaining -= 1;
		let code = readSymbol(lengthCode, reader);
		if (code < 16) {
			lengths[symbol++] = code;
			if (code !== 0) previous = code;
			continue;
		}
		let repeat = repeatCount(code, reader);
		if (symbol + repeat > lengths.length)
			return corrupt("VP8L code-length run overflows its alphabet");
		lengths.fill(code === 16 ? previous : 0, symbol, symbol + repeat);
		symbol += repeat;
	}
	return undefined;
}

/** How many lengths a repeat code (16, 17 or 18) writes, from its extra bits. */
function repeatCount(code: number, reader: BitReader): number {
	if (code === 16) return 3 + reader.read(2);
	if (code === 17) return 3 + reader.read(3);
	return 11 + reader.read(7);
}

/**
 * Reads one prefix code over an alphabet of `size` symbols.
 *
 * @returns The built code, `"corrupt"` for invalid lengths, `"truncated"` past the end
 */
export function readPrefixCode(reader: BitReader, size: number): Result<PrefixCode, ImageError> {
	let lengths = new Uint8Array(size);
	if (reader.read(1)) {
		readSimpleLengths(reader, lengths);
	} else {
		let error = readNormalLengths(reader, lengths);
		if (error) return failure(error);
	}
	if (reader.eos) return failure(truncated("VP8L stream ends inside a prefix code"));
	let code = buildPrefixCode(lengths);
	if (!code) return failure(corrupt("VP8L prefix code lengths do not form a complete code"));
	return success(code);
}
