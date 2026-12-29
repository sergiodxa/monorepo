/**
 * The vents of the lair: cracks through which something very large breathes in its sleep under the floor. Each one glows
 * before it lets out a puff of the color of the lair, which leaves on the floor what the breath of a dragon leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Vector } from "../../types";
import type { Laying } from "../style";

import { TILE } from "../../world/geometry";

import type { DragonColor } from "./colors";

import { DRAGON_COLORS } from "./colors";

/**
 * The vents: the share of rooms with some, the seconds between two puffs of one, the ones it glows for first and the
 * ones the puff lasts, how far it reaches, how hard it hits, and the seconds what it leaves stays.
 */
export const VENTS = {
	chance: 0.85,
	every: 6.5,
	warns: 1.3,
	puffs: 0.5,
	radius: 24,
	power: 0.8,
	leaves: 3.5,
} as const;

/** How many vents a room has, and the tiles between two of them. */
const PLACED = { fewest: 2, most: 4, apart: 4 } as const;

/** The vents of a room: their color, where each one is, and the seconds it is behind the first. */
export interface Vents {
	color: DragonColor;
	at: ReadonlyArray<Vector & { offset: number }>;
}

/** What a vent is doing at a moment. */
export interface VentState {
	kind: "quiet" | "glowing" | "puffing";
	/** How far it is into that, from 0 to 1. */
	share: number;
	/** The number of this puff, to tell one from the next. */
	pass: number;
}

/** Opens the vents of a room, far enough from each other to walk between them. */
export function layVents({ dragons, free }: Laying, random: SeededRandom): Vents | null {
	let color = dragons ?? DRAGON_COLORS[0];
	if (!random.bool(VENTS.chance)) return null;
	let tiles = free.flatMap((line, row) =>
		Array.from(line).flatMap((tile, column) => (tile === "." ? [{ column, row }] : [])),
	);
	let chosen: { column: number; row: number }[] = [];
	let count = random.int(PLACED.fewest, PLACED.most);
	for (let tile of random.shuffle(tiles)) {
		if (chosen.length >= count) break;
		let isApart = chosen.every(
			({ column, row }) => Math.hypot(column - tile.column, row - tile.row) >= PLACED.apart,
		);
		if (isApart) chosen.push(tile);
	}
	if (chosen.length === 0) return null;
	let at = chosen.map(({ column, row }, index) => ({
		x: (column + 0.5) * TILE,
		y: (row + 0.5) * TILE + 2,
		offset: (index / chosen.length) * VENTS.every,
	}));
	return { color, at };
}

/** What one of the vents is doing, by the seconds the character has been in the room. */
export function ventAt({ at }: Vents, index: number, clock: number): VentState {
	let time = clock + at[index]!.offset;
	let pass = Math.floor(time / VENTS.every);
	let into = time - pass * VENTS.every;
	let quiet = VENTS.every - VENTS.warns - VENTS.puffs;
	if (into < quiet) return { kind: "quiet", share: into / quiet, pass };
	if (into < quiet + VENTS.warns) {
		return { kind: "glowing", share: (into - quiet) / VENTS.warns, pass };
	}
	return { kind: "puffing", share: (into - quiet - VENTS.warns) / VENTS.puffs, pass };
}
