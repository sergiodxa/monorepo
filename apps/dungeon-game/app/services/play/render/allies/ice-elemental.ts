/**
 * How a room draws the being of ice, which glows as pale as snow at night.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ICE_ELEMENTAL_LOOK } from "~/resources/art/allies/ice-elemental";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the being of ice. */
export const ICE_ELEMENTAL_DRAWING: AllyDrawing = {
	...asCreature(ICE_ELEMENTAL_LOOK.creature),
	tall: 44,
	light: { glow: "ice", size: 0.42 },
};
