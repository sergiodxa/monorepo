/**
 * Decodes CBOR (RFC 8949) into JavaScript values, refusing anything not well-formed and bounding
 * nesting depth and item count so a hostile document costs at most what the caller allows.
 * With `deterministic`, it also refuses any encoding §4.2.1's core requirements rule out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { CBORValue } from "./values.js";

import { encode } from "./encode.js";
import { CBORError } from "./errors.js";
import { compareRanges, latin1 } from "./lib/bytes.js";
import { CANONICAL_NAN_BITS, floatWidth, readFloat16 } from "./lib/float.js";
import { Simple, Tagged } from "./values.js";

/** Nesting depth allowed when the caller sets none; far beyond any protocol built on CBOR. */
const DEFAULT_MAX_DEPTH = 64;

/** Data items allowed when the caller sets none, bounding what one small input can allocate. */
const DEFAULT_MAX_ITEMS = 100_000;

/** The "break" stop code ending an indefinite-length item. */
const BREAK = 0xff;

/** The argument a head leaves when it carries an indefinite length or a break. */
const INDEFINITE = -1;

/** The argument a head leaves when its value passes the safe integer range, held as a bigint. */
const WIDE = -2;

/** Smallest argument each of the 1, 2, 4 and 8 byte widths may carry under preferred serialization. */
const MINIMUM_ARGUMENT = [24, 0x100, 0x10000, 0x100000000];

/** The bignum tags: an unsigned and a negative integer held in a byte string. */
const TAG = { positiveBignum: 2, negativeBignum: 3 };

/** Strict UTF-8, so a text string with invalid bytes fails instead of decoding to U+FFFD. */
const UTF8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });

/**
 * Longest ASCII text string read byte by byte and looked up in {@link TEXT_CACHE}, as map keys
 * and enum values are; longer ones, and any with a non-ASCII byte, go to {@link UTF8}.
 */
const CACHED_TEXT = 16;

/**
 * Recently decoded short ASCII strings by a hash of their bytes. A slot is reused only when its
 * string's code units equal the bytes being read, so a hit returns exactly the string they spell.
 */
const TEXT_CACHE: (string | undefined)[] = Array.from({ length: 4096 });

/** Limits and strictness one decode runs under. */
export interface DecodeOptions {
	/**
	 * Deepest nesting of arrays, maps and tags accepted; a deeper item fails `limit-exceeded`.
	 *
	 * @default 64
	 */
	maxDepth?: number;
	/**
	 * Most data items accepted, nested ones included; one more fails `limit-exceeded`.
	 *
	 * @default 100000
	 */
	maxItems?: number;
	/**
	 * Refuse encodings deterministic CBOR rules out — a longer argument than needed, an
	 * indefinite length, a float wider than its value needs, unsorted map keys, a bignum
	 * that fits in 64 bits — with `not-deterministic`.
	 *
	 * @default false
	 */
	deterministic?: boolean;
}

/** The first data item of a longer input, and how many bytes it occupied. */
export interface DecodedPrefix {
	value: CBORValue;
	/** Bytes the item's encoding took, so the caller can read what follows it. */
	length: number;
}

/**
 * Raised by the recursive reader and caught at the exported boundary, so the traversal reads as
 * plain code while callers still receive a `Result`.
 */
class DecodeFailure extends Error {
	/** @param error The failure the exported functions return. */
	constructor(readonly error: CBORError) {
		super(error.message);
	}
}

/**
 * Position-carrying reader over one input, counting items and checking every limit. Reading an
 * item allocates nothing beyond the value it returns.
 */
class Reader {
	/** Offset of the next byte to read. */
	offset = 0;

	/** Data items read so far. */
	private items = 0;

	/** The argument of the last head whose argument was {@link WIDE}. */
	private wide = 0n;

	/** A view over the input for its multi-byte arguments and floats, made on first use. */
	private view: DataView | undefined;

	private maxDepth: number;
	private maxItems: number;
	private deterministic: boolean;

