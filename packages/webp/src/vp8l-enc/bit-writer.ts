/**
 * The least-significant-bit-first writer VP8L streams are made of: values go into a 32-bit
 * accumulator that spills whole bytes into a growing buffer, so a symbol costs a shift, an OR
 * and, every eight bits, one byte store.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Writes bits least significant first, as VP8L reads them. */
export class BitWriter {
	/** The bytes written so far are `bytes[0..length)`; the buffer grows as needed. */
	bytes: Uint8Array;
	length = 0;
	/** Bits not yet stored, the oldest in the lowest position. */
	bits = 0;
	/** How many of `bits` hold data, always below 16 between writes. */
	used = 0;

	/** @param capacity - Bytes to reserve up front, a guess at the stream's size */
	constructor(capacity = 4096) {
		this.bytes = new Uint8Array(Math.max(64, capacity));
	}

	/**
	 * Appends the low `count` bits of `value`; `count` is at most 24. Whole 16-bit halves are
	 * stored at once, which keeps a prefix code's write to one shift and, every other time, two
	 * byte stores.
	 */
	write(value: number, count: number): void {
		if (count > 16) {
			this.write(value & 0xffff, 16);
			this.write(value >>> 16, count - 16);
			return;
		}
		let bits = this.bits | (value << this.used);
		let used = this.used + count;
		if (used >= 16) {
			let length = this.length;
			if (length + 2 > this.bytes.length) this.grow(2);
			let bytes = this.bytes;
			bytes[length] = bits & 0xff;
			bytes[length + 1] = (bits >>> 8) & 0xff;
			this.length = length + 2;
			bits >>>= 16;
			used -= 16;
		}
		this.bits = bits;
		this.used = used;
	}

	/** Makes room for `extra` more bytes, doubling the buffer. */
	grow(extra: number): void {
		let size = this.bytes.length * 2;
		while (size < this.length + extra) size *= 2;
		let bytes = new Uint8Array(size);
		bytes.set(this.bytes.subarray(0, this.length));
		this.bytes = bytes;
	}

	/** Bits written so far, the partial byte included. */
	get bitLength(): number {
		return this.length * 8 + this.used;
	}

	/** The stream, its last byte padded with zero bits. */
	finish(): Uint8Array {
		if (this.length + 2 > this.bytes.length) this.grow(2);
		while (this.used > 0) {
			this.bytes[this.length++] = this.bits & 0xff;
			this.bits >>>= 8;
			this.used = Math.max(0, this.used - 8);
		}
		this.bits = 0;
		return this.bytes.subarray(0, this.length);
	}
}
