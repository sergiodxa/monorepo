/**
 * How a room draws the marble warrior: as the statue it is, with the light of its bronze.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MARBLE_WARRIOR_LOOK } from "~/resources/art/allies/marble-warrior";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the marble warrior. */
export const MARBLE_WARRIOR_DRAWING: AllyDrawing = {
	...asCreature(MARBLE_WARRIOR_LOOK.creature),
	tall: 40,
	light: { glow: "protection", size: 0.36 },
};