	/**
	 * @param bytes The input, a plain `Uint8Array`.
	 * @param options Limits and strictness.
	 */
	constructor(
		private bytes: Uint8Array,
		options: DecodeOptions,
	) {
		this.maxDepth = options.maxDepth ?? DEFAULT_MAX_DEPTH;
		this.maxItems = options.maxItems ?? DEFAULT_MAX_ITEMS;
		this.deterministic = options.deterministic ?? false;
	}

	/**
	 * Stops decoding with a failure.
	 *
	 * @param code What went wrong.
	 * @param message The failure in words.
	 * @param offset Where the failing item starts.
	 */
	fail(code: CBORError["code"], message: string, offset: number): never {
		throw new DecodeFailure(new CBORError(code, message, offset));
	}

	/** The view over the input, made on the first multi-byte argument or float. */
	dataView(): DataView {
		let bytes = this.bytes;
		this.view ??= new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
		return this.view;
	}

	/**
	 * Whether the next byte is the break code, consuming it when it is.
	 *
	 * @param start Offset of the indefinite-length item being read, for the failure.
	 */
	atBreak(start: number): boolean {
		if (this.offset >= this.bytes.length) {
			this.fail("truncated", "input ends inside an indefinite-length item", start);
		}
		if (this.bytes[this.offset] !== BREAK) return false;
		this.offset += 1;
		return true;
	}

	/**
	 * Reads the argument following an initial byte whose additional information is 24 or more,
	 * advancing past it. A float's bits are left for the caller to read.
	 *
	 * @param major The major type.
	 * @param info The additional information.
	 * @param start Offset of the item, whose initial byte is already read.
	 * @returns The argument, {@link INDEFINITE}, or {@link WIDE} with the value in `wide`.
	 */
	argument(major: number, info: number, start: number): number {
		if (info === 31) {
			if (major === 0 || major === 1 || major === 6) {
				this.fail("malformed", "indefinite length on a type that has none", start);
			}
			if (this.deterministic && major !== 7) {
				this.fail("not-deterministic", "indefinite length", start);
			}
			this.offset = start + 1;
			return INDEFINITE;
		}
		if (info > 27) this.fail("malformed", "reserved additional information", start);

		let offset = start + 1;
		let width = 1 << (info - 24);
		if (offset + width > this.bytes.length) {
			this.fail("truncated", "input ends inside an item", start);
		}
		this.offset = offset + width;
		let argument: number;
		if (info === 24) {
			argument = this.bytes[offset] as number;
		} else if (info === 25) {
			argument = this.dataView().getUint16(offset);
		} else if (info === 26) {
			argument = this.dataView().getUint32(offset);
		} else {
			let high = this.dataView().getUint32(offset);
			let low = this.dataView().getUint32(offset + 4);
			if (high < 0x200000) {
				argument = high * 0x100000000 + low;
			} else {
				this.wide = (BigInt(high) << 32n) | BigInt(low);
				argument = WIDE;
			}
		}

		if (
			this.deterministic &&
			major !== 7 &&
			argument !== WIDE &&
			argument < (MINIMUM_ARGUMENT[info - 24] as number)
		) {
			this.fail("not-deterministic", "argument longer than its value needs", start);
		}
		return argument;
	}

