/**
 * How a room draws the standard-bearer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STANDARD_BEARER_LOOK } from "~/resources/art/allies/standard-bearer";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the standard-bearer. */
export const STANDARD_BEARER_DRAWING: AllyDrawing = {
	...asCreature(STANDARD_BEARER_LOOK.creature),
	tall: 34,
	light: { glow: "war", size: 0.4 },
};
