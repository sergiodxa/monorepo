/**
 * Reads the entropy-coded segment of a scan through a 32-bit buffer, removing the `FF 00` byte
 * stuffing and stopping at the next marker. Running out of data pads with zero bits and records
 * why, so a hostile file never makes a scan loop read out of bounds; the scan checks per MCU.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * How a scan's entropy-coded data reads: `"truncated"` when the file ends inside it,
 * `"marker"` when a marker other than a restart cuts it short, `"corrupt"` when a Huffman code
 * matches no symbol or a run leaves its block, `"starved"` when the bytes that have arrived so
 * far end inside it and more may follow.
 */
export type ReadStatus = "ok" | "truncated" | "marker" | "corrupt" | "starved";

/** The reader's position and bits, saved before a unit of work and restored to redo it. */
export interface ReaderSnapshot {
	position: number;
	buffer: number;
	count: number;
	padding: number;
	marker: number;
}

/**
 * A cursor over one scan's entropy-coded data. Bits sit at the top of `buffer`, so the next
 * `n` bits are `buffer >>> (32 - n)`; after `fill` it holds more than 24, enough for a Huffman
 * code of up to 16 bits. Hot loops copy `buffer` and `count` into locals and write them back.
 */
export class BitReader {
	bytes: Uint8Array;
	/** The byte the next `fill` reads. */
	position: number;
	/** Bytes of `bytes` that have arrived; reading past it pads with zeros. */
	limit: number;
	/** Whether `limit` is the end of the file, so padding past it means a truncated file. */
	final: boolean;
	/** The next bits, most significant first. */
	buffer = 0;
	/** How many bits at the top of `buffer` are loaded. */
	count = 0;
	/** Zero bits appended past the data, which a valid scan never consumes. */
	padding = 0;
	/** The marker code the data stopped at, or -1 while entropy-coded data continues. */
	marker = -1;
	status: ReadStatus = "ok";

	/** @param position - The first byte after the `SOS` header */
	constructor(bytes: Uint8Array, position: number, limit = bytes.length, final = true) {
		this.bytes = bytes;
		this.position = position;
		this.limit = limit;
		this.final = final;
	}

	/** Tops the buffer up to more than 24 bits, padding with zeros at a marker or the end. */
	fill(): void {
		let bytes = this.bytes;
		let limit = this.limit;
		let position = this.position;
		let buffer = this.buffer;
		let count = this.count;
		while (count <= 24) {
			let byte = 0;
			if (this.marker < 0 && position < limit) {
				byte = bytes[position] ?? 0;
				if (byte !== 0xff) position += 1;
				else {
					let next = position + 1 < limit ? (bytes[position + 1] ?? 0) : -1;
					while (next === 0xff) {
						position += 1;
						next = position + 1 < limit ? (bytes[position + 1] ?? 0) : -1;
					}
					if (next === 0) position += 2;
					else {
						byte = 0;
						this.padding += 8;
						if (next > 0) this.marker = next;
					}
				}
			} else this.padding += 8;
			buffer |= byte << (24 - count);
			count += 8;
		}
		this.position = position;
		this.buffer = buffer;
		this.count = count;
	}

	/** Drops `count` bits already looked at. */
	consume(count: number): void {
		this.buffer <<= count;
		this.count -= count;
	}

	/** Consumes and returns the next `count` bits, 0 to 16. */
	bits(count: number): number {
		if (count === 0) return 0;
		if (this.count < count) this.fill();
		let value = this.buffer >>> (32 - count);
		this.buffer <<= count;
		this.count -= count;
		return value;
	}

	/** Consumes one bit. */
	bit(): number {
		if (this.count < 1) this.fill();
		let value = this.buffer >>> 31;
		this.buffer <<= 1;
		this.count -= 1;
		return value;
	}

	/** Marks the scan corrupt, keeping the first reason recorded. */
	corrupt(): void {
		if (this.status === "ok") this.status = "corrupt";
	}

	/**
	 * Records why the bits consumed so far reached past the data, if they did: the bytes that
	 * have arrived ended, the file ended, or a marker came early. Called once per MCU.
	 */
	check(): void {
		if (this.count >= this.padding || this.status !== "ok") return;
		this.status = this.#overrunStatus();
	}

	/**
	 * Consumes a restart marker: drops the bits left before it, then expects `FF Dn` next. Sets
	 * `status` when the data ends or another marker stands where the restart belongs.
	 */
	restart(): void {
		this.buffer = 0;
		this.count = 0;
		this.padding = 0;
		if (this.marker < 0) this.#seekMarker();
		if (this.marker >= 0xd0 && this.marker <= 0xd7) {
			this.position += 2;
			this.marker = -1;
			return;
		}
		if (this.status !== "ok") return;
		this.status = this.#overrunStatus();
	}

	/** The offset of the marker that ends this scan, searched for past any unread data; -1 while it has not arrived. */
	end(): number {
		if (this.marker < 0) this.#seekMarker();
		return this.marker < 0 && !this.final ? -1 : this.position;
	}

	/**
	 * The state {@link restore} returns to. Zero bits padded past the bytes that have arrived
	 * are dropped first, so the bytes that arrive later are read in their place.
	 */
	save(into: ReaderSnapshot): void {
		if (this.marker < 0 && this.padding > 0 && this.count >= this.padding) {
			this.count -= this.padding;
			this.buffer = this.count === 0 ? 0 : this.buffer & (-1 << (32 - this.count));
			this.padding = 0;
		}
		into.position = this.position;
		into.buffer = this.buffer;
		into.count = this.count;
		into.padding = this.padding;
		into.marker = this.marker;
	}

	/** Returns to a saved state with more bytes available, clearing a `"starved"` status. */
	restore(from: ReaderSnapshot): void {
		this.position = from.position;
		this.buffer = from.buffer;
		this.count = from.count;
		this.padding = from.padding;
		this.marker = from.marker;
		this.status = "ok";
	}

	/** Why the data ran out: the arrived bytes, the end of the file or an early marker. */
	#overrunStatus(): ReadStatus {
		if (this.marker < 0 && !this.final) return "starved";
		return this.marker < 0 || this.marker === 0xd9 ? "truncated" : "marker";
	}

	/** Moves `position` to the next marker, skipping data and fill bytes; leaves `marker` -1 when none has arrived. */
	#seekMarker(): void {
		let bytes = this.bytes;
		let position = this.position;
		while (position + 1 < this.limit) {
			let next = bytes[position + 1] ?? 0;
			if (bytes[position] === 0xff && next !== 0 && next !== 0xff) {
				this.position = position;
				this.marker = next;
				return;
			}
			position += 1;
		}
		this.position = this.final ? this.limit : position;
	}
}
