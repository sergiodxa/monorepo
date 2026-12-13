/**
 * The least-significant-bit-first reader VP8L streams are written in, over a 32-bit window
 * refilled a byte at a time. Reads past the end yield zero bits and raise `eos`, so a decoding
 * loop runs to its own bound and the caller reports truncation once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * A cursor over a VP8L bitstream; every read is at most 24 bits. Its state is public so the
 * pixel loop can hold it in locals and write it back.
 */
export class BitReader {
	readonly bytes: Uint8Array;
	/** The next byte to move into the window. */
	position = 0;
	/** The unread bits, lowest first, kept as a signed 32-bit integer so engines store it unboxed. */
	window = 0;
	/** How many bits of `window` are loaded. */
	count = 0;
	/** How many zero bits past the stream's end were loaded. */
	padded = 0;

	/** @param bytes - The stream, starting at its first bit */
	constructor(bytes: Uint8Array) {
		this.bytes = bytes;
		this.fill();
	}

	/** Whether a read went past the last byte, so the stream was cut short. */
	get eos(): boolean {
		return this.count < this.padded;
	}

	/** Loads bytes until the window holds more than 24 bits, zeros past the end. */
	fill(): void {
		let bytes = this.bytes;
		while (this.count <= 24) {
			if (this.position < bytes.length) {
				this.window |= (bytes[this.position] as number) << this.count;
				this.position += 1;
			} else {
				this.padded += 8;
			}
			this.count += 8;
		}
	}

	/** The next `count` bits without consuming them. */
	peek(count: number): number {
		if (this.count < count) this.fill();
		return this.window & ((1 << count) - 1);
	}

	/** Consumes `count` bits already examined with `peek`. */
	skip(count: number): void {
		this.window = (this.window >>> count) | 0;
		this.count -= count;
	}

	/** Consumes and returns the next `count` bits as an unsigned integer. */
	read(count: number): number {
		if (this.count < count) this.fill();
		let value = this.window & ((1 << count) - 1);
		this.window = (this.window >>> count) | 0;
		this.count -= count;
		return value;
	}
}
