/**
 * The enormous things of each stratum as tiles, painted with the ones of its rooms, and where each tile goes. A tile is
 * left out wherever the room has something else there, which is what makes them look like a part of something larger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";
import type { EnormousId } from "~/app/services/game/world/enormous";
import type { RoomWorld, Stratum } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";
import { ENORMOUS_OF, ENORMOUS_SIZES } from "~/app/services/game/world/enormous";

import type { Placement } from "../layout";
import type { Sketch } from "../sketch";
import type { Palette } from "../sprite";
import type { Kit } from "../strata/kit";

import { joinKits } from "../strata/kit";

import { GROWN } from "./growing";
import { HIDDEN } from "./hidden";
import { MADE } from "./made";

/** The drawing of each of them. */
export const ENORMOUS_DRAWINGS: Readonly<
	Record<EnormousId, { draw: () => Sketch; palette: Palette }>
> = { ...GROWN, ...MADE, ...HIDDEN };

/** Adds to the tiles of a stratum the ones of its two enormous things. */
export function withEnormous(kit: Kit, stratum: Stratum["id"]): Kit {
	return joinKits(
		kit,
		...ENORMOUS_OF[stratum].map((id) => {
			let { draw, palette } = ENORMOUS_DRAWINGS[id];
			return { tiles: draw().cut(`enormous-${id}`), palette };
		}),
	);
}

/** The tiles of the enormous thing of a room, or none in almost every room. */
export function layEnormous({
	tiles,
	world,
}: Pick<Room, "tiles"> & { world: RoomWorld }): Placement[] {
	let { enormous } = world;
	if (enormous === undefined) return [];
	let { column: left, columns, id, row: top, rows } = enormous;
	let { columns: period, isUnderIce } = ENORMOUS_SIZES[id];
	let ground = world.bed ?? world.ground;
	return Array.from({ length: columns * rows }, (_, index): Placement[] => {
		let [column, row] = [index % columns, Math.floor(index / columns)];
		let isSeen = isUnderIce
			? ground[top + row]?.[left + column] === "i"
			: tiles[top + row]?.[left + column] === "#";
		if (!isSeen) return [];
		let tile = `enormous-${id}-${column % period}-${row}`;
		return [{ tile, x: (left + column) * TILE, y: (top + row) * TILE }];
	}).flat();
}

/** What grows on the walls of a room by chance, without what its enormous thing would be behind of. */
export function clearOf<T extends Vector>(things: ReadonlyArray<T>, { enormous }: RoomWorld): T[] {
	if (enormous === undefined) return [...things];
	let { column, columns, row, rows } = enormous;
	return things.filter(
		({ x, y }) =>
			x < column * TILE ||
			x >= (column + columns) * TILE ||
			y < row * TILE ||
			y >= (row + rows) * TILE,
	);
}