	/**
	 * Reads one data item and everything nested in it.
	 *
	 * @param depth How many arrays, maps and tags enclose the item.
	 * @returns The decoded value.
	 */
	item(depth: number): CBORValue {
		let start = this.offset;
		if (depth > this.maxDepth) this.fail("limit-exceeded", "nesting deeper than maxDepth", start);
		this.items += 1;
		if (this.items > this.maxItems) this.fail("limit-exceeded", "more items than maxItems", start);

		let initial = this.bytes[start];
		if (initial === undefined) return this.fail("truncated", "input ends inside an item", start);
		let major = initial >> 5;
		let info = initial & 0x1f;
		let argument = info;
		if (info < 24) {
			this.offset = start + 1;
		} else if (major === 7 && info > 24 && info < 28) {
			return this.float(info, start);
		} else if (major < 2 && info < 27) {
			let bytes = this.bytes;
			let from = start + 1;
			let width = 1 << (info - 24);
			if (from + width > bytes.length) this.fail("truncated", "input ends inside an item", start);
			if (info === 24) argument = bytes[from] as number;
			else if (info === 25) argument = ((bytes[from] as number) << 8) | (bytes[from + 1] as number);
			else argument = uint32(bytes, from);
			if (this.deterministic && argument < (MINIMUM_ARGUMENT[info - 24] as number)) {
				this.fail("not-deterministic", "argument longer than its value needs", start);
			}
			this.offset = from + width;
			return major === 0 ? argument : -1 - argument;
		} else {
			argument = this.argument(major, info, start);
		}

		if (major === 0) return argument === WIDE ? this.wide : argument;
		if (major === 1) {
			if (argument === WIDE) return -1n - this.wide;
			return argument >= Number.MAX_SAFE_INTEGER ? -1n - BigInt(argument) : -1 - argument;
		}
		if (major === 2) {
			if (argument === INDEFINITE) return this.chunks(2, start);
			let length = this.length(argument, 1, start);
			let from = this.offset;
			this.offset = from + length;
			return this.bytes.slice(from, from + length);
		}
		if (major === 3) {
			if (argument === INDEFINITE) {
				let joined = this.chunks(3, start);
				return this.text(joined, 0, start, joined.length);
			}
			let length = this.length(argument, 1, start);
			let from = this.offset;
			this.offset = from + length;
			return this.text(this.bytes, from, start);
		}
		if (major === 4) return this.array(argument, depth, start);
		if (major === 5) return this.map(argument, depth, start);
		if (major === 6) return this.tag(argument === WIDE ? this.wide : argument, depth, start);
		return this.simple(info, argument, start);
	}

	/**
	 * Narrows an argument used as a length, failing when the input cannot hold it.
	 *
	 * @param argument The argument.
	 * @param unit Fewest bytes each counted element takes.
	 * @param start Offset of the item, for the failure.
	 */
	length(argument: number, unit: number, start: number): number {
		if (argument === WIDE || argument * unit > this.bytes.length - this.offset) {
			this.fail("truncated", "length runs past the end of the input", start);
		}
		return argument;
	}

	/**
	 * Joins the chunks of an indefinite-length byte or text string, checking each text chunk
	 * is valid UTF-8 on its own.
	 *
	 * @param major 2 for a byte string, 3 for a text string.
	 * @param start Offset of the item, for failures.
	 */
	chunks(major: number, start: number): Uint8Array<ArrayBuffer> {
		let chunks: Uint8Array[] = [];
		let total = 0;
		while (!this.atBreak(start)) {
			let chunkStart = this.offset;
			let initial = this.bytes[chunkStart] as number;
			let info = initial & 0x1f;
			let argument = info;
			if (info < 24) this.offset = chunkStart + 1;
			else argument = this.argument(initial >> 5, info, chunkStart);
			if (initial >> 5 !== major || argument === INDEFINITE) {
				this.fail("malformed", "indefinite-length string chunk of another type", chunkStart);
			}
			let length = this.length(argument, 1, chunkStart);
			let bytes = this.bytes.subarray(this.offset, this.offset + length);
			this.offset += length;
			if (major === 3) this.text(bytes, 0, chunkStart, bytes.length);
			chunks.push(bytes);
			total += length;
		}

		let joined = new Uint8Array(total);
		let position = 0;
		for (let chunk of chunks) {
			joined.set(chunk, position);
			position += chunk.length;
		}
		return joined;
	}

