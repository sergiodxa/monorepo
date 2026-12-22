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
	/** Chunks by index, row-major across the grid's chunk columns; unallocated chunks are empty. */
	#chunks: Array<Uint8Array | undefined>;
	#chunksAcross: number;
	#allocated = 0;
	/** Allocated chunk indexes in their keys' text order, rebuilt after a chunk is allocated. */
	#ordered: number[] | null = null;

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
		this.#chunksAcross = Math.ceil(width / chunkSize);
		this.#chunks = Array.from({ length: this.#chunksAcross * Math.ceil(height / chunkSize) });
	}

	/** Whether `point` names a tile of this grid. */
	inBounds(point: Point): boolean {
		return point.x >= 0 && point.y >= 0 && point.x < this.width && point.y < this.height;
	}

	/** The tile's value, the fill value for an unallocated chunk or a point off the grid. */
	get(point: Point): number {
		let { x, y } = point;
		if (x < 0 || y < 0 || x >= this.width || y >= this.height) return this.fill;
		let size = this.chunkSize;
		let cx = Math.floor(x / size);
		let cy = Math.floor(y / size);
		let chunk = this.#chunks[cy * this.#chunksAcross + cx];
		if (chunk === undefined) return this.fill;
		return chunk[(y - cy * size) * size + (x - cx * size)] ?? this.fill;
	}

	/** Sets a tile, allocating its chunk on the first non-fill write; off-grid writes are ignored. */
	set(point: Point, value: number) {
		let { x, y } = point;
		if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
		let size = this.chunkSize;
		let cx = Math.floor(x / size);
		let cy = Math.floor(y / size);
		let index = cy * this.#chunksAcross + cx;
		let chunk = this.#chunks[index];
		if (chunk === undefined) {
			if (value === this.fill) return;
			chunk = this.#allocate(index);
		}
		chunk[(y - cy * size) * size + (x - cx * size)] = value;
	}

	/** The allocated chunks, for counting memory in tests and diagnostics. */
	get allocatedChunks(): number {
		return this.#allocated;
	}

	/**
	 * Every tile in an allocated chunk whose value differs from the fill, chunk by chunk in key
	 * order, so a pass over a sparse layer costs what it holds rather than the map's area.
	 *
	 * @yields Each such tile with its value.
	 */
	*nonFill(): Generator<{ point: Point; value: number }> {
		for (let index of this.#inKeyOrder()) {
			let chunk = this.#chunks[index];
			if (chunk === undefined) continue;
			let cx = index % this.#chunksAcross;
			let cy = Math.floor(index / this.#chunksAcross);
			for (let offset = 0; offset < chunk.length; offset++) {
				let value = chunk[offset] ?? this.fill;
				if (value === this.fill) continue;
				let x = cx * this.chunkSize + (offset % this.chunkSize);
				let y = cy * this.chunkSize + Math.floor(offset / this.chunkSize);
				if (x < this.width && y < this.height) yield { point: { x, y }, value };
			}
		}
	}

	/**
	 * Calls `visit` with every non-fill tile, chunk by chunk in key order, allocating nothing per
	 * tile, for whole-map passes where `nonFill`'s per-tile objects would dominate the cost.
	 */
	eachNonFill(visit: (x: number, y: number, value: number) => void) {
		let size = this.chunkSize;
		for (let index of this.#inKeyOrder()) {
			let chunk = this.#chunks[index];
			if (chunk === undefined) continue;
			let left = (index % this.#chunksAcross) * size;
			let top = Math.floor(index / this.#chunksAcross) * size;
			let rows = Math.min(size, this.height - top);
			let columns = Math.min(size, this.width - left);
			for (let row = 0; row < rows; row++) {
				for (let column = 0; column < columns; column++) {
					let value = chunk[row * size + column] ?? this.fill;
					if (value !== this.fill) visit(left + column, top + row, value);
				}
			}
		}
	}

	/** The layer as plain JSON, chunks in a stable key order. */
	toJSON(): LayerData {
		let chunks: Record<string, string> = {};
		for (let index of this.#inKeyOrder()) {
			let chunk = this.#chunks[index];
			if (chunk !== undefined) chunks[this.#key(index)] = encodeBase64(chunk);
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
			let [cx = 0, cy = 0] = key.split(":").map(Number);
			let index = cy * layer.#chunksAcross + cx;
			if (cx < 0 || cx >= layer.#chunksAcross || index < 0 || index >= layer.#chunks.length)
				continue;
			if (layer.#chunks[index] === undefined) layer.#allocated++;
			layer.#chunks[index] = decodeBase64(encoded);
		}
		return layer;
	}

	/** A fill-valued chunk at `index`, counted and placed in key order. */
	#allocate(index: number): Uint8Array {
		let chunk = new Uint8Array(this.chunkSize * this.chunkSize).fill(this.fill);
		this.#chunks[index] = chunk;
		this.#allocated++;
		this.#ordered = null;
		return chunk;
	}

	/** The chunk at `index` named as its saved key, column then row. */
	#key(index: number): string {
		return `${index % this.#chunksAcross}:${Math.floor(index / this.#chunksAcross)}`;
	}

	/**
	 * Allocated chunk indexes sorted by their keys as text, the order saves and walks have
	 * always used, so a layer serializes and iterates exactly as it did keyed by text.
	 */
	#inKeyOrder(): number[] {
		if (this.#ordered !== null) return this.#ordered;
		let indexes: number[] = [];
		for (let index = 0; index < this.#chunks.length; index++) {
			if (this.#chunks[index] !== undefined) indexes.push(index);
		}
		let keys = new Map(indexes.map((index) => [index, this.#key(index)]));
		indexes.sort((a, b) => compareText(keys.get(a) ?? "", keys.get(b) ?? ""));
		this.#ordered = indexes;
		return indexes;
	}
}

/** Orders two strings by their code units, the order `Array.prototype.sort` gives text. */
function compareText(left: string, right: string): number {
	if (left < right) return -1;
	if (left > right) return 1;
	return 0;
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
