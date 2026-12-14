/**
 * Splits text into numeric, alphanumeric and byte segments with the fewest total bits, by
 * a linear dynamic programme over the characters. The cost depends on the character count
 * widths, which change at versions 10 and 27, so segments are computed for one version.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** An encoding mode the encoder emits; Kanji is outside the package's scope. */
export type QrMode = "numeric" | "alphanumeric" | "byte";

/** A run of input in one mode, with its data bits already packed. */
export interface Segment {
	mode: QrMode;
	/** Characters for numeric and alphanumeric, bytes for byte mode: what the count field holds. */
	count: number;
	/** Data bits, most significant first; a byte segment's are its bytes. */
	data: Uint8Array;
	bitLength: number;
}

/** Bits written so far into a zero-filled byte array, most significant bit of each byte first. */
export interface BitBuffer {
	bytes: Uint8Array;
	length: number;
}

/** The four-bit indicator that opens each segment. */
const MODE_INDICATOR: Readonly<Record<QrMode, number>> = {
	numeric: 0x1,
	alphanumeric: 0x2,
	byte: 0x4,
};

/** Character count field widths for versions 1–9, 10–26 and 27–40. */
const CHAR_COUNT_BITS: Readonly<Record<QrMode, readonly [number, number, number]>> = {
	numeric: [10, 12, 14],
	alphanumeric: [9, 11, 13],
	byte: [8, 16, 16],
};

/** Modes in the order the dynamic programme indexes its cost arrays. */
const MODES: readonly QrMode[] = ["byte", "alphanumeric", "numeric"];

/** Append the low `length` bits of `value`, at most 24, most significant first. */
export function appendBits(buffer: BitBuffer, value: number, length: number): void {
	let { bytes } = buffer;
	let position = buffer.length;
	let remaining = length;
	while (remaining > 0) {
		let free = 8 - (position & 7);
		let take = free < remaining ? free : remaining;
		let chunk = (value >>> (remaining - take)) & ((1 << take) - 1);
		bytes[position >>> 3] = (bytes[position >>> 3] ?? 0) | (chunk << (free - take));
		position += take;
		remaining -= take;
	}
	buffer.length = position;
}

/** The width of a segment's count field at `version`. */
export function charCountBits(mode: QrMode, version: number): number {
	let [small, medium, large] = CHAR_COUNT_BITS[mode];
	if (version < 10) return small;
	if (version < 27) return medium;
	return large;
}

/** Bits the segments take at `version`, headers included. */
export function totalBits(segments: readonly Segment[], version: number): number {
	let total = 0;
	for (let segment of segments)
		total += 4 + charCountBits(segment.mode, version) + segment.bitLength;
	return total;
}

/** Write every segment's header and data into `buffer` for `version`. */
export function writeSegments(
	segments: readonly Segment[],
	version: number,
	buffer: BitBuffer,
): void {
	for (let segment of segments) {
		appendBits(buffer, MODE_INDICATOR[segment.mode], 4);
		appendBits(buffer, segment.count, charCountBits(segment.mode, version));
		let { data, bitLength } = segment;
		let whole = bitLength >>> 3;
		if ((buffer.length & 7) === 0) {
			buffer.bytes.set(data.subarray(0, whole), buffer.length >>> 3);
			buffer.length += whole * 8;
		} else {
			for (let index = 0; index < whole; index++) appendBits(buffer, data[index] ?? 0, 8);
		}
		let tail = bitLength & 7;
		if (tail > 0) appendBits(buffer, (data[whole] ?? 0) >>> (8 - tail), tail);
	}
}

/** Bytes as byte-mode segments, split where a run outgrows the count field at `version`. */
export function bytesSegments(bytes: Uint8Array, version: number): Segment[] {
	let limit = 2 ** charCountBits("byte", version) - 1;
	let segments: Segment[] = [];
	for (let start = 0; start < bytes.length; start += limit) {
		let data = bytes.subarray(start, start + limit);
		segments.push({ mode: "byte", count: data.length, data, bitLength: data.length * 8 });
	}
	return segments;
}

/**
 * The segmentation of `text` with the fewest bits at `version`. Costs run in sixths of a
 * bit so 10 bits per three digits and 11 per two alphanumerics stay integers; a run longer
 * than its count field allows is split into several segments of the same mode.
 */
export function textSegments(text: string, version: number): Segment[] {
	if (text.length === 0) return [];

	let starts = new Uint32Array(text.length + 1);
	let points = new Uint32Array(text.length);
	let count = 0;
	for (let offset = 0; offset < text.length; count++) {
		let codePoint = text.codePointAt(offset) ?? 0;
		starts[count] = offset;
		points[count] = codePoint;
		offset += codePoint > 0xffff ? 2 : 1;
	}
	starts[count] = text.length;

	let modes = optimalModes(points.subarray(0, count), version);
	let segments: Segment[] = [];
	let encoder: TextEncoder | undefined;
	for (let start = 0, index = 1; index <= count; index++) {
		if (index < count && modes[index] === modes[start]) continue;
		let run = text.slice(starts[start], starts[index]);
		let mode = MODES[modes[start] ?? 0] ?? "byte";
		if (mode === "byte") {
			encoder ??= new TextEncoder();
			segments.push(...bytesSegments(encoder.encode(run), version));
		} else segments.push(...characterSegments(mode, run, version));
		start = index;
	}
	return segments;
}

