/**
 * The PNG container: the eight-byte signature and the length–type–data–CRC chunks that follow
 * it. Writing and reading live together so both sides agree on the byte layout and on what
 * the CRC covers (the type and the data, never the length).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { ImageError } from "@sdxc/image";
import { failure, success } from "@sdxc/result";

import { crc32 } from "./crc.js";

/** The bytes every PNG file starts with. */
export const SIGNATURE = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);

/**
 * The most `IDAT` payload bytes one piece carries, so the CRC update and the work each piece
 * starts stay short when a whole file arrives as one buffer with a single large `IDAT`.
 */
export const MAX_DATA_PIECE = 1 << 18;

/** One chunk as read from a file, its CRC already verified. */
export interface Chunk {
	/** The four-letter name, e.g. `IHDR`. */
	type: string;
	/** A view into the file's bytes, valid while they are. */
	data: Uint8Array;
}

/**
 * Serializes one chunk: big-endian length, the four type bytes, the data, and the CRC-32 of
 * type and data.
 */
export function writeChunk(type: string, data: Uint8Array): Uint8Array {
	let chunk = new Uint8Array(12 + data.length);
	let view = new DataView(chunk.buffer);
	view.setUint32(0, data.length);
	for (let index = 0; index < 4; index++) chunk[4 + index] = type.charCodeAt(index);
	chunk.set(data, 8);
	view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
	return chunk;
}

/** What `ChunkReader.next` reads: a whole chunk, or the next piece of an `IDAT` payload. */
export type Piece =
	| { kind: "chunk"; type: string; data: Uint8Array }
	| { kind: "data"; data: Uint8Array }
	| { kind: "end" };

/** Pulls the next piece of input, `undefined` once it ends. */
export type Pull = () => Promise<Uint8Array | undefined>;

/**
 * Reads a file's chunks from input that arrives in pieces of any size. Every chunk but
 * `IDAT` is gathered whole with its CRC verified; `IDAT` payloads pass through as views of
 * the input as they arrive, so image data is never copied, and their CRC is verified when
 * the chunk ends. Reading stops at `IEND`; input that ends before it is `truncated`.
 */
export class ChunkReader {
	/** Input received and not yet consumed, first piece first. */
	private pieces: Uint8Array[] = [];
	/** Where the unconsumed bytes of `pieces[0]` start. */
	private offset = 0;
	/** How many unconsumed bytes `pieces` holds. */
	private available = 0;
	/** Whether the input has ended. */
	private ended = false;
	/** Whether the signature has been checked. */
	private started = false;
	/** The `IDAT` being streamed: its payload bytes still to come and its running CRC. */
	private data: { remaining: number; crc: number } | undefined;

	/** Reads from `pull` until the input ends or the reader is done with it. */
	constructor(private pull: Pull) {}

	/** Bytes already received and not yet read: zero means the next read waits for more input. */
	get buffered(): number {
		return this.available;
	}

	/**
	 * The next piece of the file, or why the file is invalid: `format` when it is not a PNG,
	 * `truncated` when it ends early, `corrupt` for a CRC that does not match.
	 */
	async next(): Promise<Result<Piece, ImageError>> {
		if (!this.started) {
			let signature = await this.take(SIGNATURE.length);
			for (let index = 0; index < signature.length; index++) {
				if (signature[index] !== SIGNATURE[index]) {
					return failure(
						new ImageError("png", "format", "The bytes do not start with a PNG signature"),
					);
				}
			}
			if (signature.length < SIGNATURE.length) {
				return failure(
					new ImageError("png", "truncated", "The file ends inside the PNG signature"),
				);
			}
			this.started = true;
		}
		if (this.data) return this.nextData(this.data);

		let head = await this.take(8);
		if (head.length < 8) return truncated();
		let length = readUint32(head, 0);
		let type = String.fromCharCode(
			head[4] as number,
			head[5] as number,
			head[6] as number,
			head[7] as number,
		);
		let crc = crc32(head.subarray(4, 8));
		if (type === "IDAT") {
			this.data = { remaining: length, crc };
			return this.nextData(this.data);
		}
		let body = await this.take(length + 4);
		if (body.length < length + 4) return truncated();
		let data = body.subarray(0, length);
		if (crc32(data, crc) !== readUint32(body, length)) return mismatch(type);
		if (type === "IEND") return success({ kind: "end" });
		return success({ kind: "chunk", type, data });
	}

	/** The next piece of the `IDAT` being streamed, checking its CRC after the last one. */
	private async nextData(data: {
		remaining: number;
		crc: number;
	}): Promise<Result<Piece, ImageError>> {
		if (data.remaining === 0) {
			this.data = undefined;
			let stored = await this.take(4);
			if (stored.length < 4) return truncated();
			if (data.crc !== readUint32(stored, 0)) return mismatch("IDAT");
			return this.next();
		}
		if (this.available === 0 && !(await this.fill(1))) return truncated();
		let first = this.pieces[0] as Uint8Array;
		let size = Math.min(data.remaining, first.length - this.offset, MAX_DATA_PIECE);
		let piece = first.subarray(this.offset, this.offset + size);
		this.consume(size);
		data.remaining -= size;
		data.crc = crc32(piece, data.crc);
		return success({ kind: "data", data: piece });
	}

	/** Pulls input until `count` bytes are available; false when it ends first. */
	private async fill(count: number): Promise<boolean> {
		while (this.available < count && !this.ended) {
			let piece = await this.pull();
			if (piece === undefined) this.ended = true;
			else if (piece.length > 0) {
				this.pieces.push(piece);
				this.available += piece.length;
			}
		}
		return this.available >= count;
	}

	/**
	 * The next `count` bytes, shorter only when the input ends first: a view of the input
	 * when they lie in one piece, a copy when they span several.
	 */
	private async take(wanted: number): Promise<Uint8Array> {
		await this.fill(wanted);
		let count = Math.min(wanted, this.available);
		let first = this.pieces[0];
		if (first && first.length - this.offset >= count) {
			let bytes = first.subarray(this.offset, this.offset + count);
			this.consume(count);
			return bytes;
		}
		let bytes = new Uint8Array(count);
		for (let filled = 0; filled < count;) {
			let piece = this.pieces[0] as Uint8Array;
			let size = Math.min(count - filled, piece.length - this.offset);
			bytes.set(piece.subarray(this.offset, this.offset + size), filled);
			filled += size;
			this.consume(size);
		}
		return bytes;
	}

	/** Drops `count` bytes from the front of the unconsumed input. */
	private consume(count: number): void {
		this.available -= count;
		this.offset += count;
		while (this.pieces.length > 0 && this.offset >= (this.pieces[0] as Uint8Array).length) {
			this.offset -= (this.pieces.shift() as Uint8Array).length;
		}
	}
}

/** A big-endian unsigned 32-bit integer at `offset`. */
function readUint32(bytes: Uint8Array, offset: number): number {
	return (
		(((bytes[offset] as number) << 24) |
			((bytes[offset + 1] as number) << 16) |
			((bytes[offset + 2] as number) << 8) |
			(bytes[offset + 3] as number)) >>>
		0
	);
}

/** The failure for input that ends before `IEND`. */
function truncated(): Result<never, ImageError> {
	return failure(new ImageError("png", "truncated", "The file ends before its IEND chunk"));
}

/** The failure for a chunk whose stored CRC differs from its data's. */
function mismatch(type: string): Result<never, ImageError> {
	return failure(
		new ImageError("png", "corrupt", `The ${type} chunk's CRC does not match its data`),
	);
}
