/**
 * How a room draws the winged messenger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { WINGED_MESSENGER_LOOK } from "~/resources/art/allies/winged-messenger";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the winged messenger. */
export const WINGED_MESSENGER_DRAWING: AllyDrawing = {
	...asCreature(WINGED_MESSENGER_LOOK.creature),
	tall: 30,
	light: { glow: "portals", size: 0.32 },
};
