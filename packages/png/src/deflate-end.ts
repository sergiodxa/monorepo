/**
 * Finds where the deflate data inside a zlib stream ends by walking its blocks and codes,
 * without producing output. A decode uses it to reinflate image data whose Adler-32 is wrong
 * or missing, or that carries bytes past its end, as browsers read such files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Extra bits after each length symbol, from 257 to 285. */
const LENGTH_EXTRA = [
	0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0,
];

/** Extra bits after each distance symbol, from 0 to 29. */
const DISTANCE_EXTRA = [
	0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
];

/** The order a dynamic block stores its code length code lengths in. */
const CODE_LENGTH_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/** A canonical Huffman code: how many codes each length has, and the symbols in code order. */
interface Huffman {
	counts: Uint16Array;
	symbols: Uint16Array;
}

/** The literal/length and distance codes one block's data is written with. */
interface Codes {
	literals: Huffman;
	distances: Huffman;
}

/** Reads bits least significant first, as deflate packs them; past the end every bit is 0. */
class Bits {
	/** The next bit to read, counted from the first bit of `bytes`. */
	position: number;
	/** Whether a read went past the last byte, so the stream ends after its data does. */
	ended = false;

	/** The deflate data. */
	private bytes: Uint8Array;

	/** Starts at byte `start` of `bytes`. */
	constructor(bytes: Uint8Array, start: number) {
		this.bytes = bytes;
		this.position = start * 8;
	}

	/** The next `count` bits as an unsigned number. */
	read(count: number): number {
		let value = 0;
		for (let index = 0; index < count; index++) {
			let bit = this.position;
			if (bit >= this.bytes.length * 8) {
				this.ended = true;
				return 0;
			}
			value |= (((this.bytes[bit >> 3] as number) >> (bit & 7)) & 1) << index;
			this.position = bit + 1;
		}
		return value;
	}
}

/**
 * The offset just past the deflate data of the zlib stream at the start of `bytes`, before its
 * Adler-32; `undefined` when the zlib header is invalid, a block is malformed, or the data
 * ends before its final block does.
 *
 * @example let end = deflateEnd(idat); if (end !== undefined) inflateRaw(idat.subarray(2, end))
 */
export function deflateEnd(bytes: Uint8Array): number | undefined {
	let method = bytes[0] ?? 0;
	let flags = bytes[1] ?? 0;
	if (bytes.length < 2 || (method & 0x0f) !== 8 || ((method << 8) | flags) % 31 !== 0) {
		return undefined;
	}
	if ((flags & 0x20) !== 0) return undefined;
	let bits = new Bits(bytes, 2);
	for (;;) {
		let last = bits.read(1);
		let type = bits.read(2);
		if (!skipBlock(bits, bytes, type)) return undefined;
		if (bits.ended) return undefined;
		if (last === 1) return Math.ceil(bits.position / 8);
	}
}

/** Reads past one block's data; false when the block is malformed. */
function skipBlock(bits: Bits, bytes: Uint8Array, type: number): boolean {
	if (type === 0) return skipStored(bits, bytes);
	if (type === 1) return skipCodes(bits, fixedCodes());
	if (type === 2) {
		let codes = readDynamic(bits);
		return codes !== undefined && skipCodes(bits, codes);
	}
	return false;
}

/** Skips a stored block: its length, the length's complement and that many bytes. */
function skipStored(bits: Bits, bytes: Uint8Array): boolean {
	let start = Math.ceil(bits.position / 8);
	if (start + 4 > bytes.length) {
		bits.ended = true;
		return true;
	}
	let length = (bytes[start] as number) | ((bytes[start + 1] as number) << 8);
	let complement = (bytes[start + 2] as number) | ((bytes[start + 3] as number) << 8);
	if (length !== (~complement & 0xffff)) return false;
	bits.position = (start + 4 + length) * 8;
	if (start + 4 + length > bytes.length) bits.ended = true;
	return true;
}