	/**
	 * Decodes text string bytes as strict UTF-8: short ASCII strings byte by byte, anything
	 * else through {@link UTF8}.
	 *
	 * @param bytes Bytes holding the string.
	 * @param from Offset of its first byte.
	 * @param start Offset of the item, for the failure.
	 * @param end Offset just past its last byte.
	 */
	text(bytes: Uint8Array, from: number, start: number, end = this.offset): string {
		let length = end - from;
		if (length <= CACHED_TEXT) {
			let hash = length;
			let index = 0;
			while (index < length) {
				let byte = bytes[from + index] as number;
				if (byte >= 0x80) break;
				hash = (Math.imul(hash, 31) + byte) | 0;
				index += 1;
			}
			if (index === length) {
				let slot = (hash ^ (hash >>> 12)) & 0xfff;
				let cached = TEXT_CACHE[slot];
				if (cached !== undefined && cached.length === length) {
					let same = 0;
					while (same < length && cached.charCodeAt(same) === bytes[from + same]) same += 1;
					if (same === length) return cached;
				}
				let text = ascii(bytes, from, length);
				TEXT_CACHE[slot] = text;
				return text;
			}
		}
		try {
			return UTF8.decode(bytes.subarray(from, end));
		} catch {
			return this.fail("malformed", "text string is not valid UTF-8", start);
		}
	}

	/**
	 * Reads an array's elements.
	 *
	 * @param argument Element count, or {@link INDEFINITE}.
	 * @param depth Depth of the array itself.
	 * @param start Offset of the item, for failures.
	 */
	array(argument: number, depth: number, start: number): CBORValue[] {
		let values: CBORValue[] = [];
		if (argument === INDEFINITE) {
			while (!this.atBreak(start)) values.push(this.item(depth + 1));
			return values;
		}
		let count = this.length(argument, 1, start);
		values.length = count;
		for (let index = 0; index < count; index++) values[index] = this.item(depth + 1);
		return values;
	}

	/**
	 * Reads a map's entries, refusing a key whose encoding equals an earlier one's and, when
	 * deterministic, a key that does not sort after the one before it. While every key is a
	 * string or a safe integer, two keys encode alike exactly when they are the same `Map` key.
	 *
	 * @param argument Entry count, or {@link INDEFINITE}.
	 * @param depth Depth of the map itself.
	 * @param start Offset of the item, for failures.
	 */
	map(argument: number, depth: number, start: number): Map<CBORValue, CBORValue> {
		let entries = new Map<CBORValue, CBORValue>();
		let seen: Set<string> | undefined;
		let previousStart = -1;
		let previousEnd = -1;
		let count = argument === INDEFINITE ? Infinity : this.length(argument, 2, start);

		for (let index = 0; index < count; index++) {
			if (argument === INDEFINITE && this.atBreak(start)) break;
			let keyStart = this.offset;
			let key = this.item(depth + 1);
			let keyEnd = this.offset;

			if (this.deterministic) {
				if (
					previousStart >= 0 &&
					compareRanges(this.bytes, previousStart, previousEnd, keyStart, keyEnd) >= 0
				) {
					this.fail("not-deterministic", "map keys out of order", keyStart);
				}
				previousStart = keyStart;
				previousEnd = keyEnd;
			}

			if (seen === undefined && isPlainKey(key)) {
				if (entries.has(key)) this.fail("duplicate-key", "map key repeats", keyStart);
			} else {
				seen ??= identities(entries);
				let id = identity(key, this.bytes.subarray(keyStart, keyEnd));
				if (seen.has(id)) this.fail("duplicate-key", "map key repeats", keyStart);
				seen.add(id);
			}
			entries.set(key, this.item(depth + 1));
		}
		return entries;
	}

	/**
	 * Reads a tagged item, turning the bignum tags into `bigint`.
	 *
	 * @param tag The tag number.
	 * @param depth Depth of the tag itself.
	 * @param start Offset of the item, for failures.
	 */
	tag(tag: number | bigint, depth: number, start: number): CBORValue {
		let value = this.item(depth + 1);
		if (tag !== TAG.positiveBignum && tag !== TAG.negativeBignum) return new Tagged(tag, value);
		if (!(value instanceof Uint8Array))
			this.fail("malformed", "bignum is not a byte string", start);

		let magnitude = unsigned(value);
		if (this.deterministic && (value[0] === 0 || magnitude <= 0xffffffffffffffffn)) {
			this.fail("not-deterministic", "bignum with a shorter encoding", start);
		}
		return tag === TAG.positiveBignum ? magnitude : -1n - magnitude;
	}

