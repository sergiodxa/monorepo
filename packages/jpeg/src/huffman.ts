/**
 * Huffman tables in both directions: canonical decode tables built from a `DHT` segment, with
 * a 9-bit lookup for the short codes that make up most of a scan, and the encoder's code
 * assignment, including libjpeg's optimal table from symbol counts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BitReader } from "./bit-reader.js";

/** Bits the lookup table resolves in one step; longer codes walk `maxCode`. */
const FAST_BITS = 9;

/** A table a scan decodes symbols with. */
export interface HuffmanTable {
	/** `(length << 8) | symbol` for every code of at most {@link FAST_BITS} bits, else 0. */
	fast: Uint16Array;
	/** The largest code of each length 1–16, -1 where no code has that length. */
	maxCode: Int32Array;
	/** What to add to a code of each length to index `values`. */
	offset: Int32Array;
	values: Uint8Array;
}

/** The `DHT` description of a table: how many codes of each length 1–16, then the symbols. */
export interface HuffmanSpec {
	counts: Uint8Array;
	values: Uint8Array;
}

/** A table the encoder writes symbols with: each symbol's code and its length in bits. */
export interface HuffmanCodes {
	spec: HuffmanSpec;
	codes: Uint16Array;
	sizes: Uint8Array;
}

/**
 * The decode table for `spec`, or undefined when its counts assign more codes to a length than
 * that length holds, which no valid encoder writes.
 */
export function buildDecodeTable(spec: HuffmanSpec): HuffmanTable | undefined {
	let fast = new Uint16Array(1 << FAST_BITS);
	let maxCode = new Int32Array(18).fill(-1);
	let offset = new Int32Array(18);
	let code = 0;
	let index = 0;
	for (let length = 1; length <= 16; length++) {
		let count = spec.counts[length - 1] ?? 0;
		offset[length] = index - code;
		for (let i = 0; i < count; i++) {
			if (code >= 1 << length) return undefined;
			if (length <= FAST_BITS) {
				let shift = FAST_BITS - length;
				let entry = (length << 8) | (spec.values[index] ?? 0);
				fast.fill(entry, code << shift, (code + 1) << shift);
			}
			code += 1;
			index += 1;
		}
		if (count > 0) maxCode[length] = code - 1;
		code <<= 1;
	}
	let values = new Uint8Array(256);
	values.set(spec.values.subarray(0, 256));
	return { fast, maxCode, offset, values };
}

/** The next symbol in `reader`; marks the scan corrupt when no code matches. */
export function decodeSymbol(reader: BitReader, table: HuffmanTable): number {
	let peek = reader.peek(16);
	let entry = table.fast[peek >>> (16 - FAST_BITS)] ?? 0;
	if (entry !== 0) {
		reader.skip(entry >> 8);
		return entry & 0xff;
	}
	for (let length = FAST_BITS + 1; length <= 16; length++) {
		let code = peek >>> (16 - length);
		if (code <= (table.maxCode[length] ?? -1)) {
			reader.skip(length);
			return table.values[code + (table.offset[length] ?? 0)] ?? 0;
		}
	}
	reader.corrupt();
	return 0;
}

/** Each symbol's code under `spec`, assigned in the canonical order of T.81 Annex C. */
export function assignCodes(spec: HuffmanSpec): HuffmanCodes {
	let codes = new Uint16Array(256);
	let sizes = new Uint8Array(256);
	let code = 0;
	let index = 0;
	for (let length = 1; length <= 16; length++) {
		let count = spec.counts[length - 1] ?? 0;
		for (let i = 0; i < count; i++) {
			let symbol = spec.values[index] ?? 0;
			codes[symbol] = code;
			sizes[symbol] = length;
			code += 1;
			index += 1;
		}
		code <<= 1;
	}
	return { spec, codes, sizes };
}

/**
 * The shortest table for symbols counted `frequencies` times, built as libjpeg's
 * `jpeg_gen_optimal_table` does: Huffman's merge with one reserved symbol, so no code is all
 * ones, then lengths over 16 folded back per T.81 Annex K.2.
 */
export function optimalSpec(frequencies: ArrayLike<number>): HuffmanSpec {
	let sizes = codeSizes(frequencies);
	let bits = limitLengths(sizes);
	let values: number[] = [];
	for (let length = 1; length <= 32; length++) {
		for (let symbol = 0; symbol < 256; symbol++) {
			if (sizes[symbol] === length) values.push(symbol);
		}
	}
	return { counts: bits.subarray(1, 17), values: new Uint8Array(values) };
}

/** Each symbol's unlimited Huffman code length; index 256 is the reserved symbol. */
function codeSizes(frequencies: ArrayLike<number>): Int32Array {
	let frequency = new Float64Array(257);
	let used = false;
	for (let symbol = 0; symbol < 256; symbol++) {
		frequency[symbol] = frequencies[symbol] ?? 0;
		if (frequency[symbol]) used = true;
	}
	if (!used) frequency[0] = 1;
	frequency[256] = 1;
	let sizes = new Int32Array(257);
	let others = new Int32Array(257).fill(-1);
	for (;;) {
		let first = smallest(frequency, -1);
		let second = smallest(frequency, first);
		if (second < 0) break;
		frequency[first] = (frequency[first] ?? 0) + (frequency[second] ?? 0);
		frequency[second] = 0;
		lengthen(sizes, others, first);
		let tail = first;
		while ((others[tail] ?? -1) >= 0) tail = others[tail] ?? -1;
		others[tail] = second;
		lengthen(sizes, others, second);
	}
	return sizes;
}

/** The symbol with the smallest nonzero frequency other than `except`, preferring the last. */
function smallest(frequency: Float64Array, except: number): number {
	let found = -1;
	let least = Infinity;
	for (let symbol = 0; symbol < 257; symbol++) {
		let value = frequency[symbol] ?? 0;
		if (value !== 0 && value <= least && symbol !== except) {
			least = value;
			found = symbol;
		}
	}
	return found;
}

/** Adds one bit to the code length of `symbol` and every symbol merged into its tree. */
function lengthen(sizes: Int32Array, others: Int32Array, symbol: number): void {
	let current = symbol;
	for (;;) {
		sizes[current] = (sizes[current] ?? 0) + 1;
		let next = others[current] ?? -1;
		if (next < 0) return;
		current = next;
	}
}

/** Counts codes per length, moving codes longer than 16 bits up the tree and dropping the reserved one. */
function limitLengths(sizes: Int32Array): Uint8Array {
	let bits = new Int32Array(33);
	for (let symbol = 0; symbol < 257; symbol++) {
		let size = sizes[symbol] ?? 0;
		if (size) bits[size] = (bits[size] ?? 0) + 1;
	}
	for (let length = 32; length > 16; length--) {
		while ((bits[length] ?? 0) > 0) {
			let shorter = length - 2;
			while ((bits[shorter] ?? 0) === 0) shorter -= 1;
			bits[length] = (bits[length] ?? 0) - 2;
			bits[length - 1] = (bits[length - 1] ?? 0) + 1;
			bits[shorter + 1] = (bits[shorter + 1] ?? 0) + 2;
			bits[shorter] = (bits[shorter] ?? 0) - 1;
		}
	}
	let longest = 16;
	while ((bits[longest] ?? 0) === 0) longest -= 1;
	bits[longest] = (bits[longest] ?? 0) - 1;
	return Uint8Array.from(bits.subarray(0, 17));
}
