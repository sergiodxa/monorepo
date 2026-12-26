/**
 * How a room draws the being of fire, whose body lights a good part of what is around it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { FIRE_ELEMENTAL_LOOK } from "~/resources/art/allies/fire-elemental";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the being of fire. */
export const FIRE_ELEMENTAL_DRAWING: AllyDrawing = {
	...asCreature(FIRE_ELEMENTAL_LOOK.creature),
	tall: 42,
	light: { glow: "fire", size: 0.55 },
};
