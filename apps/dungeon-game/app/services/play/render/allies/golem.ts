/**
 * How a room draws the golem of earth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GOLEM_LOOK } from "~/resources/art/allies/golem";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the golem. */
export const GOLEM_DRAWING: AllyDrawing = {
	...asCreature(GOLEM_LOOK.creature),
	tall: 34,
	light: { glow: "necromancy", size: 0.34 },
};
