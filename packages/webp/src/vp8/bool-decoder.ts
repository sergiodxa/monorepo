/**
 * The boolean entropy decoder every VP8 partition is coded with (RFC 6386, section 7), in
 * libwebp's form: a window of up to 31 bits refilled three bytes at a time, with the range kept
 * minus one so a read is one multiply, one compare and one normalizing shift.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A cursor over one VP8 partition. Its state is public so the token reader can hold it in
 * locals through a block and write it back, and so a streaming decode can save and restore it.
 */
export class BoolDecoder {
	/** The buffer the partition lives in; a streaming decode swaps in a longer one. */
	bytes: Uint8Array;
	/** The next byte to load. */
	position: number;
	/** Where the received bytes of the partition end; below `limit` while streaming. */
	end: number;
	/** Where the partition ends, as the frame declares it. */
	readonly limit: number;
	/** The undecoded bits; the top `bits + 8` of them are significant. */
	value = 0;
	/** The current range minus one, between 127 and 254 after every read. */
	range = 254;
	/** How many bits of `value` lie below the 8 the next read compares; negative means refill. */
	bits = -8;
	/**
	 * Whether a read needed a byte past `end`. libwebp reports a premature end on exactly this,
	 * so a truncated partition fails where the reference decoder fails.
	 */
	eof = false;

	/**
	 * Nothing is read until the first bit, so a partition whose bytes have not arrived yet
	 * starts clean once they do.
	 *
	 * @param bytes - The buffer holding the partition
	 * @param start - The partition's first byte in `bytes`
	 * @param limit - The partition's end in `bytes`
	 * @param end - Where its received bytes end, `limit` once all have arrived
	 */
	constructor(bytes: Uint8Array, start = 0, limit = bytes.length, end = limit) {
		this.bytes = bytes;
		this.position = start;
		this.limit = limit;
		this.end = Math.min(end, limit);
	}

	/**
	 * Points the decoder at a buffer holding more of the partition, `available` bytes of it
	 * received. Positions are unchanged, so the buffer must hold the same bytes before them.
	 */
	extend(bytes: Uint8Array, available: number): void {
		this.bytes = bytes;
		this.end = Math.min(available, this.limit);
	}

	/** Whether a read ran past the bytes received while more of the partition is still due. */
	get starved(): boolean {
		return this.eof && this.end < this.limit;
	}

	/** Refills the window: three bytes at once, or one at a time near the end. */
	load(): void {
		let position = this.position;
		if (position + 3 <= this.end) {
			let bytes = this.bytes;
			this.value =
				(this.value << 24) |
				((bytes[position] as number) << 16) |
				((bytes[position + 1] as number) << 8) |
				(bytes[position + 2] as number);
			this.position = position + 3;
			this.bits += 24;
			return;
		}
		if (position < this.end) {
			this.value = (this.value << 8) | (this.bytes[position] as number);
			this.position = position + 1;
			this.bits += 8;
		} else if (!this.eof) {
			this.value <<= 8;
			this.bits += 8;
			this.eof = true;
		} else {
			this.bits = 0;
		}
	}

	/** Reads one bit whose probability of being 0 is `probability / 256`. */
	read(probability: number): number {
		if (this.bits < 0) this.load();
		let range = this.range;
		let position = this.bits;
		let split = (range * probability) >>> 8;
		let bit = 0;
		if (this.value >>> position > split) {
			range -= split;
			this.value -= (split + 1) << position;
			bit = 1;
		} else {
			range = split + 1;
		}
		let shift = Math.clz32(range) - 24;
		this.range = (range << shift) - 1;
		this.bits = position - shift;
		return bit;
	}

	/** Reads an unsigned `bits`-bit literal, most significant bit first, each bit at even odds. */
	literal(bits: number): number {
		let value = 0;
		for (let index = bits - 1; index >= 0; index--) value |= this.read(128) << index;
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
