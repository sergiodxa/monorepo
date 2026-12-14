/**
 * VP8's boolean entropy coder (RFC 6386, section 7) as an encoder: each bit narrows the range
 * by its probability, whole bytes leave as the range renormalizes, and runs of 0xff bytes are
 * held back until a later carry decides whether they become 0x00.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Left shifts that bring a range below 127 back to 127 or more, by range minus one. */
const NORM = Uint8Array.from({ length: 128 }, (_, range) => 7 - (31 - Math.clz32(range + 1)));

/** The range minus one after that shift. */
const NEW_RANGE = Uint8Array.from(
	{ length: 128 },
	(_, range) => ((range + 1) << (NORM[range] as number)) - 1,
);

/** Writes bits, each with the probability of a zero out of 256. */
export class BoolEncoder {
	/** The coder's range minus one, between 127 and 254 between bits. */
	range = 254;
	/** Pending bits not yet settled into bytes. */
	value = 0;
	/** 0xff bytes held back, which a carry turns into 0x00. */
	run = 0;
	/** Bits in `value` past the next byte, negative while it is incomplete. */
	bits = -8;
	bytes: Uint8Array;
	length = 0;

	/** @param capacity - Bytes to reserve up front */
	constructor(capacity = 1024) {
		this.bytes = new Uint8Array(Math.max(64, capacity));
	}

	/** Codes `bit` (0 or 1) whose chance of being 0 is `probability / 256`. */
	put(bit: number, probability: number): void {
		let split = (this.range * probability) >> 8;
		if (bit) {
			this.value += split + 1;
			this.range -= split + 1;
		} else {
			this.range = split;
		}
		if (this.range < 127) {
			let shift = NORM[this.range] as number;
			this.range = NEW_RANGE[this.range] as number;
			this.value <<= shift;
			this.bits += shift;
			if (this.bits > 0) this.flush();
		}
	}

	/** Codes `bit` at even odds. */
	putUniform(bit: number): void {
		this.put(bit, 128);
	}

	/** Codes the low `count` bits of `value`, most significant first, at even odds. */
	putLiteral(value: number, count: number): void {
		for (let bit = count - 1; bit >= 0; bit--) this.put((value >> bit) & 1, 128);
	}

	/** Codes a flag for a non-zero `value`, then its magnitude in `count` bits and its sign. */
	putSigned(value: number, count: number): void {
		this.putUniform(value !== 0 ? 1 : 0);
		if (value === 0) return;
		this.putLiteral(Math.abs(value), count);
		this.putUniform(value < 0 ? 1 : 0);
	}

	/** Moves the settled byte out of `value`, resolving held-back 0xff bytes on a carry. */
	flush(): void {
		let shift = 8 + this.bits;
		let settled = this.value >> shift;
		this.value -= settled << shift;
		this.bits -= 8;
		if ((settled & 0xff) === 0xff) {
			this.run++;
			return;
		}
		if (this.length + this.run + 1 > this.bytes.length) this.grow(this.run + 1);
		let bytes = this.bytes;
		if (settled & 0x100 && this.length > 0)
			bytes[this.length - 1] = (bytes[this.length - 1] as number) + 1;
		if (this.run > 0) {
			let fill = settled & 0x100 ? 0x00 : 0xff;
			for (; this.run > 0; this.run--) bytes[this.length++] = fill;
		}
		bytes[this.length++] = settled & 0xff;
	}

	/** Makes room for `extra` more bytes. */
	grow(extra: number): void {
		let size = this.bytes.length * 2;
		while (size < this.length + extra) size *= 2;
		let bytes = new Uint8Array(size);
		bytes.set(this.bytes.subarray(0, this.length));
		this.bytes = bytes;
	}

	/** Pads the final bits and returns every byte written. */
	finish(): Uint8Array {
		this.putLiteral(0, 9 - this.bits);
		this.bits = 0;
		this.flush();
		return this.bytes.subarray(0, this.length);
	}
}
