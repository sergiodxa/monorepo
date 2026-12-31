/**
 * The colors of a file. It numbers the ones an image has while they fit, and maps any color to the
 * nearest one when they do not. A pixel is either opaque or transparent, as the format stores it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** Alpha from which a pixel is opaque. */
const OPAQUE_FROM = 128;

/** The alpha byte's bits in a pixel read as one number, on this machine's byte order. */
const ALPHA_SHIFT = new Uint8Array(Uint32Array.of(1).buffer)[0] === 1 ? 24 : 0;

/** The alpha bits of an opaque pixel. */
const ALPHA = (0xff << ALPHA_SHIFT) >>> 0;

/** Places of the table, four for each color so most are found at the first try. */
const SLOTS = 1024;

/** The order in which the pixels of a square of four by four take the second color. */
const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** How much of what a mix still lacks the next color makes up for; all of it adds stray dots. */
const STRENGTH = 0.8;

/** The difference a color shows from the nearest one before it is worth a mix. */
const TOLERANCE = 64;

/** The colors one RGB can be told by: the six highest bits of each channel. */
const CELLS = 1 << 18;

/** The number of a pixel without its half tones of alpha: opaque, or 0 for transparent. */
export function solid(pixel: number): number {
	return ((pixel >>> ALPHA_SHIFT) & 0xff) < OPAQUE_FROM ? 0 : (pixel | ALPHA) >>> 0;
}

/** The pixels of an image as one number each, copied when its bytes are not aligned for that. */
export function pixelsOf(data: Uint8ClampedArray): Uint32Array {
	if (data.byteOffset % 4 === 0)
		return new Uint32Array(data.buffer, data.byteOffset, data.length / 4);
	return new Uint32Array(data.slice().buffer);
}

/** Up to 256 colors, each with the number pixels store. */
export class Palette {
	/** The number of the transparent color, or -1. */
	transparent = -1;
	size = 0;
	readonly #limit: number;
	readonly #colors = new Uint32Array(256);
	readonly #bytes = new Uint8Array(this.#colors.buffer);
	readonly #keys = new Uint32Array(SLOTS);
	readonly #numbers = new Int16Array(SLOTS).fill(-1);
	readonly #nearest = new Int16Array(CELLS).fill(-1);
	readonly #mixes = new Map<number, Uint8Array>();

	/** @param limit - The most colors it takes, transparency among them */
	constructor(limit: number) {
		this.#limit = limit;
	}

	/** Bits of a color number, which the size of the table in the file doubles with. */
	get depth(): number {
		return Math.max(1, 32 - Math.clz32(this.size - 1));
	}

	/** Whether it can take another color. */
	get hasRoom(): boolean {
		return this.size < this.#limit;
	}

