/**
 * The wild being of light: the one a mage can call, a light that burns where it should warm. Its ring opens wide as it is
 * about to blind whoever looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { drawGrace, lightElemental } from "../../creatures/elementals/light";
import { WILD_SIGN } from "../../creatures/elementals/wild";

/** The wild being of light. */
export const WILD_LIGHT: StyleCreature = {
	head: 44,
	drawing: {
		...lightElemental,
		draw: (moment) => drawGrace(moment, true),
		palettes: coatsOf({
			...WILD_SIGN,
			w: "#fffcc8",
			y: "#d0c860",
			Y: "#7c7038",
			a: "#c82030",
		}),
	},
};
