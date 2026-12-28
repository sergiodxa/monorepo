/**
 * How a room draws the celestial llama, and what it spits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LLAMA_LOOK } from "~/resources/art/allies/llama";

import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";

/** How a room draws the llama. */
export const LLAMA_DRAWING: AllyDrawing = {
	...asCreature(LLAMA_LOOK.creature),
	tall: 31,
	light: { glow: "sound", size: 0.4, high: 18 },
	shot: {
		light: { glow: "sound", size: 0.35 },
		draw: (brush, { time }, { turn, x, y }) => {
			drawEffectAt(brush, "celestial-llama/flight", { x, y: y - 4 }, { time, turn });
		},
	},
};
