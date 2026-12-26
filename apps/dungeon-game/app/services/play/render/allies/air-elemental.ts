/**
 * How a room draws the being of air, which hardly shines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { AIR_ELEMENTAL_LOOK } from "~/resources/art/allies/air-elemental";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the being of air. */
export const AIR_ELEMENTAL_DRAWING: AllyDrawing = {
	...asCreature(AIR_ELEMENTAL_LOOK.creature),
	tall: 43,
	light: { glow: "wind", size: 0.34 },
};
