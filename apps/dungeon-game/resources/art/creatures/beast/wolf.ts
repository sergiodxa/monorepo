/**
 * The wolf of the caves. Part of the wolves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing } from "../creature";

import { coatsOf } from "../creature";

import { drawWolf } from "./draw-wolf";
import { WOLVES } from "./wolves";

/** The wolf of the caves. */
export const wolf: CreatureDrawing = {
	...WOLVES,
	draw: (moment) => drawWolf(moment, false),
	palettes: coatsOf(
		{
			a: "#a8a0ac",
			b: "#706878",
			c: "#443c50",
			d: "#e8dcc8",
			e: "#a8a0ac",
			f: "#706878",
			r: "#c83848",
		},
		{ strong: { d: "#c8d0e8" }, rare: { d: "#ffffff" }, "rare-strong": { d: "#ffffff" } },
	),
};