	/**
	 * Reads a major type 7 item other than a float: a simple value, or a misplaced break.
	 *
	 * @param info The additional information, below 25 or 31.
	 * @param argument The simple value a two-byte item carries.
	 * @param start Offset of the item, for failures.
	 */
	simple(info: number, argument: number, start: number): CBORValue {
		if (info === 20) return false;
		if (info === 21) return true;
		if (info === 22) return null;
		if (info === 23) return undefined;
		if (info < 20) return new Simple(info);
		if (info === 31)
			return this.fail("malformed", "break outside an indefinite-length item", start);
		if (argument < 32) this.fail("malformed", "simple value in two bytes", start);
		return new Simple(argument);
	}

	/**
	 * Reads a half, single or double precision float, refusing a wider one than its value
	 * needs when deterministic.
	 *
	 * @param info 25, 26 or 27 for half, single or double precision.
	 * @param start Offset of the item.
	 */
	float(info: number, start: number): number {
		let width = 1 << (info - 24);
		if (start + 1 + width > this.bytes.length) {
			this.fail("truncated", "input ends inside an item", start);
		}
		this.offset = start + 1 + width;
		let bits = 0;
		let value: number;
		let view = this.dataView();
		if (info === 25) {
			bits = view.getUint16(start + 1);
			value = readFloat16(bits);
		} else if (info === 26) {
			value = view.getFloat32(start + 1);
		} else {
			value = view.getFloat64(start + 1);
		}

		if (this.deterministic) {
			let preferred = Number.isNaN(value)
				? width === 2 && bits === CANONICAL_NAN_BITS
				: floatWidth(value) === width;
			if (!preferred) this.fail("not-deterministic", "float wider than its value needs", start);
		}
		return value;
	}
}

/** `String.fromCharCode` over byte reads, which a caller has bounds-checked. */
const FROM_CHAR_CODE = String.fromCharCode as (...codes: (number | undefined)[]) => string;

/**
 * The string `length` ASCII bytes spell, up to {@link CACHED_TEXT}, built in one call with each
 * code unit as its own argument.
 *
 * @param bytes The input.
 * @param from Offset of the first byte.
 * @param length Bytes to read, which the caller has checked are ASCII.
 */
function ascii(bytes: Uint8Array, from: number, length: number): string {
	let b = bytes;
	switch (length) {
		case 1:
			return FROM_CHAR_CODE(b[from + 0]);
		case 2:
			return FROM_CHAR_CODE(b[from + 0], b[from + 1]);
		case 3:
			return FROM_CHAR_CODE(b[from + 0], b[from + 1], b[from + 2]);
		case 4:
			return FROM_CHAR_CODE(b[from + 0], b[from + 1], b[from + 2], b[from + 3]);
		case 5:
			return FROM_CHAR_CODE(b[from + 0], b[from + 1], b[from + 2], b[from + 3], b[from + 4]);
		case 6:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
			);
		case 7:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
			);
		case 8:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
			);
		case 9:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
			);
		case 10:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
			);
		case 11:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
			);
		case 12:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
				b[from + 11],
			);
		case 13:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
				b[from + 11],
				b[from + 12],
			);
		case 14:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
				b[from + 11],
				b[from + 12],
				b[from + 13],
			);
		case 15:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
				b[from + 11],
				b[from + 12],
				b[from + 13],
				b[from + 14],
			);
		case 16:
			return FROM_CHAR_CODE(
				b[from + 0],
				b[from + 1],
				b[from + 2],
				b[from + 3],
				b[from + 4],
				b[from + 5],
				b[from + 6],
				b[from + 7],
				b[from + 8],
				b[from + 9],
				b[from + 10],
				b[from + 11],
				b[from + 12],
				b[from + 13],
				b[from + 14],
				b[from + 15],
			);
		default:
			return "";
	}
}

/**
 * The big-endian unsigned 32-bit integer at `offset`, which the caller has bounds-checked.
 *
 * @param bytes The input.
 * @param offset Offset of its first byte.
 */
