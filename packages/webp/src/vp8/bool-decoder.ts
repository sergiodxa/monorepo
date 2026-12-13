/**
 * The boolean entropy decoder every VP8 partition is coded with (RFC 6386, section 7). Past
 * the end it shifts in zeros and counts them, so a decoding loop runs to its own bound and the
 * caller reports truncation once per macroblock.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A cursor over one VP8 partition. */
export class BoolDecoder {
	readonly #bytes: Uint8Array;
	#position = 0;
	#value = 0;
	#range = 255;
	#bitCount = 0;
	#overrun = 0;

	/** @param bytes - The partition, which the decoder reads two bytes ahead into */
	constructor(bytes: Uint8Array) {
		this.#bytes = bytes;
		this.#value = (this.#next() << 8) | this.#next();
	}

	/**
	 * Whether decoding needed bytes past the partition's end. The decoder holds one byte of
	 * look-ahead, so the first zero byte it shifts in is not yet data it decoded.
	 */
	get eof(): boolean {
		return this.#overrun > 1;
	}

	/** The next input byte, or zero past the end. */
	#next(): number {
		let byte = this.#bytes[this.#position];
		if (byte === undefined) {
			this.#overrun += 1;
			return 0;
		}
		this.#position += 1;
		return byte;
	}

	/** Reads one bit whose probability of being 0 is `probability / 256`. */
	read(probability: number): number {
		let split = 1 + (((this.#range - 1) * probability) >> 8);
		let bigSplit = split << 8;
		let bit = 0;
		if (this.#value >= bigSplit) {
			this.#range -= split;
			this.#value -= bigSplit;
			bit = 1;
		} else {
			this.#range = split;
		}
		if (this.#range < 128) {
			let shift = Math.clz32(this.#range) - 24;
			this.#range <<= shift;
			this.#value <<= shift;
			this.#bitCount += shift;
			if (this.#bitCount >= 8) {
				this.#bitCount -= 8;
				this.#value |= this.#next() << this.#bitCount;
			}
		}
		return bit;
	}

	/** Reads an unsigned `bits`-bit literal, most significant bit first, each bit at even odds. */
	literal(bits: number): number {
		let value = 0;
		for (let index = 0; index < bits; index++) value = (value << 1) | this.read(128);
		return value;
	}

	/** Reads a `bits`-bit magnitude followed by its sign bit. */
	signed(bits: number): number {
		let value = this.literal(bits);
		return this.read(128) ? -value : value;
	}

	/** Reads a flag, then the `bits`-bit signed value it announces, or 0 without one. */
	optionalSigned(bits: number): number {
		return this.read(128) ? this.signed(bits) : 0;
	}
}
