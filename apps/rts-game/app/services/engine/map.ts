/**
 * Makes the map of a match from its seed: the ground, a base for each side with the same riches around
 * it, and what is spread over the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { PackData } from "./pack";
import type { World } from "./world";

import { ringOf } from "./grid";
import { middleOf } from "./math";

/** A tile. */
export interface Spot {
	x: number;
	y: number;
}

/** The middle of each base, spread evenly around the map, first one on the left. */
export function basesFor(size: number, count: number): Spot[] {
	let far = size - 1;
	let edge = Math.round(size * 0.18);
	/** The corners in the order they are given out, opposite ones first. */
	let corners = [
		{ x: edge, y: far - edge },
		{ x: far - edge, y: edge },
		{ x: edge, y: edge },
		{ x: far - edge, y: far - edge },
	];
	return corners.slice(0, count);
}

/** Lays the ground: the base terrain, the stains over it, and its large bodies over both, clear of the bases. */
export function layGround(
	terrains: PackData["terrains"],
	map: PackData["map"],
	size: number,
	bases: ReadonlyArray<Spot>,
	random: Random,
): Uint8Array {
	let kinds = Object.keys(terrains);
	let ground = new Uint8Array(size * size).fill(kinds.indexOf(map.base));
	for (let { clear, count, radius, terrain } of map.patches) {
		let kind = kinds.indexOf(terrain);
		for (let patch = 0; patch < count; patch++) {
			let middle = { x: random.int(0, size - 1), y: random.int(0, size - 1) };
			for (let blob = 0; blob < 5; blob++) {
				let x = middle.x + random.int(-radius, radius);
				let y = middle.y + random.int(-radius, radius);
				stain(ground, size, { x, y }, random.int(1, radius), (spot) => {
					return isFarFrom(bases, spot, clear) ? kind : null;
				});
			}
		}
	}
	for (let { at, clear, size: share, terrain } of map.bodies) {
		let kind = kinds.indexOf(terrain);
		let wide = Math.round(share * size);
		for (let { radius, x, y } of at === "middle"
			? lake(size, wide, random)
			: rim(size, wide, random)) {
			stain(ground, size, { x, y }, radius, (spot) => {
				return isFarFrom(bases, spot, clear) ? kind : null;
			});
		}
	}
	return ground;
}

/** A round stain. */
interface Blob extends Spot {
	radius: number;
}

/** Whether a tile is further than a distance from every base. */
function isFarFrom(bases: ReadonlyArray<Spot>, { x, y }: Spot, far: number): boolean {
	return bases.every((base) => (base.x - x) ** 2 + (base.y - y) ** 2 > far * far);
}

/** The stains of a lake in the middle, with bays and capes around it. */
function lake(size: number, wide: number, random: Random): Blob[] {
	let middle = Math.floor(size / 2);
	let blobs: Blob[] = [{ x: middle, y: middle, radius: Math.round(wide * 0.75) }];
	for (let blob = 0; blob < 26; blob++) {
		let [dx, dy] = [random.int(-wide, wide), random.int(-wide, wide)];
		let radius = random.int(2, Math.max(3, Math.round(wide / 3)));
		let far = dx * dx + dy * dy;
		if (far > wide * wide || far < (wide * wide) / 3) continue;
		blobs.push({ x: middle + dx, y: middle + dy, radius });
	}
	return blobs;
}

/** The stains of a strip along the four sides, never cut, and wider here and there. */
function rim(size: number, wide: number, random: Random): Blob[] {
	let blobs: Blob[] = [];
	for (let step = 0; step < size; step += 1) {
		let far = size - 1;
		for (let [x, y] of [
			[step, 0],
			[far, step],
			[step, far],
			[0, step],
		] as const) {
			let radius = step % 3 === 0 ? random.int(wide, Math.round(wide * 1.6)) : wide;
			blobs.push({ x, y, radius });
		}
	}
	return blobs;
}

