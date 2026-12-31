/**
 * Puts the statues of the gods in a room of the dungeon: each stands where a pillar was, hides whoever walks
 * behind it as the pillar did, and goes with it when something breaks it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Room, Vector } from "~/app/services/game/types";
import type { Idol } from "~/app/services/game/world/idols";
import type { RoomWorld, StyleId } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";

import type { StandPicture } from "../town/pictures";

import { DETAIL, showPixels } from "../sprite";

import { drawRuin, RUIN_FOOT, RUIN_SIZE } from "./ruined";

/** The statues of a room that are still up. */
export function idolsLeft({
	tiles,
	world,
}: Pick<Room, "tiles"> & { world: RoomWorld }): ReadonlyArray<Idol> {
	return (world.idols ?? []).filter(
		({ x, y }) => tiles[y / TILE - 1]?.[Math.floor(x / TILE)] === "o",
	);
}

/** The pieces of the pillars of a room without the ones a statue stands in the place of. */
export function withoutIdols<P extends Vector>(
	pillars: ReadonlyArray<P>,
	idols: ReadonlyArray<Idol>,
): P[] {
	return pillars.filter(({ x, y }) =>
		idols.every((idol) => {
			let isUnder = x === idol.x - TILE / 2 && (y === idol.y - TILE || y === idol.y - TILE * 2);
			return !isUnder;
		}),
	);
}

/** The first row of a ruin with something in it. */
export function topOf(ruin: Bitmap): number {
	for (let y = 0; y < ruin.height; y++) {
		for (let x = 0; x < ruin.width; x++) if (ruin.get(x, y) !== null) return y;
	}
	return 0;
}

/** Paints a statue as something that stands in its room. */
export function standIdol(idol: Idol, style: StyleId): StandPicture {
	let { bitmap } = drawRuin(idol, style);
	let top = topOf(bitmap);
	let { height, width } = RUIN_SIZE;
	let from = {
		x: idol.x - RUIN_SIZE.width / DETAIL / 2,
		y: idol.y - (RUIN_FOOT - top) / DETAIL,
	};
	return {
		foot: idol.y,
		from,
		to: { x: from.x + RUIN_SIZE.width / DETAIL, y: from.y + (RUIN_SIZE.height - top) / DETAIL },
		picture: showPixels(bitmap.crop({ x: 0, y: top, width, height: height - top }).toImage()),
		lit: [],
	};
}
