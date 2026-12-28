/**
 * How a room draws the giant spider.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GIANT_SPIDER_LOOK } from "~/resources/art/allies/giant-spider";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the giant spider. */
export const GIANT_SPIDER_DRAWING: AllyDrawing = {
	...asCreature(GIANT_SPIDER_LOOK.creature),
	tall: 34,
	light: { glow: "threads", size: 0.34 },
};
