/**
 * Turns one unfiltered scanline of any color type and bit depth into straight 8-bit RGBA.
 * A writer is picked once per image, so each row runs one tight loop that stores four bytes
 * per pixel at once; palettes and gray levels at eight bits or fewer go through a lookup table.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Whether the platform stores a `Uint32Array` element's lowest byte first, as every JS engine in use does. */
const LITTLE_ENDIAN = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1;

/** Where red's bits sit in a pixel read as one 32-bit word. */
const RED = LITTLE_ENDIAN ? 0 : 24;
/** Where green's bits sit in a pixel read as one 32-bit word. */
const GREEN = LITTLE_ENDIAN ? 8 : 16;
/** Where blue's bits sit in a pixel read as one 32-bit word. */
const BLUE = LITTLE_ENDIAN ? 16 : 8;
/** Where alpha's bits sit in a pixel read as one 32-bit word. */
const ALPHA = LITTLE_ENDIAN ? 24 : 0;

/** An opaque pixel's alpha, already in its place in the word. */
const OPAQUE = 0xff << ALPHA;

/** Samples per pixel, keyed by color type. */
export const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/** The decoded image's pixels, as bytes and as one 32-bit word per pixel over the same memory. */
export interface Target {
	bytes: Uint8ClampedArray;
	words: Uint32Array;
}

/** What `PLTE` and `tRNS` contribute to turning samples into colours. */
export interface Palette {
	/** `PLTE` entries as packed RGB triples. */
	colors: Uint8Array | undefined;
	/** `tRNS` as stored: alpha per palette entry, or the transparent gray or RGB sample values. */
	transparency: Uint8Array | undefined;
}

/** The `IHDR` fields that decide how a row's samples map to pixels. */
export interface Format {
	bitDepth: number;
	colorType: number;
}

/**
 * Writes `count` pixels of `row` into `target`, the first at pixel index `start` and each
 * next one `step` pixels further, which places an Adam7 pass's row in the full image.
 */
export type RowWriter = (
	row: Uint8Array,
	target: Target,
	start: number,
	count: number,
	step: number,
) => void;

/** A view of `bytes` as one 32-bit word per pixel. */
export function target(bytes: Uint8ClampedArray): Target {
	return { bytes, words: new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.length >> 2) };
}

/**
 * The writer for an image's color type and bit depth. A gray or RGB `tRNS` key makes the
 * pixels equal to it transparent, compared on the raw samples as the specification requires;
 * a palette index past `PLTE` reads as opaque black.
 */
export function rowWriter(format: Format, palette: Palette): RowWriter {
	let { bitDepth, colorType } = format;
	let { transparency } = palette;
	if (colorType === 3 || (colorType === 0 && bitDepth <= 8)) {
		let table = colorType === 3 ? paletteTable(palette) : grayTable(bitDepth, transparency);
		return bitDepth === 8 ? indexed(table) : packed(table, bitDepth);
	}
	if (bitDepth === 16) return wide(colorType, transparency);
	if (colorType === 6) return rgba;
	if (colorType === 4) return grayAlpha;
	if (transparency && transparency.length >= 6) return keyedRGB(transparency);
	return rgb;
}

/** Every palette entry as an RGBA word; indices past `PLTE` are opaque black. */
function paletteTable(palette: Palette): Uint32Array {
	let table = new Uint32Array(256).fill(OPAQUE);
	let colors = palette.colors ?? new Uint8Array(0);
	let alphas = palette.transparency;
	for (let entry = 0; entry * 3 < colors.length; entry++) {
		let alpha = alphas && entry < alphas.length ? (alphas[entry] as number) : 255;
		table[entry] =
			((colors[entry * 3] as number) << RED) |
			((colors[entry * 3 + 1] as number) << GREEN) |
			((colors[entry * 3 + 2] as number) << BLUE) |
			(alpha << ALPHA);
	}
	return table;
}

/** Every gray level at `bitDepth` as an RGBA word, scaled to 8 bits and keyed out by `tRNS`. */
function grayTable(bitDepth: number, transparency: Uint8Array | undefined): Uint32Array {
	let levels = 1 << bitDepth;
	let table = new Uint32Array(levels);
	let key = transparency && transparency.length >= 2 ? readKey(transparency, 0) : -1;
	for (let value = 0; value < levels; value++) {
		let level = Math.round((value * 255) / (levels - 1));
		let alpha = value === key ? 0 : 255;
		table[value] = (level << RED) | (level << GREEN) | (level << BLUE) | (alpha << ALPHA);
	}
	return table;
}

/** Reads two-byte big-endian field `index` of a `tRNS` chunk, the form gray and RGB keys take. */
function readKey(transparency: Uint8Array, index: number): number {
	return ((transparency[index * 2] as number) << 8) | (transparency[index * 2 + 1] as number);
}

/** One byte per pixel looked up in `table`. */
function indexed(table: Uint32Array): RowWriter {
	return (row, target, start, count, step) => {
		let words = target.words;
		for (let i = 0, p = start; i < count; i++, p += step)
			words[p] = table[row[i] as number] as number;
	};
}

/**
 * Several pixels per byte, most significant bits first, looked up in `table`; a full row
 * reads each byte's pixels from one table of every byte value's words.
 */
