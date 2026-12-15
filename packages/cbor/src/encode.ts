/**
 * Encodes JavaScript values as deterministic CBOR (RFC 8949 §4.2.1): shortest arguments and
 * floats, definite lengths only, and map keys sorted by their encoded bytes, so equal values
 * always produce identical bytes and can be hashed or signed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import TEXT from "#platform/text";

import type { CBORValue } from "./values.js";

import { CBORError } from "./errors.js";
import { compareRanges } from "./lib/bytes.js";
import { floatWidth, toFloat16 } from "./lib/float.js";
import { Simple, Tagged } from "./values.js";

/** Largest argument CBOR's eight-byte width carries; integers beyond it become bignums. */
const MAX_ARGUMENT = 0xffffffffffffffffn;

/** Longest text string written character by character; longer ones go to `#platform/text`. */
const SHORT_TEXT = 64;

/** Bytes a writer starts with, and keeps between calls while its output stays under {@link KEPT_BYTES}. */
const INITIAL_BYTES = 8192;

/** Largest buffer a writer keeps for the next call, so one large value pins no memory. */
const KEPT_BYTES = 1 << 20;

/** Shortest byte string the output holds by reference instead of copying until `finish`. */
const REFERENCED_BYTES = 1024;

/**
 * Nesting depth below which containers are not tracked for cycles. A cycle repeats forever, so
 * it still reaches this depth and is caught there, while shallow values skip the bookkeeping.
 */
const UNTRACKED_DEPTH = 256;

/**
 * Raised inside the recursive writer and caught at `encode`, so callers receive a `Result`.
 */
class EncodeFailure extends Error {
	/** @param error The failure `encode` returns. */
	constructor(readonly error: CBORError) {
		super(error.message);
	}
}

/**
 * Stops encoding with a failure.
 *
 * @param code What went wrong.
 * @param message The failure in words.
 */
function fail(code: CBORError["code"], message: string): never {
	throw new EncodeFailure(new CBORError(code, message));
}

/**
 * Writes one value into a growable buffer. Map entries are written in place in the order the
 * map holds them and moved only when their keys arrive out of order.
 */
class Writer {
	/** The output so far, in `buffer[0, position)`. */
	buffer = new Uint8Array(INITIAL_BYTES);

	/** A view over {@link buffer} for multi-byte arguments and floats. */
	view = new DataView(this.buffer.buffer);

	/** Bytes written. */
	position = 0;

	/** Whether a call is writing with this writer. */
	busy = false;

	/** Output that precedes `buffer[start, position)`, in order: earlier buffers and byte strings. */
	private chunks: Uint8Array[] = [];

	/** Bytes the {@link chunks} hold. */
	private flushed = 0;

	/** Offset in {@link buffer} where the output not yet in {@link chunks} starts. */
	private start = 0;

	/** Maps being written around the current value, whose bytes must stay in one buffer to sort. */
	private maps = 0;

	/** Containers being written around the current value, from {@link UNTRACKED_DEPTH} on. */
	private ancestors = new Set<object>();

	/** End offsets of each map entry's key and value, for the maps being written. */
	private spans: number[] = [];

	/**
	 * Makes room for `count` more bytes.
	 *
	 * @param count Bytes about to be written.
	 */
	reserve(count: number): void {
		if (this.position + count > this.buffer.length) this.grow(count);
	}

	/**
	 * Replaces the buffer with one at least twice as large, kept apart from {@link reserve} so
	 * the check every write makes stays small enough to inline.
	 *
	 * @param count Bytes about to be written.
	 */
	grow(count: number): void {
		let size = this.buffer.length * 2;
		while (size < count) size *= 2;
		if (this.maps === 0) {
			this.close();
			this.use(new Uint8Array(size), 0);
			this.start = 0;
			return;
		}
		while (size < this.position + count) size *= 2;
		let grown = new Uint8Array(size);
		grown.set(this.buffer.subarray(0, this.position));
		this.use(grown, this.position);
	}