/** Paints a round stain where `kindAt` gives a terrain. */
function stain(
	ground: Uint8Array,
	size: number,
	middle: Spot,
	radius: number,
	kindAt: (spot: Spot) => number | null,
): void {
	for (let y = Math.max(0, middle.y - radius); y <= Math.min(size - 1, middle.y + radius); y++) {
		for (let x = Math.max(0, middle.x - radius); x <= Math.min(size - 1, middle.x + radius); x++) {
			if ((x - middle.x) ** 2 + (y - middle.y) ** 2 > radius * radius) continue;
			let kind = kindAt({ x, y });
			if (kind !== null) ground[y * size + x] = kind;
		}
	}
}

/** Puts nature on the map: groups at the same distance of every base, then the wild ones. */
export function plant(
	world: World,
	{ near, wild }: PackData["map"],
	bases: ReadonlyArray<Spot>,
	random: Random,
): void {
	let size = world.grid.width;
	for (let { count, distance, groups, on, type } of near) {
		for (let group = 0; group < groups; group++) {
			/** The same eighths of a turn for every base, mirrored with its corner. */
			let turn = random.int(0, 7);
			for (let base of bases) {
				let [dx, dy] = TURNS[turn]!;
				let x = base.x + Math.round(dx * distance) * (base.x < size / 2 ? 1 : -1);
				let y = base.y + Math.round(dy * distance) * (base.y < size / 2 ? 1 : -1);
				cluster(world, { type, count, on }, { x, y }, bases);
			}
		}
	}
	for (let { count, groups, on, type } of wild) {
		for (let group = 0; group < groups; group++) {
			let spot = spotOn(world, on, random);
			let far = on === undefined ? 15 : 8;
			if (isFarFrom(bases, spot, far)) cluster(world, { type, count, on }, spot, bases);
		}
	}
}

/** A place anywhere, or on a terrain when one is asked for and a few tries find it. */
function spotOn({ grid, pack }: World, on: string | undefined, random: Random): Spot {
	let kind = Object.keys(pack.data.terrains).indexOf(on ?? "");
	let far = grid.width - 3;
	let spot = { x: random.int(2, far), y: random.int(2, far) };
	for (let tries = 0; on !== undefined && tries < 30; tries++) {
		if (grid.terrain[spot.y * grid.width + spot.x] === kind) break;
		spot = { x: random.int(2, far), y: random.int(2, far) };
	}
	return spot;
}

/** The eight ways out of a base. */
const TURNS: ReadonlyArray<readonly [number, number]> = [
	[1, 0],
	[0.7, 0.7],
	[0, 1],
	[-0.7, 0.7],
	[-1, 0],
	[-0.7, -0.7],
	[0, -1],
	[0.7, -0.7],
];

/** Puts a number of one thing on the free tiles of its terrain around a spot, leaving room for each base. */
function cluster(
	world: World,
	{ count, on, type }: { count: number; on?: string | undefined; type: string },
	spot: Spot,
	bases: ReadonlyArray<Spot>,
): void {
	let left = count;
	let kinds = Object.entries(world.pack.data.terrains).map(([id, { buildable }]) => {
		return on === undefined ? buildable : id === on;
	});
	for (let ring = 0; ring < 12 && left > 0; ring++) {
		for (let [x, y] of ringOf(spot.x, spot.y, ring)) {
			if (left === 0) break;
			let { grid } = world;
			if (!grid.has(x, y) || x < 1 || y < 1 || x > grid.width - 2 || y > grid.height - 2) continue;
			let tile = y * grid.width + x;
			if (grid.occupant[tile] !== 0 || !kinds[grid.terrain[tile]!]!) continue;
			if (bases.some((base) => (base.x - x) ** 2 + (base.y - y) ** 2 < 25)) continue;
			world.create(type, 0, middleOf(x), middleOf(y));
			left -= 1;
		}
	}
}
