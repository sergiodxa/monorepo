/**
 * How a room draws Castor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CASTOR_LOOK } from "~/resources/art/allies/castor";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws Castor. */
export const CASTOR_DRAWING: AllyDrawing = {
	...asCreature(CASTOR_LOOK.creature),
	tall: 26,
	light: { glow: "body", size: 0.34 },
};