	/** Moves the output written since `start` into {@link chunks}. */
	close(): void {
		if (this.position === this.start) return;
		this.chunks.push(this.buffer.subarray(this.start, this.position));
		this.flushed += this.position - this.start;
		this.start = this.position;
	}

	/**
	 * Writes a byte string, holding a long one by reference when no map around it has to sort
	 * its bytes.
	 *
	 * @param bytes The byte string.
	 */
	bytes(bytes: Uint8Array): void {
		let length = bytes.length;
		this.head(2, length);
		if (length >= REFERENCED_BYTES && this.maps === 0) {
			this.close();
			this.chunks.push(bytes);
			this.flushed += length;
			return;
		}
		this.reserve(length);
		this.buffer.set(bytes, this.position);
		this.position += length;
	}

	/**
	 * Writes from now on into `buffer`, which holds `position` bytes of output.
	 *
	 * @param buffer The buffer.
	 * @param position Bytes of output it already holds.
	 */
	use(buffer: Uint8Array<ArrayBuffer>, position: number): void {
		this.buffer = buffer;
		this.view = new DataView(buffer.buffer);
		this.position = position;
	}

	/**
	 * Returns the output as a new array, and readies the writer for the next call.
	 */
	finish(): Uint8Array<ArrayBuffer> {
		let output: Uint8Array<ArrayBuffer>;
		if (this.chunks.length === 0) {
			output = this.buffer.slice(0, this.position);
		} else {
			output = new Uint8Array(this.flushed + this.position - this.start);
			let offset = 0;
			for (let chunk of this.chunks) {
				output.set(chunk, offset);
				offset += chunk.length;
			}
			output.set(this.buffer.subarray(this.start, this.position), offset);
		}
		this.reset();
		return output;
	}

	/**
	 * Readies the writer for the next call, keeping its buffer unless it grew past
	 * {@link KEPT_BYTES}.
	 */
	reset(): void {
		this.position = 0;
		this.start = 0;
		this.chunks.length = 0;
		this.flushed = 0;
		this.maps = 0;
		this.ancestors.clear();
		this.spans.length = 0;
		this.busy = false;
		if (this.buffer.length > KEPT_BYTES) this.use(new Uint8Array(INITIAL_BYTES), 0);
	}

	/**
	 * Writes an initial byte and its argument in the fewest bytes that hold it.
	 *
	 * @param major Major type, 0 to 7.
	 * @param argument A non-negative safe integer.
	 */
	head(major: number, argument: number): void {
		this.reserve(9);
		let type = major << 5;
		let position = this.position;
		if (argument < 24) {
			this.buffer[position] = type | argument;
			this.position = position + 1;
		} else if (argument < 0x100) {
			this.buffer[position] = type | 24;
			this.buffer[position + 1] = argument;
			this.position = position + 2;
		} else if (argument < 0x10000) {
			this.buffer[position] = type | 25;
			this.view.setUint16(position + 1, argument);
			this.position = position + 3;
		} else if (argument < 0x100000000) {
			this.buffer[position] = type | 26;
			this.view.setUint32(position + 1, argument);
			this.position = position + 5;
		} else {
			this.buffer[position] = type | 27;
			this.view.setUint32(position + 1, Math.floor(argument / 0x100000000));
			this.view.setUint32(position + 5, argument >>> 0);
			this.position = position + 9;
		}
	}

	/**
	 * Writes an initial byte and an argument up to 2^64 - 1.
	 *
	 * @param major Major type, 0 to 7.
	 * @param argument A non-negative integer.
	 */
	wideHead(major: number, argument: bigint): void {
		if (argument <= BigInt(Number.MAX_SAFE_INTEGER)) return this.head(major, Number(argument));
		this.reserve(9);
		this.buffer[this.position] = (major << 5) | 27;
		this.view.setBigUint64(this.position + 1, argument);
		this.position += 9;
	}

