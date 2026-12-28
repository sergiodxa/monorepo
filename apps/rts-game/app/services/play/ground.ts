/**
 * Draws the ground in squares of a few tiles, each painted once and kept. A square shows a coarse
 * drawing at once and gets its fine one over the next frames, so moving over the map never stops.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "~/app/services/engine/world";
import type { Land, Plot } from "~/resources/art/terrain";

import { TILE } from "~/resources/art/draw";
import { paintPlot } from "~/resources/art/terrain";

import type { Camera } from "./camera";

import { canvasOf } from "./sprites";

/** The tiles on the side of a square. */
const SIDE = 8;

/** The pixels of a drawing for each pixel of the page: the one shown at once, and the one kept. */
const COARSE = 0.25;
const FINE = 2;

/** The share of the time since the last frame that goes to painting, and its least and most milliseconds. */
const BUDGET = { share: 0.3, least: 5, most: 40 } as const;

/** A pixel of the page more on each side of a square, so no line shows between two. */
const SEAM = 1.5;

/** A square being painted. */
interface Square {
	canvas: HTMLCanvasElement;
	/** The rest of its painting, or null once it is done. */
	work: Generator<void> | null;
}

/** The ground of a match. */
export class Ground {
	#squares = new Map<number, Square>();
	#age = 0;
	#drawnAt = 0;
	#lands: Land[];
	#base: number;

	constructor(private readonly world: World) {
		let { map, terrains } = world.pack.data;
		this.#lands = Object.values(terrains).map(({ buildable, colors, isLiquid }) => {
			return { colors, isLiquid, isRocky: !buildable && !isLiquid };
		});
		this.#base = Object.keys(terrains).indexOf(map.base);
	}

	/** Draws what the camera shows, and paints a little more of what is still coarse. */
	draw(context: CanvasRenderingContext2D, camera: Camera, age: number): void {
		if (age !== this.#age) this.#squares.clear();
		this.#age = age;
		let { zoom } = camera;
		let now = performance.now();
		let { least, most, share } = BUDGET;
		let until = now + Math.max(least, Math.min(most, (now - this.#drawnAt) * share));
		this.#drawnAt = now;
		let count = Math.ceil(this.world.grid.width / SIDE);
		let size = { width: SIDE * TILE.width * zoom, height: SIDE * TILE.height * zoom };
		for (let row = 0; row < count; row++) {
			for (let column = 0; column < count; column++) {
				let top = camera.toPage(column * SIDE, row * SIDE);
				let isOut =
					top.x + size.width / 2 < 0 ||
					top.x - size.width / 2 > camera.width ||
					top.y + size.height < 0 ||
					top.y > camera.height;
				if (isOut) continue;
				let square = this.#squareAt(column, row);
				while (square.work !== null && performance.now() < until) {
					if (square.work.next().done === true) square.work = null;
				}
				context.drawImage(
					square.canvas,
					top.x - size.width / 2 - SEAM * zoom,
					top.y - SEAM * zoom,
					size.width + SEAM * 2 * zoom,
					size.height + SEAM * 2 * zoom,
				);
			}
		}
	}

	#squareAt(column: number, row: number): Square {
		let key = row * 1000 + column;
		let known = this.#squares.get(key);
		if (known !== undefined) return known;
		let square: Square = { canvas: canvasOf(1, 1).canvas, work: null };
		for (let _ of this.#painting(square, column, row, COARSE)) continue;
		square.work = this.#painting(square, column, row, FINE);
		this.#squares.set(key, square);
		return square;
	}

	/**
	 * Paints a square and then swaps its canvas for the new one.
	 * @yields Nothing, whenever it can be left for another frame.
	 */
	*#painting(square: Square, column: number, row: number, scale: number): Generator<void> {
		let { grid } = this.world;
		let base = this.#base;
		let plot: Plot = {
			left: column * SIDE,
			top: row * SIDE,
			side: SIDE,
			scale,
			seam: SEAM,
			lands: this.#lands,
			base,
			landAt: (x, y) => (grid.has(x, y) ? grid.terrain[y * grid.width + x]! : base),
		};
		let { canvas, context } = canvasOf(
			(SIDE * TILE.width + SEAM * 2) * scale,
			(SIDE * TILE.height + SEAM * 2) * scale,
		);
		let drawing = context.createImageData(canvas.width, canvas.height);
		yield* paintPlot(plot, drawing.data, canvas.width, canvas.height);
		context.putImageData(drawing, 0, 0);
		square.canvas = canvas;
	}
}
