/**
 * How a room draws the bear of nature.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BEAR_LOOK } from "~/resources/art/allies/bear";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the bear. */
export const BEAR_DRAWING: AllyDrawing = {
	...asCreature(BEAR_LOOK.creature),
	tall: 36,
	light: { glow: "nature", size: 0.32 },
};