	/**
	 * Writes a number: an integer as major type 0 or 1, anything else as the shortest float
	 * that holds it exactly. `-0` stays a float, so it keeps its sign.
	 *
	 * @param value The number.
	 */
	number(value: number): void {
		if (Number.isSafeInteger(value) && (value !== 0 || 1 / value > 0)) {
			return value < 0 ? this.head(1, -1 - value) : this.head(0, value);
		}
		this.reserve(9);
		let position = this.position;
		let width = floatWidth(value);
		if (width === 8) {
			this.buffer[position] = 0xfb;
			this.view.setFloat64(position + 1, value);
		} else if (width === 4) {
			this.buffer[position] = 0xfa;
			this.view.setFloat32(position + 1, value);
		} else {
			this.buffer[position] = 0xf9;
			this.view.setUint16(position + 1, toFloat16(value) as number);
		}
		this.position = position + 1 + width;
	}

	/**
	 * Writes a `bigint` as a plain integer when it fits in 64 bits, else as a bignum (tag 2
	 * or 3) with no leading zero bytes.
	 *
	 * @param value The integer.
	 */
	bigint(value: bigint): void {
		let negative = value < 0n;
		let magnitude = negative ? -1n - value : value;
		if (magnitude <= MAX_ARGUMENT) return this.wideHead(negative ? 1 : 0, magnitude);

		let hex = magnitude.toString(16);
		if (hex.length % 2 === 1) hex = `0${hex}`;
		let length = hex.length / 2;
		this.head(6, negative ? 3 : 2);
		this.head(2, length);
		this.reserve(length);
		let position = this.position;
		for (let index = 0; index < length; index++) {
			this.buffer[position + index] =
				(hexDigit(hex, index * 2) << 4) | hexDigit(hex, index * 2 + 1);
		}
		this.position = position + length;
	}

	/**
	 * Writes a text string as UTF-8, failing on a lone surrogate, which UTF-8 cannot represent.
	 * The head is sized for the shortest encoding the string can have, one byte per character,
	 * and the bytes move forward only when a non-ASCII string needs a longer head.
	 *
	 * @param value The string.
	 */
	text(value: string): void {
		let length = value.length;
		this.reserve(10 + length * 3);
		if (length < 24) {
			let buffer = this.buffer;
			let at = this.position + 1;
			let index = 0;
			while (index < length) {
				let code = value.charCodeAt(index);
				if (code >= 0x80) break;
				buffer[at + index] = code;
				index += 1;
			}
			if (index === length) {
				buffer[this.position] = 0x60 | length;
				this.position = at + length;
				return;
			}
		}
		let reserved = headSize(length);
		let start = this.position + reserved;
		let written: number;
		if (length <= SHORT_TEXT) {
			written = this.utf8(value, start) - start;
		} else {
			written = TEXT.writeUtf8(this.buffer, value, start);
			if (written < 0) fail("unencodable", "string holds a lone surrogate");
		}
		let actual = headSize(written);
		if (actual !== reserved) {
			this.buffer.copyWithin(this.position + actual, start, start + written);
		}
		this.head(3, written);
		this.position += written;
	}

	/**
	 * Writes a short string's UTF-8 bytes at `at`, which has room for three bytes per character.
	 *
	 * @param value The string.
	 * @param at Offset of its first byte.
	 * @returns The offset just past its last byte.
	 */
	utf8(value: string, at: number): number {
		let buffer = this.buffer;
		let length = value.length;
		let out = at;
		for (let index = 0; index < length; index++) {
			let code = value.charCodeAt(index);
			if (code < 0x80) {
				buffer[out++] = code;
			} else if (code < 0x800) {
				buffer[out++] = 0xc0 | (code >> 6);
				buffer[out++] = 0x80 | (code & 0x3f);
			} else if ((code & 0xf800) !== 0xd800) {
				buffer[out++] = 0xe0 | (code >> 12);
				buffer[out++] = 0x80 | ((code >> 6) & 0x3f);
				buffer[out++] = 0x80 | (code & 0x3f);
			} else {
				let low = value.charCodeAt(index + 1);
				if (code > 0xdbff || (low & 0xfc00) !== 0xdc00) {
					fail("unencodable", "string holds a lone surrogate");
				}
				index += 1;
				let point = 0x10000 + ((code - 0xd800) << 10) + (low - 0xdc00);
				buffer[out++] = 0xf0 | (point >> 18);
				buffer[out++] = 0x80 | ((point >> 12) & 0x3f);
				buffer[out++] = 0x80 | ((point >> 6) & 0x3f);
				buffer[out++] = 0x80 | (point & 0x3f);
			}
		}
		return out;
	}

