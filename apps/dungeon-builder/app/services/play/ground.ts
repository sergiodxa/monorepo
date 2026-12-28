/**
 * The floor and the rock of the whole dungeon as one image, with the light on it. The blocks are drawn once
 * and only where a tile changes; the light is worked out again for the part on the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "~/app/services/game/types";
import type { Art } from "~/resources/art/types";

import { TILE_HEIGHT, TILE_WIDTH } from "~/resources/art/types";

import type { Region } from "./camera";
import type { LightField } from "./light";
import type { RockHeight } from "./walls";

import { toFloor, toPixels } from "./iso";
import { SAMPLES } from "./light";
import { isDug, rockHeight } from "./walls";

/** Art pixels over the first tile, where the tallest wall fits. */
const HEADROOM = 128;

/** Art pixels under the last tile, where the pictures of the blocks end. */
const FOOTROOM = 32;

/** How bright each surface is drawn, in hundredths, so a dug tile is never taken for the top of a wall. */
const SHARES = { floor: 122, side: 100, top: 62 } as const;

/** The brightest a pixel gets, against how it was drawn. */
const BRIGHTEST = 1.5;

/** A canvas of its own, away from the page. */
export function createCanvas(width: number, height: number, isRead = false) {
	let canvas = document.createElement("canvas");
	Object.assign(canvas, { width, height });
	let context = canvas.getContext("2d", { willReadFrequently: isRead })!;
	context.imageSmoothingEnabled = false;
	return { canvas, context };
}

/** The ground of a dungeon. Its places are art pixels from the corner of the first tile. */
export class Ground {
	/** The ground with its light, ready to be drawn at `left, top`. */
	readonly image: HTMLCanvasElement;
	readonly left: number;
	readonly top: number;
	/** How each block stands, by the index of its tile; null on a dug one. */
	readonly heights: (RockHeight | null)[];
	readonly #width: number;
	readonly #height: number;
	readonly #plain: CanvasRenderingContext2D;
	readonly #lit: CanvasRenderingContext2D;
	readonly #pixels: Uint8ClampedArray;
	/** Which sample of the light falls on each pixel, or -1 outside the floor. */
	readonly #samples: Int32Array;
	/** The share of its brightness each pixel keeps, one of `SHARES`. */
	readonly #shares: Uint8Array;
	readonly #rise: Record<RockHeight, number>;
	#buffer: ImageData | null = null;
	#isPainted = false;

	constructor(
		readonly world: World,
		readonly art: Art,
	) {
		let { height, width } = world;
		this.left = toPixels({ x: 0, y: height }).x;
		this.top = -HEADROOM;
		this.#width = ((width + height) * TILE_WIDTH) / 2;
		this.#height = ((width + height) * TILE_HEIGHT) / 2 + HEADROOM + FOOTROOM;
		this.#plain = createCanvas(this.#width, this.#height, true).context;
		this.#lit = createCanvas(this.#width, this.#height).context;
		this.image = this.#lit.canvas;
		this.#pixels = new Uint8ClampedArray(this.#width * this.#height * 4);
		this.#samples = new Int32Array(this.#width * this.#height).fill(-1);
		this.#shares = new Uint8Array(this.#width * this.#height).fill(SHARES.floor);
		this.heights = Array.from({ length: width * height }, () => null);
		let riseOf = (rock: RockHeight) => Math.max(0, art.rock(0, 0, rock).anchorY - TILE_HEIGHT / 2);
		this.#rise = { tall: riseOf("tall"), low: riseOf("low"), buried: riseOf("buried") };
	}

	/** Art pixels a block rises over the floor. */
	riseOf(height: RockHeight): number {
		return this.#rise[height];
	}

