/**
 * How a room draws the wolf of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WOLF_LOOK } from "~/resources/art/allies/wolf";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the wolf. */
export const WOLF_DRAWING: AllyDrawing = {
	...asCreature(WOLF_LOOK.creature),
	tall: 26,
	light: { glow: "nature", size: 0.28 },
};
