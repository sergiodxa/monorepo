/**
 * How a room draws the being of thunder, whose body flickers with light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { THUNDER_ELEMENTAL_LOOK } from "~/resources/art/allies/thunder-elemental";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the being of thunder. */
export const THUNDER_ELEMENTAL_DRAWING: AllyDrawing = {
	...asCreature(THUNDER_ELEMENTAL_LOOK.creature),
	tall: 42,
	light: { glow: "lightning", size: 0.45 },
};
