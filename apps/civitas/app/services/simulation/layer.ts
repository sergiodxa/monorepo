/**
 * A sparse tile layer: one byte per tile, stored in fixed-size chunks that are allocated only
 * when a tile in them differs from the layer's fill value. A country-sized map then costs memory
 * only where something was drawn, and a layer serializes to a small JSON value.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./geometry";

/** The JSON form of a layer: its shape, fill value and each allocated chunk as base64. */
export interface LayerData {
	width: number;
	height: number;
	chunkSize: number;
	fill: number;
	chunks: Record<string, string>;
}

/**
 * A width-by-height grid of byte values. Reads outside the grid answer `outside`, so
 * neighbour walks at the map's edge need no special case.
 */
export class TileLayer {
	readonly width: number;
	readonly height: number;
	readonly chunkSize: number;
	readonly fill: number;
	#chunks = new Map<string, Uint8Array>();

	/**
	 * @param width Tiles across.
	 * @param height Tiles down.
	 * @param fill The value every tile holds until it is set; also what `get` answers outside.
	 * @param chunkSize Tiles along each side of a chunk.
	 */
	constructor(width: number, height: number, fill = 0, chunkSize = 32) {
		this.width = width;
		this.height = height;
		this.fill = fill;
		this.chunkSize = chunkSize;
	}

	/** Whether `point` names a tile of this grid. */
	inBounds(point: Point): boolean {
		return point.x >= 0 && point.y >= 0 && point.x < this.width && point.y < this.height;
	}

	/** The tile's value, the fill value for an unallocated chunk or a point off the grid. */
	get(point: Point): number {
		if (!this.inBounds(point)) return this.fill;
		let chunk = this.#chunks.get(this.#chunkKey(point));
		if (chunk === undefined) return this.fill;
		return chunk[this.#offset(point)] ?? this.fill;
	}

	/** Sets a tile, allocating its chunk on the first non-fill write; off-grid writes are ignored. */
	set(point: Point, value: number) {
		if (!this.inBounds(point)) return;
		let key = this.#chunkKey(point);
		let chunk = this.#chunks.get(key);
		if (chunk === undefined) {
			if (value === this.fill) return;
			chunk = new Uint8Array(this.chunkSize * this.chunkSize).fill(this.fill);
			this.#chunks.set(key, chunk);
		}
		chunk[this.#offset(point)] = value;
	}

	/** The allocated chunks, for counting memory in tests and diagnostics. */
	get allocatedChunks(): number {
		return this.#chunks.size;
	}

	/**
	 * Every tile in an allocated chunk whose value differs from the fill, chunk by chunk in key
	 * order, so a pass over a sparse layer costs what it holds rather than the map's area.
	 *
	 * @yields Each such tile with its value.
	 */
	*nonFill(): Generator<{ point: Point; value: number }> {
		for (let key of [...this.#chunks.keys()].sort()) {
			let chunk = this.#chunks.get(key);
			if (chunk === undefined) continue;
			let [cx = 0, cy = 0] = key.split(":").map(Number);
			for (let offset = 0; offset < chunk.length; offset++) {
				let value = chunk[offset] ?? this.fill;
				if (value === this.fill) continue;
				let x = cx * this.chunkSize + (offset % this.chunkSize);
				let y = cy * this.chunkSize + Math.floor(offset / this.chunkSize);
				if (x < this.width && y < this.height) yield { point: { x, y }, value };
			}
		}
	}

	/** The layer as plain JSON, chunks in a stable key order. */
	toJSON(): LayerData {
		let chunks: Record<string, string> = {};
		for (let key of [...this.#chunks.keys()].sort()) {
			let chunk = this.#chunks.get(key);
			if (chunk !== undefined) chunks[key] = encodeBase64(chunk);
		}
		return {
			width: this.width,
			height: this.height,
			chunkSize: this.chunkSize,
			fill: this.fill,
			chunks,
		};
	}

	/** Rebuilds a layer from its JSON form. */
	static fromJSON(data: LayerData): TileLayer {
		let layer = new TileLayer(data.width, data.height, data.fill, data.chunkSize);
		for (let [key, encoded] of Object.entries(data.chunks)) {
			layer.#chunks.set(key, decodeBase64(encoded));
		}
		return layer;
	}

	#chunkKey(point: Point): string {
		return `${Math.floor(point.x / this.chunkSize)}:${Math.floor(point.y / this.chunkSize)}`;
	}

	#offset(point: Point): number {
		return (point.y % this.chunkSize) * this.chunkSize + (point.x % this.chunkSize);
	}
}

/** Bytes to base64, through `btoa`, which every runtime the engine targets provides. */
function encodeBase64(bytes: Uint8Array): string {
	let binary = "";
	for (let byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

/** Base64 back to bytes. */
function decodeBase64(text: string): Uint8Array {
	let binary = atob(text);
	let bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
	return bytes;
}
