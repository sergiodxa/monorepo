/**
 * The colors of the icons of the objects for spells in each metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EDGE } from "../icon-lines";
import { objectColors } from "../weapons";

/** The palette of each metal, iron being the one a bitmap starts with. */
export const FOCUS_ICONS = {
	default: { ...objectColors("iron"), o: EDGE },
	iron: {},
	steel: { ...objectColors("steel"), o: EDGE },
	orichalcum: { ...objectColors("orichalcum"), o: EDGE },
};
