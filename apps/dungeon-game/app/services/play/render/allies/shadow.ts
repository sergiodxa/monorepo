/**
 * How a room draws the shadow, of which only the eyes shine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SHADOW_LOOK } from "~/resources/art/allies/shadow";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the shadow. */
export const SHADOW_DRAWING: AllyDrawing = {
	...asCreature(SHADOW_LOOK.creature),
	tall: 40,
	light: { glow: "darkness", size: 0.3 },
};