	/**
	 * Writes a map with its entries sorted by the bytes of their encoded keys. Entries are
	 * written as the map holds them; only a map whose keys arrive out of order is rearranged.
	 *
	 * @param map The map.
	 * @param depth Depth of the map itself.
	 */
	map(map: Map<CBORValue, CBORValue>, depth: number): void {
		this.head(5, map.size);
		let first = this.position;
		let previousStart = -1;
		let previousEnd = -1;
		let sorted = true;
		this.maps += 1;
		map.forEach((value, key) => {
			if (!sorted) return;
			let keyStart = this.position;
			if (typeof key === "string") this.text(key);
			else this.item(key, depth + 1);
			let keyEnd = this.position;
			if (
				previousStart >= 0 &&
				compareRanges(this.buffer, previousStart, previousEnd, keyStart, keyEnd) >= 0
			) {
				sorted = false;
				return;
			}
			previousStart = keyStart;
			previousEnd = keyEnd;
			if (typeof value === "number") this.number(value);
			else if (typeof value === "string") this.text(value);
			else if (typeof value === "boolean") this.head(7, value ? 21 : 20);
			else this.item(value, depth + 1);
		});
		if (!sorted) {
			this.position = first;
			this.unsorted(map, depth);
		}
		this.maps -= 1;
	}

	/**
	 * Writes a map whose keys arrive out of order, or repeat, again from its first entry,
	 * recording where each entry ends so {@link sort} can rearrange them or name the repeat.
	 *
	 * @param map The map.
	 * @param depth Depth of the map itself.
	 */
	unsorted(map: Map<CBORValue, CBORValue>, depth: number): void {
		let spans = this.spans;
		let base = spans.length;
		let first = this.position;
		map.forEach((value, key) => {
			this.item(key, depth + 1);
			spans.push(this.position);
			this.item(value, depth + 1);
			spans.push(this.position);
		});
		this.sort(first, base);
		spans.length = base;
	}

	/**
	 * Rearranges the entries written from `first` so their keys sort bytewise, failing when two
	 * keys encode to the same bytes.
	 *
	 * @param first Offset of the first entry's key.
	 * @param base Index in `spans` of the first entry's key end.
	 */
	sort(first: number, base: number): void {
		let spans = this.spans;
		let written = this.buffer.slice(first, this.position);
		let entries: [number, number, number][] = [];
		let keyStart = 0;
		for (let index = base; index < spans.length; index += 2) {
			let keyEnd = (spans[index] as number) - first;
			let valueEnd = (spans[index + 1] as number) - first;
			entries.push([keyStart, keyEnd, valueEnd]);
			keyStart = valueEnd;
		}
		entries.sort((left, right) => compareRanges(written, left[0], left[1], right[0], right[1]));
		for (let index = 1; index < entries.length; index++) {
			let [leftStart, leftEnd] = entries[index - 1] as [number, number, number];
			let [rightStart, rightEnd] = entries[index] as [number, number, number];
			if (compareRanges(written, leftStart, leftEnd, rightStart, rightEnd) === 0) {
				fail("duplicate-key", "two map keys encode to the same bytes");
			}
		}
		let position = first;
		for (let [start, , end] of entries) {
			this.buffer.set(written.subarray(start, end), position);
			position += end - start;
		}
	}