/**
 * The index into `MODES` each code point is encoded in. Forward pass: for every code point
 * and every mode, the cheapest cost of the prefix ending in that mode and the mode the
 * previous code point took. Backward pass: walk those choices from the cheapest final mode.
 */
function optimalModes(points: Uint32Array, version: number): Uint8Array {
	let headCosts = MODES.map((mode) => (4 + charCountBits(mode, version)) * 6);
	let previous = Float64Array.from(headCosts);
	let costs = new Float64Array(3);
	let extended = new Float64Array(3);
	let choices = new Uint8Array(points.length * 3);

	for (let index = 0; index < points.length; index++) {
		let codePoint = points[index] ?? 0;
		let from = index * 3;
		costs[0] = (previous[0] ?? Infinity) + utf8Length(codePoint) * 8 * 6;
		choices[from] = 0;
		costs[1] = alphanumericValue(codePoint) >= 0 ? (previous[1] ?? Infinity) + 33 : Infinity;
		choices[from + 1] = 1;
		costs[2] = codePoint >= 0x30 && codePoint <= 0x39 ? (previous[2] ?? Infinity) + 20 : Infinity;
		choices[from + 2] = 2;

		extended.set(costs);
		for (let to = 0; to < 3; to++) {
			for (let source = 0; source < 3; source++) {
				let extendedCost = extended[source] ?? Infinity;
				if (extendedCost === Infinity) continue;
				let switched = Math.ceil(extendedCost / 6) * 6 + (headCosts[to] ?? Infinity);
				if (switched < (costs[to] ?? Infinity)) {
					costs[to] = switched;
					choices[from + to] = source;
				}
			}
		}
		previous.set(costs);
	}

	let mode = 0;
	let cheapest = Infinity;
	for (let index = 0; index < 3; index++) {
		if ((previous[index] ?? Infinity) < cheapest) {
			cheapest = previous[index] ?? Infinity;
			mode = index;
		}
	}

	let result = new Uint8Array(points.length);
	for (let index = points.length - 1; index >= 0; index--) {
		mode = choices[index * 3 + mode] ?? 0;
		result[index] = mode;
	}
	return result;
}

/**
 * Numeric or alphanumeric segments for `run`: three digits in 10 bits (a trailing two in
 * 7, one in 4), or two characters in 11 bits (a trailing one in 6).
 */
function characterSegments(
	mode: "numeric" | "alphanumeric",
	run: string,
	version: number,
): Segment[] {
	let limit = 2 ** charCountBits(mode, version) - 1;
	let segments: Segment[] = [];
	for (let start = 0; start < run.length; start += limit) {
		let end = Math.min(run.length, start + limit);
		let length = end - start;
		let bitLength =
			mode === "numeric"
				? Math.floor(length / 3) * 10 + (length % 3 === 0 ? 0 : (length % 3) * 3 + 1)
				: Math.floor(length / 2) * 11 + (length % 2) * 6;
		let buffer: BitBuffer = { bytes: new Uint8Array((bitLength + 7) >>> 3), length: 0 };
		if (mode === "numeric") {
			for (let index = start; index < end; index += 3) {
				let digits = Math.min(3, end - index);
				let value = 0;
				for (let digit = 0; digit < digits; digit++)
					value = value * 10 + run.charCodeAt(index + digit) - 0x30;
				appendBits(buffer, value, digits * 3 + 1);
			}
		} else {
			for (let index = start; index < end; index += 2) {
				let first = alphanumericValue(run.charCodeAt(index));
				if (index + 1 < end)
					appendBits(buffer, first * 45 + alphanumericValue(run.charCodeAt(index + 1)), 11);
				else appendBits(buffer, first, 6);
			}
		}
		segments.push({ mode, count: length, data: buffer.bytes, bitLength });
	}
	return segments;
}

/** The value alphanumeric mode gives a character, in the order `0–9`, `A–Z`, then ` $%*+-./:`; -1 outside the set. */
function alphanumericValue(codePoint: number): number {
	if (codePoint >= 0x30 && codePoint <= 0x39) return codePoint - 0x30;
	if (codePoint >= 0x41 && codePoint <= 0x5a) return codePoint - 0x41 + 10;
	switch (codePoint) {
		case 0x20:
			return 36;
		case 0x24:
			return 37;
		case 0x25:
			return 38;
		case 0x2a:
			return 39;
		case 0x2b:
			return 40;
		case 0x2d:
			return 41;
		case 0x2e:
			return 42;
		case 0x2f:
			return 43;
		case 0x3a:
			return 44;
		default:
			return -1;
	}
}

/** Bytes a code point takes in UTF-8; a lone surrogate takes the three of U+FFFD, as `TextEncoder` writes it. */
function utf8Length(codePoint: number): number {
	if (codePoint < 0x80) return 1;
	if (codePoint < 0x800) return 2;
	if (codePoint < 0x10000) return 3;
	return 4;
}
