/**
 * The wild being of fire: the one a mage can call, burning so low and dark that its heart has gone out. It gathers over its
 * fists before it runs, and everything it passes is left in embers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { drawBlaze, fireElemental } from "../../creatures/elementals/fire";
import { WILD_SIGN } from "../../creatures/elementals/wild";

/** The wild being of fire. */
export const WILD_FIRE: StyleCreature = {
	head: 40,
	drawing: {
		...fireElemental,
		draw: (moment) => drawBlaze(moment, true),
		palettes: coatsOf({
			...WILD_SIGN,
			w: "#ffb060",
			y: "#e84820",
			r: "#a02028",
			R: "#581430",
			k: "#7c5048",
			K: "#380c24",
		}),
	},
};