function uint32(bytes: Uint8Array, offset: number): number {
	return (
		(bytes[offset] as number) * 0x1000000 +
		(((bytes[offset + 1] as number) << 16) |
			((bytes[offset + 2] as number) << 8) |
			(bytes[offset + 3] as number))
	);
}

/**
 * The unsigned big-endian integer `bytes` hold, read 32 bits at a time.
 *
 * @param bytes A bignum's magnitude.
 */
function unsigned(bytes: Uint8Array): bigint {
	let lead = bytes.length % 4;
	let word = 0;
	for (let index = 0; index < lead; index++) word = word * 0x100 + (bytes[index] as number);
	let magnitude = BigInt(word);
	for (let index = lead; index < bytes.length; index += 4) {
		magnitude = (magnitude << 32n) | BigInt(uint32(bytes, index));
	}
	return magnitude;
}

/**
 * Whether `key` is a string or a safe integer other than `-0`: keys that encode alike exactly
 * when `Map` holds them as the same key, so `Map.has` finds a repeat.
 */
function isPlainKey(key: CBORValue): key is string | number {
	if (typeof key === "string") return true;
	return typeof key === "number" && Number.isSafeInteger(key) && (key !== 0 || 1 / key > 0);
}

/**
 * The string that stands for a key's deterministic encoding, so two keys that encode alike
 * share it; a key with no deterministic encoding stands for the bytes it was read from.
 *
 * @param key The decoded key.
 * @param raw The bytes the key was read from.
 */
function identity(key: CBORValue, raw: Uint8Array): string {
	let encoded = encode(key);
	return isFailure(encoded) ? latin1(raw) : latin1(encoded.data);
}

/**
 * The identities of the keys a map holds so far, every one of them a plain key, for the map's
 * first key that is not one.
 *
 * @param entries The entries read so far.
 */
function identities(entries: Map<CBORValue, CBORValue>): Set<string> {
	let seen = new Set<string>();
	for (let key of entries.keys()) seen.add(identity(key, new Uint8Array(0)));
	return seen;
}

/**
 * Runs the reader over `bytes`, converting a raised failure into a `Result`. A subclass such as
 * Node's `Buffer` is read through a plain `Uint8Array` view, so every byte string it yields is a
 * plain `Uint8Array` copy.
 *
 * @param bytes The input.
 * @param options Limits and strictness.
 */
function run(bytes: Uint8Array, options: DecodeOptions): Result<DecodedPrefix, CBORError> {
	let plain =
		bytes.constructor === Uint8Array
			? bytes
			: new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	let reader = new Reader(plain, options);
	try {
		let value = reader.item(0);
		return success({ value, length: reader.offset });
	} catch (error) {
		if (error instanceof DecodeFailure) return failure(error.error);
		throw error;
	}
}

/**
 * Decodes an input that holds exactly one CBOR data item.
 *
 * @param bytes The encoded item.
 * @param options Limits and strictness.
 * @returns The value, or a `CBORError` saying what is wrong and at which byte.
 * @example
 * let value = decode(Uint8Array.of(0x83, 0x01, 0x02, 0x03)); // success([1, 2, 3])
 */
export function decode(
	bytes: Uint8Array,
	options: DecodeOptions = {},
): Result<CBORValue, CBORError> {
	let result = run(bytes, options);
	if (isFailure(result)) return result;
	if (result.data.length !== bytes.length) {
		return failure(new CBORError("trailing-bytes", "bytes follow the item", result.data.length));
	}
	return success(result.data.value);
}

/**
 * Decodes the first CBOR data item of an input and reports where it ends, for formats that
 * place an item before other data with no length in front of it.
 *
 * @param bytes Input starting with an encoded item.
 * @param options Limits and strictness.
 * @returns The value and the bytes it occupied, or a `CBORError`.
 * @example
 * let { value, length } = unwrap(decodeFirst(bytes)); // bytes.subarray(length) is what follows
 */
export function decodeFirst(
	bytes: Uint8Array,
	options: DecodeOptions = {},
): Result<DecodedPrefix, CBORError> {
	return run(bytes, options);
}
