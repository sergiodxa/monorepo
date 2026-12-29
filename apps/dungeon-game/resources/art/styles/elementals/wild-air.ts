/**
 * The wild being of air: the one a mage can call, grey with the dust it carries. It draws in whoever is near, and turns
 * aside what is shot at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { drawGale, airElemental } from "../../creatures/elementals/air";
import { WILD_SIGN } from "../../creatures/elementals/wild";

/** The wild being of air. */
export const WILD_AIR: StyleCreature = {
	head: 38,
	drawing: {
		...airElemental,
		draw: (moment) => drawGale(moment, true),
		palettes: coatsOf({
			...WILD_SIGN,
			w: "#b8d0c8",
			a: "#80a8a4",
			b: "#4c7478",
			c: "#2c4858",
			e: "#101c28",
			l: "#5c4430",
			L: "#8c6840",
		}),
	},
};
