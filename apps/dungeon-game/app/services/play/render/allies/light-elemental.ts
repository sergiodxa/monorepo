/**
 * How a room draws the being of light, which lights it further than any fire.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LIGHT_ELEMENTAL_LOOK } from "~/resources/art/allies/light-elemental";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the being of light. */
export const LIGHT_ELEMENTAL_DRAWING: AllyDrawing = {
	...asCreature(LIGHT_ELEMENTAL_LOOK.creature),
	tall: 46,
	light: { glow: "light", size: 1.9 },
};
