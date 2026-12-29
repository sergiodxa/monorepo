/**
 * The wild being of ice: the one a mage can call, gone the blue of the deep winter. It is as slow as a glacier, and the cold
 * around it makes whoever comes near as slow as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { drawGlacier, iceElemental } from "../../creatures/elementals/ice";
import { WILD_SIGN } from "../../creatures/elementals/wild";

/** The wild being of ice. */
export const WILD_ICE: StyleCreature = {
	head: 42,
	drawing: {
		...iceElemental,
		draw: (moment) => drawGlacier(moment, true),
		palettes: coatsOf({
			...WILD_SIGN,
			w: "#c8d8ff",
			a: "#7c98d8",
			b: "#4c60a8",
			c: "#2c3470",
			d: "#5c6cc0",
			e: "#141838",
		}),
	},
};
