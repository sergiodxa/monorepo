/**
 * Compresses the color numbers of one image. Runs that repeat take one code, found in a table that
 * starts over when the format has no numbers left for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** The most runs the format can number. */
const TABLE_SIZE = 4096;

/** Places of the table, four for each run so most are found at the first try. */
const SLOTS = 1 << 14;

/** The longest piece the format stores data in. */
const PIECE = 255;

/** The state of one image, so its pixels can come in parts. */
export class LZWEncoder {
	#keys = new Int32Array(SLOTS).fill(-1);
	#codes = new Uint16Array(SLOTS);
	#output = new Uint8Array(1 << 12);
	#length = 0;
	#codeSize: number;
	#clear: number;
	#next: number;
	#size: number;
	#run = -1;
	#bits = 0;
	#bitCount = 0;

	/** @param codeSize - Bits of a color number, 2 at least */
	constructor(codeSize: number) {
		this.#codeSize = codeSize;
		this.#clear = 1 << codeSize;
		this.#next = this.#clear + 2;
		this.#size = codeSize + 1;
		this.#write(this.#clear);
	}

	/** Compresses the pixels from `start` to `end`, which follow those of the previous call. */
	push(indexes: Uint8Array, start: number, end: number): void {
		let keys = this.#keys;
		let codes = this.#codes;
		let run = this.#run;
		let at = start;
		if (run < 0 && at < end) run = indexes[at++]!;
		while (at < end) {
			let index = indexes[at++]!;
			let key = (run << 8) | index;
			let slot = Math.imul(key, 0x9e3779b1) >>> 18;
			while (keys[slot] !== key && keys[slot] !== -1) slot = (slot + 1) & (SLOTS - 1);
			if (keys[slot] === key) {
				run = codes[slot]!;
				continue;
			}
			this.#write(run);
			run = index;
			if (this.#next === TABLE_SIZE) {
				this.#write(this.#clear);
				keys.fill(-1);
				this.#next = this.#clear + 2;
				this.#size = this.#codeSize + 1;
				continue;
			}
			keys[slot] = key;
			codes[slot] = this.#next;
			this.#grow();
		}
		this.#run = run;
	}

	/** The compressed image as the file stores it: the size of a color number, then the pieces. */
	finish(): Uint8Array {
		this.#write(this.#run);
		if (this.#next < TABLE_SIZE) this.#grow();
		this.#write(this.#clear + 1);
		if (this.#bitCount > 0) this.#byte(this.#bits & 0xff);
		let pieces = Math.ceil(this.#length / PIECE);
		let stored = new Uint8Array(2 + pieces + this.#length);
		stored[0] = this.#codeSize;
		let target = 1;
		for (let from = 0; from < this.#length; from += PIECE) {
			let piece = this.#output.subarray(from, Math.min(from + PIECE, this.#length));
			stored[target] = piece.length;
			stored.set(piece, target + 1);
			target += 1 + piece.length;
		}
		return stored;
	}

	/** Counts a new run, after which codes may need one more bit. */
	#grow(): void {
		if (this.#next === 1 << this.#size) this.#size++;
		this.#next++;
	}

	/** Adds a code to the bits. */
	#write(code: number): void {
		this.#bits |= code << this.#bitCount;
		this.#bitCount += this.#size;
		while (this.#bitCount >= 8) {
			this.#byte(this.#bits & 0xff);
			this.#bits >>>= 8;
			this.#bitCount -= 8;
		}
	}

	/** Adds a byte, in twice the room when it runs out. */
	#byte(value: number): void {
		if (this.#length === this.#output.length) {
			let larger = new Uint8Array(this.#length * 2);
			larger.set(this.#output);
			this.#output = larger;
		}
		this.#output[this.#length++] = value;
	}
}
