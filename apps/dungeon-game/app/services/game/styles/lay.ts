/**
 * Lays the detail of each style over the rooms of a floor already made. It draws from a stream of its own and
 * is told where it may go, so the floor under it is the one its seed always made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { RoomKind, Stratum, WorldRoom } from "../world/types";

import { BESIDE, isDeep, isDoorway, TILE } from "../world/geometry";

import { styleNamed } from "./index";

/** The kinds of room with a detail: the ones at peace, the way in and the boss's have none. */
const KINDS: ReadonlySet<RoomKind> = new Set<RoomKind>([
	"combat",
	"hazard",
	"nest",
	"quiet",
	"champion",
	"stairs",
]);

/** The space kept around whatever is used in a room, and in front of its doors, in pixels. */
const KEPT = { used: 30, door: 40 } as const;

/** The middle of each door, where the floor in front of it begins. */
const DOORS = {
	up: { x: 160, y: 40 },
	down: { x: 160, y: 184 },
	left: { x: 8, y: 112 },
	right: { x: 312, y: 112 },
} as const;

/** The tiles of a room a detail may take, as `.`, and `x` for every other. */
export function freeTilesOf({ doors, fixtures, tiles, world }: WorldRoom): string[] {
	let hasStairs = fixtures.some(({ kind }) => kind === "stairs-down" || kind === "stairs-up");
	let used = [...fixtures, ...world.fixtures, ...(hasStairs ? Object.values(BESIDE) : [])];
	let ways = (["up", "down", "left", "right"] as const).filter((side) => doors[side] !== undefined);
	return tiles.map((row, y) =>
		Array.from(row, (tile, x) => {
			let at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
			let away = (other: { x: number; y: number }) => Math.hypot(other.x - at.x, other.y - at.y);
			let ground = world.ground[y]![x]!;
			let isFree =
				tile === "." &&
				ground !== "^" &&
				!isDeep(ground) &&
				!isDoorway({ tiles }, at.x, at.y) &&
				used.every((one) => away(one) >= KEPT.used) &&
				ways.every((side) => away(DOORS[side]) >= KEPT.door);
			return isFree ? "." : "x";
		}).join(""),
	);
}

/** Lays the detail of the style of a floor in every room that can have it. */
export function layDetails(
	rooms: ReadonlyArray<WorldRoom>,
	{ end, floor, seed, stratum }: { end: number; floor: number; seed: number; stratum: Stratum },
): void {
	let style = styleNamed(stratum.style);
	if (style?.lay === undefined) return;
	for (let room of rooms) {
		let { id, tiles, world } = room;
		if (id === 0 || !KINDS.has(world.kind)) continue;
		let random = createRandom(seed).derive(`style-${floor}-${id}`);
		let { ground, kind } = world;
		let free = freeTilesOf(room);
		let { dragons } = stratum;
		let laying = { id, end, kind, floor, rooms, tiles, ground, free };
		let laid = style.lay(dragons === undefined ? laying : { ...laying, dragons }, random);
		if (laid !== null) world.detail = { style: style.id, laid, spent: [] };
	}
}
