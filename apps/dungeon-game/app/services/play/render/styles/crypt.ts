/**
 * What the clear ice of the crypt shows in a room: its patches, a king under some of them, and glints that run over it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patches } from "~/app/services/game/styles/crypt/patches";

import { TILE } from "~/app/services/game/floor";
import { grain } from "~/resources/art/sketch";
import { patchTileAt } from "~/resources/art/styles/crypt/patches";

import type { StyleStage } from "./stage";

import { cornerOf } from "./draw";

/** How often a tile has a glint, in seconds, and how long it lasts. */
const GLINT = { every: 5, lasts: 0.35, paint: "#ffffff" } as const;

/** Whether a king lies under a tile and the one below it, which happens where the ice goes on around them. */
function hasKing(rows: ReadonlyArray<string>, column: number, row: number): boolean {
	let isWhole = [0, 1].every((down) => rows[row + down]?.[column] === "x");
	return isWhole && column % 3 === 1 && row % 3 === 0;
}

/** The detail in a room. */
export const CRYPT_STAGE: StyleStage<Patches> = {
	/** Lays the ice, then the kings, and last what shines. */
	ground({ context }, { clock, laid: { rows }, put }) {
		let tiles = rows.flatMap((line, row) =>
			Array.from(line).flatMap((tile, column) => (tile === "x" ? [{ column, row }] : [])),
		);
		for (let { column, row } of tiles)
			put(`ice-${patchTileAt(rows, column, row).id}`, cornerOf(column, row));
		for (let { column, row } of tiles) {
			if (!hasKing(rows, column, row)) continue;
			put("ice-king-upper", cornerOf(column, row));
			put("ice-king-lower", cornerOf(column, row + 1));
		}
		context.fillStyle = GLINT.paint;
		for (let { column, row } of tiles) {
			let phase = (clock + grain(column, row, 1) * GLINT.every) % GLINT.every;
			if (phase > GLINT.lasts) continue;
			let x = column * TILE + 4 + Math.floor(grain(column, row, 2) * 8);
			let y = row * TILE + 4 + Math.floor(grain(column, row, 3) * 8);
			let arm = phase > GLINT.lasts / 3 && phase < (GLINT.lasts * 2) / 3 ? 2 : 1;
			context.fillRect(x - arm, y, arm * 2 + 1, 1);
			context.fillRect(x, y - arm, 1, arm * 2 + 1);
		}
	},
};
