/**
 * What a side sees of the map, as a dark cloth over it. One pixel for each tile, stretched softly over the
 * ground, which also serves the small map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "~/app/services/engine/world";

import { NEVER, NOW, SIGHT } from "~/app/services/engine/extensions/sight";
import { TILE } from "~/resources/art/draw";

import type { Camera } from "./camera";

import { canvasOf } from "./sprites";

/** How dark a tile is that was never seen, and one that is out of sight now. */
const DARK = { never: 255, before: 118 } as const;

/** How much of the way to its new darkness a tile goes in each frame. */
const EASE = 0.18;

/** Half the width of its hem, in tiles. */
const HEM = 0.1;

/** The cloth over the map. */
export class Fog {
	#dark: Float32Array;
	#surface;

	constructor(
		private readonly world: World,
		private readonly player: number,
		/** Whether everything is in sight, as for who only watches. */
		private readonly isOpen: boolean,
	) {
		let { height, width } = world.grid;
		this.#dark = new Float32Array(width * height).fill(isOpen ? 0 : DARK.never);
		this.#surface = canvasOf(width, height);
	}

	/** The cloth, a pixel for each tile. */
	get canvas(): HTMLCanvasElement {
		return this.#surface.canvas;
	}

	/** Moves every tile a bit towards what the side sees now. */
	update(): void {
		if (this.isOpen) return;
		let { height, width } = this.world.grid;
		let view = SIGHT.sharedOf(this.world)[this.player]!;
		let image = this.#surface.context.createImageData(width, height);
		for (let tile = 0; tile < view.length; tile++) {
			let to = view[tile] === NEVER ? DARK.never : DARK.before;
			let goal = view[tile] === NOW ? 0 : to;
			this.#dark[tile] = this.#dark[tile]! + (goal - this.#dark[tile]!) * EASE;
			image.data[tile * 4 + 3] = this.#dark[tile]!;
		}
		this.#surface.context.putImageData(image, 0, 0);
	}

	/** Lays it over the page. */
	draw(context: CanvasRenderingContext2D, camera: Camera): void {
		if (this.isOpen) return;
		let { x, y } = camera.toPage(0, 0);
		let [wide, tall] = [(TILE.width * camera.zoom) / 2, (TILE.height * camera.zoom) / 2];
		context.save();
		context.imageSmoothingEnabled = true;
		context.transform(wide, tall, -wide, tall, x, y);
		let { height, width } = this.#surface.canvas;
		context.drawImage(this.#surface.canvas, 0, 0);
		/** A hem over the border of the map, where the cloth is thinner. */
		context.strokeStyle = "#08070a";
		context.lineWidth = HEM * 2;
		context.strokeRect(-HEM / 2, -HEM / 2, width + HEM, height + HEM);
		context.restore();
	}
}
