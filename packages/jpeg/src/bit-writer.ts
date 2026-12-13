/**
 * Writes a JPEG file: whole bytes for marker segments, and bits for entropy-coded data with
 * an `00` stuffed after every `FF` so the data never imitates a marker.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A growable output buffer with a bit accumulator for entropy-coded data. */
export class BitWriter {
	#bytes = new Uint8Array(1 << 16);
	#length = 0;
	#buffer = 0;
	#count = 0;

	/** Appends whole bytes, as marker segments are written. */
	bytes(values: ArrayLike<number>): void {
		this.#reserve(values.length);
		this.#bytes.set(values, this.#length);
		this.#length += values.length;
	}

	/** Appends a big-endian 16-bit value. */
	uint16(value: number): void {
		this.bytes([value >> 8, value & 0xff]);
	}

	/** Appends the `count` low bits of `value` (at most 16) to the entropy-coded data. */
	bits(value: number, count: number): void {
		if (count === 0) return;
		this.#buffer = (this.#buffer << count) | (value & ((1 << count) - 1));
		this.#count += count;
		while (this.#count >= 8) {
			this.#count -= 8;
			let byte = (this.#buffer >>> this.#count) & 0xff;
			this.#reserve(2);
			this.#bytes[this.#length++] = byte;
			if (byte === 0xff) this.#bytes[this.#length++] = 0;
		}
		this.#buffer &= (1 << this.#count) - 1;
	}

	/** Pads the last partial byte of entropy-coded data with one bits, as T.81 requires. */
	flushBits(): void {
		if (this.#count > 0) this.bits(0x7f, 8 - this.#count);
	}

	/** The bytes written so far. */
	finish(): Uint8Array {
		return this.#bytes.slice(0, this.#length);
	}

	/** Grows the buffer to fit `extra` more bytes. */
	#reserve(extra: number): void {
		if (this.#length + extra <= this.#bytes.length) return;
		let grown = new Uint8Array(Math.max(this.#bytes.length * 2, this.#length + extra));
		grown.set(this.#bytes.subarray(0, this.#length));
		this.#bytes = grown;
	}
}
