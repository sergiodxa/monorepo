/**
 * What makes the character's room theirs: a window with the light of the city, the chest where crystals
 * are kept, a rug, a plant and the shelf, which fills up with grimoires. The room's tiles are solid under everything that stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import { SCREEN } from "~/app/services/game/floor";

import type { Pixels } from "./sprite";

import { WINDOWS } from "./daylight";
import { CHEST } from "./home/chest";
import { PLANT } from "./home/plant";
import { RUG } from "./home/rug";
import { WINDOW } from "./home/window";
import { DETAIL } from "./sprite";

/** Where the upper left corner of the shelf is in the first room, in units of the game. */
export const SHELF_CORNER = { x: 223, y: 74 } as const;

/** Where each piece that never changes goes, by its upper left corner, in units of the game. */
const PIECES: ReadonlyArray<readonly [piece: Bitmap, x: number, y: number]> = [
	[RUG, 122, 116],
	...WINDOWS.map(({ x, y }) => [WINDOW, x, y] as const),
	[CHEST, 194, 82],
	[PLANT, 81, 144],
];

/** The furniture of the first room on a picture of its size, at full detail. */
export function paintFurniture(): Pixels {
	return Bitmap.compose(
		{ width: SCREEN.width * DETAIL, height: SCREEN.height * DETAIL },
		PIECES.map(([bitmap, x, y]) => ({ bitmap, x: x * DETAIL, y: y * DETAIL })),
	);
}

export { CHEST } from "./home/chest";
export { FULLNESS } from "./home/fullness";
export type { Fullness } from "./home/fullness";
export { PLANT } from "./home/plant";
export { RUG } from "./home/rug";
export { SHELVES } from "./home/shelf";
export { WINDOW } from "./home/window";
