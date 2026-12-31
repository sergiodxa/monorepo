/**
 * The colors of the icons of the weapons in each metal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";
import type { Metal } from "../weapons";

import { EDGE } from "../icon-lines";
import { FOCUS_COLORS, METAL_COLORS } from "../weapons";

/** What no metal changes: the outline, the string of a bow and the skin of a hand. */
const SAME: Palette = { o: EDGE, w: "#e8e0d0", s: "#f8c898", S: "#d08858" };

/** The wood of a shaft. */
const WOOD: Palette = { k: "#c08850", K: "#805030" };

/** The palette of each metal, iron being the one a bitmap starts with. */
function inMetals(of: (metal: Metal) => Palette): Record<Metal | "default", Palette> {
	return { default: of("iron"), iron: {}, steel: of("steel"), orichalcum: of("orichalcum") };
}

/** The weapons of metal, whose handle takes the leather that goes with it. */
export const METAL_ICONS = inMetals((metal) => ({ ...METAL_COLORS[metal], ...SAME }));

/** The ones with metal at their end and wood of its own color everywhere else. */
export const WOODEN_ICONS = inMetals((metal) => ({ ...METAL_COLORS[metal], ...WOOD, ...SAME }));

/** The ones with a crystal over wood. */
export const CRYSTAL_ICONS = inMetals((metal) => ({
	...METAL_COLORS[metal],
	...WOOD,
	...FOCUS_COLORS[metal],
	...SAME,
}));
