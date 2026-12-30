/**
 * What a floor is besides who waits in it, written as a short sign: two floors with the same sign have the
 * same rooms, doors, tiles, ground, stairs, fixtures and kinds. What people put in a refuge is left out, since they
 * may move it, but never its walls, doors or stairs. Tests compare it with the published game's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room } from "../services/game/types";
import type { WorldProgress } from "../services/game/world/types";

import { CHEST_TILE, createFloor } from "../services/game/floor";
import { CAST } from "../services/game/foes/parties";
import { newWorld } from "../services/game/world/memory";

/** The deepest floor compared, past the first fifteen of the Abyss. */
export const COMPARED = 90;

/**
 * The playthroughs compared, whose floors were all known while every room was a rectangle, begun while there were twenty gods, which is who the churches of their cities
 * are drawn from: some with every floor of the strata, and one from before them that had reached floor 12.
 */
export const COMPARED_WORLDS: ReadonlyArray<{ seed: number; world: WorldProgress }> = [
	{
		seed: 1,
		world: { ...newWorld({ seed: 1, run: "a" }), gods: 20, squared: 200, hung: 200, branched: 200 },
	},
	{
		seed: 3,
		world: { ...newWorld({ seed: 3, run: "a" }), gods: 20, squared: 200, hung: 200, branched: 200 },
	},
	{
		seed: 42,
		world: {
			...newWorld({ seed: 42, run: "a" }),
			gods: 20,
			squared: 200,
			hung: 200,
			branched: 200,
		},
	},
	{
		seed: 481516,
		world: {
			...newWorld({ seed: 481516, run: "a" }),
			gods: 20,
			squared: 200,
			hung: 200,
			branched: 200,
		},
	},
	{
		seed: 7,
		world: {
			...newWorld({ seed: 7, run: "a" }),
			charted: 12,
			gods: 20,
			squared: 200,
			hung: 200,
			branched: 200,
		},
	},
];

/** A number of 32 bits for a text, as five characters. */
function signOf(text: string): string {
	let sign = 2_166_136_261;
	for (let index = 0; index < text.length; index++) {
		sign = Math.imul(sign ^ text.charCodeAt(index), 16_777_619);
	}
	return ((sign >>> 0) % 36 ** 5).toString(36).padStart(5, "0");
}

/** The rooms of a floor on day 3, as the game asks for them. */
function roomsOf(seed: number, world: WorldProgress, floor: number): Room[] {
	return createFloor(seed, { cast: CAST, day: 3, floor, world });
}

/** The signs of every floor compared, in order, without who waits in them. */
export function shapesOf(seed: number, world: WorldProgress): string {
	return Array.from({ length: COMPARED }, (_, index) => {
		let rooms = roomsOf(seed, world, index + 1).map((room) => {
			let { at, crystals, depth, doors, fixtures, id, world: own } = room;
			let isRefuge = own!.kind === "safe";
			let inside = isRefuge ? /[xo]/g : CHEST_TILE;
			let tiles = room.tiles.map((line) => line.replaceAll(inside, "."));
			let { boss, buildings, guardian } = own!;
			let things = isRefuge ? [] : own!.fixtures;
			let ground = isRefuge ? [] : own!.ground;
			let { harshness, kind, rules, shut, slits, stratum, veins } = own!;
			let held = { boss, buildings, things, ground, guardian, harshness, kind };
			let rest = { rules, shut, slits, stratum, veins };
			return { at, crystals, depth, doors, fixtures, id, tiles, ...held, ...rest };
		});
		return signOf(JSON.stringify(rooms));
	}).join("");
}

/** The signs of who waits on the first three floors of each stratum, where nothing new lives. */
export function dwellersOf(seed: number, world: WorldProgress): string {
	return [0, 15, 30, 45, 60]
		.flatMap((above) => [1, 2, 3].map((floor) => above + floor))
		.map((floor) => {
			let foes = roomsOf(seed, world, floor).map((room) =>
				room.foes.map(({ id, rare, species, strong, x, y }) => [id, species, x, y, strong, rare]),
			);
			return signOf(JSON.stringify(foes));
		})
		.join("");
}