	/**
	 * Writes one value and everything nested in it.
	 *
	 * @param value The value.
	 * @param depth How many containers enclose it.
	 */
	item(value: CBORValue, depth: number): void {
		if (typeof value === "number") return this.number(value);
		if (typeof value === "string") return this.text(value);
		if (value === undefined) return this.head(7, 23);
		if (value === null) return this.head(7, 22);
		if (value === false) return this.head(7, 20);
		if (value === true) return this.head(7, 21);
		if (typeof value === "bigint") return this.bigint(value);

		if (value instanceof Uint8Array) return this.bytes(value);

		if (value instanceof Simple) {
			let simple = value.value;
			let assigned = Number.isInteger(simple) && (simple < 20 || simple >= 32) && simple <= 255;
			if (!assigned || simple < 0) fail("unencodable", `simple(${simple}) is not encodable`);
			return this.head(7, simple);
		}

		if (typeof value !== "object")
			return fail("unencodable", `${typeof value} is not a CBOR value`);
		let tracked = depth >= UNTRACKED_DEPTH;
		if (tracked) {
			if (this.ancestors.has(value)) fail("unencodable", "value contains itself");
			this.ancestors.add(value);
		}

		if (Array.isArray(value)) {
			let length = value.length;
			this.head(4, length);
			for (let index = 0; index < length; index++) {
				let element = value[index];
				if (typeof element === "number") this.number(element);
				else if (typeof element === "string") this.text(element);
				else this.item(element, depth + 1);
			}
		} else if (value instanceof Map) {
			this.map(value, depth);
		} else if (value instanceof Tagged) {
			let tag = value.tag;
			let valid =
				typeof tag === "bigint"
					? tag >= 0n && tag <= MAX_ARGUMENT
					: Number.isSafeInteger(tag) && tag >= 0;
			if (!valid) fail("unencodable", `tag ${tag} is out of range`);
			if (typeof tag === "bigint") this.wideHead(6, tag);
			else this.head(6, tag);
			this.item(value.value, depth + 1);
		} else {
			fail("unencodable", "only arrays, maps, Tagged and Simple encode as objects");
		}

		if (tracked) this.ancestors.delete(value);
	}
}

/** The writer `encode` uses when no other call is using it. */
const WRITER = new Writer();

/**
 * Bytes the head of an argument takes.
 *
 * @param argument A non-negative integer.
 */
function headSize(argument: number): number {
	if (argument < 24) return 1;
	if (argument < 0x100) return 2;
	if (argument < 0x10000) return 3;
	if (argument < 0x100000000) return 5;
	return 9;
}

/**
 * The value of the hexadecimal digit at `index`, as `bigint.toString(16)` writes them.
 *
 * @param hex Lowercase hexadecimal digits.
 * @param index Position of the digit.
 */
function hexDigit(hex: string, index: number): number {
	let code = hex.charCodeAt(index);
	return code < 0x61 ? code - 0x30 : code - 0x57;
}

/**
 * Encodes a value as deterministic CBOR.
 *
 * A safe integer becomes a CBOR integer and any other number the shortest float that holds it,
 * so `1.0` encodes as `1`. A cycle, a lone surrogate, a plain object, or two map keys with the
 * same encoding fail instead of writing invalid CBOR.
 *
 * @param value The value to encode.
 * @returns The encoded bytes, or a `CBORError` naming what could not be encoded.
 * @example
 * let bytes = encode(new Map([["a", 1]])); // success(Uint8Array [0xa1, 0x61, 0x61, 0x01])
 */
export function encode(value: CBORValue): Result<Uint8Array<ArrayBuffer>, CBORError> {
	let writer = WRITER.busy ? new Writer() : WRITER;
	writer.busy = true;
	try {
		writer.item(value, 0);
	} catch (error) {
		writer.reset();
		if (error instanceof EncodeFailure) return failure(error.error);
		throw error;
	}
	return success(writer.finish());
}
