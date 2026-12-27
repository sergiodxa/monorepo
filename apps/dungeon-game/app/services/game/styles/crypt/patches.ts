/**
 * Patches of another floor over that of a room, as ice or deep snow: rounded spots that grow from a middle over the
 * tiles nobody uses. They change how a place is walked and never whether it can be.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

/** The patches of a room. */
export interface Patches {
	/** The tiles of the room by row: `x` where a patch covers one, and `.` everywhere else. */
	rows: ReadonlyArray<string>;
}

/** How many patches a room gets, how far each one reaches in tiles, and the fewest tiles worth laying. */
export interface PatchSizes {
	count: readonly [least: number, most: number];
	wide: readonly [least: number, most: number];
	tall: readonly [least: number, most: number];
	fewest: number;
}

/** A tile that is part of no patch has none of its sides covered, so lone corners are left out. */
function hasNeighbor(rows: ReadonlyArray<ReadonlyArray<string>>, x: number, y: number): boolean {
	let across = rows[y]![x - 1] === "x" || rows[y]![x + 1] === "x";
	return across && (rows[y - 1]?.[x] === "x" || rows[y + 1]?.[x] === "x");
}

/** Lays rounded patches over the free tiles of a room, or null when too little of them fits. */
export function layPatches(
	{ free }: Pick<Laying, "free">,
	random: SeededRandom,
	{ count, fewest, tall, wide }: PatchSizes,
): Patches | null {
	let open = free.flatMap((row, y) =>
		Array.from(row).flatMap((tile, x) => (tile === "." ? [{ x, y }] : [])),
	);
	if (open.length === 0) return null;
	let spots = Array.from({ length: random.int(...count) }, () => ({
		...random.pick(open),
		wide: random.int(...wide),
		tall: random.int(...tall),
	}));
	let covered = free.map((row, y) =>
		Array.from(row, (tile, x) => {
			let isIn = spots.some(
				(spot) =>
					((x - spot.x) / (spot.wide + 0.4)) ** 2 + ((y - spot.y) / (spot.tall + 0.4)) ** 2 <= 1,
			);
			return isIn && tile === "." ? "x" : ".";
		}),
	);
	let rows = covered.map((row, y) =>
		row.map((tile, x) => (tile === "x" && hasNeighbor(covered, x, y) ? "x" : ".")).join(""),
	);
	let size = rows.join("").replaceAll(".", "").length;
	return size < fewest ? null : { rows };
}

/** Whether a patch covers the floor under a point. */
export function isOnPatch({ rows }: Patches, { x, y }: Vector): boolean {
	return rows[Math.floor(y / TILE)]?.[Math.floor(x / TILE)] === "x";
}
