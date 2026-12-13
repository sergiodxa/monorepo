/**
 * The least-significant-bit-first reader VP8L streams are written in. Reads past the end yield
 * zero bits and raise `eos`, so a decoding loop runs to its own bound and the caller reports
 * truncation once, instead of checking every read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A cursor over a VP8L bitstream; every read is at most 24 bits. */
export class BitReader {
	readonly #bytes: Uint8Array;
	readonly #end: number;
	#position = 0;

	/** @param bytes - The stream, starting at its first bit */
	constructor(bytes: Uint8Array) {
		this.#bytes = bytes;
		this.#end = bytes.length * 8;
	}

	/** Whether a read went past the last byte, so the stream was cut short. */
	get eos(): boolean {
		return this.#position > this.#end;
	}

	/** The next `count` bits without consuming them, zero-filled past the end. */
	peek(count: number): number {
		let bytes = this.#bytes;
		let index = this.#position >>> 3;
		let window =
			(bytes[index] ?? 0) |
			((bytes[index + 1] ?? 0) << 8) |
			((bytes[index + 2] ?? 0) << 16) |
			((bytes[index + 3] ?? 0) << 24);
		return (window >>> (this.#position & 7)) & ((1 << count) - 1);
	}

	/** Consumes `count` bits already examined with `peek`. */
	skip(count: number): void {
		this.#position += count;
	}

	/** Consumes and returns the next `count` bits as an unsigned integer. */
	read(count: number): number {
		let value = this.peek(count);
		this.#position += count;
		return value;
	}
}
