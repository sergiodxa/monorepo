/**
 * The wild being of thunder: the one a mage can call, a storm the color of old brass. It holds still only to gather its
 * bolt, which goes on from one target to the next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { drawBolts, thunderElemental } from "../../creatures/elementals/thunder";
import { WILD_SIGN } from "../../creatures/elementals/wild";

/** The wild being of thunder. */
export const WILD_THUNDER: StyleCreature = {
	head: 42,
	drawing: {
		...thunderElemental,
		draw: (moment) => drawBolts(moment, true),
		palettes: coatsOf({
			...WILD_SIGN,
			w: "#fff0b0",
			y: "#e0a030",
			Y: "#a06020",
			v: "#50287c",
		}),
	},
};
