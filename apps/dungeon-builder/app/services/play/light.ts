/**
 * The light of the dungeon, measured on the floor. Each light goes down in a few hard steps, and only
 * reaches the tiles joined to its own by dug ones, so a corridor never lights the one behind a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, World } from "~/app/services/game/types";

import { isDug } from "./walls";

/** Samples along the side of a tile. */
export const SAMPLES = 16;

/** How many steps a light goes down in. */
const STEPS = 5;

/** How much of each color the rock shows where no light reaches. */
export const AMBIENT = [0.42, 0.42, 0.62] as const;

/** Something that shines. */
export interface Light extends Point {
	/** Red, green and blue, from 0 to 1. */
	color: readonly [number, number, number];
	/** How far it reaches, in tiles. */
	radius: number;
	power: number;
}

/** The tiles a light reaches, by their index: the dug ones it floods, and the rock around those. */
export function reachOf(world: World, light: Light): Set<number> {
	let start = { x: Math.floor(light.x), y: Math.floor(light.y) };
	let indexOf = (x: number, y: number) => y * world.width + x;
	let reached = new Set<number>();
	if (start.x < 0 || start.y < 0 || start.x >= world.width || start.y >= world.height) {
		return reached;
	}
	let queue = [{ ...start, far: 0 }];
	reached.add(indexOf(start.x, start.y));
	for (let tile of queue) {
		if (tile.far > light.radius) continue;
		if (tile.far > 0 && !isDug(world, tile.x, tile.y)) continue;
		for (let down = -1; down <= 1; down += 1) {
			for (let right = -1; right <= 1; right += 1) {
				let [x, y] = [tile.x + right, tile.y + down];
				if (x < 0 || y < 0 || x >= world.width || y >= world.height) continue;
				if (reached.has(indexOf(x, y))) continue;
				let isCorner = right !== 0 && down !== 0;
				if (isCorner && isDug(world, x, y)) continue;
				reached.add(indexOf(x, y));
				queue.push({ x, y, far: tile.far + 1 });
			}
		}
	}
	return reached;
}

/** Light over the whole floor. It keeps two fields half a step apart, which the drawing dithers. */
export class LightField {
	readonly columns: number;
	/** Red, green and blue for each sample, row by row. */
	readonly fields: readonly [Float32Array, Float32Array];

	constructor(readonly world: World) {
		this.columns = world.width * SAMPLES;
		let size = this.columns * world.height * SAMPLES * 3;
		this.fields = [new Float32Array(size), new Float32Array(size)];
	}

	/** Measures these lights, and forgets the ones before. */
	shine(lights: readonly Light[]): void {
		for (let field of this.fields) {
			for (let at = 0; at < field.length; at += 3) {
				field[at] = AMBIENT[0];
				field[at + 1] = AMBIENT[1];
				field[at + 2] = AMBIENT[2];
			}
		}
		for (let light of lights) {
			for (let index of reachOf(this.world, light)) this.#lightTile(light, index);
		}
	}

	/** How bright a place of the floor is, all colors together. */
	brightnessAt({ x, y }: Point): number {
		let { height, width } = this.world;
		let column = Math.max(0, Math.min(width * SAMPLES - 1, Math.floor(x * SAMPLES)));
		let row = Math.max(0, Math.min(height * SAMPLES - 1, Math.floor(y * SAMPLES)));
		let at = (row * this.columns + column) * 3;
		let [field] = this.fields;
		return (field[at]! + field[at + 1]! + field[at + 2]!) / 3;
	}

	#lightTile(light: Light, index: number): void {
		let { color, power, radius } = light;
		let left = (index % this.world.width) * SAMPLES;
		let top = Math.floor(index / this.world.width) * SAMPLES;
		let [even, odd] = this.fields;
		for (let row = top; row < top + SAMPLES; row += 1) {
			let down = (row + 0.5) / SAMPLES - light.y;
			for (let column = left; column < left + SAMPLES; column += 1) {
				let right = (column + 0.5) / SAMPLES - light.x;
				let share = 1 - Math.sqrt(right * right + down * down) / radius;
				if (share <= 0) continue;
				let at = (row * this.columns + column) * 3;
				let low = (Math.floor(share * STEPS + 0.36) / STEPS) * power;
				let high = (Math.floor(share * STEPS + 0.64) / STEPS) * power;
				for (let channel = 0; channel < 3; channel += 1) {
					even[at + channel]! += low * color[channel]!;
					odd[at + channel]! += high * color[channel]!;
				}
			}
		}
	}
}
