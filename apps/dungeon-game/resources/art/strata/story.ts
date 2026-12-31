/**
 * What tells the story below without a word being said: a name carved in a wall, a note on the floor,
 * barricades that face down, and the great door of floor 75.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiles } from "../tileset";

import { cut, cutFrames, halves, join } from "../tileset";

import { ABYSS_DOORS } from "./story/abyss-door";
import { BARRICADES } from "./story/barricade";
import { CARVINGS } from "./story/carving";
import { NOTE } from "./story/note";

/** The tiles of the marks of the story. */
export const STORY_TILES: Tiles = join(
	cut("carving", CARVINGS.frame("plain")),
	cut("carving-lit", CARVINGS.frame("lit")),
	{ note: NOTE },
	...["w", "m", "e"].map((end) => halves(`barricade-${end}`, BARRICADES.frame(end))),
	cutFrames("abyss-door", ABYSS_DOORS),
);

export { ABYSS_DOOR } from "./story/abyss-door";
