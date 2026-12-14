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
	/** How many of `bits` hold data, always below 8 between writes. */
	used = 0;

	/** @param capacity - Bytes to reserve up front, a guess at the stream's size */
	constructor(capacity = 4096) {
		this.bytes = new Uint8Array(Math.max(64, capacity));
	}

	/** Appends the low `count` bits of `value`; `count` is at most 24. */
	write(value: number, count: number): void {
		this.bits |= value << this.used;
		this.used += count;
		if (this.used < 8) return;
		if (this.length + 4 > this.bytes.length) this.grow(4);
		let bytes = this.bytes;
		while (this.used >= 8) {
			bytes[this.length++] = this.bits & 0xff;
			this.bits >>>= 8;
			this.used -= 8;
		}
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
		if (this.used > 0) {
			if (this.length + 1 > this.bytes.length) this.grow(1);
			this.bytes[this.length++] = this.bits & 0xff;
			this.bits = 0;
			this.used = 0;
		}
		return this.bytes.subarray(0, this.length);
	}
}
