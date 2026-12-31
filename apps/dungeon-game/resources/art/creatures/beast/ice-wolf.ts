/**
 * The wolf of the frozen underworld. Part of the wolves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing } from "../creature";

import { coatsOf } from "../creature";

import { drawWolf } from "./draw-wolf";
import { WOLVES } from "./wolves";

/** The wolf of the frozen underworld. */
export const iceWolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => drawWolf(moment, true),
	palettes: coatsOf(
		{ a: "#f0f8ff", b: "#a8cce8", c: "#5c84b4", d: "#58d8f8", x: "#2858c8", r: "#c83848" },
		{ strong: { d: "#ff7868" }, rare: { d: "#ffe078" }, "rare-strong": { d: "#fff0a0" } },
	),
};
