/**
 * The small map: the whole ground in a diamond, a dot for everything in sight and the frame of what the
 * page shows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "~/app/services/engine/world";

import { MOVE } from "~/app/services/engine/extensions/move";
import { footprintOf } from "~/app/services/engine/extensions/structure";
import { ONE, tileOf } from "~/app/services/engine/math";

import type { Camera, Place } from "./camera";
import type { Fog } from "./fog";
import type { Scene } from "./scene";

import { SIDES } from "./scene";
import { canvasOf } from "./sprites";

/** The width of the drawing in its own pixels; it is half as tall. */
export const MINIMAP = { width: 480, height: 240 } as const;

/** The small map of a match. */
export class Minimap {
	#surface;

	constructor(
		private readonly world: World,
		private readonly camera: Camera,
		private readonly fog: Fog,
		private readonly scene: Scene,
	) {
		this.#surface = canvasOf(world.grid.width, world.grid.height);
	}

	/** The place of the map under a point of the drawing, given from 0 to 1. */
	placeAt({ x, y }: Place): Place {
		let side = this.world.grid.width;
		let [across, down] = [(x - 0.5) * 2, y * 2 - 1];
		return { x: ((across + down + 1) / 2) * side, y: ((down - across + 1) / 2) * side };
	}

	/** Draws it whole. */
	draw(context: CanvasRenderingContext2D): void {
		this.#paint();
		let side = this.world.grid.width;
		let [wide, tall] = [MINIMAP.width / 2 / side, MINIMAP.height / 2 / side];
		context.setTransform(1, 0, 0, 1, 0, 0);
		context.clearRect(0, 0, MINIMAP.width, MINIMAP.height);
		context.setTransform(wide, tall, -wide, tall, MINIMAP.width / 2, 0);
		context.imageSmoothingEnabled = false;
		context.drawImage(this.#surface.canvas, 0, 0);
		context.drawImage(this.fog.canvas, 0, 0);
		context.setTransform(1, 0, 0, 1, 0, 0);
		let { camera } = this;
		context.save();
		context.beginPath();
		for (let [x, y] of [
			[0, 0],
			[side, 0],
			[side, side],
			[0, side],
		]) {
			context.lineTo(MINIMAP.width / 2 + (x! - y!) * wide, (x! + y!) * tall);
		}
		context.closePath();
		context.clip();
		context.strokeStyle = "#ffffff";
		context.lineWidth = 2.5;
		let [topLeft, bottomRight] = [
			camera.toMap(0, 0),
			camera.toMap(camera.width, camera.height),
		].map(({ x, y }) => ({ x: MINIMAP.width / 2 + (x - y) * wide, y: (x + y) * tall })) as [
			Place,
			Place,
		];
		context.strokeRect(topLeft.x, topLeft.y, bottomRight.x - topLeft.x, bottomRight.y - topLeft.y);
		context.restore();
	}

	/** Paints a pixel for each tile. */
	#paint(): void {
		let { grid, pack } = this.world;
		let { context } = this.#surface;
		let colors = Object.values(pack.data.terrains).map((terrain) => terrain.colors[0]!);
		for (let tile = 0; tile < grid.terrain.length; tile++) {
			context.fillStyle = colors[grid.terrain[tile]!]!;
			context.fillRect(tile % grid.width, Math.floor(tile / grid.width), 1, 1);
		}
		for (let entity of this.world.entities.values()) {
			if (!this.scene.isInSight(entity)) continue;
			context.fillStyle = entity.owner === 0 ? this.#natureOf(entity.type) : SIDES[entity.owner]!;
			let square = footprintOf(this.world, entity);
			if (square !== null) context.fillRect(square.left, square.top, square.width, square.height);
			else if (MOVE.id in entity.parts) {
				context.fillRect(tileOf(entity.x) - 0.5, tileOf(entity.y) - 0.5, 1.6, 1.6);
			}
		}
	}

	/** The color of what a deposit gives, darker. */
	#natureOf(type: string): string {
		let { entities, resources } = this.world.pack.data;
		let { deposit } = entities[type] as { deposit?: { resource: string } };
		let color = deposit === undefined ? undefined : resources[deposit.resource]?.color;
		return color ?? "#777777";
	}
}

/** A place of the map in the units of the engine. */
export function toEngine({ x, y }: Place): Place {
	return { x: Math.round(x * ONE), y: Math.round(y * ONE) };
}
