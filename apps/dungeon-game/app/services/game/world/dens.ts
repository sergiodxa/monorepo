/**
 * The dens of the dragons with a name: the room at the end of their floor, opened to a screen and a half each way and
 * dressed for the one in it, on any floor. It is made from the finished room, so the rest of the floor stays the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Side, Vector } from "../types";

import type { MaybeWorld } from "./geometry";
import type { DenId, Grave, StyleId } from "./types";

import { DEN } from "./balance";
import { endOf } from "./dungeon";
import { carveDoor, closestFloor, isDen, ROOM, sizeOf, TILE } from "./geometry";

/** What a den has more than a room of one screen, in pixels. */
const MORE = {
	x: (DEN.columns - ROOM.columns) * TILE,
	y: (DEN.rows - ROOM.rows) * TILE,
} as const;

/** What the den of a dragon is like: what its walls and floor are made of, and where its pillars stand. */
interface DenPlan {
	style: StyleId;
	/**
	 * Far enough from the middle for the dragon to stand between them with its wings open, and out of the rows of the
	 * stairs and of the side doors.
	 */
	pillars: ReadonlyArray<readonly [column: number, row: number]>;
}

/** The den of each dragon. What is painted over its floor and its wall is in the art. */
export const DEN_PLANS: Readonly<Record<DenId, DenPlan>> = {
	fafnir: {
		style: "castle",
		pillars: [
			[7, 6],
			[22, 6],
			[7, 13],
			[22, 13],
			[3, 14],
			[26, 14],
		],
	},
	typhon: {
		style: "rivers",
		pillars: [
			[9, 6],
			[20, 6],
			[5, 13],
			[24, 13],
		],
	},
	leviathan: {
		style: "reef",
		pillars: [
			[6, 6],
			[23, 7],
			[9, 13],
			[21, 14],
		],
	},
	lindorm: {
		style: "frozen",
		pillars: [
			[8, 7],
			[21, 7],
			[8, 12],
			[21, 12],
		],
	},
	nidhogg: {
		style: "burrow",
		pillars: [
			[7, 7],
			[22, 7],
			[8, 12],
			[21, 12],
		],
	},
	ladon: {
		style: "garden",
		pillars: [
			[8, 6],
			[21, 6],
			[5, 13],
			[24, 13],
			[10, 14],
			[19, 14],
		],
	},
};

/** The part of the den each door leads out of, in screens, which leaves it in the middle of its side. */
const DOORWAYS: Readonly<Record<Side, Vector>> = {
	up: { x: 0.25, y: 0 },
	down: { x: 0.25, y: 0.5 },
	left: { x: 0, y: 0.25 },
	right: { x: 0.5, y: 0.25 },
};

/** The columns of the far wall with a vein of crystal, beside the passage and over the stairs, clear of what hangs on it. */
const VEINS = [7, 26] as const;

/** The tiles of the den of a dragon with its only door open. */
export function tilesOfDen(id: DenId, doors: MaybeWorld["doors"]): string[] {
	let { pillars } = DEN_PLANS[id];
	let tiles = Array.from({ length: DEN.rows }, (_, row) =>
		Array.from({ length: DEN.columns }, (_column, column) => {
			let isEdge = column === 0 || column === DEN.columns - 1 || row < 3 || row === DEN.rows - 1;
			if (isEdge) return "#";
			return pillars.some(([x, y]) => x === column && y === row) ? "o" : ".";
		}).join(""),
	);
	return (Object.keys(doors) as Side[]).reduce(
		(open, side) => carveDoor(open, side, DOORWAYS[side]),
		tiles,
	);
}

/** A place of a room of one screen in the den, as far from the middle as it was, and off its pillars. */
function moved(den: MaybeWorld, { x, y }: Vector): Vector {
	let at = { x: x + MORE.x / 2, y: y + MORE.y / 2 };
	let isClear = [-6, 6].every(
		(side) => den.tiles[Math.floor((at.y - 3) / TILE)]![Math.floor((at.x + side) / TILE)] === ".",
	);
	return isClear ? at : closestFloor(den, at);
}

/**
 * Opens the room of the boss of a finished floor into the den of its guard, with nothing of the rules of the floor on its
 * ground. Whoever waits in it keeps its distance to the middle, the ways of the far wall keep theirs to the corners, and
 * a grave dug in it is where its owner fell.
 */
export function openDen(
	rooms: MaybeWorld[],
	{ floor, grave, guard }: { floor: number; grave: Grave | null; guard: DenId },
): void {
	let den = rooms[endOf(rooms)];
	let world = den?.world;
	if (den === undefined || world?.kind !== "boss" || isDen(den)) return;
	den.tiles = tilesOfDen(guard, den.doors);
	Object.assign(world, { den: guard, style: DEN_PLANS[guard].style });
	world.ground = den.tiles.map((row) => ".".repeat(row.length));
	world.veins = VEINS.map((column) => ({ x: (column + 0.5) * TILE, y: TILE }));
	for (let foe of den.foes) Object.assign(foe, moved(den, foe));
	if (world.boss !== null) Object.assign(world.boss, moved(den, world.boss));
	for (let way of den.fixtures) if (way.kind === "stairs-down") way.x += MORE.x;
	for (let fixture of world.fixtures) {
		let own = fixture.kind === "grave" && grave?.floor === floor ? grave : null;
		Object.assign(fixture, own === null ? moved(den, fixture) : graveIn(den, own));
	}
}

/** Where the grave of an earlier character is in the den: where they fell, or the closest floor to it. */
function graveIn(den: MaybeWorld, grave: Vector): Vector {
	let { columns, rows } = sizeOf(den);
	let at = {
		x: Math.min((columns - 1.5) * TILE, Math.max(TILE * 1.5, grave.x)),
		y: Math.min((rows - 1.5) * TILE, Math.max(TILE * 3.75, grave.y)),
	};
	return den.tiles[Math.floor((at.y - 3) / TILE)]![Math.floor(at.x / TILE)] === "."
		? at
		: closestFloor(den, at);
}