	/** Draws again the blocks that changed, and answers whether there were any. */
	update(isCut: boolean): boolean {
		let { world } = this;
		let reach = Math.round(this.#rise.tall / TILE_HEIGHT);
		let changed: Region | null = null;
		for (let y = 0; y < world.height; y += 1) {
			for (let x = 0; x < world.width; x += 1) {
				let index = y * world.width + x;
				let height = isDug(world, x, y) ? null : rockHeight(world, x, y, { reach, isCut });
				if (this.heights[index] === height && this.#isPainted) continue;
				this.heights[index] = height;
				changed = join(changed, this.#boxOf(x, y));
			}
		}
		this.#isPainted = true;
		if (changed === null) return false;
		this.#paint({
			left: Math.max(0, changed.left),
			top: Math.max(0, changed.top),
			right: Math.min(this.#width, changed.right),
			bottom: Math.min(this.#height, changed.bottom),
		});
		return true;
	}

	/** Puts the light on a part of the ground. */
	light(field: LightField, region: Region): void {
		let left = Math.max(0, region.left - this.left);
		let top = Math.max(0, region.top - this.top);
		let width = Math.min(this.#width, region.right - this.left) - left;
		let height = Math.min(this.#height, region.bottom - this.top) - top;
		if (width <= 0 || height <= 0) return;
		if (this.#buffer?.width !== width || this.#buffer.height !== height) {
			this.#buffer = new ImageData(width, height);
		}
		let { data } = this.#buffer;
		let pixels = this.#pixels;
		let samples = this.#samples;
		let [even, odd] = field.fields;
		let to = 0;
		for (let y = top; y < top + height; y += 1) {
			let at = y * this.#width + left;
			for (let x = 0; x < width; x += 1, at += 1, to += 4) {
				let sample = samples[at]!;
				let from = at * 4;
				if (sample < 0) {
					data[to + 3] = 0;
					continue;
				}
				let light = ((at + y) & 1) === 0 ? even : odd;
				data[to] = pixels[from]! * Math.min(BRIGHTEST, light[sample]!);
				data[to + 1] = pixels[from + 1]! * Math.min(BRIGHTEST, light[sample + 1]!);
				data[to + 2] = pixels[from + 2]! * Math.min(BRIGHTEST, light[sample + 2]!);
				data[to + 3] = pixels[from + 3]!;
			}
		}
		this.#lit.putImageData(this.#buffer, left, top);
	}

	/** The pixels a tile and the tallest block on it can cover, inside the image. */
	#boxOf(x: number, y: number): Region {
		let center = toPixels({ x: x + 0.5, y: y + 0.5 });
		let left = center.x - this.left - TILE_WIDTH / 2;
		let top = center.y - this.top;
		return {
			left: left - 8,
			top: top - TILE_HEIGHT / 2 - this.#rise.tall - 8,
			right: left + TILE_WIDTH + 8,
			bottom: top + TILE_HEIGHT / 2 + FOOTROOM / 2,
		};
	}

	/** Draws the blocks inside a part of the image, and notes the light each pixel takes. */
	#paint(region: Region): void {
		let { bottom, left, right, top } = region;
		let context = this.#plain;
		context.save();
		context.beginPath();
		context.rect(left, top, right - left, bottom - top);
		context.clip();
		context.clearRect(left, top, right - left, bottom - top);
		this.#noteFloor(region);
		let { height, width } = this.world;
		for (let sum = 0; sum < width + height - 1; sum += 1) {
			for (let x = Math.max(0, sum - height + 1); x <= Math.min(sum, width - 1); x += 1) {
				let y = sum - x;
				let box = this.#boxOf(x, y);
				if (box.right <= left || box.left >= right || box.bottom <= top || box.top >= bottom) {
					continue;
				}
				let rock = this.heights[y * width + x] ?? null;
				let picture = rock === null ? this.art.floor(x, y) : this.art.rock(x, y, rock);
				let center = toPixels({ x: x + 0.5, y: y + 0.5 });
				context.drawImage(
					picture.image,
					picture.x,
					picture.y,
					picture.width,
					picture.height,
					Math.round(center.x - this.left - picture.anchorX),
					Math.round(center.y - this.top - picture.anchorY),
					picture.width,
					picture.height,
				);
				if (rock !== null && rock !== "buried") this.#noteBlock(x, y, rock, region);
			}
		}
		context.restore();
		if (right <= left || bottom <= top) return;
		let { data } = context.getImageData(left, top, right - left, bottom - top);
		let from = 0;
		for (let y = top; y < bottom; y += 1) {
			for (let at = y * this.#width + left; at < y * this.#width + right; at += 1, from += 4) {
				let share = this.#shares[at]! / 100;
				let to = at * 4;
				this.#pixels[to] = data[from]! * share;
				this.#pixels[to + 1] = data[from + 1]! * share;
				this.#pixels[to + 2] = data[from + 2]! * share;
				this.#pixels[to + 3] = data[from + 3]!;
			}
		}
	}

	/** Every pixel takes the light of the floor under it. */
	#noteFloor({ bottom, left, right, top }: Region): void {
		for (let y = top; y < bottom; y += 1) {
			for (let x = left; x < right; x += 1) {
				let place = toFloor({ x: x + this.left + 0.5, y: y + this.top + 0.5 });
				this.#samples[y * this.#width + x] = this.#sampleAt(place.x, place.y);
				this.#shares[y * this.#width + x] = SHARES.floor;
			}
		}
	}

	/** The top of a block takes its own light, and each side that of the floor at its foot. */
	#noteBlock(column: number, row: number, rock: RockHeight, region: Region): void {
		let rise = this.#rise[rock];
		let center = toPixels({ x: column + 0.5, y: row + 0.5 });
		let [middle, ground] = [center.x - this.left, center.y - this.top];
		let half = TILE_WIDTH / 2;
		for (let across = -half; across < half; across += 1) {
			let x = middle + across;
			if (x < region.left || x >= region.right) continue;
			let slope = (half - Math.abs(across + 0.5)) / 2;
			let along = Math.abs(across + 0.5) / half;
			let foot =
				across < 0
					? this.#sampleAt(column + 1 - along, row + 1.04)
					: this.#sampleAt(column + 1.04, row + 1 - along);
			let from = Math.max(region.top, Math.round(ground - rise - slope));
			let edge = Math.round(ground - rise + slope);
			let to = Math.min(region.bottom, Math.round(ground + slope));
			for (let y = from; y < to; y += 1) {
				let sample = foot;
				if (y < edge) {
					let place = toFloor({ x: x + this.left + 0.5, y: y + rise + this.top + 0.5 });
					sample = this.#sampleAt(place.x, place.y);
				}
				this.#samples[y * this.#width + x] = sample;
				this.#shares[y * this.#width + x] = y < edge ? SHARES.top : SHARES.side;
			}
		}
	}

	#sampleAt(x: number, y: number): number {
		let { height, width } = this.world;
		if (x < -0.05 || y < -0.05 || x > width + 0.05 || y > height + 0.05) return -1;
		let column = Math.max(0, Math.min(width * SAMPLES - 1, Math.floor(x * SAMPLES)));
		let row = Math.max(0, Math.min(height * SAMPLES - 1, Math.floor(y * SAMPLES)));
		return (row * width * SAMPLES + column) * 3;
	}
}

/** The smallest region around two. */
function join(one: Region | null, other: Region): Region {
	if (one === null) return other;
	return {
		left: Math.min(one.left, other.left),
		top: Math.min(one.top, other.top),
		right: Math.max(one.right, other.right),
		bottom: Math.max(one.bottom, other.bottom),
	};
}
