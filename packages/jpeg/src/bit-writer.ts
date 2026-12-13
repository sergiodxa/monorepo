/**
 * Writes a JPEG file: whole bytes for marker segments, and bits for entropy-coded data with
 * an `00` stuffed after every `FF` so the data never imitates a marker. Hot loops copy
 * `buffer`, `count` and `length` into locals and write them back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A growable output buffer with a bit accumulator for entropy-coded data. */
export class BitWriter {
	/** The file so far in its first `length` bytes. */
	output: Uint8Array;
	length = 0;
	/** Pending bits in the low `count` bits; fewer than 8 between calls. */
	buffer = 0;
	count = 0;

	/** @param capacity - The bytes to reserve up front, grown by doubling when exceeded */
	constructor(capacity = 1 << 16) {
		this.output = new Uint8Array(capacity);
	}

	/** Appends whole bytes, as marker segments are written. */
	bytes(values: ArrayLike<number>): void {
		this.reserve(values.length);
		this.output.set(values, this.length);
		this.length += values.length;
	}

	/** Appends a big-endian 16-bit value. */
	uint16(value: number): void {
		this.bytes([value >> 8, value & 0xff]);
	}

	/** Appends the `count` low bits of `value` (at most 24) to the entropy-coded data. */
	bits(value: number, count: number): void {
		if (count === 0) return;
		this.reserve(8);
		let buffer = (this.buffer << count) | (value & ((1 << count) - 1));
		let pending = this.count + count;
		let output = this.output;
		let length = this.length;
		while (pending >= 8) {
			pending -= 8;
			let byte = (buffer >>> pending) & 0xff;
			output[length++] = byte;
			if (byte === 0xff) output[length++] = 0;
		}
		this.buffer = buffer & ((1 << pending) - 1);
		this.count = pending;
		this.length = length;
	}

	/** Pads the last partial byte of entropy-coded data with one bits, as T.81 requires. */
	flushBits(): void {
		if (this.count > 0) this.bits(0x7f, 8 - this.count);
	}

	/** The bytes written so far, in a buffer of their own. */
	finish(): Uint8Array {
		return this.output.slice(0, this.length);
	}

	/** Takes the bytes written so far, leaving the writer empty, for a stream to send. */
	take(): Uint8Array {
		let chunk = this.output.slice(0, this.length);
		this.length = 0;
		return chunk;
	}

	/** Grows the buffer to fit `extra` more bytes. */
	reserve(extra: number): void {
		if (this.length + extra <= this.output.length) return;
		let grown = new Uint8Array(Math.max(this.output.length * 2, this.length + extra));
		grown.set(this.output.subarray(0, this.length));
		this.output = grown;
	}
}