/** Reads symbols until the end-of-block code, skipping every length's and distance's extra bits. */
function skipCodes(bits: Bits, codes: Codes): boolean {
	for (;;) {
		let symbol = decodeSymbol(bits, codes.literals);
		if (symbol < 0 || bits.ended) return false;
		if (symbol === 256) return true;
		if (symbol < 256) continue;
		let extra = LENGTH_EXTRA[symbol - 257];
		if (extra === undefined) return false;
		bits.read(extra);
		let distance = decodeSymbol(bits, codes.distances);
		let distanceExtra = DISTANCE_EXTRA[distance];
		if (distanceExtra === undefined) return false;
		bits.read(distanceExtra);
	}
}

/** The codes a dynamic block's header describes, or `undefined` when they are malformed. */
function readDynamic(bits: Bits): Codes | undefined {
	let literalCount = bits.read(5) + 257;
	let distanceCount = bits.read(5) + 1;
	let lengthCount = bits.read(4) + 4;
	if (literalCount > 286 || distanceCount > 30) return undefined;
	let lengthLengths = new Uint8Array(19);
	for (let index = 0; index < lengthCount; index++) {
		lengthLengths[CODE_LENGTH_ORDER[index] as number] = bits.read(3);
	}
	let lengthCode = huffman(lengthLengths);
	if (!lengthCode) return undefined;
	let lengths = readLengths(bits, lengthCode, literalCount + distanceCount);
	if (!lengths || lengths[256] === 0) return undefined;
	let literals = huffman(lengths.subarray(0, literalCount));
	let distances = huffman(lengths.subarray(literalCount));
	return literals && distances ? { literals, distances } : undefined;
}

/** The `count` code lengths a dynamic header stores with its code length code. */
function readLengths(bits: Bits, code: Huffman, count: number): Uint8Array | undefined {
	let lengths = new Uint8Array(count);
	let index = 0;
	while (index < count) {
		let symbol = decodeSymbol(bits, code);
		if (symbol < 0 || bits.ended) return undefined;
		if (symbol < 16) {
			lengths[index++] = symbol;
			continue;
		}
		if (symbol === 16 && index === 0) return undefined;
		let value = symbol === 16 ? (lengths[index - 1] as number) : 0;
		let repeat = repeatCount(bits, symbol);
		if (index + repeat > count) return undefined;
		lengths.fill(value, index, index + repeat);
		index += repeat;
	}
	return lengths;
}

/** How many times a code length symbol of 16, 17 or 18 repeats, read from its extra bits. */
function repeatCount(bits: Bits, symbol: number): number {
	if (symbol === 16) return 3 + bits.read(2);
	if (symbol === 17) return 3 + bits.read(3);
	return 11 + bits.read(7);
}

/** The canonical code for `lengths`, or `undefined` when they oversubscribe it. */
function huffman(lengths: Uint8Array): Huffman | undefined {
	let counts = new Uint16Array(16);
	for (let length of lengths) counts[length] = (counts[length] as number) + 1;
	counts[0] = 0;
	let left = 1;
	for (let length = 1; length < 16; length++) {
		left = (left << 1) - (counts[length] as number);
		if (left < 0) return undefined;
	}
	let offsets = new Uint16Array(16);
	for (let length = 1; length < 15; length++) {
		offsets[length + 1] = (offsets[length] as number) + (counts[length] as number);
	}
	let symbols = new Uint16Array(lengths.length);
	lengths.forEach((length, symbol) => {
		if (length === 0) return;
		let offset = offsets[length] as number;
		symbols[offset] = symbol;
		offsets[length] = offset + 1;
	});
	return { counts, symbols };
}

/** The next symbol in `code`, read a bit at a time; -1 for bits no code starts with. */
function decodeSymbol(bits: Bits, code: Huffman): number {
	let value = 0;
	let first = 0;
	let index = 0;
	for (let length = 1; length < 16; length++) {
		value |= bits.read(1);
		let count = code.counts[length] as number;
		if (value - count < first) return code.symbols[index + value - first] as number;
		index += count;
		first = (first + count) << 1;
		value <<= 1;
	}
	return -1;
}

/** Deflate's fixed codes, which a block of type 1 uses. */
function fixedCodes(): Codes {
	let literals = Uint8Array.from({ length: 288 }, (_, symbol) => {
		if (symbol < 144) return 8;
		if (symbol < 256) return 9;
		return symbol < 280 ? 7 : 8;
	});
	return {
		literals: huffman(literals) as Huffman,
		distances: huffman(new Uint8Array(30).fill(5)) as Huffman,
	};
}
