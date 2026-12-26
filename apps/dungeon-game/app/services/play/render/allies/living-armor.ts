/**
 * How a room draws the living armor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LIVING_ARMOR_LOOK } from "~/resources/art/allies/living-armor";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the living armor. */
export const LIVING_ARMOR_DRAWING: AllyDrawing = {
	...asCreature(LIVING_ARMOR_LOOK.creature),
	tall: 38,
	light: { glow: "forge", size: 0.36 },
};
