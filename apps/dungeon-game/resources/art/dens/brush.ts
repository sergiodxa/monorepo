/**
 * What the dens are painted with: a paper the size of the room that knows its floor from its far wall, and the shapes
 * all of them are made of. Everything lies flat, so whoever fights there is always over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import { DEN } from "~/app/services/game/world/balance";

import type { Pixels } from "../sprite";

import { TILE } from "../sketch";
import { Paper } from "../tiamat/paper";

/** A point of a den, in pixels from its corner. */
export type Spot = readonly [x: number, y: number];

/** What a pixel is painted with: a color and how much of the stone it covers. */
export type Ink = readonly [color: string, strength: number];

/** Where a pixel is on a line: how far from its middle, with its side, how far along it, and at what share of it. */
export interface Along {
	off: number;
	run: number;
	share: number;
}

/** The size of a den, in pixels. */
export const SIZE = { width: DEN.columns * TILE, height: DEN.rows * TILE } as const;

/** The middle of the floor of a den, where its dragon waits. */
export const MIDDLE: Spot = [SIZE.width / 2, 344];

/** The box of the floor and that of the far wall, by their first and last pixels. */
const FLOOR = { from: [TILE, TILE * 3], to: [SIZE.width - TILE, SIZE.height - TILE] } as const;
const WALL = { from: [TILE, 0], to: [SIZE.width - TILE, TILE * 3] } as const;

/** The points of a curve that leaves the first spot toward the second and reaches the last one from the third. */
export function curve(bends: readonly [Spot, Spot, Spot, Spot], links = 40): Spot[] {
	return Array.from({ length: links + 1 }, (_, link) => {
		let share = link / links;
		let rest = 1 - share;
		let weights = [rest ** 3, 3 * rest ** 2 * share, 3 * rest * share ** 2, share ** 3];
		let at = (axis: 0 | 1) =>
			bends.reduce((sum, bend, index) => sum + bend[axis] * weights[index]!, 0);
		return [at(0), at(1)] as const;
	});
}

/** The points of a ring, or of part of one, from an angle to another in turns. */
export function ring([x, y]: Spot, [wide, tall]: Spot, [from, to]: Spot = [0, 1]): Spot[] {
	return Array.from({ length: 81 }, (_, link) => {
		let angle = (from + ((to - from) * link) / 80) * Math.PI * 2;
		return [x + Math.cos(angle) * wide, y + Math.sin(angle) * tall] as const;
	});
}

/** A den in progress. */
export class DenPaper {
	#paper = new Paper(SIZE.width, SIZE.height);
	#box: { from: Spot; to: Spot } = FLOOR;

	/** The picture, clear where the stone shows. */
	get pixels(): Pixels {
		return this.#paper.pixels;
	}

	/** Paints on the floor from now on. */
	onFloor(): this {
		this.#box = FLOOR;
		return this;
	}

	/** Paints on the far wall from now on. */
	onWall(): this {
		this.#box = WALL;
		return this;
	}

	/** Leaves an ink on a pixel; past the floor or the wall it does nothing. */
	put(x: number, y: number, [color, strength]: Ink): void {
		let { from, to } = this.#box;
		if (x < from[0] || y < from[1] || x >= to[0] || y >= to[1]) return;
		this.#paper.put(Math.floor(x), Math.floor(y), color, strength);
	}

	/** Asks for the ink of every pixel around a spot, by how far from it each one is. */
	patch(
		[x, y]: Spot,
		[wide, tall]: Spot,
		pick: (across: number, down: number, at: Spot) => Ink | null,
	): this {
		for (let down = -tall; down <= tall; down++) {
			for (let across = -wide; across <= wide; across++) {
				let at: Spot = [Math.round(x + across), Math.round(y + down)];
				let ink = pick(across, down, at);
				if (ink !== null) this.put(...at, ink);
			}
		}
		return this;
	}

	/** Asks for the ink of every pixel near a line, once for each and by the closest part of the line. */
	trail(
		points: ReadonlyArray<Spot>,
		reach: number,
		pick: (along: Along, at: Spot) => Ink | null,
	): this {
		for (let [id, along] of coveredBy(points, reach)) {
			let at: Spot = [id % SIZE.width, Math.floor(id / SIZE.width)];
			let ink = pick(along, at);
			if (ink !== null) this.put(...at, ink);
		}
		return this;
	}

	/** Leaves a thing with its upper left corner on a spot, turned around when it is asked to, in its own colors or in others. */
	stamp(thing: Bitmap<any, any>, [x, y]: Spot, isTurned = false, colors = thing.colors): this {
		let turned = isTurned ? thing.flipX() : thing;
		for (let row = 0; row < turned.height; row++) {
			for (let column = 0; column < turned.width; column++) {
				let color = turned.get(column, row);
				if (color !== null) this.put(x + column, y + row, [colors[color]!, 1]);
			}
		}
		return this;
	}
}

/** The pixels near a line, by their place in the picture. */
function coveredBy(points: ReadonlyArray<Spot>, reach: number): Map<number, Along> {
	let covered = new Map<number, Along>();
	let walked = 0;
	let edge = Math.ceil(reach);
	for (let link = 0; link + 1 < points.length; link++) {
		let [from, to] = [points[link]!, points[link + 1]!];
		let [across, down] = [to[0] - from[0], to[1] - from[1]];
		let length = Math.max(0.01, Math.hypot(across, down));
		let [left, right] = [Math.min(from[0], to[0]) - edge, Math.max(from[0], to[0]) + edge];
		let [top, bottom] = [Math.min(from[1], to[1]) - edge, Math.max(from[1], to[1]) + edge];
		for (let y = Math.max(0, Math.floor(top)); y < Math.min(SIZE.height, bottom); y++) {
			for (let x = Math.max(0, Math.floor(left)); x < Math.min(SIZE.width, right); x++) {
				let share = ((x - from[0]) * across + (y - from[1]) * down) / length ** 2;
				let held = Math.max(0, Math.min(1, share));
				let [dx, dy] = [x - from[0] - across * held, y - from[1] - down * held];
				let away = Math.hypot(dx, dy);
				let id = y * SIZE.width + x;
				if (away > reach || away >= Math.abs(covered.get(id)?.off ?? Infinity)) continue;
				covered.set(id, {
					off: away * (dx * down - dy * across < 0 ? -1 : 1),
					run: walked + held * length,
					share: (link + held) / (points.length - 1),
				});
			}
		}
		walked += length;
	}
	return covered;
}
