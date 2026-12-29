/**
 * The 16-pixel icon of each piece of a set, for the menus and for what lies on the floor. A crown is drawn from the
 * one the character wears, so what lies on the floor is what goes on the head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SetId, SetPart, SetPieceId } from "~/app/services/game/sets/kinds";

import { pieceIn } from "~/app/services/game/sets/kinds";

import type { CrownShape } from "../attire/crowns";
import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";

import { CROWNS, wholeOf } from "../attire/crowns";
import { EDGE, outline } from "../icon-lines";

import { KING_JEWELS } from "./jewels";

/** The pixels of an icon inside its outline. */
const INSIDE = 14;

/** Narrows a drawing by leaving out columns evenly at each half, so it stays as even as it was. */
function narrowed(grid: Grid): Grid {
	let wide = grid[0]!.length;
	let extra = Math.max(0, wide - INSIDE) / 2;
	let half = wide / 2;
	let out = new Set<number>();
	for (let index = 0; index < extra; index++) {
		let at = Math.round(((index + 1) * half) / (extra + 1));
		out.add(at).add(wide - 1 - at);
	}
	return grid.map((row) =>
		Array.from(row)
			.filter((_, x) => !out.has(x))
			.join(""),
	);
}

/** Puts a drawing in the middle of its square, with an outline. */
function centered(grid: Grid, colors: Palette): Drawing {
	let room = ".".repeat((16 - grid[0]!.length) / 2);
	let above = Math.floor((16 - grid.length) / 2);
	let rows = Array.from({ length: 16 }, (_, y) => {
		let row = grid[y - above];
		return row === undefined ? ".".repeat(16) : room + row + room;
	});
	return { grid: outline(rows), palette: { ...colors, o: EDGE } };
}

/** The icon of a crown or a helm. */
function crownIcon({ colors, front }: CrownShape): Drawing {
	return centered(narrowed(wholeOf(front)), colors);
}

/** The icons of some pieces, by the id of the set and the place each goes in. */
function iconsOf<Shape>(
	shapes: Readonly<Record<string, Shape>>,
	part: SetPart,
	draw: (shape: Shape) => Drawing,
): [string, Drawing][] {
	return Object.entries(shapes).map(([set, shape]) => [pieceIn(set as SetId, part), draw(shape)]);
}

/** The icon of each piece of a set, by its id. */
export const SET_ICONS = Object.fromEntries([
	...iconsOf(CROWNS, "head", crownIcon),
	...iconsOf(KING_JEWELS, "jewel", (drawing) => drawing),
]) as Readonly<Record<SetPieceId, Drawing>>;
