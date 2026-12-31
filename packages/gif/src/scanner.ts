/**
 * Walks the blocks of a GIF up to each of its images, keeping what they say on the way: the size,
 * the color tables, the time and transparency of a frame, and how many times it plays. It takes
 * one block at a time, so a file is read as it arrives and no block is read twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { ImageError } from "@sdxc/image";

import { FORMAT } from "./format.js";
import { sniff } from "./sniff.js";

/** The bytes before the global color table: the signature and the logical screen. */
const SCREEN_BYTES = 13;

/** The bytes of an image descriptor, its separator included. */
const DESCRIPTOR_BYTES = 10;

/** The applications whose extension says how many times to repeat. */
const REPEATERS = ["NETSCAPE2.0", "ANIMEXTS1.0"];

/** Bytes to read from: those that arrived, and where the unread ones start. */
export interface Unread {
	bytes: Uint8Array;
	offset: number;
}

/** What happens to a frame's place before the next one is drawn. */
export type Disposal = "keep" | "clear" | "restore";

/** The disposals by the number a file stores; browsers read any other as `"keep"`. */
const DISPOSALS: ReadonlyArray<Disposal> = ["keep", "keep", "clear", "restore"];

/** An image of the file, with everything needed to draw its pixels. */
export interface FrameHeader {
	x: number;
	y: number;
	width: number;
	height: number;
	interlaced: boolean;
	/** RGB triplets. */
	palette: Uint8Array;
	/** The color number that shows what is under the frame, or -1. */
	transparent: number;
	/** Hundredths of a second, as stored. */
	delay: number;
	disposal: Disposal;
	/** Bits of a color number, which the compressed data starts from. */
	codeSize: number;
}

/** An error about a file that breaks the format. */
export function corrupt(message: string): ImageError {
	return new ImageError(FORMAT.format, "corrupt", message);
}

/** The bytes of the color table that the flags of a screen or an image announce. */
function tableBytes(flags: number): number {
	return flags & 0x80 ? 3 << ((flags & 7) + 1) : 0;
}

/**
 * The state between blocks. `next` moves `input.offset` past every block it reads, and answers
 * `"more"` when the next one is not whole yet: add bytes and call it again.
 */
export class Scanner {
	/** The size of the whole image, known from the first frame on. */
	width = 0;
	height = 0;
	/** How many times it plays, once the block that says so was read. */
	plays = 1;
	#started = false;
	#palette: Uint8Array | undefined;
	#block: "none" | "skip" | "repeat" = "none";
	#delay = 0;
	#transparent = -1;
	#disposal: Disposal = "keep";

	/** The next image, whose compressed data then starts at `input.offset`. */
	next(input: Unread): FrameHeader | ImageError | "more" | "end" {
		while (true) {
			let step = this.#started ? this.#step(input) : this.#screen(input);
			if (step !== undefined) return step;
		}
	}

	/** Reads the signature, the size and the global color table. */
	#screen(input: Unread): ImageError | "more" | undefined {
		let { bytes, offset } = input;
		if (bytes.length - offset < SCREEN_BYTES) return "more";
		if (!sniff(bytes.subarray(offset)))
			return new ImageError(FORMAT.format, "format", "The bytes do not start with a GIF signature");
		let table = tableBytes(bytes[offset + 10]!);
		let end = offset + SCREEN_BYTES + table;
		if (bytes.length < end) return "more";
		this.width = bytes[offset + 6]! | (bytes[offset + 7]! << 8);
		this.height = bytes[offset + 8]! | (bytes[offset + 9]! << 8);
		if (table > 0) this.#palette = bytes.slice(end - table, end);
		this.#started = true;
		input.offset = end;
		return undefined;
	}

	/** Reads one block, or one piece of an extension. */
	#step(input: Unread): FrameHeader | ImageError | "more" | "end" | undefined {
		let { bytes, offset } = input;
		let left = bytes.length - offset;
		if (left < 1) return "more";
		if (this.#block !== "none") return this.#piece(input);
		let kind = bytes[offset];
		if (kind === 0x3b) return "end";
		if (kind === 0x2c) return this.#image(input);
		if (kind === 0x00) {
			input.offset += 1;
			return undefined;
		}
		if (kind !== 0x21) return corrupt(`There is no block of type 0x${kind!.toString(16)}`);
		if (left < 3 || left < 3 + bytes[offset + 2]!) return "more";
		let length = bytes[offset + 2]!;
		let label = bytes[offset + 1];
		this.#block = "skip";
		if (label === 0xf9 && length >= 4) this.#control(bytes, offset + 3);
		if (label === 0xff) {
			let name = String.fromCharCode(...bytes.subarray(offset + 3, offset + 3 + length));
			if (REPEATERS.includes(name)) this.#block = "repeat";
		}
		input.offset += length === 0 ? 2 : 3 + length;
		return undefined;
	}

	/** Reads a piece of the current extension; an empty one ends it. */
	#piece(input: Unread): "more" | undefined {
		let { bytes, offset } = input;
		let length = bytes[offset]!;
		if (bytes.length - offset < 1 + length) return "more";
		input.offset += 1 + length;
		if (length === 0) this.#block = "none";
		else if (this.#block === "repeat" && length >= 3 && bytes[offset + 1] === 1) {
			let repeats = bytes[offset + 2]! | (bytes[offset + 3]! << 8);
			this.plays = repeats === 0 ? Infinity : repeats + 1;
		}
		return undefined;
	}

	/** Keeps the time, transparency and disposal of the frame that follows. */
	#control(bytes: Uint8Array, offset: number): void {
		let flags = bytes[offset]!;
		this.#disposal = DISPOSALS[(flags >> 2) & 7] ?? "keep";
		this.#delay = bytes[offset + 1]! | (bytes[offset + 2]! << 8);
		this.#transparent = flags & 1 ? bytes[offset + 3]! : -1;
	}

	/** Reads an image descriptor with its color table and the size of its codes. */
	#image(input: Unread): FrameHeader | ImageError | "more" {
		let { bytes, offset } = input;
		if (bytes.length - offset < DESCRIPTOR_BYTES) return "more";
		let flags = bytes[offset + 9]!;
		let table = tableBytes(flags);
		let end = offset + DESCRIPTOR_BYTES + table;
		if (bytes.length < end + 1) return "more";
		let palette = table > 0 ? bytes.slice(end - table, end) : this.#palette;
		let codeSize = bytes[end]!;
		let [x, y, width, height] = [1, 3, 5, 7].map(
			(at) => bytes[offset + at]! | (bytes[offset + at + 1]! << 8),
		) as [number, number, number, number];
		if (width === 0 || height === 0) return corrupt("An image has no pixels");
		if (palette === undefined) return corrupt("An image has no color table");
		if (codeSize < 1 || codeSize > 8) return corrupt(`Codes cannot start at ${codeSize} bits`);
		if (this.width === 0) this.width = x + width;
		if (this.height === 0) this.height = y + height;
		let frame: FrameHeader = {
			x,
			y,
			width,
			height,
			interlaced: (flags & 0x40) !== 0,
			palette,
			transparent: this.#transparent,
			delay: this.#delay,
			disposal: this.#disposal,
			codeSize,
		};
		this.#delay = 0;
		this.#transparent = -1;
		this.#disposal = "keep";
		input.offset = end + 1;
		return frame;
	}

	/** Whether the image `frame` begins with has transparent pixels, as far as its header says. */
	hasAlpha({ height, transparent, width, x, y }: FrameHeader): boolean {
		let isCovered = x === 0 && y === 0 && width >= this.width && height >= this.height;
		return transparent >= 0 || !isCovered;
	}
}