function packed(table: Uint32Array, bitDepth: number): RowWriter {
	let perByte = 8 / bitDepth;
	let mask = (1 << bitDepth) - 1;
	let bytes = byteTable(table, bitDepth);
	return (row, target, start, count, step) => {
		let words = target.words;
		if (step === 1) {
			let whole = Math.floor(count / perByte);
			for (let index = 0, p = start; index < whole; index++) {
				for (let at = (row[index] as number) * perByte, end = at + perByte; at < end; at++, p++) {
					words[p] = bytes[at] as number;
				}
			}
			let byte = row[whole] as number;
			for (let i = whole * perByte, shift = 8 - bitDepth; i < count; i++, shift -= bitDepth) {
				words[start + i] = table[(byte >> shift) & mask] as number;
			}
			return;
		}
		let i = 0;
		let p = start;
		for (let index = 0; i < count; index++) {
			let byte = row[index] as number;
			for (let shift = 8 - bitDepth, n = 0; n < perByte && i < count; n++, i++, p += step) {
				words[p] = table[(byte >> shift) & mask] as number;
				shift -= bitDepth;
			}
		}
	};
}

/** The `8 / bitDepth` words of every byte value, in order, for {@link packed}. */
function byteTable(table: Uint32Array, bitDepth: number): Uint32Array {
	let perByte = 8 / bitDepth;
	let mask = (1 << bitDepth) - 1;
	let bytes = new Uint32Array(256 * perByte);
	for (let byte = 0; byte < 256; byte++) {
		for (let n = 0; n < perByte; n++) {
			bytes[byte * perByte + n] = table[(byte >> (8 - bitDepth * (n + 1))) & mask] as number;
		}
	}
	return bytes;
}

/** 8-bit RGBA, already the output layout. */
function rgba(row: Uint8Array, target: Target, start: number, count: number, step: number): void {
	if (step === 1) {
		target.bytes.set(row.subarray(0, count * 4), start * 4);
		return;
	}
	let words = target.words;
	for (let i = 0, p = start; i < count; i++, p += step) {
		let s = i * 4;
		words[p] =
			((row[s] as number) << RED) |
			((row[s + 1] as number) << GREEN) |
			((row[s + 2] as number) << BLUE) |
			((row[s + 3] as number) << ALPHA);
	}
}

/** 8-bit RGB with no key, every pixel opaque. */
function rgb(row: Uint8Array, target: Target, start: number, count: number, step: number): void {
	let words = target.words;
	for (let i = 0, s = 0, p = start; i < count; i++, s += 3, p += step) {
		words[p] =
			((row[s] as number) << RED) |
			((row[s + 1] as number) << GREEN) |
			((row[s + 2] as number) << BLUE) |
			OPAQUE;
	}
}

/** 8-bit gray with alpha. */
function grayAlpha(
	row: Uint8Array,
	target: Target,
	start: number,
	count: number,
	step: number,
): void {
	let words = target.words;
	for (let i = 0, s = 0, p = start; i < count; i++, s += 2, p += step) {
		let level = row[s] as number;
		words[p] =
			(level << RED) | (level << GREEN) | (level << BLUE) | ((row[s + 1] as number) << ALPHA);
	}
}

/** 8-bit RGB whose pixels equal the `tRNS` key are transparent. */
function keyedRGB(transparency: Uint8Array): RowWriter {
	let red = readKey(transparency, 0);
	let green = readKey(transparency, 1);
	let blue = readKey(transparency, 2);
	return (row, target, start, count, step) => {
		let words = target.words;
		for (let i = 0, s = 0, p = start; i < count; i++, s += 3, p += step) {
			let r = row[s] as number;
			let g = row[s + 1] as number;
			let b = row[s + 2] as number;
			let alpha = r === red && g === green && b === blue ? 0 : 255;
			words[p] = (r << RED) | (g << GREEN) | (b << BLUE) | (alpha << ALPHA);
		}
	};
}

/**
 * A 16-bit sample rounded to 8 bits: `round(value * 255 / 65535)`, which is `value / 257`
 * rounded, computed in integers.
 */
function narrow(value: number): number {
	return ((value + 128) / 257) | 0;
}

/** 16-bit samples of any color type, narrowed to 8 bits; gray and RGB keys compare all 16 bits. */
function wide(colorType: number, transparency: Uint8Array | undefined): RowWriter {
	let channels = CHANNELS[colorType] ?? 1;
	let keys: number[] | undefined;
	if (colorType === 0 && transparency && transparency.length >= 2) {
		keys = [readKey(transparency, 0)];
	} else if (colorType === 2 && transparency && transparency.length >= 6) {
		keys = [readKey(transparency, 0), readKey(transparency, 1), readKey(transparency, 2)];
	}
	return (row, target, start, count, step) => {
		let words = target.words;
		for (let i = 0, p = start; i < count; i++, p += step) {
			let s = i * channels * 2;
			let first = ((row[s] as number) << 8) | (row[s + 1] as number);
			let red = narrow(first);
			let green = red;
			let blue = red;
			let alpha = 255;
			let keyed = keys !== undefined && first === keys[0];
			if (channels >= 3) {
				let second = ((row[s + 2] as number) << 8) | (row[s + 3] as number);
				let third = ((row[s + 4] as number) << 8) | (row[s + 5] as number);
				green = narrow(second);
				blue = narrow(third);
				keyed = keyed && second === keys?.[1] && third === keys[2];
				if (channels === 4) alpha = narrow(((row[s + 6] as number) << 8) | (row[s + 7] as number));
			} else if (channels === 2) {
				alpha = narrow(((row[s + 2] as number) << 8) | (row[s + 3] as number));
			}
			if (keyed) alpha = 0;
			words[p] = (red << RED) | (green << GREEN) | (blue << BLUE) | (alpha << ALPHA);
		}
	};
}