	/** The number of a `solid` pixel, given to it now if it is new, or -1 when there is no room. */
	add(color: number): number {
		if (color === 0) {
			if (this.transparent < 0 && this.hasRoom) this.transparent = this.size++;
			return this.transparent;
		}
		let slot = Math.imul(color, 0x9e3779b1) >>> 22;
		while (this.#numbers[slot]! >= 0) {
			if (this.#keys[slot] === color) return this.#numbers[slot]!;
			slot = (slot + 1) & (SLOTS - 1);
		}
		if (!this.hasRoom) return -1;
		this.#keys[slot] = color;
		this.#colors[this.size] = color;
		return (this.#numbers[slot] = this.size++);
	}

	/**
	 * Numbers the pixels from `start` to `end` with their exact colors, answering whether all of
	 * them fit.
	 */
	number(pixels: Uint32Array, numbers: Uint8Array, start: number, end: number): boolean {
		let last = -1;
		let lastNumber = 0;
		for (let at = start; at < end; at++) {
			let pixel = pixels[at]!;
			if (pixel !== last) {
				let number = this.add(solid(pixel));
				if (number < 0) return false;
				last = pixel;
				lastNumber = number;
			}
			numbers[at] = lastNumber;
		}
		return true;
	}

	/**
	 * Numbers one row with the nearest colors. With `isDithered`, a color between two of them is a
	 * pattern of both, which stays in place from one frame to the next.
	 */
	match(
		pixels: Uint32Array,
		numbers: Uint8Array,
		{ isDithered, width, y }: { isDithered: boolean; width: number; y: number },
	): void {
		let channels = new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength);
		for (let x = 0; x < width; x++) {
			let at = y * width + x;
			if (solid(pixels[at]!) === 0) {
				numbers[at] = this.transparent;
				continue;
			}
			let red = channels[at * 4]!;
			let green = channels[at * 4 + 1]!;
			let blue = channels[at * 4 + 2]!;
			numbers[at] = isDithered
				? this.#mix(red, green, blue)[PATTERN[(y & 3) * 4 + (x & 3)]!]!
				: this.#closest(red, green, blue);
		}
	}

	/** The color table of the file, filled with black up to its size. */
	table(): Uint8Array {
		let table = new Uint8Array(3 << this.depth);
		for (let index = 0; index < this.size; index++)
			table.set(this.#bytes.subarray(index * 4, index * 4 + 3), index * 3);
		return table;
	}

	/**
	 * The sixteen colors whose average is nearest to the middle of an RGB's cell, from dark to light so the pattern
	 * spreads each evenly. An RGB close to one of the palette is that color alone.
	 */
	#mix(red: number, green: number, blue: number): Uint8Array {
		let key = ((red >> 2) << 12) | ((green >> 2) << 6) | (blue >> 2);
		let known = this.#mixes.get(key);
		if (known) return known;
		let goal = [red, green, blue].map((value) => (value & 0xfc) + 1.5);
		let mix = new Uint8Array(PATTERN.length);
		let lacks = [0, 0, 0];
		for (let turn = 0; turn < mix.length; turn++) {
			let number = this.#closest(
				goal[0]! + lacks[0]! * STRENGTH,
				goal[1]! + lacks[1]! * STRENGTH,
				goal[2]! + lacks[2]! * STRENGTH,
			);
			let difference = goal.map((value, channel) => value - this.#bytes[number * 4 + channel]!);
			let [dr, dg, db] = difference as [number, number, number];
			if (turn === 0 && 2 * dr * dr + 4 * dg * dg + 3 * db * db <= TOLERANCE) {
				mix.fill(number);
				break;
			}
			mix[turn] = number;
			lacks = lacks.map((lack, channel) => lack + difference[channel]!);
		}
		mix.sort((one, other) => this.#light(one) - this.#light(other));
		this.#mixes.set(key, mix);
		return mix;
	}

	/** How light a color looks. */
	#light(number: number): number {
		let at = number * 4;
		return this.#bytes[at]! * 3 + this.#bytes[at + 1]! * 6 + this.#bytes[at + 2]!;
	}

	/** The color nearest to an RGB, remembered for all that share its six highest bits. */
	#closest(red: number, green: number, blue: number): number {
		let r = Math.max(0, Math.min(255, red)) >> 2;
		let g = Math.max(0, Math.min(255, green)) >> 2;
		let b = Math.max(0, Math.min(255, blue)) >> 2;
		let key = (r << 12) | (g << 6) | b;
		let known = this.#nearest[key]!;
		if (known >= 0) return known;
		let best = 0;
		let least = Infinity;
		for (let index = 0; index < this.size; index++) {
			if (index === this.transparent) continue;
			let dr = this.#bytes[index * 4]! - (r * 4 + 2);
			let dg = this.#bytes[index * 4 + 1]! - (g * 4 + 2);
			let db = this.#bytes[index * 4 + 2]! - (b * 4 + 2);
			let distance = 2 * dr * dr + 4 * dg * dg + 3 * db * db;
			if (distance >= least) continue;
			least = distance;
			best = index;
		}
		this.#nearest[key] = best;
		return best;
	}
}
