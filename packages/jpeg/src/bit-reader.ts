/**
 * Reads the entropy-coded segment of a scan bit by bit, removing the `FF 00` byte stuffing and
 * stopping at the next marker. Running out of data pads with zero bits and records why, so a
 * hostile file never makes a scan loop read out of bounds; the scan checks `status` per MCU.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * How a scan's entropy-coded data reads: `"truncated"` when the file ends inside it,
 * `"marker"` when a marker other than a restart cuts it short, `"corrupt"` when a Huffman code
 * matches no symbol or a run leaves its block.
 */
export type ReadStatus = "ok" | "truncated" | "marker" | "corrupt";

/**
 * A cursor over one scan's entropy-coded data. The buffer always holds at least 25 bits after
 * `fill`, so a Huffman lookup peeks 16 bits and a value reads up to 16 without refilling.
 */
export class BitReader {
	/** The byte the next `fill` reads. */
	position: number;
	/** The marker code the data stopped at, or -1 while entropy-coded data continues. */
	marker = -1;
	status: ReadStatus = "ok";
	#bytes: Uint8Array;
	#buffer = 0;
	#count = 0;
	/** Zero bits appended past the end of the data, which a valid scan never consumes. */
	#padding = 0;

	/** @param position - The first byte after the `SOS` header */
	constructor(bytes: Uint8Array, position: number) {
		this.#bytes = bytes;
		this.position = position;
	}

	/** Tops the buffer up to more than 24 bits, padding with zeros at a marker or the end. */
	fill(): void {
		while (this.#count <= 24) {
			this.#buffer = ((this.#buffer << 8) | this.#nextByte()) >>> 0;
			this.#count += 8;
		}
	}

	/** The next `count` bits (at most 16) without consuming them. */
	peek(count: number): number {
		if (this.#count < count) this.fill();
		return (this.#buffer >>> (this.#count - count)) & ((1 << count) - 1);
	}

	/** Consumes `count` bits already peeked, flagging a read past the end of the data. */
	skip(count: number): void {
		this.#count -= count;
		if (this.#count < this.#padding) this.#overrun();
	}

	/** Consumes and returns the next `count` bits, 0 to 16. */
	bits(count: number): number {
		if (count === 0) return 0;
		let value = this.peek(count);
		this.skip(count);
		return value;
	}

	/** Marks the scan corrupt, keeping the first reason recorded. */
	corrupt(): void {
		if (this.status === "ok") this.status = "corrupt";
	}

	/** Consumes one bit. */
	bit(): number {
		return this.bits(1);
	}

	/**
	 * Consumes a restart marker: drops the bits left before it, then expects `FF Dn` next. Sets
	 * `status` when the file ends or another marker stands where the restart belongs.
	 */
	restart(): void {
		this.#buffer = 0;
		this.#count = 0;
		this.#padding = 0;
		if (this.marker < 0) this.#seekMarker();
		if (this.marker >= 0xd0 && this.marker <= 0xd7) {
			this.position += 2;
			this.marker = -1;
			return;
		}
		if (this.status !== "ok") return;
		this.status = this.marker < 0 || this.marker === 0xd9 ? "truncated" : "marker";
	}

	/** The offset of the marker that ends this scan, searched for past any unread data. */
	end(): number {
		if (this.marker < 0) this.#seekMarker();
		return this.position;
	}

	/** The next data byte, or a zero pad once a marker or the end of the file is reached. */
	#nextByte(): number {
		let bytes = this.#bytes;
		if (this.marker >= 0 || this.position >= bytes.length) return this.#pad();
		let byte = bytes[this.position] ?? 0;
		if (byte !== 0xff) {
			this.position += 1;
			return byte;
		}
		let next = bytes[this.position + 1];
		while (next === 0xff) {
			this.position += 1;
			next = bytes[this.position + 1];
		}
		if (next === undefined) return this.#pad();
		if (next === 0) {
			this.position += 2;
			return 0xff;
		}
		this.marker = next;
		return this.#pad();
	}

	/** Records eight bits of zero padding. */
	#pad(): number {
		this.#padding += 8;
		return 0;
	}

	/** Records why a read reached past the data: the end of the file or an early marker. */
	#overrun(): void {
		if (this.status !== "ok") return;
		let atEnd = this.marker < 0 || this.marker === 0xd9;
		this.status = atEnd ? "truncated" : "marker";
	}

	/** Moves `position` to the next marker, skipping data and fill bytes; -1 when none is left. */
	#seekMarker(): void {
		let bytes = this.#bytes;
		let position = this.position;
		while (position + 1 < bytes.length) {
			let next = bytes[position + 1] ?? 0;
			if (bytes[position] === 0xff && next !== 0 && next !== 0xff) {
				this.position = position;
				this.marker = next;
				return;
			}
			position += 1;
		}
		this.position = bytes.length;
	}
}
