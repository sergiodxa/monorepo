/**
 * Expands the compressed color numbers of one image. A repeated run is always a piece of what was
 * already written followed by one more pixel, so the table keeps where each run is in the output
 * and copies it from there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
/** The most runs the format can number. */
const TABLE_SIZE = 4096;

/** The state of one image, so its data can come in parts. */
export class LZWDecoder {
	/** How many pixels are written. */
	position = 0;
	/** Whether the data ended or every pixel is written, after which the rest is ignored. */
	isDone = false;
	/** Whether a code named a run that does not exist. */
	isBroken = false;
	#output: Uint8Array;
	#starts = new Uint32Array(TABLE_SIZE);
	#lengths = new Uint16Array(TABLE_SIZE);
	#clear: number;
	#next: number;
	#size: number;
	#previousStart = 0;
	#previousLength = 0;
	#bits = 0;
	#bitCount = 0;

	/**
	 * @param codeSize - Bits of a color number
	 * @param output - A byte for each pixel, which the color numbers are written to
	 */
	constructor(codeSize: number, output: Uint8Array) {
		this.#output = output;
		this.#clear = 1 << codeSize;
		this.#next = this.#clear + 2;
		this.#size = codeSize + 1;
	}

	/** Expands the first `count` bytes of `data`, which follow those of the previous call. */
	push(data: Uint8Array, count: number): void {
		if (this.isDone || this.isBroken) return;
		let output = this.#output;
		let total = output.length;
		let starts = this.#starts;
		let lengths = this.#lengths;
		let clear = this.#clear;
		let next = this.#next;
		let size = this.#size;
		let position = this.position;
		let previousStart = this.#previousStart;
		let previousLength = this.#previousLength;
		let bits = this.#bits;
		let bitCount = this.#bitCount;
		let at = 0;
		while (position < total) {
			while (bitCount < size && at < count) {
				bits |= data[at++]! << bitCount;
				bitCount += 8;
			}
			if (bitCount < size) break;
			let code = bits & ((1 << size) - 1);
			bits >>>= size;
			bitCount -= size;
			if (code === clear) {
				next = clear + 2;
				size = 32 - Math.clz32(clear);
				previousLength = 0;
				continue;
			}
			if (code === clear + 1) {
				this.isDone = true;
				break;
			}
			if (previousLength > 0 && next < TABLE_SIZE) {
				starts[next] = previousStart;
				lengths[next] = previousLength + 1;
				next++;
				if (next === 1 << size && size < 12) size++;
			}
			previousStart = position;
			if (code < clear) {
				output[position++] = code;
				previousLength = 1;
				continue;
			}
			if (code >= next) {
				this.isBroken = true;
				break;
			}
			let from = starts[code]!;
			previousLength = lengths[code]!;
			let end = Math.min(position + previousLength, total);
			while (position < end) output[position++] = output[from++]!;
		}
		if (position === total) this.isDone = true;
		this.#next = next;
		this.#size = size;
		this.position = position;
		this.#previousStart = previousStart;
		this.#previousLength = previousLength;
		this.#bits = bits;
		this.#bitCount = bitCount;
	}
}
